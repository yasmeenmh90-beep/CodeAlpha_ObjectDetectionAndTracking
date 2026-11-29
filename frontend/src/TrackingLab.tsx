import {useState} from 'react'
import VideoStudio from './VideoStudio'
export default function TrackingLab(){
 const [camera,setCamera]=useState(true)
 return <><div className="video-controls"><button className="detect-button" onClick={()=>setCamera(true)}>Webcam</button><button className="detect-button" onClick={()=>setCamera(false)}>Video file</button></div><VideoStudio key={String(camera)} camera={camera} tracking/></>
}
