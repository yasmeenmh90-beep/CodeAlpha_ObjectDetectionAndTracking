import {useState} from 'react'
import {Hexagon,Square,Slash,X,Undo2,Check,Save,RotateCcw,Pencil,Trash2,ShieldAlert,Flame,Bell,MapPinned,Users,LogIn,LogOut,Timer,ArrowRightLeft} from 'lucide-react'
import type {Config,Point,Snapshot} from './zonePro'

const SWATCHES=['#e2bd77','#42d8ef','#b39aff','#63d9a6','#ff8799','#f5a76c']

export default function ZoneProPanel({config,setConfig,stats,running,draft,setDraft,mode,setMode,hasFrame,occupancy}:{config:Config;setConfig:(c:Config)=>void;stats:Snapshot|null;running:boolean;draft:Point[];setDraft:(p:Point[])=>void;mode:string;setMode:(s:string)=>void;hasFrame:boolean;occupancy:number[]}){
 const [name,setName]=useState('Zone'),[color,setColor]=useState('#e2bd77'),[restricted,setRestricted]=useState(false),[message,setMessage]=useState('')
 const [tab,setTab]=useState<'zones'|'heat'|'alerts'>('zones')
 const [editing,setEditing]=useState<string|null>(null)
 const max=Math.max(1,...(stats?.heat??[]))
 const regions=Object.values(stats?.regions??{})
 const sum=(k:'inside'|'entries'|'exits')=>regions.reduce((n,s)=>n+s[k],0)
 const alertCount=stats?.alerts.length??0
 const full=config.regions.length>=8
 const canDraw=!running&&hasFrame
 const guide=running?'Monitoring · stop to edit zones':!hasFrame?'Process a frame first, then stop':mode==='polygon'?`Drawing polygon · ${draft.length} vertices · minimum 3`:mode==='line'?`Counting line · ${draft.length}/2 points`:'Ready · choose a drawing tool'
 const peak=Math.max(0,...occupancy),occMax=Math.max(1,...occupancy)
 const occLine=occupancy.map((n,i)=>`${i*300/Math.max(1,occupancy.length-1)},${106-100*n/occMax}`).join(' ')

 return <section className="panel zone-pro zone35-panel">
  <header className="zone35-head"><span className="zone35-head-icon"><MapPinned size={18}/></span><div><small className="zone22-eyebrow">REGION CONTROL / LIVE TELEMETRY</small><h2>Spatial intelligence designer</h2></div></header>

  <div className="zone35-kpis">{([['Zones',config.regions.length+'/8',MapPinned,'#e2bd77'],['Inside now',sum('inside'),Users,'#42d8ef'],['Entries',sum('entries'),LogIn,'#63d9a6'],['Exits',sum('exits'),LogOut,'#ff8799']] as const).map(([label,value,Icon,c])=><div key={label} style={{'--c':c} as React.CSSProperties}><small><Icon size={12}/>{label}</small><strong>{value}</strong></div>)}</div>

  <div className="zone35-tabs" role="group" aria-label="Zone tools">{([['zones','Zones',MapPinned],['heat','Heatmap',Flame],['alerts','Alerts',Bell]] as const).map(([key,label,Icon])=><button key={key} aria-pressed={tab===key} onClick={()=>setTab(key)}><Icon size={13}/>{label}{key==='alerts'&&alertCount>0&&<em>{alertCount}</em>}</button>)}</div>

  <div hidden={tab!=='zones'} className="zone35-zones">
   <div className={'zone35-guide'+(running?' live':mode?' draw':!hasFrame?' wait':'')} role="status"><i/>{guide}</div>

   <div className="zone35-tools">
    <button disabled={!canDraw||full} aria-pressed={mode==='polygon'} onClick={()=>{setDraft([]);setMode('polygon')}}><Hexagon size={16}/>Polygon</button>
    <button disabled={!canDraw||full} onClick={()=>{setConfig({...config,regions:[...config.regions,{id:crypto.randomUUID(),name:name.trim()||"Zone",color,restricted,points:[{x:.2,y:.2},{x:.8,y:.2},{x:.8,y:.8},{x:.2,y:.8}]}]});setDraft([]);setMode("");setMessage("Centered rectangle added; save to persist")}}><Square size={16}/>Rectangle</button>
    <button disabled={!canDraw} aria-pressed={mode==='line'} onClick={()=>{setDraft([]);setMode('line')}}><Slash size={16}/>Count line</button>
    <button disabled={running||!mode} onClick={()=>{setDraft([]);setMode('')}}><X size={16}/>Cancel</button>
   </div>

   <fieldset disabled={running} className="zone35-form">
    <legend>New zone</legend>
    <label className="zone35-field">Name<input value={name} maxLength={40} onChange={e=>setName(e.target.value)}/></label>
    <div className="zone35-field">Colour<div className="zone35-swatches">{SWATCHES.map(c=><button type="button" key={c} aria-label={'Colour '+c} aria-pressed={color.toLowerCase()===c} style={{background:c}} onClick={()=>setColor(c)}/>)}<input type="color" aria-label="Custom colour" value={color} onChange={e=>setColor(e.target.value)}/></div></div>
    <label className="zone35-toggle"><span><ShieldAlert size={14}/>Restricted area<small>Raises an alert when an object enters</small></span><button type="button" role="switch" aria-checked={restricted} aria-label="Restricted area" className="s30-switch" onClick={()=>setRestricted(!restricted)}><i/></button></label>
    <div className="zone35-actions">
     <button className="secondary-button" disabled={!mode||!draft.length} onClick={()=>setDraft(draft.slice(0,-1))}><Undo2 size={13}/>Undo point</button>
     <button className="detect-button" disabled={mode!=='polygon'||draft.length<3||full} onClick={()=>{setConfig({...config,regions:[...config.regions,{id:crypto.randomUUID(),name:name.trim()||'Zone',color,restricted,points:draft}]});setDraft([]);setMode('')}}><Check size={13}/>Finish polygon ({draft.length})</button>
    </div>
    <div className="zone35-actions">
     <button className="secondary-button" onClick={()=>{try{localStorage.setItem('visiontrack.zones.v1',JSON.stringify(config));setMessage('Configuration saved locally')}catch{setMessage('Save failed')}}}><Save size={13}/>Save configuration</button>
     <button className="secondary-button zone35-danger" onClick={()=>{setConfig({regions:[],line:null});setDraft([]);setMode('');setMessage('Configuration cleared; save to persist')}}><RotateCcw size={13}/>Reset</button>
    </div>
   </fieldset>
   <small role="status" className="zone35-msg">{message||(mode==='line'?'Click two points for a finite counting line':mode==='polygon'?'Click 3–20 vertices, then finish polygon':'Up to eight zones · save to keep them after reload')}</small>

   <div className="zone35-list">{config.regions.map(r=>{const s=stats?.regions[r.id];return <article key={r.id} className={'zone35-zone'+((s?.alerts??0)>0?' alerting':'')} style={{'--c':r.color} as React.CSSProperties}>
    <div className="zone35-zone-head"><i/><b>{r.name}</b>{r.restricted&&<span className="zone35-badge"><ShieldAlert size={11}/>Restricted</span>}<div className="zone35-zone-btns"><button disabled={running} aria-label={editing===r.id?'Close editor':'Edit zone'} title={editing===r.id?'Close editor':'Edit zone'} onClick={()=>setEditing(editing===r.id?null:r.id)}>{editing===r.id?<X size={13}/>:<Pencil size={13}/>}</button><button disabled={running} aria-label="Remove zone" title="Remove zone" onClick={()=>setConfig({...config,regions:config.regions.filter(z=>z.id!==r.id)})}><Trash2 size={13}/></button></div></div>
    <div className="zone35-zone-metrics">{([['Inside',s?.inside??0],['Entries',s?.entries??0],['Exits',s?.exits??0]] as const).map(([label,value])=><div key={label}><small>{label}</small><b>{value}</b></div>)}</div>
    <small className="zone35-zone-foot"><Timer size={11}/>Dwell {s?.dwell.toFixed(1)??'0'} s · <Bell size={11}/>Alerts {s?.alerts??0} · {r.points.length} vertices</small>
    {editing===r.id&&!running&&<div className="zone24-editor zone35-editor"><label>Name <input maxLength={40} value={r.name} onChange={e=>setConfig({...config,regions:config.regions.map(z=>z.id===r.id?{...z,name:e.target.value}:z)})}/></label><label>Color <input type="color" value={r.color} onChange={e=>setConfig({...config,regions:config.regions.map(z=>z.id===r.id?{...z,color:e.target.value}:z)})}/></label><label><input type="checkbox" checked={r.restricted} onChange={e=>setConfig({...config,regions:config.regions.map(z=>z.id===r.id?{...z,restricted:e.target.checked}:z)})}/> Restricted</label>{r.points.map((point,i)=><div key={i}><small>Vertex {i+1}</small>{(["x","y"] as const).map(axis=><label key={axis}>{axis.toUpperCase()} <input type="range" min="0" max="1" step=".01" value={point[axis]} onChange={e=>{const value=Number(e.target.value);setConfig({...config,regions:config.regions.map(z=>z.id===r.id?{...z,points:z.points.map((q,j)=>j===i?{...q,[axis]:value}:q)}:z)})}}/></label>)}</div>)}</div>}
   </article>})}{!config.regions.length&&<p className="zone35-empty">No zones yet. Process a frame, stop, then draw a polygon or add a rectangle.</p>}</div>

   <div className={'zone35-line'+(config.line?'':' off')}>
    <div className="zone35-zone-head"><ArrowRightLeft size={14}/><b>Counting line</b><span className="zone35-badge">{config.line?'Active':'Not set'}</span><div className="zone35-zone-btns"><button disabled={running||!config.line} aria-label="Remove line" title="Remove line" onClick={()=>setConfig({...config,line:null})}><Trash2 size={13}/></button></div></div>
    <div className="zone35-zone-metrics two"><div><small>A → B</small><b>{stats?.forward??0}</b></div><div><small>B → A</small><b>{stats?.reverse??0}</b></div></div>
    <small className="zone35-zone-foot">Negative to positive side of the A→B line</small>
   </div>
  </div>

  <div hidden={tab!=='heat'} className="zone35-heat"><h3>Movement density · 20 × 20</h3><div className="zone24-legend"><span>Low</span><i/><span>High</span></div><div className="zone-pro-heat">{Array.from({length:400},(_,i)=><i key={i} title={String(stats?.heat[i]??0)} style={{background:(stats?.heat[i]??0)===0?'#ffffff08':`hsl(${240-240*(stats?.heat[i]??0)/max} 90% 55%)`}}/>)}</div><small className="zone35-msg">Counts sampled object positions, not unique objects.</small></div>

  <div hidden={tab!=='alerts'} className="zone35-alerts"><h3>Restricted-area events</h3><div role="log" className="zone22-alerts">{stats?.alerts.length?stats.alerts.map((a,i)=><p key={i}><ShieldAlert size={13}/>{a}</p>):<p className="zone35-empty">No restricted-area events observed</p>}</div></div>

  <div className="zone35-trend"><div className="zone35-trend-head"><h3>Occupancy history</h3><span>Peak <b>{peak}</b></span></div><svg viewBox="0 0 300 110" role="img" aria-label="Recent summed zone occupancy"><defs><linearGradient id="zone35g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--theme-secondary,#42d8ef)" stopOpacity=".35"/><stop offset="1" stopColor="var(--theme-secondary,#42d8ef)" stopOpacity="0"/></linearGradient></defs><path d="M0 106H300 M0 56H300" stroke="#ffffff" opacity=".08"/>{occupancy.length>1&&<polygon points={'0,106 '+occLine+' 300,106'} fill="url(#zone35g)"/>}{occupancy.length>0&&<polyline fill="none" stroke="var(--theme-secondary,#42d8ef)" strokeWidth="2" points={occLine}/>}{!occupancy.length&&<text x="150" y="60" textAnchor="middle" fontSize="11" fill="#6f7b8f">Starts when monitoring begins</text>}</svg><small>Latest {occupancy.length} samples · overlapping zones may count the same object twice</small></div>
  <small className="zone35-note">Observed transitions only; missing tracks are not exits. Dwell is current observed occupancy time, summed across objects.</small>
 </section>
}
