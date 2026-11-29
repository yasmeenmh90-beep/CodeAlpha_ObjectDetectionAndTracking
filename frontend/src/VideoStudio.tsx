import {readPreferences} from './preferences'
import ZonePanel from './ZonePanel'
import {ZoneCounter} from './zoneAnalytics'
import type {Zone,Stats,Track} from './zoneAnalytics'
import { useEffect, useRef, useState } from 'react'
type Result = {objects?:Track[];annotated_image:string; count:number; latency_ms:number}
export default function VideoStudio({camera,tracking=false,zones=false}:{camera:boolean;tracking?:boolean;zones?:boolean}) {
 const [zone,setZone]=useState<Zone>({left:.2,top:.2,right:.8,bottom:.8,line:.5})
 const [stats,setStats]=useState<Stats|null>(null)
 const counter=useRef(new ZoneCounter())
 const video=useRef<HTMLVideoElement>(null)
 const stream=useRef<MediaStream|null>(null)
 const url=useRef<string|null>(null)
 const generation=useRef(0)
 const request=useRef<AbortController|null>(null)
 const session=useRef<string|null>(null)
 const [algorithm,setAlgorithm]=useState('bytetrack')
 function closeSession(){const id=session.current;session.current=null;if(id)void fetch('/api/tracking/sessions/'+id,{method:'DELETE'}).catch(()=>{})}
 const [running,setRunning]=useState(false)
 const [ready,setReady]=useState(false)
 const [result,setResult]=useState<Result|null>(null)
 const [error,setError]=useState('')
 const [fps,setFps]=useState(0)
 const [confidence,setConfidence]=useState(()=>readPreferences().confidence)
 function stop(){generation.current++;request.current?.abort();closeSession();setRunning(false);setFps(0);video.current?.pause()}
 useEffect(()=>()=>{generation.current++;closeSession();stream.current?.getTracks().forEach(t=>t.stop());if(url.current)URL.revokeObjectURL(url.current)},[])
 async function openCamera(){
  const token=++generation.current
  try{
   setError('')
   const media=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480}},audio:false})
   if(token!==generation.current||!video.current){media.getTracks().forEach(t=>t.stop());return}
   stream.current?.getTracks().forEach(t=>t.stop());stream.current=media;video.current.srcObject=media
   await video.current.play();setReady(true)
  }catch(e){setError(e instanceof Error?e.message:'Camera unavailable')}
 }
 function load(file:File){
  stop();setReady(false);setResult(null);setError('')
  if(url.current)URL.revokeObjectURL(url.current)
  url.current=URL.createObjectURL(file)
  if(video.current){video.current.src=url.current;video.current.load()}
 }
 async function start(){
  const v=video.current;if(!v||running||!ready)return
  const token=++generation.current;setRunning(true);setError('');counter.current=new ZoneCounter();setStats(null);setResult(null)
  const canvas=document.createElement('canvas')
  try{
   if(tracking){const response=await fetch('/api/tracking/sessions?algorithm='+algorithm,{method:'POST'});if(!response.ok)throw Error('Cannot start tracking session');const data=await response.json();if(token!==generation.current){void fetch('/api/tracking/sessions/'+data.session_id,{method:'DELETE'});return}session.current=data.session_id}
   await v.play()
   while(token===generation.current&&!v.ended){
    if(v.readyState<2){await new Promise(r=>setTimeout(r,100));continue}
    const begin=performance.now();const scale=Math.min(1,640/v.videoWidth)
    canvas.width=Math.round(v.videoWidth*scale);canvas.height=Math.round(v.videoHeight*scale)
    canvas.getContext('2d')!.drawImage(v,0,0,canvas.width,canvas.height)
    const blob=await new Promise<Blob|null>(r=>canvas.toBlob(r,'image/jpeg',.85))
    if(!blob)throw Error('Frame capture failed')
    if(token!==generation.current)break
    const body=new FormData();body.append('file',blob,'frame.jpg');body.append('confidence',String(confidence))
    const controller=new AbortController();request.current=controller
    const response=await fetch(tracking?'/api/tracking/sessions/'+session.current+'/frame':'/api/detect/image',{method:'POST',body,signal:controller.signal})
    const data=await response.json()
    if(!response.ok)throw Error(typeof data.detail==='string'?data.detail:'Inference failed')
    if(token!==generation.current)break
    if(zones)setStats(counter.current.update(data.objects??[],canvas.width,canvas.height,zone))
    setResult(data);setFps(1000/Math.max(1,performance.now()-begin+80))
    await new Promise(r=>setTimeout(r,80))
   }
  }catch(e){if(token===generation.current)setError(e instanceof Error?e.message:'Processing failed')}
  finally{if(token===generation.current){closeSession();setRunning(false);setFps(0);v.pause()}}
 }
 return <><div className="panel"><h2>{camera?'Webcam detection':'Video file detection'}</h2>
 <p className="subtitle">Live sampled-frame inference · one request at a time</p>
 {camera?<button className="detect-button" disabled={running||ready} onClick={()=>void openCamera()}>Enable camera</button>:<input type="file" accept="video/*" disabled={running} onChange={e=>{const f=e.target.files?.[0];if(f)load(f)}}/>}
 {tracking&&<label className="confidence">Tracking algorithm<select value={algorithm} disabled={running} onChange={e=>setAlgorithm(e.target.value)}><option value="bytetrack">ByteTrack</option><option value="deep_sort">Deep SORT</option></select></label>}
 <label className="confidence">Confidence {Math.round(confidence*100)}%<input type="range" min=".05" max=".95" step=".05" value={confidence} disabled={running} onChange={e=>setConfidence(Number(e.target.value))}/></label>
 <div className="video-controls"><button className="detect-button" disabled={!ready||running} onClick={()=>void start()}>Start detection</button><button className="detect-button" disabled={!running} onClick={stop}>Stop detection</button>{camera&&<button className="detect-button" onClick={()=>{stop();stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;if(video.current)video.current.srcObject=null;setReady(false)}}>Release camera</button>}</div>
 {error&&<p role="alert" className="detect-error">{error}</p>}
 <div className="video-controls"><button className="secondary-button" onClick={async e=>{const panel=e.currentTarget.closest('.panel');try{if(document.fullscreenElement)await document.exitFullscreen();else if(panel)await panel.requestFullscreen()}catch{setError('Fullscreen unavailable')}}}>Toggle fullscreen</button></div><div className="video-pair"><div><h3>Source</h3><video ref={video} muted playsInline controls={!camera&&!running} onLoadedData={()=>setReady(true)} onError={()=>setError('Video cannot be decoded by this browser')}/></div><div><h3>Detection output</h3>{result?<div className="zone-preview"><img src={result.annotated_image} alt="Latest detected frame"/>{zones&&<><div className="roi-overlay" style={{left:zone.left*100+'%',top:zone.top*100+'%',width:(zone.right-zone.left)*100+'%',height:(zone.bottom-zone.top)*100+'%'}}/><div className="line-overlay" style={{top:zone.line*100+'%'}}/></>}</div>:<p>Awaiting inference</p>}</div></div>
 <p>{result?.count??0} objects in latest frame · {fps.toFixed(1)} processing FPS · {result?.latency_ms??0} ms inference</p>{tracking&&<div className="object-list">{result?.objects?.map(o=><div key={o.id}>{o.label} · ID {o.id}</div>)}</div>}</div>{zones&&<ZonePanel zone={zone} setZone={setZone} stats={stats} running={running}/>}</>
}
