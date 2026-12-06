import {useState} from 'react'
import VideoStudio from './VideoStudio'
/** Object detection from a webcam or a local video file (formerly Live Studio + Video Intelligence). */
export default function DetectionStudio({initialSource='camera'}:{initialSource?:'camera'|'file'}){
 const [camera,setCamera]=useState(initialSource==='camera')
 return <><div className="source-switch"><small>DETECTION SOURCE</small><button aria-pressed={camera} onClick={()=>setCamera(true)}>Webcam</button><button aria-pressed={!camera} onClick={()=>setCamera(false)}>Video file</button></div><VideoStudio key={camera?'camera':'file'} camera={camera}/></>
}
