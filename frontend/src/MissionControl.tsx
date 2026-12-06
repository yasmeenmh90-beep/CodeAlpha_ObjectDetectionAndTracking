import {useEffect,useState} from 'react'
import type {LucideIcon} from 'lucide-react'
import {Activity,ScanEye,Radar,Cpu,Database,Clock,Camera,Video,CircleDot,ChevronRight,RefreshCw,ShieldCheck,User,Car,Bus,Truck,Bike,TrafficCone,Dog,Cat,Bird,Smartphone,Laptop,Package,Boxes,Gauge,Crosshair,Zap,Layers} from 'lucide-react'
import {readPreferences} from './preferences'
import {distribution,eventSeries,latencyStats,frameDensity,topLabels} from './missionMetrics'
import type {MissionEvent} from './missionMetrics'
type Summary={frames:number;observations:number;average_latency_ms:number;labels:Record<string,number>;recent:MissionEvent[]}
type Dashboard={total_detections:number;processed_frames:number;sessions:number;engine_status:string}
type Hardware={cpu_percent:number;memory_percent:number;memory_total_gb:number;platform:string;architecture:string;acceleration:string}

const colors=['#e2bd77','#42d8ef','#b39aff','#63d9a6','#fa8d9e','#f5a76c']
const ICONS:Record<string,LucideIcon>={person:User,car:Car,bus:Bus,truck:Truck,bicycle:Bike,motorcycle:Bike,'traffic light':TrafficCone,'stop sign':TrafficCone,dog:Dog,cat:Cat,bird:Bird,horse:Dog,'cell phone':Smartphone,laptop:Laptop,tv:Laptop,backpack:Package,handbag:Package,suitcase:Package}
const iconFor=(label:string)=>ICONS[label]??Boxes
const latencyTone=(ms:number)=>ms<60?'fast':ms<150?'ok':'slow'
// Fixed layout slots for the hero viewfinder: [x, y, w, h] at 100% share.
const SLOTS=[[54,58,118,176],[214,104,150,96],[396,80,96,138]]

function Spark({values,color}:{values:number[];color:string}){
 if(values.length<2)return <svg className="ov31-spark" viewBox="0 0 100 28" aria-hidden="true"><line x1="0" x2="100" y1="20" y2="20" stroke="#ffffff1a" strokeDasharray="3 4"/></svg>
 const max=Math.max(...values,1),min=Math.min(...values,0)
 const pts=values.map((v,i)=>[i/(values.length-1)*100,26-(v-min)/(max-min||1)*22])
 const line=pts.map(p=>p.join(',')).join(' ')
 return <svg className="ov31-spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true"><polygon points={'0,28 '+line+' 100,28'} fill={color} opacity=".14"/><polyline points={line} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke"/></svg>
}
function Ring({value,label,color}:{value:number|undefined;label:string;color:string}){
 const v=Math.min(100,Math.max(0,value??0)),c=2*Math.PI*30
 return <div className="ov31-ring"><svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="30" stroke="#ffffff12" strokeWidth="7" fill="none"/><circle cx="36" cy="36" r="30" stroke={color} strokeWidth="7" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c*(1-v/100)} transform="rotate(-90 36 36)"/></svg><div><b>{value===undefined?'—':v.toFixed(0)+'%'}</b><small>{label}</small></div></div>
}

export default function MissionControl({dashboard,hardware,online,navigate}:{dashboard:Dashboard|null;hardware:Hardware|null;online:boolean;navigate:(page:string)=>void}){
 const [refreshMs]=useState(()=>readPreferences().refreshSeconds*1000)
 const [data,setData]=useState<Summary|null>(null),[error,setError]=useState(''),[updated,setUpdated]=useState<string|null>(null),[revision,setRevision]=useState(0)
 const [mode,setMode]=useState('all'),[limit,setLimit]=useState(30),[metric,setMetric]=useState<'count'|'latency_ms'>('count'),[focus,setFocus]=useState<number|null>(null)
 useEffect(()=>{let active=true;let timer:ReturnType<typeof setTimeout>;const controller=new AbortController();async function refresh(){try{const r=await fetch('/api/analytics',{signal:controller.signal});if(!r.ok)throw Error('Analytics unavailable');const d:Summary=await r.json();if(active){setData(d);setUpdated(new Date().toLocaleTimeString());setError('')}}catch{if(active)setError('Analytics unavailable — last successful snapshot retained')}finally{if(active)timer=setTimeout(refresh,refreshMs)}}void refresh();return()=>{active=false;controller.abort();clearTimeout(timer)}},[revision,refreshMs])

 const recent=data?.recent??[]
 const points=eventSeries(recent,mode,limit,metric),max=Math.max(1,...points.map(p=>p.value)),dist=distribution(data?.labels??{})
 const selected=points.find(p=>p.id===focus)
 const xy=points.map((p,i)=>({...p,x:42+i*536/Math.max(1,points.length-1),y:160-p.value/max*135}))
 const lineColor=metric==='count'?'#42d8ef':'#e2bd77'
 const top=dist.slice(0,5),rest=dist.slice(5).reduce((n,d)=>n+d.percent,0)
 const slices=[...top.map((d,i)=>({...d,color:colors[i]})),...(rest>0?[{label:'Other',percent:rest,count:dist.slice(5).reduce((n,d)=>n+d.count,0),color:colors[5]}]:[])]
 let offset=0;const gradient=slices.map(s=>{const start=offset;offset+=s.percent;return s.color+' '+start+'% '+offset+'%'}).join(',')
 const lat=latencyStats(recent),density=frameDensity(recent),latest=recent[recent.length-1]
 const ready=dashboard?.engine_status==='ready'
 const kpis=[
  {label:'Runtime detections',value:dashboard?.total_detections?.toLocaleString(),sub:'Since backend start',icon:ScanEye,tone:'#e2bd77'},
  {label:'Stored observations',value:data?.observations?.toLocaleString(),sub:(data?.frames??0).toLocaleString()+' frames retained',icon:Database,tone:'#42d8ef'},
  {label:'Object classes',value:data?String(dist.length):undefined,sub:dist[0]?'Most frequent: '+dist[0].label:'No classes yet',icon:Layers,tone:'#b39aff'},
  {label:'Objects per frame',value:density?String(density.mean):undefined,sub:density?'Peak '+density.peak+' in recent events':'Recent events',icon:Crosshair,tone:'#63d9a6',spark:recent.map(e=>e.count)},
  {label:'Inference latency',value:lat?lat.mean+' ms':undefined,sub:lat?'p95 '+lat.p95+' ms · recent mean':'Recent events',icon:Zap,tone:'#fa8d9e',spark:recent.map(e=>e.latency_ms)},
 ]

 return <div className="mission ov31">
  {/* Hero: detection viewfinder */}
  <section className="panel ov31-hero">
   <div className="ov31-hero-copy">
    <small className="section-kicker">VISIONTRACK / OBJECT DETECTION COMMAND</small>
    <h2>See every object.<br/><span>Track every frame.</span></h2>
    <p>YOLO detection, multi-object tracking and zone analytics running on your own machine. Everything below comes from the live backend and stored inference history.</p>
    <div className="ov31-cta"><button className="detect-button" onClick={()=>navigate('Live Studio')}><Camera size={15}/>Launch live studio</button><button className="secondary-button" onClick={()=>navigate('Video Intelligence')}><Video size={14}/>Analyze a video</button><button className="secondary-button" onClick={()=>navigate('Tracking Lab')}><Radar size={14}/>Tracking lab</button></div>
    <div className="ov31-status"><span className={online?'ok':'bad'}><i/>{online?'API connected':'API offline'}</span><span className={ready?'ok':dashboard?'warn':''}><ShieldCheck size={13}/>{ready?'Model loaded':dashboard?'Model not loaded':'Model unknown'}</span><span className={error?'warn':data?'ok':''}><Database size={13}/>{error?'Analytics degraded':data?'Analytics connected':'Analytics pending'}</span></div>
   </div>
   <figure className="ov31-viewfinder">
    <svg viewBox="0 0 540 300" role="img" aria-label={'Class share: '+dist.slice(0,3).map(d=>d.label+' '+d.percent.toFixed(0)+'%').join(', ')}>
     <defs><pattern id="ov31grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="#ffffff0b"/></pattern><linearGradient id="ov31scan" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--theme-secondary,#42d8ef)" stopOpacity="0"/><stop offset="1" stopColor="var(--theme-secondary,#42d8ef)" stopOpacity=".28"/></linearGradient></defs>
     <rect width="540" height="300" fill="#05080e"/><rect width="540" height="300" fill="url(#ov31grid)"/>
     <path d="M0 250 L540 222 L540 300 L0 300Z" fill="#0c1320"/><path d="M0 268 L540 244" stroke="#ffffff14" strokeDasharray="14 10"/>
     {(dist.length?dist.slice(0,3):[]).map((d,i)=>{const [x,y,w,h]=SLOTS[i],k=.72+Math.min(1,d.percent/60)*.28,W=w*k,H=h*k,X=x+(w-W)/2,Y=y+(h-H),c=colors[i],Icon=iconFor(d.label),t=d.label+' '+d.percent.toFixed(1)+'%';return <g key={d.label} className="ov31-box" style={{animationDelay:i*.25+'s'}}>
      <rect x={X} y={Y} width={W} height={H} fill={c} fillOpacity=".07" stroke={c} strokeWidth="1.6"/>
      {[[X,Y,1,1],[X+W,Y,-1,1],[X,Y+H,1,-1],[X+W,Y+H,-1,-1]].map(([a,b,sx,sy],j)=><path key={j} d={`M${a} ${b+12*sy}V${b}H${a+12*sx}`} stroke={c} strokeWidth="3" fill="none"/>)}
      <rect x={X} y={Y-17} width={t.length*6.4+12} height="17" fill={c}/><text x={X+6} y={Y-5} fontSize="11" fontWeight="700" fill="#071018">{t}</text>
      <foreignObject x={X+W/2-14} y={Y+H/2-14} width="28" height="28"><Icon size={28} color={c} strokeWidth={1.4} style={{opacity:.55}}/></foreignObject>
     </g>})}
     {!dist.length&&<text x="270" y="150" textAnchor="middle" fontSize="13" fill="#6b778c">Run detection to populate the class view</text>}
     <rect className="ov31-scanline" x="0" y="-60" width="540" height="60" fill="url(#ov31scan)"/>
     <g fontSize="10" fontFamily="ui-monospace,monospace" fill="#a9b6c9"><circle cx="20" cy="20" r="4" fill={online?'#ff526b':'#555'} className={online?'ov31-rec':''}/><text x="30" y="24">{online?'ENGINE ONLINE':'ENGINE OFFLINE'}</text><text x="520" y="24" textAnchor="end">{ready?'YOLO · READY':'YOLO · STANDBY'}</text><text x="20" y="288">{(data?.observations??0).toLocaleString()} OBS · {dist.length} CLASSES</text><text x="520" y="288" textAnchor="end">{lat?'μ '+lat.mean+' ms':'— ms'}</text></g>
     {[[8,8,1,1],[532,8,-1,1],[8,292,1,-1],[532,292,-1,-1]].map(([a,b,sx,sy],j)=><path key={j} d={`M${a} ${b+22*sy}V${b}H${a+22*sx}`} stroke="var(--theme-accent,#e2bd77)" strokeWidth="2" fill="none"/>)}
    </svg>
    <figcaption>Top classes by share of stored observations · illustrative layout, not a live frame</figcaption>
   </figure>
  </section>

  {/* KPI strip */}
  <div className="ov31-kpis">{kpis.map(({label,value,sub,icon:Icon,tone,spark})=><article className="card ov31-kpi" key={label} style={{'--tone':tone} as React.CSSProperties}><div className="ov31-kpi-head"><span><Icon size={16}/></span>{label}</div><strong>{value??'—'}</strong><small>{sub}</small>{spark&&<Spark values={spark} color={tone}/>}</article>)}</div>
  <div className="mission-refresh"><span>{error||(updated?'Analytics updated '+updated:'Waiting for analytics')} · {refreshMs/1000}s refresh</span><button className="secondary-button" onClick={()=>setRevision(n=>n+1)}><RefreshCw size={13}/>Refresh analytics</button></div>

  <div className="ov31-grid">
   {/* Activity chart */}
   <section className="panel mission-chart ov31-span2"><div className="panel-head"><div><small>RECENT INFERENCE EVENTS</small><h2>Detection activity</h2></div><Activity size={20}/></div>
    <div className="mission-filters"><label>Metric<select value={metric} onChange={e=>{setMetric(e.target.value==='count'?'count':'latency_ms');setFocus(null)}}><option value="count">Objects</option><option value="latency_ms">Latency (ms)</option></select></label><label>Mode<select value={mode} onChange={e=>{setMode(e.target.value);setFocus(null)}}><option value="all">All</option><option value="detection">Detection</option><option value="tracking">Tracking</option></select></label><label>Events<select value={limit} onChange={e=>{setLimit(Number(e.target.value));setFocus(null)}}><option value={10}>10</option><option value={20}>20</option><option value={30}>30</option></select></label></div>
    {xy.length?<><svg viewBox="0 0 600 190" role="img" aria-label="Recent inference event chart"><defs><linearGradient id="ov31area" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={lineColor} stopOpacity=".35"/><stop offset="1" stopColor={lineColor} stopOpacity="0"/></linearGradient></defs>
     {[0,.25,.5,.75,1].map(n=><g key={n}><line x1="42" x2="578" y1={160-n*135} y2={160-n*135} stroke="#2a3446" strokeDasharray="3 4"/><text x="36" y={164-n*135} textAnchor="end" fill="#8a97ac" fontSize="10">{Math.round(max*n*10)/10}</text></g>)}
     {xy.length>1&&<polygon points={`${xy[0].x},160 `+xy.map(p=>p.x+','+p.y).join(' ')+` ${xy[xy.length-1].x},160`} fill="url(#ov31area)"/>}
     <polyline points={xy.map(p=>p.x+','+p.y).join(' ')} stroke={lineColor} strokeWidth="2.4" fill="none" strokeLinejoin="round"/>
     {selected&&(()=>{const p=xy.find(q=>q.id===selected.id)!;return <line x1={p.x} x2={p.x} y1="25" y2="160" stroke="#e2bd77" strokeDasharray="3 3" opacity=".6"/>})()}
     {xy.map(p=><g key={p.id}><circle cx={p.x} cy={p.y} r={focus===p.id?6:3} fill={focus===p.id?'#e2bd77':lineColor} stroke="#0b0f17" strokeWidth="1.5"/><circle cx={p.x} cy={p.y} r="10" fill="transparent" onMouseEnter={()=>setFocus(p.id)} onClick={()=>setFocus(p.id)}><title>{new Date(p.time).toLocaleTimeString()} · {p.value}</title></circle></g>)}
     <text x="42" y="181" fill="#8a97ac" fontSize="10">Oldest</text><text x="578" y="181" textAnchor="end" fill="#8a97ac" fontSize="10">Newest</text></svg>
     <div className="mission-point"><label>Inspect event <select value={focus??''} onChange={e=>setFocus(e.target.value?Number(e.target.value):null)}><option value="">Select event</option>{points.map(p=><option key={p.id} value={p.id}>#{p.id} · {new Date(p.time).toLocaleTimeString()}</option>)}</select></label><span>{selected?selected.value+(metric==='count'?' objects':' ms'):'Hover or select a point'}</span></div></>:<div className="mission-empty">No matching recorded events. Run inference to populate this chart.</div>}
    <small className="mission-note">Event sequence, not a uniform time axis · latest 30 stored events maximum.</small></section>

   {/* Latest frame */}
   <section className="panel ov31-latest"><div className="panel-head"><div><small>MOST RECENT INFERENCE</small><h2>Latest frame</h2></div><Crosshair size={20}/></div>
    {latest?<>
     <div className="ov31-latest-main"><strong>{latest.count}</strong><span>objects<small>{latest.mode==='tracking'?'Tracking frame':'Detection frame'} · {new Date(latest.timestamp).toLocaleTimeString()}</small></span><em className={'ov31-lat '+latencyTone(latest.latency_ms)}>{latest.latency_ms} ms</em></div>
     {(()=>{const labs=topLabels(latest.labels,6),total=labs.reduce((n,[,c])=>n+c,0)||1;return <>
      <div className="ov31-stack">{labs.map(([l,c],i)=><span key={l} style={{width:c/total*100+'%',background:colors[i%colors.length]}} title={l+' '+c}/>)}</div>
      <div className="ov31-chips">{labs.map(([l,c],i)=>{const Icon=iconFor(l);return <span key={l} style={{'--c':colors[i%colors.length]} as React.CSSProperties}><Icon size={13}/>{l}<b>×{c}</b></span>})}{!labs.length&&<small className="mission-note">No labels recorded for this frame.</small>}</div></>})()}
     {lat&&<div className="ov31-latmeter"><div><small>Recent mean</small><b>{lat.mean} ms</b></div><div><small>p95</small><b>{lat.p95} ms</b></div><div><small>Busiest frame</small><b>{density?.peak??'—'} obj</b></div></div>}
    </>:<div className="mission-empty">No inference recorded yet. Start a studio to capture the first frame.</div>}
   </section>

   {/* Class breakdown */}
   <section className="panel ov31-span2 ov31-classes"><div className="panel-head"><div><small>RETAINED HISTORY</small><h2>Detected classes</h2></div><CircleDot size={20}/></div>
    {slices.length?<div className="ov31-classes-body">
     <div className="mission-donut" style={{background:'conic-gradient('+gradient+')'}}><div><strong>{data?.observations.toLocaleString()}</strong><small>observations</small></div></div>
     <div className="ov31-tiles">{slices.map(s=>{const Icon=s.label==='Other'?Boxes:iconFor(s.label);return <div key={s.label} className="ov31-tile" style={{'--c':s.color} as React.CSSProperties}><span className="ov31-tile-icon"><Icon size={18}/></span><div><b>{s.label}</b><small>{s.count.toLocaleString()} · {s.percent.toFixed(1)}%</small><i><em style={{width:Math.max(2,s.percent)+'%'}}/></i></div></div>})}</div>
    </div>:<div className="mission-empty">No object observations yet.</div>}
    <small className="mission-note">Counts are observations, not unique objects.</small></section>

   {/* Detection feed */}
   <section className="panel ov31-feed"><div className="panel-head"><div><small>RECENT RECORDED ACTIVITY</small><h2>Detection feed</h2></div><Clock size={20}/></div>
    <div className="ov31-feed-list">{[...recent].reverse().slice(0,6).map(e=><div key={e.id} className="ov31-feed-row"><span className={'ov31-mode '+(e.mode==='tracking'?'trk':'det')}>{e.mode==='tracking'?<Radar size={13}/>:<ScanEye size={13}/>}</span><div><b>{e.count} objects<small>{new Date(e.timestamp).toLocaleTimeString()}</small></b><div className="ov31-mini-chips">{topLabels(e.labels,3).map(([l,c])=><span key={l}>{l} {c}</span>)}</div></div><em className={'ov31-lat '+latencyTone(e.latency_ms)}>{e.latency_ms} ms</em></div>)}{!recent.length&&<p className="mission-empty">No inference activity recorded.</p>}</div>
    <button className="secondary-button" onClick={()=>navigate('Detection History')}>Open history <ChevronRight size={14}/></button></section>

   {/* System */}
   <section className="panel ov31-system"><div className="panel-head"><div><small>LOCAL TELEMETRY</small><h2>Inference host</h2></div><Cpu size={20}/></div>
    <div className="ov31-rings"><Ring value={hardware?.cpu_percent} label="CPU" color="#42d8ef"/><Ring value={hardware?.memory_percent} label="Memory" color="#e2bd77"/></div>
    {[['Processed frames',dashboard?.processed_frames?.toLocaleString()],['Host',hardware?hardware.platform+' · '+hardware.architecture:undefined],['Memory',hardware?hardware.memory_total_gb+' GB':undefined],['Accelerator',hardware?.acceleration]].map(([k,v])=><div className="mission-legend" key={k}><span>{k}</span><b>{v??'Unavailable'}</b></div>)}
    <button className="secondary-button" onClick={()=>navigate('System Monitor')}><Gauge size={14}/>System monitor <ChevronRight size={14}/></button></section>

   {/* Workspaces */}
   <section className="panel ov31-span2 ov31-launch"><div className="panel-head"><div><small>PIPELINES</small><h2>Detection workspaces</h2></div><ScanEye size={20}/></div>
    <div className="ov31-launch-grid">{[{name:'Live Studio',icon:Camera,desc:'Webcam detection, frame by frame'},{name:'Video Intelligence',icon:Video,desc:'Sampled-frame detection on local video'},{name:'Tracking Lab',icon:Radar,desc:'Persistent IDs with ByteTrack / Deep SORT'},{name:'Zone Intelligence',icon:CircleDot,desc:'Polygons, line crossing and occupancy'},{name:'Multi-Camera',icon:Layers,desc:'Several sources with alert rules'},{name:'Model Playground',icon:Zap,desc:'Benchmark models, devices and sizes'}].map(({name,icon:Icon,desc})=><button key={name} onClick={()=>navigate(name)}><span className="ov31-launch-icon"><Icon size={18}/></span><span><b>{name}</b><small>{desc}</small></span><ChevronRight size={14}/></button>)}</div></section>
  </div>
 </div>
}
