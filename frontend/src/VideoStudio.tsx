import WorkspaceMetrics from './WorkspaceMetrics'
import './workspace21.css'
import './zone22.css'
import './zone23.css'
import './zone24.css'
import TrackingViewport from './TrackingViewport'
import type {VisualResult} from './TrackingViewport'
import {readPreferences} from './preferences'
import ZoneProPanel from './ZoneProPanel'
import {ZoneProCounter,loadConfig} from './zonePro'
import type {Config,Point,Snapshot} from './zonePro'
import { useEffect, useRef, useState } from 'react'
import {Camera,Check,Film,Maximize,Play,Pause,Power,Square,Upload,ScanEye,FileVideo,MapPinned} from 'lucide-react'
import LiveTelemetry from './LiveTelemetry'
import TrackRoster from './TrackRoster'
type Result = VisualResult
export default function VideoStudio({camera,tracking=false,zones=false,deviceId,onSample,sourceName,compact=false}:{camera:boolean;tracking?:boolean;zones?:boolean;deviceId?:string;onSample?:(s:Result)=>void;sourceName?:string;compact?:boolean}) {
 const [config,setConfig]=useState<Config>(loadConfig)
 const [stats,setStats]=useState<Snapshot|null>(null)
 const [occupancy,setOccupancy]=useState<number[]>([])
 const [preview,setPreview]=useState(false)
 const [draft,setDraft]=useState<Point[]>([]),[drawMode,setDrawMode]=useState('')
 const counter=useRef(new ZoneProCounter())
 function changeConfig(c:Config){setConfig(c);setStats(null);setOccupancy([])}
 function addPoint(p:Point){if(running)return;if(drawMode==='line'&&draft.length===1){changeConfig({...config,line:{a:draft[0],b:p}});setDraft([]);setDrawMode('')}else if(draft.length<20)setDraft([...draft,p])}
 const video=useRef<HTMLVideoElement>(null)
 const stream=useRef<MediaStream|null>(null)
 const url=useRef<string|null>(null)
 const generation=useRef(0)
 const request=useRef<AbortController|null>(null)
 const session=useRef<string|null>(null)
 const [algorithm,setAlgorithm]=useState(()=>readPreferences().algorithm)
 function closeSession(){const id=session.current;session.current=null;if(id)void fetch('/api/tracking/sessions/'+id,{method:'DELETE'}).catch(()=>{})}
 const pausedRef=useRef(false)
 const [paused,setPaused]=useState(false),[speed,setSpeed]=useState(()=>readPreferences().playbackSpeed),[position,setPosition]=useState(0),[duration,setDuration]=useState(0)
 const [runId,setRunId]=useState(0)
 const [running,setRunning]=useState(false)
 const [ready,setReady]=useState(false)
 const [result,setResult]=useState<Result|null>(null)
 const [samples,setSamples]=useState<Result[]>([])
 const [seen,setSeen]=useState<string[]>([])
 const [error,setError]=useState('')
 const [fps,setFps]=useState(0)
 const [fileName,setFileName]=useState('')
 const [frames,setFrames]=useState(0),[startedAt,setStartedAt]=useState<number|null>(null)
 // Detector profile for Detection Studio (kept in its own key so Settings saves never overwrite it).
 const [detector,setDetector]=useState<{model:'standard'|'open'|'custom'|'mine';classes:string}>(()=>{try{const d=JSON.parse(localStorage.getItem('visiontrack.detector')??'{}');return {model:['open','custom','mine'].includes(d.model)?d.model:'standard',classes:typeof d.classes==='string'?d.classes.slice(0,1000):'pen, rose, earphone, sunglasses'}}catch{return {model:'standard',classes:'pen, rose, earphone, sunglasses'}}})
 const changeDetector=(d:{model:'standard'|'open'|'custom'|'mine';classes:string})=>{setDetector(d);try{localStorage.setItem('visiontrack.detector',JSON.stringify(d))}catch{/* session only */}}
 const [marks,setMarks]=useState<{t:number;count:number}[]>([]),[fileInfo,setFileInfo]=useState<{size:number;type:string}|null>(null),[dims,setDims]=useState<{w:number;h:number}|null>(null),[dragging,setDragging]=useState(false)
 const [confidence,setConfidence]=useState(()=>readPreferences().confidence)
 function stop(){pausedRef.current=false;setPaused(false);generation.current++;request.current?.abort();closeSession();setRunning(false);setFps(0);video.current?.pause()}
 useEffect(()=>()=>{generation.current++;request.current?.abort();closeSession();stream.current?.getTracks().forEach(t=>t.stop());if(url.current)URL.revokeObjectURL(url.current)},[])
 async function openCamera(){
  const token=++generation.current
  try{
   setError('')
   const media=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},...(deviceId?{deviceId:{exact:deviceId}}:{})},audio:false})
   if(token!==generation.current||!video.current){media.getTracks().forEach(t=>t.stop());return}
   stream.current?.getTracks().forEach(t=>t.stop());stream.current=media;video.current.srcObject=media
   await video.current.play();if(token===generation.current)setReady(true)
  }catch(e){if(token===generation.current){stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;setReady(false);setError(e instanceof Error?e.message:'Camera unavailable')}}
 }
 function load(file:File){
  stop();setReady(false);setResult(null);setSamples([]);setMarks([]);setFrames(0);setStartedAt(null);setDims(null);setFileInfo({size:file.size,type:file.type||'video'});setSeen([]);setStats(null);setOccupancy([]);setDraft([]);setDrawMode('');setError('')
  if(url.current)URL.revokeObjectURL(url.current)
  url.current=URL.createObjectURL(file)
  if(video.current){video.current.src=url.current;video.current.load()}
 }
 async function start(){
  const v=video.current;if(!v||running||!ready)return
  const token=++generation.current;pausedRef.current=false;setPaused(false);setDraft([]);setDrawMode('');setRunId(n=>n+1);setSamples([]);setSeen([]);setFrames(0);if(!camera&&v.currentTime<.05)setMarks([]);setStartedAt(Date.now());setRunning(true);setError('');counter.current=new ZoneProCounter();setStats(null);setOccupancy([]);setResult(null)
  const canvas=document.createElement('canvas')
  try{
   if(tracking){const response=await fetch('/api/tracking/sessions?algorithm='+algorithm+(sourceName?'&source='+encodeURIComponent(sourceName):''),{method:'POST'});if(!response.ok)throw Error('Cannot start tracking session');const data=await response.json();if(token!==generation.current){void fetch('/api/tracking/sessions/'+data.session_id,{method:'DELETE'});return}session.current=data.session_id}
   if(token!==generation.current)return
   if(!camera&&v.ended)v.currentTime=0
   await v.play()
   while(token===generation.current&&!v.ended){
    if(pausedRef.current){await new Promise(r=>setTimeout(r,100));continue}
    if(v.readyState<2){await new Promise(r=>setTimeout(r,100));continue}
    const begin=performance.now();const scale=Math.min(1,960/v.videoWidth)
    canvas.width=Math.round(v.videoWidth*scale);canvas.height=Math.round(v.videoHeight*scale)
    canvas.getContext('2d')!.drawImage(v,0,0,canvas.width,canvas.height);const capturedAt=v.currentTime
    const blob=await new Promise<Blob|null>(r=>canvas.toBlob(r,'image/jpeg',.85))
    if(!blob)throw Error('Frame capture failed')
    if(token!==generation.current)break
    const body=new FormData();body.append('file',blob,'frame.jpg');body.append('confidence',String(confidence));body.append('clean','true');if(!tracking&&!zones&&detector.model!=='standard'){body.append('model',detector.model);body.append('classes',detector.classes)}
    const controller=new AbortController();request.current=controller
    const response=await fetch(tracking?'/api/tracking/sessions/'+session.current+'/frame':'/api/detect/image',{method:'POST',body,signal:controller.signal})
    if(!response.ok){const message=await response.text();let detail=message;try{detail=JSON.parse(message).detail??message}catch{/* non-JSON error */}throw Error(typeof detail==='string'?`Inference failed (${response.status}): ${detail.slice(0,300)}`:`Inference failed (${response.status})`)}
    const data=await response.json()
    if(token!==generation.current)break
    if(zones){const snapshot=counter.current.update(data.objects??[],canvas.width,canvas.height,config,performance.now()/1000);setStats(snapshot);setOccupancy(old=>[...old.slice(-119),Object.values(snapshot.regions).reduce((n,s)=>n+s.inside,0)])}
    onSample?.(data);setResult(data);setFrames(n=>n+1);if(!camera)setMarks(m=>[...m.slice(-599),{t:capturedAt,count:data.count}]);setSamples(old=>[...old.slice(-59),{...data,annotated_image:''}]);if(tracking)setSeen(old=>Array.from(new Set([...old,...(data.objects??[]).map((o:{id?:string})=>o.id).filter(Boolean)])));setFps(1000/Math.max(1,performance.now()-begin+80))
    await new Promise(r=>setTimeout(r,80))
   }
  }catch(e){if(token===generation.current)setError(e instanceof Error?e.message:'Processing failed')}
  finally{if(token===generation.current){closeSession();setRunning(false);setPaused(false);pausedRef.current=false;setFps(0);v.pause()}}
 }
 const deck=!zones&&!compact
 const releaseCamera=()=>{stop();stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;if(video.current)video.current.srcObject=null;setReady(false)}
 const customEmpty=detector.model==='custom'&&!detector.classes.split(',').some(x=>x.trim())
 const startBtn=<button className="detect-button" disabled={!ready||running||(!tracking&&!zones&&customEmpty)} onClick={()=>void start()}><Play size={14}/>Start detection</button>
 const stopBtn=<button className="detect-button stop" disabled={!running} onClick={stop}><Square size={13}/>Stop detection</button>
 const releaseBtn=<button className="secondary-button" disabled={!ready&&!running} onClick={releaseCamera}><Power size={14}/>Release camera</button>
 const fullscreenBtn=<button className="secondary-button" onClick={async e=>{const panel=e.currentTarget.closest(zones?'.zone24-layout':'.panel');try{if(document.fullscreenElement)await document.exitFullscreen();else if(panel)await panel.requestFullscreen()}catch{setError('Fullscreen unavailable')}}}><Maximize size={14}/>Fullscreen</button>
 const filePicker=<label className={'file30'+(running?' disabled':'')}><input type="file" accept="video/*" disabled={running} onChange={e=>{const f=e.target.files?.[0];if(f){setFileName(f.name);load(f)}}}/><span className="file30-btn"><Upload size={14}/>Choose video</span><span className="file30-name" title={fileName}>{fileName||'No file selected'}</span></label>
 const algorithmSelect=<label className="confidence">Tracking algorithm<select value={algorithm} disabled={running} onChange={e=>setAlgorithm(e.target.value==='deep_sort'?'deep_sort':'bytetrack')}><option value="bytetrack">ByteTrack</option><option value="deep_sort">Deep SORT</option></select></label>
 const pickModel=(m:'standard'|'open'|'custom'|'mine')=>{changeDetector({...detector,model:m});if((m==='open'||m==='custom')&&confidence>.3)setConfidence(.25);if((m==='standard'||m==='mine')&&confidence<.3)setConfidence(m==='mine'?.4:.5)}
 const modelPicker=<div className="det41"><label className="confidence">Model<select value={detector.model} disabled={running} onChange={e=>pickModel(e.target.value==='open'?'open':e.target.value==='custom'?'custom':e.target.value==='mine'?'mine':'standard')}><option value="standard">Standard · 80 COCO classes · fastest</option><option value="mine">Standard + My objects · 80 + 7 trained</option><option value="open">Everyday objects · 4,585 classes</option><option value="custom">Custom · objects you name</option></select></label></div>
 const modelHint=detector.model==='mine'?'Your trained model (water bottle, pen, sunglasses, flower, Apple Watch, AirPods, perfume) runs next to Standard, which still finds books, phones and the other COCO objects. Needs backend/models/my_objects.pt.':detector.model==='open'?'Open-vocabulary YOLOE: also returns scene labels (e.g. "floor"). Scores are lower than Standard, so ~25% confidence works best. First use downloads ~28 MB.':detector.model==='custom'?'Only these names are searched. Scores are lower than Standard, so start around 25% confidence. First use downloads the text encoder (~570 MB, once).':''
 const modelRow=!tracking&&detector.model!=='standard'?<div className="det41-row">{detector.model==='custom'&&<label className="det41-classes">Objects to find<input value={detector.classes} maxLength={1000} disabled={running} placeholder="pen, rose, earphone, sunglasses" onChange={e=>changeDetector({...detector,classes:e.target.value})}/></label>}<small className="det41-hint">{modelHint}</small></div>:null
 const confidenceSlider=<label className="confidence">Confidence {Math.round(confidence*100)}%<input type="range" min=".05" max=".95" step=".05" value={confidence} disabled={running} onChange={e=>setConfidence(Number(e.target.value))}/></label>
 const sourceEl=<div className={'cinema-source'+(deck?' deck30-source':'')+(ready?' is-ready':'')} hidden={(compact||zones&&!!result)&&!preview}><video ref={video} muted playsInline controls={!camera&&!running} onLoadedData={()=>{if(video.current&&!camera){video.current.playbackRate=speed;setDims({w:video.current.videoWidth,h:video.current.videoHeight})}setReady(true);setDuration(Number.isFinite(video.current?.duration)?video.current!.duration:0)}} onTimeUpdate={()=>setPosition(video.current?.currentTime??0)} onError={()=>{stop();setReady(false);setError('Video cannot be decoded by this browser')}}/>{deck&&!ready&&<div className="deck30-empty">{camera?<Camera size={22}/>:<Film size={22}/>}<span>{camera?'Camera preview appears here':'Video preview appears here'}</span></div>}</div>
 const togglePause=async()=>{const v=video.current;if(!v)return;if(pausedRef.current){try{await v.play();pausedRef.current=false;setPaused(false)}catch{setError('Playback failed')}}else{pausedRef.current=true;setPaused(true);v.pause();setFps(0)}}
 const seek=(t:number)=>{if(video.current&&!running){video.current.currentTime=t;setPosition(t);setResult(null)}}
 const acceptDrop=(e:React.DragEvent)=>{e.preventDefault();setDragging(false);const f=e.dataTransfer.files?.[0];if(!f||running)return;if(!f.type.startsWith('video/')){setError('Drop a video file (MP4, WebM, MOV)');return}setFileName(f.name);load(f)}
 const mmss=(t:number)=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')
 const progress=duration?Math.min(100,position/duration*100):0
 const maxMark=Math.max(1,...marks.map(m=>m.count))
 const busiest=marks.reduce<{t:number;count:number}|null>((b,m)=>!b||m.count>b.count?m:b,null)
 const transportEl=<div className="vi33-transport-wrap">
     <div className="vi33-transport">
      <button className="secondary-button" disabled={!running} onClick={()=>void togglePause()} aria-label={paused?'Resume':'Pause'}>{paused?<Play size={14}/>:<Pause size={14}/>}{paused?'Resume':'Pause'}</button>
      <span className="vi33-time">{mmss(position)} <small>/ {mmss(duration)}</small></span>
      <div className="vi33-track">
       <svg className="vi33-marks" viewBox="0 0 1000 30" preserveAspectRatio="none" aria-label="Detections along the video timeline">{duration>0&&marks.map((m,i)=><rect key={i} x={m.t/duration*1000-2} y={30-Math.max(3,m.count/maxMark*28)} width="4" height={Math.max(3,m.count/maxMark*28)} rx="1" fill="var(--theme-secondary,#42d8ef)" opacity=".75" style={{cursor:running?'default':'pointer'}} onClick={()=>seek(m.t)}><title>{mmss(m.t)} · {m.count} objects</title></rect>)}</svg>
       <input aria-label="Video position" type="range" min={0} max={duration||1} step=".1" value={Math.min(position,duration||1)} disabled={running||!ready} style={{'--pct':progress+'%'} as React.CSSProperties} onChange={e=>seek(Number(e.target.value))}/>
      </div>
      <label className="vi33-speed">Speed<select value={speed} onChange={e=>{const n=Number(e.target.value);setSpeed(n);if(video.current)video.current.playbackRate=n}}>{[.25,.5,1,1.5,2].map(n=><option key={n} value={n}>{n}×</option>)}</select></label>
     </div>
     <small className="vi33-legend">Bars mark sampled frames by {tracking?'visible track':'object'} count{running?'':' · click a bar to jump there'}</small>
     </div>
 if(compact){
  const empty=<div className="live32-empty mc38-empty"><div className="live32-reticle">{camera?<Camera size={24}/>:<FileVideo size={24}/>}</div><b>{running?'Waiting for the first frame…':ready?'Source ready':camera?'Camera is off':'No video loaded'}</b>{!ready&&(camera?<button className="detect-button" onClick={()=>void openCamera()}><Camera size={14}/>Enable camera</button>:filePicker)}{ready&&!running&&<button className="detect-button" onClick={()=>void start()}><Play size={13}/>Start tracking</button>}</div>
  return <div className="mc38-studio">
   <TrackingViewport compact tracking={tracking} key={runId} result={result} fps={fps} running={running} emptyState={empty}/>
   <div className="mc38-controls">
    <div className="mc38-source">{camera?<button className="secondary-button" disabled={running||ready} onClick={()=>void openCamera()}><Camera size={13}/>{ready?'Camera on':'Enable'}</button>:filePicker}</div>
    <div className="mc38-actions">
     <button className="detect-button" disabled={!ready||running} onClick={()=>void start()} aria-label="Start tracking" title="Start tracking"><Play size={13}/>Start</button>
     <button className="detect-button stop" disabled={!running} onClick={stop} aria-label="Stop tracking" title="Stop tracking"><Square size={12}/>Stop</button>
     {camera&&<button className="secondary-button" disabled={!ready&&!running} onClick={releaseCamera} aria-label="Release camera" title="Release camera"><Power size={13}/></button>}
    </div>
   </div>
   {!camera&&<div className="mc38-transport">{transportEl}</div>}
   {error&&<p role="alert" className="detect-error">{error}</p>}
   <details className="mc38-details"><summary>Channel settings</summary>
    <div className="mc38-settings">{tracking&&algorithmSelect}{confidenceSlider}</div>
    <button className="secondary-button" aria-expanded={preview} onClick={()=>setPreview(x=>!x)}><Film size={13}/>{preview?'Hide source preview':'Show source preview'}</button>
    {sourceEl}
    <WorkspaceMetrics tracking={tracking} samples={samples} seen={seen.length}/>
   </details>
  </div>
 }
 if(zones){
  const hasDrawing=config.regions.length>0||!!config.line
  const zsteps=[{label:camera?'Enable camera':'Choose or drop a video',done:ready},{label:'Process a frame, then stop',done:!!result},{label:'Draw zones or a counting line',done:hasDrawing},{label:'Start detection to count',done:running&&hasDrawing}]
  const next=zsteps.findIndex(st=>!st.done)
  const empty=<div className={'live32-empty vi33-drop'+(dragging?' over':'')}><div className="live32-reticle"><MapPinned size={32}/></div><b>{dragging?'Drop to load video':running?(!tracking&&detector.model==='mine'?'Loading Standard + My objects…':!tracking&&detector.model!=='standard'?'Preparing the open-vocabulary model… the first frame can take a while (downloads on first use)':'Waiting for the first processed frame… (a few seconds if the model is still loading)'):ready?(camera?'Camera ready':'Video loaded')+' — start detection to get a frame':camera?'Camera is off':'Drop a video here'}</b><ol>{zsteps.map((st,k)=><li key={st.label} className={st.done?'done':k===next?'next':''}><span>{st.done?<Check size={12}/>:k+1}</span>{st.label}</li>)}</ol>{!ready&&(camera?<button className="detect-button" onClick={()=>void openCamera()}><Camera size={15}/>Enable camera</button>:filePicker)}{ready&&!running&&<button className="detect-button" onClick={()=>void start()}><Play size={14}/>Start detection</button>}<small>Zones are drawn on a processed frame, then counted on every sampled frame</small></div>
  return <div className="zone22-layout zone23-layout zone24-layout zone35"><div className="panel pro-studio workspace21 zone22-video live32 zone35-main">
   <div className="live32-bar zone35-bar">
    <div className="live32-bar-source">{camera?<button className="detect-button" disabled={running||ready} onClick={()=>void openCamera()}><Camera size={15}/>{ready?'Camera active':'Enable camera'}</button>:filePicker}</div>
    <div className="live32-bar-algo">{algorithmSelect}</div>
    <div className="live32-bar-conf">{confidenceSlider}</div>
    <div className="live32-bar-actions">{startBtn}{stopBtn}{camera&&releaseBtn}{fullscreenBtn}</div>
   </div>
   {error&&<p role="alert" className="detect-error">{error}</p>}
   {drawMode&&!running&&<div className="zone35-drawing" role="status"><MapPinned size={14}/>{drawMode==='polygon'?`Drawing polygon · click the frame to add vertices (${draft.length})`:`Counting line · click two points (${draft.length}/2)`}</div>}
   <div className="live32-view" onDragOver={e=>{if(!running&&!camera){e.preventDefault();setDragging(true)}}} onDragLeave={()=>setDragging(false)} onDrop={e=>{if(!camera)acceptDrop(e)}}>
    <TrackingViewport compact={false} tracking key={runId} result={result} fps={fps} running={running} zoneConfig={config} draft={draft} drawing={!running&&!!drawMode} addPoint={addPoint} emptyState={empty} belowFrame={camera?undefined:transportEl}/>
   </div>
   {/* Kept outside the keyed viewport so the <video> element (and its src) survives restarts. */}
   <div className="zone35-source"><button className="secondary-button" aria-expanded={preview||!result} disabled={!result} onClick={()=>setPreview(x=>!x)}><Film size={14}/>{preview||!result?'Hide source preview':'Show source preview'}</button>{sourceEl}</div>
   <small className="live32-foot">{result?.count??0} objects in latest frame · {fps.toFixed(1)} FPS · {result?Math.round(result.latency_ms):0} ms inference · zone configuration is stored in this browser</small>
  </div><ZoneProPanel config={config} setConfig={changeConfig} stats={stats} running={running} draft={draft} setDraft={setDraft} mode={drawMode} setMode={setDrawMode} hasFrame={!!result} occupancy={occupancy}/></div>
 }
 if(deck&&!camera){
  const steps=[{label:'Choose or drop a video',done:ready},{label:'Start detection',done:running||marks.length>0},{label:tracking?'Follow IDs and review the timeline':'Review objects on the timeline',done:marks.length>0}]
  const empty=<div className={'live32-empty vi33-drop'+(dragging?' over':'')}><div className="live32-reticle"><FileVideo size={32}/></div><b>{dragging?'Drop to load video':running?(!tracking&&detector.model==='mine'?'Loading Standard + My objects…':!tracking&&detector.model!=='standard'?'Preparing the open-vocabulary model… the first frame can take a while (downloads on first use)':'Waiting for the first processed frame… (a few seconds if the model is still loading)'):ready?'Video loaded — start detection':'Drop a video here'}</b><ol>{steps.map((st,i)=><li key={st.label} className={st.done?'done':(i===0&&!ready)||(i===1&&ready&&!running&&!marks.length)?'next':''}><span>{st.done?<Check size={12}/>:i+1}</span>{st.label}</li>)}</ol>{!ready&&filePicker}{ready&&!running&&<button className="detect-button" onClick={()=>void start()}><Play size={14}/>Start detection</button>}<small>MP4, WebM or MOV · decoded in your browser, frames sent to the local backend</small></div>
  const info=<div className="live32-card vi33-info"><div className="live32-card-head"><b>Source file</b><small>{fileInfo?.type.replace('video/','').toUpperCase()||'—'}</small></div>
   <div className="vi33-name" title={fileName}><FileVideo size={14}/>{fileName||'No file selected'}</div>
   <div className="live32-session"><div><small>Duration</small><b>{duration?mmss(duration):'—'}</b></div><div><small>Resolution</small><b>{dims?dims.w+'×'+dims.h:'—'}</b></div><div><small>File size</small><b>{fileInfo?(fileInfo.size/1048576).toFixed(1)+' MB':'—'}</b></div><div><small>Busiest moment</small><b>{busiest?mmss(busiest.t)+' · '+busiest.count:'—'}</b></div></div>
   <div className="vi33-progress"><i style={{width:progress+'%'}}/></div><small className="vi33-progress-label">{progress.toFixed(0)}% of video reached · {marks.length} frames sampled</small></div>
  return <div><div className={"panel pro-studio workspace21 live32 vi33 "+(tracking?"motion-workspace trk34":"detection-workspace")}>
   <div className="live32-bar">
    <div className="live32-bar-source">{filePicker}</div>
    {tracking?<div className="live32-bar-algo">{algorithmSelect}</div>:<div className="live32-bar-model">{modelPicker}</div>}<div className="live32-bar-conf">{confidenceSlider}</div>
    <div className="live32-bar-actions">{startBtn}{stopBtn}{fullscreenBtn}</div>
   </div>
   {modelRow}
   {error&&<p role="alert" className="detect-error">{error}</p>}
   <div className="live32-stage">
    <div className="live32-view" onDragOver={e=>{if(!running){e.preventDefault();setDragging(true)}}} onDragLeave={()=>setDragging(false)} onDrop={acceptDrop}>
     <TrackingViewport compact={false} tracking={tracking} key={runId} result={result} fps={fps} running={running} emptyState={empty} belowFrame={transportEl}/>
    </div>
    <LiveTelemetry result={result} samples={samples} fps={fps} running={running} ready={ready} frames={frames} startedAt={startedAt} source={sourceEl} states={{live:paused?'PAUSED':'PROCESSING',ready:'VIDEO READY',idle:'NO VIDEO'}} timer={mmss(position)+' / '+mmss(duration)} extra={<>{info}{tracking&&<TrackRoster result={result} running={running}/>}</>} tracking={tracking} seen={seen.length} idleHint={running?'':'Detected classes appear here while the video is processed.'}/>
   </div>
   <WorkspaceMetrics tracking={tracking} samples={samples} seen={seen.length} hideKpis/>
   <small className="live32-foot">Sampled-frame inference · one request at a time · the video never leaves this machine</small>
  </div></div>
 }
 const stage=deck&&camera
 if(stage){
  const steps=[{label:'Enable camera',done:ready},{label:'Start detection',done:running},{label:tracking?'Objects get persistent IDs and trails':'Objects appear with boxes and labels',done:!!result}]
  const empty=<div className="live32-empty"><div className="live32-reticle"><ScanEye size={34}/></div><b>{running?(!tracking&&detector.model==='mine'?'Loading Standard + My objects…':!tracking&&detector.model!=='standard'?'Preparing the open-vocabulary model… the first frame can take a while (downloads on first use)':'Waiting for the first processed frame… (a few seconds if the model is still loading)'):ready?'Camera ready — start detection':'Camera is off'}</b><ol>{steps.map((st,i)=><li key={st.label} className={st.done?'done':(i===0&&!ready)||(i===1&&ready&&!running)?'next':''}><span>{st.done?<Check size={12}/>:i+1}</span>{st.label}</li>)}</ol>{!ready&&<button className="detect-button" onClick={()=>void openCamera()}><Camera size={15}/>Enable camera</button>}{ready&&!running&&<button className="detect-button" onClick={()=>void start()}><Play size={14}/>Start detection</button>}</div>
  return <div><div className={"panel pro-studio workspace21 live32 "+(tracking?"motion-workspace trk34":"detection-workspace")}>
   <div className="live32-bar">
    <div className="live32-bar-source"><button className="detect-button" disabled={running||ready} onClick={()=>void openCamera()}><Camera size={15}/>{ready?'Camera active':'Enable camera'}</button></div>
    {tracking?<div className="live32-bar-algo">{algorithmSelect}</div>:<div className="live32-bar-model">{modelPicker}</div>}<div className="live32-bar-conf">{confidenceSlider}</div>
    <div className="live32-bar-actions">{startBtn}{stopBtn}{releaseBtn}{fullscreenBtn}</div>
   </div>
   {modelRow}
   {error&&<p role="alert" className="detect-error">{error}</p>}
   <div className="live32-stage">
    <div className="live32-view"><TrackingViewport compact={false} tracking={tracking} key={runId} result={result} fps={fps} running={running} emptyState={empty}/></div>
    <LiveTelemetry result={result} samples={samples} fps={fps} running={running} ready={ready} frames={frames} startedAt={startedAt} source={sourceEl} tracking={tracking} seen={seen.length} extra={tracking?<TrackRoster result={result} running={running}/>:undefined}/>
   </div>
   <WorkspaceMetrics tracking={tracking} samples={samples} seen={seen.length} hideKpis/>
   <small className="live32-foot">Live sampled-frame inference · one request at a time · frames are processed locally by the VisionTrack backend</small>
  </div></div>
 }
 return <div className={zones?"zone22-layout zone23-layout zone24-layout":undefined}><div className={`panel pro-studio workspace21 ${zones?"zone22-video":tracking?"motion-workspace":"detection-workspace"}`}><div className="workspace21-hero"><small>{zones?"SPATIAL SURVEILLANCE / REGION ENGINE":tracking?"MOTION INTELLIGENCE / IDENTITY ENGINE":"DETECTION INTELLIGENCE / CLASSIFICATION ENGINE"}</small><h2>{zones?"Surveillance Command Center":tracking?"Motion Tracking Studio":camera?"Live Detection Studio":"Video Detection Studio"}</h2><p>{zones?"Monitor configured regions, crossings and restricted areas.":tracking?"Follow individual identities across sampled frames.":"Analyze objects independently in each sampled frame."}</p></div>
 {compact&&<TrackingViewport compact={compact} tracking={tracking} key={runId} result={result} fps={fps} running={running} zoneConfig={zones?config:undefined} draft={draft} drawing={!running&&!!drawMode} addPoint={addPoint} compactControls={<div className="video-controls">{startBtn}{stopBtn}{camera&&releaseBtn}</div>}/>}
 {deck?<div className="deck30">
  <div className="deck30-controls">
   <div className="deck30-source-row">{camera?<button className="detect-button" disabled={running||ready} onClick={()=>void openCamera()}><Camera size={15}/>{ready?'Camera active':'Enable camera'}</button>:filePicker}<span className={'deck30-state '+(running?'live':ready?'ready':'idle')}>{running?(paused?'Paused':'Processing'):ready?'Source ready':'No source'}</span></div>
   {tracking&&algorithmSelect}
   {confidenceSlider}
   <div className="deck30-actions">{startBtn}{stopBtn}{camera&&releaseBtn}{fullscreenBtn}</div>
   <small className="deck30-hint">Live sampled-frame inference · one request at a time</small>
  </div>
  {sourceEl}
 </div>:<><p className="subtitle">Live sampled-frame inference · one request at a time</p>
 <div className={zones?"zone23-controls":compact?"multi28-controls":undefined}>{camera?<button className="detect-button" disabled={running||ready} onClick={()=>void openCamera()}><Camera size={15}/>Enable camera</button>:filePicker}
 {tracking&&algorithmSelect}
 {confidenceSlider}
 {!compact&&<div className="video-controls">{startBtn}{stopBtn}{camera&&releaseBtn}</div>}
 </div>{error&&<p role="alert" className="detect-error">{error}</p>}
 <div className="video-controls">{fullscreenBtn}</div>{(zones||compact)&&<button className="secondary-button" aria-expanded={preview||(!compact&&!result)} onClick={()=>setPreview(x=>!x)} disabled={!compact&&!result}>{preview||(!compact&&!result)?"Hide source preview":"Show source preview"}</button>}{sourceEl}</>}
 {deck&&error&&<p role="alert" className="detect-error">{error}</p>}
 {!camera&&<div className="pro-playback"><button className="secondary-button" disabled={!running} onClick={async()=>{const v=video.current;if(!v)return;if(pausedRef.current){try{await v.play();pausedRef.current=false;setPaused(false)}catch{setError('Playback failed')}}else{pausedRef.current=true;setPaused(true);v.pause();setFps(0)}}}>{paused?'Resume':'Pause'}</button><label>Position <input aria-label="Video position" type="range" min={0} max={duration||1} step=".1" value={Math.min(position,duration||1)} disabled={running||!ready} onChange={e=>{if(video.current){video.current.currentTime=Number(e.target.value);setPosition(Number(e.target.value));setResult(null)}}}/></label><span>{position.toFixed(1)} / {duration.toFixed(1)} s</span><label>Speed <select value={speed} onChange={e=>{const n=Number(e.target.value);setSpeed(n);if(video.current)video.current.playbackRate=n}}>{[.25,.5,1,1.5,2].map(n=><option key={n} value={n}>{n}×</option>)}</select></label></div>}{!zones&&(compact?<details className="multi28-details"><summary>Advanced analytics</summary><WorkspaceMetrics tracking={tracking} samples={samples} seen={seen.length}/></details>:<WorkspaceMetrics tracking={tracking} samples={samples} seen={seen.length}/>)}{!compact&&<TrackingViewport compact={compact} tracking={tracking} key={runId} result={result} fps={fps} running={running} zoneConfig={zones?config:undefined} draft={draft} drawing={!running&&!!drawMode} addPoint={addPoint}/>}
 <p>{result?.count??0} objects in latest frame · {fps.toFixed(1)} processing FPS · {result?.latency_ms??0} ms inference</p></div>{zones&&<ZoneProPanel config={config} setConfig={changeConfig} stats={stats} running={running} draft={draft} setDraft={setDraft} mode={drawMode} setMode={setDrawMode} hasFrame={!!result} occupancy={occupancy}/>}</div>
}
