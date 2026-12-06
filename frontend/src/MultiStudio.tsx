import './multi29.css'
import './multi28.css'
import './multi27.css'
import './multi38.css'
import {useEffect,useState,useRef} from 'react'
import {Bell,BellRing,Camera,Columns2,Expand,FileVideo,Grid2x2,Info,LayoutGrid,ListFilter,Maximize,RefreshCw,ShieldAlert,Square,Trash2,TriangleAlert,Video} from 'lucide-react'
import VideoStudio from './VideoStudio'
import {evaluate} from './alertRules'
import type {Rule,Sample} from './alertRules'
import {loadConfig} from './zonePro'
type Alert={source:number;time:string;severity:Rule['severity'];message:string}
const SEV={info:{color:'#42d8ef',icon:Info},warning:{color:'#fbbf24',icon:TriangleAlert},critical:{color:'#ff526b',icon:ShieldAlert}} as const
function readAlerts():Alert[]{try{const a=JSON.parse(localStorage.getItem('visiontrack.alerts')??'[]');return Array.isArray(a)?a.filter((v:unknown):v is Alert=>{if(!v||typeof v!=='object')return false;const x=v as Alert;return Number.isInteger(x.source)&&x.source>=1&&x.source<=4&&typeof x.time==='string'&&Number.isFinite(Date.parse(x.time))&&['info','warning','critical'].includes(x.severity)&&typeof x.message==='string'}).slice(0,200):[]}catch{return []}}
const ago=(iso:string)=>{const s=Math.max(0,(Date.now()-Date.parse(iso))/1000);return s<60?Math.round(s)+'s ago':s<3600?Math.round(s/60)+'m ago':s<86400?Math.round(s/3600)+'h ago':new Date(iso).toLocaleDateString()}

function Source({id,notify,alertCount}:{id:number;notify:(a:Alert)=>void;alertCount:number}){const [camera,setCamera]=useState(false),[devices,setDevices]=useState<MediaDeviceInfo[]>([]),[device,setDevice]=useState(''),[error,setError]=useState(''),[rule,setRule]=useState<Rule>({threshold:5,label:'',severity:'warning',region:null}),[stats,setStats]=useState({frames:0,total:0,latency:0,count:0,at:0}),[regions]=useState(()=>loadConfig().regions.filter(r=>r.restricted));const current=useRef(rule);current.current=rule;const previous=useRef<string[]>([]);const [cooldown,setCooldown]=useState(10);const lastAlert=useRef(-Infinity)
 const [,tick]=useState(0);useEffect(()=>{const t=setInterval(()=>tick(n=>n+1),1000);return()=>clearInterval(t)},[])
 function sample(s:Sample){const a=evaluate(current.current,s);setStats(p=>({frames:p.frames+1,total:p.total+s.count,latency:p.latency+s.latency_ms,count:s.count,at:Date.now()}));const now=performance.now();const fresh=a.conditions.filter(message=>!previous.current.includes(message));if(fresh.length&&now-lastAlert.current>=cooldown*1000){lastAlert.current=now;notify({source:id,time:new Date().toISOString(),severity:current.current.severity,message:fresh.join(" · ")})}previous.current=a.conditions}
 const live=stats.at>0&&Date.now()-stats.at<3000
 const ruleText=`${rule.label||'any class'} ≥ ${rule.threshold}${rule.region?' · '+rule.region.name:''}`
 return <section className={'panel multi-source mc38-tile'+(live?' live':'')}>
  <header className="mc38-tile-head">
   <span className="mc38-ch">CH {String(id).padStart(2,"0")}</span>
   <div className="mc38-title"><b>Source {id}</b><small><i className={live?'on':stats.frames?'idle':''}/>{live?'Live · receiving samples':stats.frames?'Idle · '+stats.frames+' frames processed':'Awaiting samples'}</small></div>
   <div className="mc38-seg" role="group" aria-label={'Source '+id+' input'}><button aria-pressed={!camera} onClick={()=>setCamera(false)}><FileVideo size={12}/>File</button><button aria-pressed={camera} onClick={()=>setCamera(true)}><Camera size={12}/>Camera</button></div>
   <button className="mc38-icon" aria-label="Expand channel" title="Expand channel" onClick={async e=>{const channel=e.currentTarget.closest(".multi-source");try{if(document.fullscreenElement)await document.exitFullscreen();else await channel?.requestFullscreen()}catch{setError("Fullscreen unavailable")}}}><Expand size={14}/></button>
  </header>
  {camera&&<div className="mc38-devices"><button className="secondary-button" onClick={async()=>{try{setDevices((await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput'))}catch{setError('Camera enumeration unavailable')}}}><RefreshCw size={12}/>List cameras</button><select aria-label="Camera device" value={device} onChange={e=>setDevice(e.target.value)}><option value="">Default camera</option>{devices.filter(d=>d.deviceId).map((d,i)=><option key={d.deviceId} value={d.deviceId}>{d.label||'Camera '+(i+1)}</option>)}</select></div>}
  {error&&<p role="alert" className="detect-error">{error}</p>}
  <VideoStudio compact key={String(camera)+device} camera={camera} deviceId={device} tracking sourceName={'Source '+id} onSample={sample}/>
  <div className="mc38-stats">{([["Frames",stats.frames.toLocaleString()],["Objects now",stats.count],["Observations",stats.total.toLocaleString()],["Mean latency",stats.frames?(stats.latency/stats.frames).toFixed(0)+" ms":"—"],["Alerts",alertCount]] as const).map(([label,value])=><div key={label} className={label==='Alerts'&&Number(value)>0?'warn':''}><small>{label}</small><b>{value}</b></div>)}</div>
  <details className="mc38-details mc38-rules"><summary><BellRing size={13}/>Alert rule<span className="mc38-rule-chip" style={{color:SEV[rule.severity].color}}>{rule.severity} · {ruleText}</span></summary>
   <fieldset className="mc38-rule-form"><legend>Alert rule</legend>
    <label>Count threshold<input type="number" min="1" max="300" value={rule.threshold} onChange={e=>setRule({...rule,threshold:Math.max(1,Math.min(300,Number(e.target.value)||1))})}/></label>
    <label>Class<input placeholder="All classes" value={rule.label} onChange={e=>setRule({...rule,label:e.target.value})}/></label>
    <label>Severity<div className="mc38-seg sev" role="group" aria-label="Severity">{(['info','warning','critical'] as const).map(s=><button type="button" key={s} aria-pressed={rule.severity===s} style={{'--c':SEV[s].color} as React.CSSProperties} onClick={()=>setRule({...rule,severity:s})}>{s}</button>)}</div></label>
    <label>Restricted polygon<select value={rule.region?.id??''} onChange={e=>setRule({...rule,region:regions.find(r=>r.id===e.target.value)??null})}><option value="">Disabled</option>{regions.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
    <label>Cooldown (seconds)<input type="number" min="0" max="300" value={cooldown} onChange={e=>setCooldown(Math.max(0,Math.min(300,Number(e.target.value)||0)))}/></label>
    <small>New conditions during the cooldown are suppressed, not queued. Restricted polygons come from Zone Intelligence (saved, restricted zones).</small>
   </fieldset>
  </details>
 </section>}

export default function MultiStudio(){const [layout,setLayout]=useState(1),[alerts,setAlerts]=useState(readAlerts),[filter,setFilter]=useState('all'),[confirmClear,setConfirmClear]=useState(false)
 function notify(a:Alert){setAlerts(old=>{const next=[a,...old].slice(0,200);try{localStorage.setItem('visiontrack.alerts',JSON.stringify(next))}catch{}return next})}
 useEffect(()=>{if(!confirmClear)return;const t=setTimeout(()=>setConfirmClear(false),4000);return()=>clearTimeout(t)},[confirmClear])
 const count=(s:string)=>alerts.filter(a=>a.severity===s).length
 const shown=alerts.filter(a=>filter==='all'||a.severity===filter)
 return <div className="multi27 multi28 multi29 mc38">
  <section className="panel mc38-hero">
   <div className="mc38-hero-copy"><small className="section-kicker">VISIONTRACK / MULTI-SOURCE SURVEILLANCE</small><h2>Live surveillance wall</h2><p>Independent tracking session per channel · shared inference engine · removing channels from the layout closes their sources</p></div>
   <div className="mc38-hero-kpis">
    <div><small><LayoutGrid size={12}/>Channels</small><b>{layout}</b></div>
    {(['info','warning','critical'] as const).map(s=>{const Icon=SEV[s].icon;return <div key={s} style={{'--c':SEV[s].color} as React.CSSProperties} className="sev"><small><Icon size={12}/>{s}</small><b>{count(s)}</b></div>})}
   </div>
   <div className="mc38-hero-actions">
    <div className="mc38-seg big" role="group" aria-label="Wall layout">{([[1,'Single',Square],[2,'Dual',Columns2],[4,'Quad',Grid2x2]] as const).map(([n,label,Icon])=><button key={n} aria-pressed={layout===n} onClick={()=>setLayout(n)}><Icon size={14}/>{label}</button>)}</div>
    <button className="secondary-button" onClick={async e=>{const wall=e.currentTarget.closest(".multi28");try{if(document.fullscreenElement)await document.exitFullscreen();else await wall?.requestFullscreen()}catch{/* fullscreen unavailable */}}}><Maximize size={14}/>Fullscreen wall</button>
   </div>
  </section>

  <div className="mc38-body">
   <div className={'multi-grid multi-'+layout+' mc38-grid'}>{Array.from({length:layout},(_,i)=><Source key={i} id={i+1} notify={notify} alertCount={alerts.filter(a=>a.source===i+1).length}/>)}</div>

   <aside className="panel mc38-feed" aria-label="Notification center">
    <header><span className="mc38-feed-icon"><Bell size={16}/></span><div><small>NOTIFICATION CENTER</small><b>{alerts.length} events</b></div></header>
    <div className="mc38-filter" role="group" aria-label="Filter alerts"><ListFilter size={13}/>{['all','info','warning','critical'].map(s=><button key={s} aria-pressed={filter===s} onClick={()=>setFilter(s)}>{s}<em>{s==='all'?alerts.length:count(s)}</em></button>)}</div>
    <div role="log" className="mc38-log">
     {!shown.length&&<div className="mc38-log-empty"><Video size={22}/><b>No matching alerts</b><small>Alerts appear when a channel's rule is met, for example more than 5 people in frame.</small></div>}
     {shown.map((a,i)=>{const S=SEV[a.severity],Icon=S.icon;return <article key={i} style={{'--c':S.color} as React.CSSProperties}><span className="mc38-log-icon"><Icon size={13}/></span><div><header><b>{a.severity}</b><span>CH {String(a.source).padStart(2,'0')}</span><small title={new Date(a.time).toLocaleString()}>{ago(a.time)}</small></header><p>{a.message}</p></div></article>})}
    </div>
    <button className={'secondary-button mc38-clear'+(confirmClear?' armed':'')} disabled={!alerts.length} onClick={()=>{if(!confirmClear){setConfirmClear(true);return}setConfirmClear(false);setAlerts([]);try{localStorage.removeItem('visiontrack.alerts')}catch{}}}><Trash2 size={13}/>{confirmClear?'Click again to clear history':'Clear history'}</button>
   </aside>
  </div>
 </div>}
