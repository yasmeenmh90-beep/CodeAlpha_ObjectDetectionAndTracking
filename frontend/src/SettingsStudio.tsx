import {useEffect,useMemo,useRef,useState} from 'react'
import type {ReactNode} from 'react'
import {Palette,Type,LayoutGrid,ScanEye,Radar,Layers,Keyboard,DatabaseBackup,Server,Search,RotateCcw,Undo2,Check,Download,Upload,Trash2,Sparkles,Gauge,Presentation,Accessibility,Terminal,X,ChevronRight} from 'lucide-react'
import type {LucideIcon} from 'lucide-react'
import {defaults,defaultOverlay,themes,normalizePreferences,startPages,refreshOptions,speedOptions,resolutionOptions,changedCount,storageKeys,PREFERENCES_KEY} from './preferences'
import type {Preferences,Theme,Overlay} from './preferences'
import {downloadBlob} from './studioExport'

type Dashboard={engine_status:string;processed_frames:number;sessions:number}|null
type Hardware={platform:string;architecture:string;memory_total_gb:number;acceleration:string;cpu_percent:number;memory_percent:number}|null
type SectionId='appearance'|'layout'|'workspace'|'detection'|'tracking'|'overlays'|'shortcuts'|'data'|'system'
const SECTIONS:{id:SectionId;title:string;icon:LucideIcon;blurb:string}[]=[
 {id:'appearance',title:'Appearance',icon:Palette,blurb:'Theme, accent, corners and contrast'},
 {id:'layout',title:'Typography & layout',icon:Type,blurb:'Font, scale, density and motion'},
 {id:'workspace',title:'Workspace',icon:LayoutGrid,blurb:'Startup page, navigation and refresh rate'},
 {id:'detection',title:'Detection defaults',icon:ScanEye,blurb:'Confidence, IoU and benchmark size'},
 {id:'tracking',title:'Tracking & playback',icon:Radar,blurb:'Tracker algorithm and video speed'},
 {id:'overlays',title:'Viewport overlays',icon:Layers,blurb:'What studios draw on each frame'},
 {id:'shortcuts',title:'Keyboard shortcuts',icon:Keyboard,blurb:'Global hotkeys'},
 {id:'data',title:'Data & backup',icon:DatabaseBackup,blurb:'Export, import and local storage'},
 {id:'system',title:'System & about',icon:Server,blurb:'Backend, engine and build information'},
]
const PRESETS:{id:string;name:string;icon:LucideIcon;desc:string;patch:Partial<Preferences>}[]=[
 {id:'performance',name:'Performance',icon:Gauge,desc:'Compact, no animation, lighter overlays, 10 s refresh',patch:{density:'compact',motion:false,refreshSeconds:10,overlay:{...defaultOverlay,glow:false,trails:false}}},
 {id:'presentation',name:'Presentation',icon:Presentation,desc:'Larger text, soft corners, full overlays',patch:{density:'comfortable',fontScale:110,radius:'soft',motion:true,overlay:{...defaultOverlay}}},
 {id:'accessible',name:'Accessible',icon:Accessibility,desc:'High contrast, larger text, reduced motion',patch:{contrast:true,fontScale:115,motion:false}},
 {id:'analyst',name:'Analyst',icon:Terminal,desc:'Monospace, compact, sharp corners, 2 s refresh',patch:{font:'mono',density:'compact',radius:'sharp',refreshSeconds:2}},
]
const ACCENT_SWATCHES=['#e2bd77','#42d8ef','#b39aff','#63d9a6','#ff8799','#f472b6','#c084fc','#fb923c']
const OVERLAY_LABELS:{key:Exclude<keyof Overlay,'mode'>;label:string;hint:string}[]=[
 {key:'boxes',label:'Bounding boxes',hint:'Rectangles around each object'},
 {key:'labels',label:'Class labels',hint:'person, car, …'},
 {key:'ids',label:'Track IDs',hint:'Tracking studios only'},
 {key:'scores',label:'Confidence',hint:'Score next to the label'},
 {key:'trails',label:'Trajectories',hint:'Tracking studios only'},
 {key:'glow',label:'Trail glow',hint:'Soft halo behind trails'},
 {key:'hud',label:'Frame analytics HUD',hint:'Corner panel with counts / FPS'},
]

function Toggle({checked,onChange,label}:{checked:boolean;onChange:(v:boolean)=>void;label:string}){
 return <button type="button" role="switch" aria-checked={checked} aria-label={label} className="s30-switch" onClick={()=>onChange(!checked)}><i/></button>
}
function Segmented<T extends string|number>({value,options,onChange,label}:{value:T;options:{value:T;label:string}[];onChange:(v:T)=>void;label:string}){
 return <div className="s30-seg" role="radiogroup" aria-label={label}>{options.map(o=><button type="button" role="radio" key={String(o.value)} aria-checked={o.value===value} onClick={()=>onChange(o.value)}>{o.label}</button>)}</div>
}
function Slider({value,min,max,step,onChange,format,label}:{value:number;min:number;max:number;step:number;onChange:(v:number)=>void;format:(v:number)=>string;label:string}){
 const pct=(value-min)/(max-min)*100
 return <div className="s30-slider"><input aria-label={label} type="range" min={min} max={max} step={step} value={value} style={{'--pct':pct+'%'} as React.CSSProperties} onChange={e=>onChange(+e.target.value)}/><output>{format(value)}</output></div>
}

type Patch=Partial<Omit<Preferences,'overlay'>>&{overlay?:Partial<Overlay>}
type Row={id:string;section:SectionId;label:string;desc?:string;keywords?:string;modified:boolean;def?:Patch;control:ReactNode;wide?:boolean}
function apply(p:Preferences,d:Patch):Preferences{return {...p,...d,overlay:{...p.overlay,...(d.overlay??{})}}}

function bytes(n:number){return n<1024?n+' B':(n/1024).toFixed(1)+' KB'}
function readStorage(){return storageKeys.map(s=>{let size=0,present=false;try{const v=localStorage.getItem(s.key);present=v!==null;size=v?new Blob([v]).size:0}catch{/* storage blocked */}return {...s,size,present}})}

export default function SettingsStudio({value,onChange,online,dashboard,hardware,navigate}:{value:Preferences;onChange:(p:Preferences)=>void;online:boolean;dashboard:Dashboard;hardware:Hardware;navigate:(page:string)=>void}){
 const [query,setQuery]=useState('')
 const [active,setActive]=useState<SectionId>('appearance')
 const [message,setMessage]=useState('')
 const [history,setHistory]=useState<Preferences[]>([])
 const [confirm,setConfirm]=useState<string|null>(null)
 const [storage,setStorage]=useState(readStorage)
 const [savedAt,setSavedAt]=useState<Date|null>(null)
 const main=useRef<HTMLDivElement>(null)

 function commit(next:Preferences,note?:string){setHistory(h=>[...h.slice(-19),value]);onChange(next);setSavedAt(new Date());setStorage(readStorage());if(note)setMessage(note)}
 const patch=(p:Partial<Preferences>)=>commit({...value,...p})
 const patchOverlay=(p:Partial<Overlay>)=>patch({overlay:{...value.overlay,...p}})
 function undo(){const prev=history[history.length-1];if(!prev)return;setHistory(h=>h.slice(0,-1));onChange(prev);setSavedAt(new Date());setMessage('Last change undone')}
 function armed(id:string,action:()=>void){if(confirm===id){setConfirm(null);action()}else{setConfirm(id)}}
 useEffect(()=>{if(!confirm)return;const t=setTimeout(()=>setConfirm(null),4000);return()=>clearTimeout(t)},[confirm])
 useEffect(()=>{if(!message)return;const t=setTimeout(()=>setMessage(''),5000);return()=>clearTimeout(t)},[message])

 // Highlight the section currently in view.
 useEffect(()=>{
  const root=main.current;if(!root||typeof IntersectionObserver==='undefined')return
  const io=new IntersectionObserver(entries=>{const top=entries.filter(e=>e.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top)[0];if(top)setActive(top.target.id.replace('s30-','') as SectionId)},{rootMargin:'-80px 0px -60% 0px'})
  root.querySelectorAll('.s30-section').forEach(s=>io.observe(s));return()=>io.disconnect()
 },[query])

 async function importFile(file:File|undefined){
  if(!file)return
  try{
   if(file.size>32768)throw Error('Configuration exceeds 32 KB')
   const data=JSON.parse(await file.text())
   if(!data||![1,2].includes(data.version)||!data.preferences||typeof data.preferences!=='object'||Array.isArray(data.preferences))throw Error('Invalid VisionTrack configuration')
   commit(normalizePreferences(data.preferences),'Configuration imported · unsupported values fell back to defaults')
  }catch(e){setMessage(e instanceof Error?e.message:'Import failed')}
 }
 const exportSettings=()=>downloadBlob(new Blob([JSON.stringify({version:2,app:'visiontrack-ai',exported_at:new Date().toISOString(),preferences:value},null,2)],{type:'application/json'}),'visiontrack-settings.json')
 function clearKey(key:string,label:string){try{localStorage.removeItem(key)}catch{/* blocked */}setStorage(readStorage());if(key===PREFERENCES_KEY){onChange(structuredClone(defaults));setHistory([])}setMessage(label+' cleared from this browser')}

 const accent=value.accent||themes[value.theme].accent
 const pct=(n:number)=>Math.round(n*100)+'%'
 const rows:Row[]=[
  // appearance
  {id:'theme',section:'appearance',label:'Theme',desc:'Colour system for the whole workstation. Applies instantly.',keywords:'color colour palette gold cyan violet emerald crimson platinum dark',modified:value.theme!==defaults.theme,def:{theme:defaults.theme,accent:''},wide:true,control:<div className="theme-gallery s30-themes">{Object.entries(themes).map(([id,t])=><button key={id} aria-pressed={value.theme===id} onClick={()=>patch({theme:id as Theme,accent:''})}><div className="theme-mini" style={{background:t.ink,color:t.accent}}><i style={{background:t.panel}}/><div><b style={{background:t.panel}}>{t.name}</b><svg viewBox="0 0 100 35"><path d="M2 30L20 22L35 26L55 10L70 18L98 3" stroke={t.accent} fill="none" strokeWidth="2"/></svg></div></div><span>{t.name}{value.theme===id&&<Check size={13}/>}</span></button>)}</div>},
  {id:'accent',section:'appearance',label:'Accent colour',desc:'Overrides the theme accent for buttons, highlights and charts.',keywords:'custom accent color hex pink purple',modified:!!value.accent,def:{accent:''},control:<div className="s30-accent">{ACCENT_SWATCHES.map(c=><button key={c} type="button" aria-label={'Accent '+c} aria-pressed={accent.toLowerCase()===c} style={{background:c}} onClick={()=>patch({accent:c})}/>)}<label className="s30-color"><input type="color" aria-label="Custom accent colour" value={accent} onChange={e=>patch({accent:e.target.value})}/><code>{accent.toUpperCase()}</code></label></div>},
  {id:'radius',section:'appearance',label:'Corner style',desc:'Roundness of panels, cards and buttons.',keywords:'radius rounded sharp soft corners',modified:value.radius!==defaults.radius,def:{radius:defaults.radius},control:<Segmented label="Corner style" value={value.radius} onChange={v=>patch({radius:v})} options={[{value:'sharp',label:'Sharp'},{value:'rounded',label:'Rounded'},{value:'soft',label:'Soft'}]}/>},
  {id:'contrast',section:'appearance',label:'Enhanced contrast',desc:'Brighter secondary text and stronger borders.',keywords:'accessibility contrast readability',modified:value.contrast!==defaults.contrast,def:{contrast:defaults.contrast},control:<Toggle label="Enhanced contrast" checked={value.contrast} onChange={v=>patch({contrast:v})}/>},
  // layout
  {id:'font',section:'layout',label:'Font family',desc:'Interface typeface.',keywords:'typeface monospace sans',modified:value.font!==defaults.font,def:{font:defaults.font},control:<Segmented label="Font family" value={value.font} onChange={v=>patch({font:v})} options={[{value:'system',label:'System sans'},{value:'mono',label:'Monospace'}]}/>},
  {id:'scale',section:'layout',label:'Text scale',desc:'Scales headings, navigation and body text.',keywords:'font size zoom text',modified:value.fontScale!==defaults.fontScale,def:{fontScale:defaults.fontScale},control:<Slider label="Text scale" value={value.fontScale} min={85} max={125} step={5} format={v=>v+'%'} onChange={v=>patch({fontScale:v})}/>},
  {id:'density',section:'layout',label:'Layout density',desc:'Compact reduces padding in panels and pages.',keywords:'compact comfortable spacing padding',modified:value.density!==defaults.density,def:{density:defaults.density},control:<Segmented label="Layout density" value={value.density} onChange={v=>patch({density:v})} options={[{value:'comfortable',label:'Comfortable'},{value:'compact',label:'Compact'}]}/>},
  {id:'motion',section:'layout',label:'Interface motion',desc:'Page transitions and hover animations. The OS “reduce motion” setting is always respected.',keywords:'animation transitions reduce motion',modified:value.motion!==defaults.motion,def:{motion:defaults.motion},control:<Toggle label="Interface motion" checked={value.motion} onChange={v=>patch({motion:v})}/>},
  // workspace
  {id:'start',section:'workspace',label:'Startup workspace',desc:'Page opened when VisionTrack loads.',keywords:'home default page landing open',modified:value.startPage!==defaults.startPage,def:{startPage:defaults.startPage},control:<select className="s30-select" aria-label="Startup workspace" value={value.startPage} onChange={e=>patch({startPage:normalizePreferences({startPage:e.target.value}).startPage})}>{startPages.map(p=><option key={p}>{p}</option>)}</select>},
  {id:'nav',section:'workspace',label:'Start with collapsed navigation',desc:'Icon-only sidebar on load. The ☰ button still toggles it.',keywords:'sidebar menu collapse',modified:value.navCollapsed!==defaults.navCollapsed,def:{navCollapsed:defaults.navCollapsed},control:<Toggle label="Start with collapsed navigation" checked={value.navCollapsed} onChange={v=>patch({navCollapsed:v})}/>},
  {id:'refresh',section:'workspace',label:'Telemetry refresh',desc:'Polling interval for backend status, Overview analytics, Performance Lab and Detection History.',keywords:'poll interval refresh seconds live',modified:value.refreshSeconds!==defaults.refreshSeconds,def:{refreshSeconds:defaults.refreshSeconds},control:<Segmented label="Telemetry refresh" value={value.refreshSeconds} onChange={v=>patch({refreshSeconds:v})} options={refreshOptions.map(n=>({value:n as number,label:n+' s'}))}/>},
  // detection
  {id:'confidence',section:'detection',label:'Default confidence threshold',desc:'Starting value in Detection Studio, Tracking Lab, Zones, Multi-Camera and Performance Lab benchmarks.',keywords:'threshold score minimum yolo',modified:value.confidence!==defaults.confidence,def:{confidence:defaults.confidence},control:<Slider label="Default confidence" value={value.confidence} min={.05} max={.95} step={.05} format={pct} onChange={v=>patch({confidence:v})}/>},
  {id:'iou',section:'detection',label:'Default IoU threshold',desc:'Non-max suppression overlap used by Performance Lab benchmarks.',keywords:'nms overlap intersection union benchmark',modified:value.iou!==defaults.iou,def:{iou:defaults.iou},control:<Slider label="Default IoU" value={value.iou} min={.1} max={.95} step={.05} format={v=>v.toFixed(2)} onChange={v=>patch({iou:v})}/>},
  {id:'resolution',section:'detection',label:'Benchmark resolution',desc:'Default input size for Performance Lab benchmarks.',keywords:'image size imgsz pixels benchmark',modified:value.resolution!==defaults.resolution,def:{resolution:defaults.resolution},control:<Segmented label="Benchmark resolution" value={value.resolution} onChange={v=>patch({resolution:v})} options={resolutionOptions.map(n=>({value:n as number,label:String(n)}))}/>},
  // tracking
  {id:'algorithm',section:'tracking',label:'Tracking algorithm',desc:'Default tracker in Tracking Lab, Zone Intelligence and Multi-Camera.',keywords:'bytetrack deep sort tracker mot',modified:value.algorithm!==defaults.algorithm,def:{algorithm:defaults.algorithm},control:<Segmented label="Tracking algorithm" value={value.algorithm} onChange={v=>patch({algorithm:v})} options={[{value:'bytetrack',label:'ByteTrack'},{value:'deep_sort',label:'Deep SORT'}]}/>},
  {id:'speed',section:'tracking',label:'Video playback speed',desc:'Initial speed for uploaded videos. Faster playback samples fewer frames per second of footage.',keywords:'playback rate speed video',modified:value.playbackSpeed!==defaults.playbackSpeed,def:{playbackSpeed:defaults.playbackSpeed},control:<Segmented label="Video playback speed" value={value.playbackSpeed} onChange={v=>patch({playbackSpeed:v})} options={speedOptions.map(n=>({value:n as number,label:n+'×'}))}/>},
  // overlays
  {id:'mode',section:'overlays',label:'Display mode',desc:'Which object groups are drawn by default.',keywords:'filter traffic pedestrians people vehicles',modified:value.overlay.mode!==defaultOverlay.mode,def:{overlay:{mode:defaultOverlay.mode}},control:<Segmented label="Display mode" value={value.overlay.mode} onChange={v=>patchOverlay({mode:v})} options={[{value:'all',label:'All objects'},{value:'traffic',label:'Traffic'},{value:'people',label:'Pedestrians'}]}/>},
  {id:'layers',section:'overlays',label:'Overlay layers',desc:'Default layers in studio viewports. You can still toggle them per session.',keywords:'boxes labels ids confidence trails glow hud annotations',modified:OVERLAY_LABELS.some(o=>value.overlay[o.key]!==defaultOverlay[o.key]),def:{overlay:{boxes:true,labels:true,ids:true,scores:true,trails:true,glow:true,hud:true}},wide:true,control:<div className="s30-overlay"><OverlayPreview overlay={value.overlay} accent={accent}/><div className="s30-layer-grid">{OVERLAY_LABELS.map(o=><label key={o.key} className="s30-layer"><span><b>{o.label}</b><small>{o.hint}</small></span><Toggle label={o.label} checked={value.overlay[o.key]} onChange={v=>patchOverlay({[o.key]:v})}/></label>)}</div></div>},
  {id:'inspector',section:'overlays',label:'Open object inspector',desc:'Show the per-object list under single-source studios by default.',keywords:'inspector object list panel',modified:value.inspector!==defaults.inspector,def:{inspector:defaults.inspector},control:<Toggle label="Open object inspector" checked={value.inspector} onChange={v=>patch({inspector:v})}/>},
  // shortcuts
  {id:'shortcuts',section:'shortcuts',label:'Global keyboard shortcuts',desc:'Esc always closes the command palette.',keywords:'hotkeys keyboard command palette',modified:value.shortcuts!==defaults.shortcuts,def:{shortcuts:defaults.shortcuts},control:<Toggle label="Global keyboard shortcuts" checked={value.shortcuts} onChange={v=>patch({shortcuts:v})}/>},
  {id:'keys',section:'shortcuts',label:'Shortcut reference',keywords:'command palette settings escape',modified:false,wide:true,control:<div className={'s30-keys'+(value.shortcuts?'':' off')}>{[['Open command palette','Ctrl / ⌘ + K'],['Open Settings','Alt + ,'],['Close palette','Esc'],['Open first search match','Enter']].map(([k,v])=><div key={k}><span>{k}</span><kbd>{v}</kbd></div>)}</div>},
 ]
 const q=query.trim().toLowerCase()
 const visible=q?rows.filter(r=>(r.label+' '+(r.desc??'')+' '+(r.keywords??'')+' '+SECTIONS.find(s=>s.id===r.section)!.title).toLowerCase().includes(q)):rows
 const special:SectionId[]=['data','system']
 const shownSections=SECTIONS.filter(s=>visible.some(r=>r.section===s.id)||(special.includes(s.id)&&(!q||(s.title+' '+s.blurb+' export import backup storage clear reset backend engine version about').toLowerCase().includes(q))))
 const changed=useMemo(()=>changedCount(value),[value])
 const jump=(id:SectionId)=>{setActive(id);document.getElementById('s30-'+id)?.scrollIntoView({behavior:value.motion?'smooth':'auto',block:'start'})}

 return <div className="s30">
  <aside className="s30-rail" aria-label="Settings sections">
   <div className="s30-search"><Search size={15}/><input placeholder="Search settings…" aria-label="Search settings" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button aria-label="Clear search" onClick={()=>setQuery('')}><X size={14}/></button>}</div>
   <nav>{SECTIONS.map(({id,title,icon:Icon})=>{const count=rows.filter(r=>r.section===id&&r.modified).length;const shown=shownSections.some(s=>s.id===id);return <button key={id} disabled={!shown} aria-current={active===id?'true':undefined} onClick={()=>jump(id)}><Icon size={15}/><span>{title}</span>{count>0&&<em title={count+' customized'}>{count}</em>}</button>})}</nav>
   <div className="s30-status">
    <div><span className="s30-dot"/>{savedAt?'Saved · '+savedAt.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'}):'Saved locally'}</div>
    <small>{changed===0?'All settings at defaults':changed+' setting'+(changed===1?'':'s')+' customized'}</small>
    <button className="secondary-button" disabled={!history.length} onClick={undo}><Undo2 size={14}/>Undo{history.length?' ('+history.length+')':''}</button>
   </div>
  </aside>

  <div className="s30-main" ref={main}>
   <section className="panel s30-hero">
    <div className="s30-hero-copy"><small className="section-kicker">CONTROL CENTER / PREFERENCES</small><h2>Workstation settings</h2><p>Every change applies instantly and is stored in this browser only. Studio defaults take effect the next time a studio is opened.</p>
     <div className="s30-chips"><span><Palette size={13}/>{themes[value.theme].name}</span><span><ScanEye size={13}/>Confidence {pct(value.confidence)}</span><span><Radar size={13}/>{value.algorithm==='bytetrack'?'ByteTrack':'Deep SORT'}</span><span><Gauge size={13}/>{value.refreshSeconds}s refresh</span></div>
    </div>
    <div className="s30-preview" aria-label="Live theme preview"><div className="s30-preview-head"><i/><i/><i/><span>Live preview</span></div><div className="s30-preview-body"><small>DETECTIONS</small><b>13,040</b><svg viewBox="0 0 120 34" aria-hidden="true"><path d="M2 28L18 20L32 24L50 9L66 16L84 6L100 12L118 3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/></svg><div className="s30-preview-row"><button className="detect-button" tabIndex={-1}>Start</button><button className="secondary-button" tabIndex={-1}>Export</button><span className="s30-pill">● LIVE</span></div></div></div>
   </section>

   {!q&&<section className="s30-presets" aria-label="Quick presets">{PRESETS.map(({id,name,icon:Icon,desc,patch:p})=><button key={id} onClick={()=>commit({...value,...p},name+' preset applied · use Undo to revert')}><Icon size={18}/><span><b>{name}</b><small>{desc}</small></span><ChevronRight size={14}/></button>)}</section>}

   {message&&<p role="status" className="s30-toast"><Sparkles size={14}/>{message}</p>}
   {q&&shownSections.length===0&&<section className="panel s30-empty">No settings match “{query}”.</section>}

   {shownSections.map(({id,title,icon:Icon,blurb})=><section key={id} id={'s30-'+id} className="panel s30-section">
    <header><span className="s30-section-icon"><Icon size={18}/></span><div><h2>{title}</h2><small>{blurb}</small></div>
     {rows.some(r=>r.section===id&&r.modified)&&<button className="s30-link" onClick={()=>commit(rows.filter(r=>r.section===id&&r.modified&&r.def).reduce((acc,r)=>apply(acc,r.def!),value),title+' reset to defaults')}><RotateCcw size={13}/>Reset section</button>}
    </header>
    {visible.filter(r=>r.section===id).map(r=><div key={r.id} className={'s30-row'+(r.wide?' wide':'')+(r.modified?' modified':'')}>
     <div className="s30-row-text"><b>{r.label}{r.modified&&<i className="s30-mod" title="Changed from default"/>}</b>{r.desc&&<small>{r.desc}</small>}</div>
     <div className="s30-row-control">{r.control}{r.def&&r.modified&&!r.wide&&<button className="s30-reset" aria-label={'Reset '+r.label} title="Reset to default" onClick={()=>commit(apply(value,r.def!))}><RotateCcw size={13}/></button>}</div>
     {r.def&&r.modified&&r.wide&&<button className="s30-reset wide" onClick={()=>commit(apply(value,r.def!))}><RotateCcw size={13}/>Reset to default</button>}
    </div>)}

    {id==='data'&&<>
     <div className="s30-actions">
      <button className="detect-button" onClick={exportSettings}><Download size={15}/>Export settings</button>
      <label className="secondary-button s30-file"><Upload size={15}/>Import JSON<input type="file" accept=".json,application/json" onChange={e=>{void importFile(e.target.files?.[0]);e.target.value=''}}/></label>
      <button className={'secondary-button danger'+(confirm==='defaults'?' armed':'')} onClick={()=>armed('defaults',()=>commit(structuredClone(defaults),'Royal Gold defaults restored · use Undo to revert'))}><RotateCcw size={15}/>{confirm==='defaults'?'Click again to confirm':'Restore all defaults'}</button>
     </div>
     <p className="s30-note">Exports contain preferences only — never images, video, alerts or credentials. Files from earlier versions are accepted.</p>
     <div className="s30-storage"><div className="s30-storage-head"><b>Browser storage</b><small>{bytes(storage.reduce((n,s)=>n+s.size,0))} used by VisionTrack</small></div>
      {storage.map(s=><div key={s.key} className="s30-storage-row"><span><b>{s.label}</b><code>{s.key}</code></span><small>{s.present?bytes(s.size):'Empty'}</small><button className={'secondary-button danger'+(confirm===s.key?' armed':'')} disabled={!s.present} onClick={()=>armed(s.key,()=>clearKey(s.key,s.label))}><Trash2 size={13}/>{confirm===s.key?'Confirm':'Clear'}</button></div>)}
      <small className="s30-note">Cleared zone or alert data is reloaded the next time those studios open.</small>
     </div>
    </>}

    {id==='system'&&<div className="s30-system">
     {[['Backend',online?'Connected':'Offline',online?'ok':'bad'],['Inference engine',dashboard?.engine_status??'Unavailable',dashboard?.engine_status==='ready'?'ok':''],['Platform',hardware?hardware.platform+' · '+hardware.architecture:'Unavailable',''],['Installed RAM',hardware?hardware.memory_total_gb+' GB':'Unavailable',''],['Acceleration',hardware?.acceleration??'Unavailable',''],['Processed frames',dashboard?dashboard.processed_frames.toLocaleString():'—',''],['Build','VisionTrack AI · Ultimate 39',''],['Settings schema','v2 · backward compatible with v1','']].map(([k,v,tone])=><div key={k}><small>{k}</small><b data-tone={tone}>{v}</b></div>)}
     <button className="secondary-button" onClick={()=>navigate('Performance Lab')}>Open Performance Lab<ChevronRight size={14}/></button>
    </div>}
   </section>)}
  </div>
 </div>
}

function OverlayPreview({overlay,accent}:{overlay:Overlay;accent:string}){
 const objs=[{label:'person',id:'12',conf:.91,box:[34,26,92,132],color:'#ff526b',trail:'20,140 34,128 46,118 58,112',kind:'people'},{label:'car',id:'7',conf:.84,box:[128,70,236,128],color:'#36d8ff',trail:'250,140 232,128 214,118 196,108',kind:'traffic'}]
 const shown=objs.filter(o=>overlay.mode==='all'||o.kind===overlay.mode)
 return <svg className="s30-ov" viewBox="0 0 260 150" role="img" aria-label="Overlay preview">
  <rect width="260" height="150" rx="8" fill="#0b0f17"/><path d="M0 120 L260 104 L260 150 L0 150Z" fill="#141b28"/><path d="M0 132 L260 120" stroke="#2a3346" strokeDasharray="8 6"/>
  {shown.map(o=>{const [x,y,x2,y2]=o.box;const title=[overlay.labels?o.label:'',overlay.ids?'ID '+o.id:'',overlay.scores?Math.round(o.conf*100)+'%':''].filter(Boolean).join(' · ');return <g key={o.id}>
   {overlay.trails&&<>{overlay.glow&&<polyline points={o.trail} fill="none" stroke={o.color} strokeWidth="7" opacity=".2" strokeLinecap="round"/>}<polyline points={o.trail} fill="none" stroke={o.color} strokeWidth="2" strokeLinecap="round"/></>}
   {overlay.boxes&&<rect x={x} y={y} width={x2-x} height={y2-y} fill={o.color} fillOpacity=".06" stroke={o.color} strokeWidth="1.4"/>}
   {title&&<><rect x={x} y={y-11} width={title.length*4.6+6} height="11" fill={o.color}/><text x={x+3} y={y-3} fontSize="8" fontWeight="700" fill="#071018">{title}</text></>}
  </g>})}
  {overlay.hud&&<g><rect x="186" y="8" width="66" height="34" rx="4" fill="#0d1320ee" stroke="#ffffff22"/><text x="192" y="19" fontSize="6" fill="#9ca9bd">FRAME ANALYTICS</text><text x="192" y="34" fontSize="11" fontWeight="700" fill={accent}>{shown.length}</text><text x="206" y="34" fontSize="6" fill="#9ca9bd">objects</text></g>}
  {!overlay.boxes&&!overlay.labels&&!overlay.trails&&!overlay.hud&&<text x="130" y="80" textAnchor="middle" fontSize="9" fill="#6b778c">All layers hidden</text>}
 </svg>
}
