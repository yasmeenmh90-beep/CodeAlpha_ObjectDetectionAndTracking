import {readPreferences} from './preferences'
import { useState } from 'react'
import { ScanEye, Upload } from 'lucide-react'
type Result = {objects: {label:string;confidence:number;bbox:number[]}[]; count:number; latency_ms:number; device:string; annotated_image:string}
export default function DetectionLab() {
  const [file,setFile] = useState<File|null>(null)
  const [confidence,setConfidence] = useState(()=>readPreferences().confidence)
  const [result,setResult] = useState<Result|null>(null)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  async function run() {
    if (!file || busy) return
    setBusy(true); setError(''); setResult(null)
    try {
      const body = new FormData(); body.append('file',file); body.append('confidence',String(confidence))
      const response = await fetch('/api/detect/image',{method:'POST',body})
      const data = await response.json()
      if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Detection request failed')
      setResult(data)
    } catch(e) {setError(e instanceof Error ? e.message : 'Detection failed')}
    finally {setBusy(false)}
  }
  return <div className="panels model-grid"><section className="panel"><div className="panel-head"><h2>Image inference</h2><span className="tag">YOLO11 NANO</span></div>
    <label className="upload-zone"><Upload size={24}/><span>{file?.name ?? 'Choose JPEG, PNG or WebP · max 10 MB'}</span><input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>{setFile(e.target.files?.[0]??null);setResult(null);setError('')}}/></label>
    <label className="confidence">Confidence: {Math.round(confidence*100)}%<input type="range" min=".05" max=".95" step=".05" value={confidence} disabled={busy} onChange={e=>setConfidence(Number(e.target.value))}/></label>
    <button className="detect-button" disabled={!file||busy} onClick={()=>void run()}><ScanEye size={18}/>{busy?'Running inference…':'Detect objects'}</button>
    {error&&<p role="alert" className="detect-error">{error}</p>}
    {busy&&<p className="subtitle">First run may download model weights.</p>}
    {result&&<img className="annotated" src={result.annotated_image} alt="Image with detected object bounding boxes"/>}
  </section><section className="panel"><div className="panel-head"><div><small>INFERENCE INSPECTOR</small><h2>Detection results</h2></div><span className="tag">{result?result.count+" OBJECTS":"READY"}</span></div>{result?<><p>{result.count} objects · {result.latency_ms} ms · {result.device.toUpperCase()}</p><div className="object-list">{result.objects.map((o,i)=><div key={i}><span>{o.label}</span><b>{(o.confidence*100).toFixed(1)}%</b></div>)}</div>{result.count===0&&<p>No objects above the confidence threshold.</p>}<a download="visiontrack-detection.jpg" href={result.annotated_image}>Save annotated image</a></>:<p className="subtitle">Upload an image to inspect real detection results.</p>}</section></div>
}
