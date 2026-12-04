import {useState} from 'react'
import VideoStudio from './VideoStudio'
export default function TrackingLab(){
 const [camera,setCamera]=useState(true)
 return <><div className="source-switch"><small>TRACKING SOURCE</small><button aria-pressed={camera} onClick={()=>setCamera(true)}>Webcam</button><button aria-pressed={!camera} onClick={()=>setCamera(false)}>Video file</button></div><VideoStudio key={String(camera)} camera={camera} tracking/></>
}
