import {useState} from 'react'
import type {Track,Zone} from './zoneAnalytics'
type ObjectInfo=Track & {confidence?:number;trajectory?:number[][];color?:string}
export type VisualResult={objects?:ObjectInfo[];annotated_image:string;count:number;latency_ms:number;width?:number;height?:number;clean_frame?:boolean}
const palette=['#ff526b','#36d8ff','#a8ef57','#ffcc46','#a78bfa','#ff914d','#4af5b8']
export default function TrackingViewport({result,fps,running,zone}:{result:VisualResult|null;fps:number;running:boolean;zone?:Zone}){
 const [boxes,setBoxes]=useState(true),[labels,setLabels]=useState(true),[ids,setIds]=useState(true),[scores,setScores]=useState(true),[trails,setTrails]=useState(true),[hud,setHud]=useState(true),[glow,setGlow]=useState(true)
 const [mode,setMode]=useState('all')
 const w=result?.width??640,h=result?.height??480
 const objects=(result?.objects??[]).filter(o=>mode==='all'||(mode==='people'?o.label==='person':['car','truck','bus','motorcycle','bicycle'].includes(o.label)))
 const counts=objects.reduce<Record<string,number>>((a,o)=>{a[o.label]=(a[o.label]??0)+1;return a},{})
 const font=Math.max(9,w/65)
 return <section className="cinema"><div className="cinema-toolbar"><span className="cinema-title">AI OBJECT DETECTION <small>TRACKING & ANALYSIS</small></span><span className="cinema-status">{running?'● PROCESSING':'○ STANDBY'}</span></div><div className="cinema-frame" style={{aspectRatio:w+'/'+h}}>
 {result?<><img src={result.annotated_image} alt="Latest inference frame"/>{result.clean_frame&&<svg viewBox={`0 0 ${w} ${h}`} className="cinema-overlay" aria-label="Object tracking annotations">
 {objects.map((o,i)=>{const [x,y,x2,y2]=o.bbox;const color=o.color??palette[i%palette.length];const title=[labels?o.label:'',ids&&o.id?'ID '+o.id:'',scores&&o.confidence!==undefined?Math.round(o.confidence*100)+'%':''].filter(Boolean).join(' · ');const ty=Math.max(font+4,y);const points=o.trajectory?.map(p=>p.join(',')).join(' ');return <g key={o.id??i}>
 {trails&&points&&<>{glow&&<polyline points={points} fill="none" stroke={color} strokeWidth={8} opacity=".18" strokeLinejoin="round"/>}<polyline points={points} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"/></>}
 {boxes&&<rect x={x} y={y} width={Math.max(0,x2-x)} height={Math.max(0,y2-y)} fill={color} fillOpacity=".035" stroke={color} strokeWidth="1.3"/>}
 {title&&<><rect x={Math.max(0,Math.min(x,w-title.length*font*.59-8))} y={ty-font-4} width={Math.min(w,title.length*font*.59+8)} height={font+4} fill={color} opacity=".9"/><text x={Math.max(0,Math.min(x,w-title.length*font*.59-8))+3} y={ty-3} fontSize={font} fontWeight="600" fill="#071018">{title}</text></>}
 </g>})}{zone&&<><rect x={zone.left*w} y={zone.top*h} width={(zone.right-zone.left)*w} height={(zone.bottom-zone.top)*h} fill="#d4af67" fillOpacity=".07" stroke="#d4af67" strokeDasharray="5 4"/><line x1="0" x2={w} y1={zone.line*h} y2={zone.line*h} stroke="#fff" strokeDasharray="5 4"/></>}</svg>}</>:<div className="cinema-empty">Awaiting inference · select a source and start detection</div>}
 {hud&&result&&<div className="cinema-hud"><small>LIVE FRAME ANALYTICS</small><div className="cinema-numbers"><b>{objects.length}<small>OBJECTS</small></b><b>{fps.toFixed(1)}<small>FPS</small></b><b>{Math.round(result.latency_ms)}<small>MS</small></b></div>{Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([label,n])=><div className="cinema-bar" key={label}><span>{label}</span><i style={{width:100*n/Math.max(1,objects.length)+'%'}}/><b>{n}</b></div>)}</div>}
 </div><div className="cinema-options"><label>Display mode <select value={mode} onChange={e=>setMode(e.target.value)}><option value="all">All objects</option><option value="traffic">Traffic</option><option value="people">Pedestrians</option></select></label>{([{name:'Boxes',value:boxes,set:setBoxes},{name:'Labels',value:labels,set:setLabels},{name:'IDs',value:ids,set:setIds},{name:'Confidence',value:scores,set:setScores},{name:'Trails',value:trails,set:setTrails},{name:'Glow',value:glow,set:setGlow},{name:'Analytics',value:hud,set:setHud}]).map(c=><label key={c.name}><input type="checkbox" checked={c.value} onChange={e=>c.set(e.target.checked)}/>{c.name}</label>)}</div></section>
}
