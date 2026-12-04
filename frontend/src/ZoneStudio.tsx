import {useState} from 'react'
import VideoStudio from './VideoStudio'
export default function ZoneStudio(){
 const [camera,setCamera]=useState(false)
 return <><div className="source-switch"><small>ZONE SOURCE</small><button aria-pressed={camera} onClick={()=>setCamera(true)}>Webcam</button><button aria-pressed={!camera} onClick={()=>setCamera(false)}>Video file</button></div><VideoStudio key={String(camera)} camera={camera} tracking zones/></>
}
