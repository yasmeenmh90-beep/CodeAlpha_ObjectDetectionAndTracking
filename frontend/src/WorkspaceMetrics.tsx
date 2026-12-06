import type {VisualResult} from './TrackingViewport'
export default function WorkspaceMetrics({tracking,samples,seen,hideKpis=false}:{tracking:boolean;samples:VisualResult[];seen:number;hideKpis?:boolean}){
 const latest=samples.at(-1), objects=latest?.objects??[]
 const counts:Record<string,number>={}
 for(const o of objects)counts[o.label]=(counts[o.label]??0)+1
 const scores=objects.flatMap(o=>o.confidence===undefined?[]:[o.confidence])
 const speeds=objects.flatMap(o=>typeof o.pixel_speed==='number'?[o.pixel_speed]:[])
 const mean=(a:number[])=>a.length?a.reduce((s,n)=>s+n,0)/a.length:null
 const avg=mean(tracking?speeds:scores)
 const active=new Set(objects.flatMap(o=>o.id?[o.id]:[])).size
 const values=tracking?[['Visible tracks',active],['Unique IDs observed',seen],['Not currently visible',Math.max(0,seen-active)],['Mean image speed',avg===null?'—':avg.toFixed(1)+' px/s']]:[['Objects in frame',objects.length],['Object classes',Object.keys(counts).length],['Mean confidence',avg===null?'—':(avg*100).toFixed(1)+'%'],['Inference latency',latest?latest.latency_ms.toFixed(1)+' ms':'—']]
 const trend=samples.map(s=>tracking?s.count:s.latency_ms)
 const max=Math.max(1,...trend)
 const bins=Array.from({length:5},(_,i)=>scores.filter(s=>Math.min(4,Math.floor(s*5))===i).length)
 const bars=tracking?Object.entries(counts):bins.map((n,i)=>[i*20+'–'+(i+1)*20+'%',n] as [string,number])
 return <section className="workspace21-metrics">{!hideKpis&&<div className="workspace21-kpis">{values.map(([label,value])=><div key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>}<div className="workspace21-charts"><article><h3>{tracking?'Visible tracks by class':'Confidence distribution'}</h3>{bars.map(([label,n])=><div className="workspace21-bar" key={label}><span>{label}</span><i style={{width:(100*n/Math.max(1,objects.length))+'%'}}/><b>{n}</b></div>)}{!latest&&<small>Awaiting processed frames</small>}</article><article><h3>{tracking?'Visible tracks over time':'Inference latency over time'}</h3><svg viewBox="0 0 300 80" role="img" aria-label="Latest sampled frame trend"><path d="M0 79H300 M0 40H300" stroke="currentColor" opacity=".15"/>{trend.length>0&&<polyline points={trend.map((n,i)=>(i*300/Math.max(1,trend.length-1))+','+(78-76*n/max)).join(' ')} fill="none" stroke="currentColor" strokeWidth="2"/>}</svg><small>Latest {samples.length} samples · {tracking?'track count':'milliseconds'}</small></article></div>{tracking&&<small>Unique IDs are session observations, not unique real-world people. Not visible does not establish a lost track.</small>}</section>
}
