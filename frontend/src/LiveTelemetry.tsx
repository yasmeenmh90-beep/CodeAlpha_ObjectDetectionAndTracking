import {useEffect,useState} from 'react'
import type {ReactNode} from 'react'
import {Activity,Crosshair,Gauge,Timer,Layers} from 'lucide-react'
import type {VisualResult} from './TrackingViewport'
import {iconFor,classColors,latencyTone} from './classIcons'

type Props={result:VisualResult|null;samples:VisualResult[];fps:number;running:boolean;ready:boolean;frames:number;startedAt:number|null;source:ReactNode;states?:{live:string;ready:string;idle:string};timer?:string;extra?:ReactNode;idleHint?:string;tracking?:boolean;seen?:number}

const clock=(s:number)=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0')

/** Right-hand live telemetry for Live Studio. Every value is derived from processed frames. */
export default function LiveTelemetry({result,samples,fps,running,ready,frames,startedAt,source,states={live:'LIVE',ready:'CAMERA READY',idle:'NO SOURCE'},timer,extra,idleHint='Detected classes appear here while the camera runs.',tracking=false,seen=0}:Props){
 const visibleIds=new Set((result?.objects??[]).flatMap(o=>o.id?[o.id]:[])).size
 const speeds=(result?.objects??[]).flatMap(o=>typeof o.pixel_speed==='number'?[o.pixel_speed]:[])
 const meanSpeed=speeds.length?speeds.reduce((a,b)=>a+b,0)/speeds.length:null
 const [now,setNow]=useState(()=>Date.now())
 useEffect(()=>{if(!running)return;const t=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(t)},[running])
 const elapsed=startedAt?Math.max(0,((running?now:Date.now())-startedAt)/1000):0
 const objects=result?.objects??[]
 const counts=Object.entries(objects.reduce<Record<string,number>>((a,o)=>{a[o.label]=(a[o.label]??0)+1;return a},{})).sort((a,b)=>b[1]-a[1])
 const scores=objects.flatMap(o=>o.confidence===undefined?[]:[o.confidence])
 const meanConf=scores.length?scores.reduce((a,b)=>a+b,0)/scores.length:null
 const lat=samples.map(s=>s.latency_ms)
 const meanLat=lat.length?lat.reduce((a,b)=>a+b,0)/lat.length:null
 const peak=samples.reduce((m,s)=>Math.max(m,s.count),0)
 const seenClasses=new Set(samples.flatMap(s=>(s.objects??[]).map(o=>o.label))).size
 const state=running?'live':ready?'ready':'idle'
 const max=Math.max(1,...lat)
 const line=lat.map((v,i)=>(i/Math.max(1,lat.length-1)*100)+','+(30-v/max*26)).join(' ')

 return <aside className="live32-side" aria-label="Live telemetry">
  <div className="live32-card live32-feed"><div className="live32-card-head"><span className={'live32-state '+state}><i/>{states[state]}</span><span className="live32-timer"><Timer size={12}/>{timer??clock(elapsed)}</span></div>{source}</div>
  {extra}

  {tracking?<div className="live32-stats">
   <div><small><Crosshair size={12}/>Visible tracks</small><b>{visibleIds}</b></div>
   <div><small><Layers size={12}/>Unique IDs</small><b>{seen}</b></div>
   <div><small><Activity size={12}/>Not visible</small><b>{Math.max(0,seen-visibleIds)}</b></div>
   <div><small><Gauge size={12}/>Mean speed</small><b>{meanSpeed===null?'—':Math.round(meanSpeed)}<span className="live32-unit">{meanSpeed===null?'':' px/s'}</span></b></div>
  </div>:<div className="live32-stats">
   <div><small><Crosshair size={12}/>Objects</small><b>{result?.count??0}</b></div>
   <div><small><Gauge size={12}/>FPS</small><b>{fps.toFixed(1)}</b></div>
   <div><small><Timer size={12}/>Latency</small><b className={result?'tone-'+latencyTone(result.latency_ms):''}>{result?Math.round(result.latency_ms)+' ms':'—'}</b></div>
   <div><small><Activity size={12}/>Confidence</small><b>{meanConf===null?'—':Math.round(meanConf*100)+'%'}</b></div>
  </div>}

  <div className="live32-card"><div className="live32-card-head"><b>In frame now</b><small>{counts.length} {counts.length===1?'class':'classes'}</small></div>
   {counts.length?<div className="live32-classes">{counts.slice(0,6).map(([label,n],i)=>{const Icon=iconFor(label),c=classColors[i%classColors.length];return <div key={label} style={{'--c':c} as React.CSSProperties}><span className="live32-ci"><Icon size={15}/></span><span className="live32-cl">{label}<i><em style={{width:n/Math.max(1,objects.length)*100+'%'}}/></i></span><b>{n}</b></div>})}</div>
   :<p className="live32-muted">{running?'No objects above the confidence threshold in this frame.':idleHint}</p>}
  </div>

  <div className="live32-card"><div className="live32-card-head"><b>Session</b><small><Layers size={12}/>last {samples.length} frames</small></div>
   <div className="live32-session">
    <div><small>Frames processed</small><b>{frames.toLocaleString()}</b></div>
    <div><small>Peak objects</small><b>{peak}</b></div>
    <div><small>Classes seen</small><b>{seenClasses}</b></div>
    <div><small>Mean latency</small><b>{meanLat===null?'—':Math.round(meanLat)+' ms'}</b></div>
   </div>
   <svg className="live32-spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-label="Latency trend">{lat.length>1?<><polygon points={'0,32 '+line+' 100,32'} fill="var(--theme-accent,#e2bd77)" opacity=".12"/><polyline points={line} fill="none" stroke="var(--theme-accent,#e2bd77)" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/></>:<line x1="0" x2="100" y1="26" y2="26" stroke="#ffffff1c" strokeDasharray="3 4"/>}</svg>
  </div>
 </aside>
}
