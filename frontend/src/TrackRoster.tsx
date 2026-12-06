import {ArrowUp,CircleDot,Users} from 'lucide-react'
import type {VisualResult} from './TrackingViewport'
import {iconFor} from './classIcons'

const ANGLE:Record<string,number>={N:0,NE:45,E:90,SE:135,S:180,SW:225,W:270,NW:315}

/** Active tracks in the latest frame, longest-lived first. Values come straight from the tracking backend. */
export default function TrackRoster({result,running}:{result:VisualResult|null;running:boolean}){
 const tracks=(result?.objects??[]).filter(o=>o.id).sort((a,b)=>(b.duration_s??0)-(a.duration_s??0))
 const shown=tracks.slice(0,8)
 return <div className="live32-card trk34-roster"><div className="live32-card-head"><b>Active tracks</b><small><Users size={12}/>{tracks.length} visible</small></div>
  {shown.length?<div className="trk34-list">{shown.map(o=>{const Icon=iconFor(o.label),dir=o.direction??'Unknown',angle=ANGLE[dir];return <div key={o.id} className="trk34-row" style={{'--c':o.color??'#42d8ef'} as React.CSSProperties}>
   <span className="trk34-id"><Icon size={13}/></span>
   <span className="trk34-main"><b>{o.label} <em>#{o.id}</em></b><small>{o.duration_s!==undefined?o.duration_s.toFixed(1)+' s tracked':'new'}{typeof o.pixel_speed==='number'?' · '+o.pixel_speed.toFixed(0)+' px/s':''}</small></span>
   <span className="trk34-dir" title={'Image direction: '+dir}>{angle!==undefined?<ArrowUp size={13} style={{transform:`rotate(${angle}deg)`}}/>:<CircleDot size={12}/>}<small>{angle!==undefined?dir:dir==='Stationary'?'still':'—'}</small></span>
  </div>})}{tracks.length>shown.length&&<small className="live32-muted">+{tracks.length-shown.length} more in the object inspector</small>}</div>
  :<p className="live32-muted">{running?'No confirmed tracks in this frame yet.':'Tracks with persistent IDs appear here once tracking starts.'}</p>}
  <small className="trk34-note">Speed and direction are in sampled image pixels, not real-world units.</small>
 </div>
}
