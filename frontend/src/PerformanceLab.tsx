import {useEffect,useRef,useState} from 'react'
import {Cpu,HardDrive,MemoryStick,Zap,Server,Play,Upload,Download,FileJson,FileSpreadsheet,Trash2,Trophy,ImageIcon,Gauge,Timer,Boxes} from 'lucide-react'
import './performance39.css'
import {downloadBlob} from './studioExport'
import {readPreferences} from './preferences'
type Result={model:string;device:string;resolution:number;confidence:number;iou:number;repeats:number;load_ms:number;samples_ms:number[];mean_ms:number;min_ms:number;max_ms:number;throughput:number;count:number;objects:{label:string;confidence:number}[];annotated_image:string}
type Hardware={cpu_percent:number;memory_percent:number;memory_total_gb:number;platform:string;architecture:string;acceleration:string}|null
type Dashboard={engine_status:string;processed_frames:number;device?:string|null}|null
const MODEL_HINT:Record<string,string>={'yolo11n.pt':'Nano · fastest','yolo11s.pt':'Small · balanced','yolo11m.pt':'Medium · most accurate'}

function Ring({value,label,color,history}:{value:number|undefined;label:string;color:string;history:number[]}){
 const v=Math.min(100,Math.max(0,value??0)),c=2*Math.PI*32
 const line=history.map((n,i)=>(i/Math.max(1,history.length-1)*100)+','+(26-n/100*24)).join(' ')
 return <div className="pl39-ring"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="32" stroke="#ffffff12" strokeWidth="8" fill="none"/><circle cx="40" cy="40" r="32" stroke={color} strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c*(1-v/100)} transform="rotate(-90 40 40)"/></svg>
  <div className="pl39-ring-text"><small>{label}</small><b>{value===undefined?'—':v.toFixed(1)+'%'}</b>{history.length>1?<svg className="pl39-hist" viewBox="0 0 100 28" preserveAspectRatio="none" aria-label={label+' history'}><polygon points={'0,28 '+line+' 100,28'} fill={color} opacity=".14"/><polyline points={line} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke"/></svg>:<small className="pl39-hist-empty">collecting…</small>}</div>
 </div>
}

export default function PerformanceLab({hardware=null,dashboard=null,online=true,refreshSeconds=5}:{hardware?:Hardware;dashboard?:Dashboard;online?:boolean;refreshSeconds?:number}){
 const [caps,setCaps]=useState<{models:string[];devices:string[];available:boolean}|null>(null),[file,setFile]=useState<File|null>(null),[model,setModel]=useState('yolo11n.pt'),[device,setDevice]=useState('cpu'),[confidence,setConfidence]=useState(()=>readPreferences().confidence),[iou,setIou]=useState(()=>readPreferences().iou),[resolution,setResolution]=useState(()=>readPreferences().resolution),[repeats,setRepeats]=useState(3),[busy,setBusy]=useState(false),[error,setError]=useState(''),[rows,setRows]=useState<Result[]>([])
 const [preview,setPreview]=useState(''),[cpuHist,setCpuHist]=useState<number[]>([]),[memHist,setMemHist]=useState<number[]>([]),[dragging,setDragging]=useState(false)
 const previewUrl=useRef('')
 useEffect(()=>{const c=new AbortController();fetch('/api/benchmark/capabilities',{signal:c.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(setCaps).catch(()=>{if(!c.signal.aborted)setError('Hardware capabilities unavailable')});return()=>c.abort()},[])
 // Keep a short local history of the host telemetry App already polls.
 useEffect(()=>{if(!hardware)return;setCpuHist(h=>[...h.slice(-59),hardware.cpu_percent]);setMemHist(h=>[...h.slice(-59),hardware.memory_percent])},[hardware])
 useEffect(()=>()=>{if(previewUrl.current)URL.revokeObjectURL(previewUrl.current)},[])
 function pick(f:File|null){setFile(f);setRows([]);if(previewUrl.current)URL.revokeObjectURL(previewUrl.current);previewUrl.current=f?URL.createObjectURL(f):'';setPreview(previewUrl.current)}
 async function run(){if(!file||busy)return;setBusy(true);setError('');try{const body=new FormData();body.append('file',file);for(const [k,v] of Object.entries({model,device,confidence,iou,resolution,repeats}))body.append(k,String(v));const r=await fetch('/api/benchmark',{method:'POST',body});const d=await r.json();if(!r.ok)throw Error(typeof d.detail==='string'?d.detail:'Benchmark failed');setRows(old=>[...old,d].slice(-12))}catch(e){setError(e instanceof Error?e.message:'Benchmark failed')}finally{setBusy(false)}}
 const latest=rows[rows.length-1],max=Math.max(1,...rows.map(r=>r.mean_ms)),best=rows.length?Math.min(...rows.map(r=>r.mean_ms)):0
 const exportRows=()=>rows.map(({annotated_image,...r})=>r)
 const devices=caps?.devices??[]
 const accel=hardware?.acceleration??'Unavailable'

 return <div className="report-studio pl39">
  {/* Host */}
  <section className="panel pl39-host">
   <div className="pl39-head"><span className="pl39-head-icon"><Server size={17}/></span><div><small>LOCAL INFERENCE HOST</small><h2>System telemetry</h2></div><span className={'pl39-live'+(online?'':' off')}><i/>{online?'Live · '+refreshSeconds+' s refresh':'Backend offline'}</span></div>
   <div className="pl39-host-grid">
    <Ring value={hardware?.cpu_percent} label="CPU utilization" color="#42d8ef" history={cpuHist}/>
    <Ring value={hardware?.memory_percent} label="Memory utilization" color="#b39aff" history={memHist}/>
    <div className="pl39-facts">
     {([[Cpu,'Platform',hardware?hardware.platform+' · '+hardware.architecture:'Unavailable'],[MemoryStick,'Installed RAM',hardware?hardware.memory_total_gb+' GB':'Unavailable'],[Zap,'Accelerator',accel],[HardDrive,'Engine',dashboard?dashboard.engine_status==='ready'?'Model loaded'+(dashboard.device?' · '+dashboard.device.toUpperCase():''):dashboard.engine_status==='loading'?'Loading model…':dashboard.engine_status.replaceAll('_',' '):'Unavailable']] as const).map(([Icon,k,v])=><div key={k}><Icon size={14}/><small>{k}</small><b>{v}</b></div>)}
     <div className="pl39-devices"><small>Benchmark devices</small><span>{devices.length?devices.map(d=><em key={d} className={d==='cpu'?'':'accel'}>{d.toUpperCase()}</em>):<em>None reported</em>}</span></div>
    </div>
   </div>
  </section>

  {/* Benchmark form */}
  <section className="panel pl39-bench">
   <div className="pl39-head"><span className="pl39-head-icon"><Gauge size={17}/></span><div><small>AI ENGINE / MODEL BENCHMARK</small><h2>Model experiment workstation</h2></div></div>
   <p className="pl39-sub">One warm-up, then measured predictions on the same image. Model loading is measured separately. Nothing here changes the models or defaults used by the studios.</p>
   <div className="pl39-bench-grid">
    <label className={'pl39-drop'+(dragging?' over':'')+(busy?' disabled':'')} onDragOver={e=>{if(!busy){e.preventDefault();setDragging(true)}}} onDragLeave={()=>setDragging(false)} onDrop={e=>{e.preventDefault();setDragging(false);const f=e.dataTransfer.files?.[0];if(f&&!busy&&/^image\/(jpeg|png|webp)$/.test(f.type))pick(f);else if(f)setError('Use a JPEG, PNG or WebP image')}}>
     <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e=>pick(e.target.files?.[0]??null)}/>
     {preview?<img src={preview} alt="Benchmark input"/>:<span className="pl39-drop-empty"><ImageIcon size={26}/><b>Drop an image or click to choose</b><small>JPEG, PNG or WebP · the same image is used for every run</small></span>}
     {file&&<span className="pl39-file"><Upload size={12}/>{file.name}</span>}
    </label>
    <fieldset disabled={busy} className="pl39-form">
     <div className="pl39-field"><small>Model</small><div className="pl39-seg">{(caps?.models??['yolo11n.pt']).map(m=><button type="button" key={m} aria-pressed={model===m} onClick={()=>setModel(m)}><b>{m.replace('.pt','')}</b><small>{MODEL_HINT[m]??''}</small></button>)}</div></div>
     <div className="pl39-row">
      <div className="pl39-field"><small>Device</small><div className="pl39-seg compact">{devices.length?devices.map(d=><button type="button" key={d} aria-pressed={device===d} onClick={()=>setDevice(d)}>{d.toUpperCase()}</button>):<span className="pl39-muted">No devices reported</span>}</div></div>
      <div className="pl39-field"><small>Resolution</small><div className="pl39-seg compact">{[320,480,640,960].map(n=><button type="button" key={n} aria-pressed={resolution===n} onClick={()=>setResolution(n)}>{n}</button>)}</div></div>
     </div>
     <div className="pl39-row">
      <label className="pl39-field"><small>Confidence <b>{confidence.toFixed(2)}</b></small><input type="range" min=".05" max=".95" step=".05" value={confidence} onChange={e=>setConfidence(+e.target.value)}/></label>
      <label className="pl39-field"><small>IoU <b>{iou.toFixed(2)}</b></small><input type="range" min=".1" max=".95" step=".05" value={iou} onChange={e=>setIou(+e.target.value)}/></label>
      <div className="pl39-field"><small>Measured runs</small><div className="pl39-stepper"><button type="button" aria-label="Fewer runs" onClick={()=>setRepeats(r=>Math.max(1,r-1))}>−</button><input aria-label="Measured runs" type="number" min="1" max="10" value={repeats} onChange={e=>setRepeats(Math.max(1,Math.min(10,Math.round(+e.target.value)||1)))}/><button type="button" aria-label="More runs" onClick={()=>setRepeats(r=>Math.min(10,r+1))}>+</button></div></div>
     </div>
     <div className="pl39-run"><button className="detect-button" disabled={busy||!file||!caps?.devices.includes(device)} onClick={()=>void run()}><Play size={14}/>{busy?'Benchmark running…':'Run benchmark'}</button><small>{busy?'First run may download weights. Other inference requests wait meanwhile.':!file?'Choose an image to enable the benchmark.':`${model.replace('.pt','')} · ${device.toUpperCase()} · ${resolution}px · ${repeats} run${repeats===1?'':'s'}`}</small></div>
    </fieldset>
   </div>
   {error&&<p role="alert" className="detect-error">{error}</p>}
  </section>

  {/* Latest result */}
  {latest&&<>
   <div className="pl39-kpis">{([[Timer,'Mean latency',latest.mean_ms+' ms','#42d8ef'],[Gauge,'Throughput',latest.throughput+' img/s','#63d9a6'],[HardDrive,'Model load',latest.load_ms+' ms','#b39aff'],[Boxes,'Objects',String(latest.count),'#e2bd77']] as const).map(([Icon,k,v,c])=><div className="card pl39-kpi" key={k} style={{'--c':c} as React.CSSProperties}><small><Icon size={13}/>{k}</small><strong>{v}</strong></div>)}</div>
   <div className="pl39-result">
    <section className="panel"><div className="pl39-head"><span className="pl39-head-icon"><ImageIcon size={16}/></span><div><small>LATEST RUN</small><h2>Annotated inference</h2></div><a className="secondary-button" href={latest.annotated_image} download="benchmark.jpg"><Download size={13}/>Save image</a></div><img className="annotated pl39-img" src={latest.annotated_image} alt="Benchmark detection output"/><div className="pl39-objects">{latest.objects.map((o,i)=><span key={i}>{o.label}<b>{(o.confidence*100).toFixed(0)}%</b></span>)}</div></section>
    <section className="panel"><div className="pl39-head"><span className="pl39-head-icon"><Timer size={16}/></span><div><small>{latest.model.replace('.pt','')} · {latest.device.toUpperCase()} · {latest.resolution}px</small><h2>Latency per run</h2></div></div>{latest.samples_ms.map((v,i)=><div className="pl39-sample" key={i}><span>Run {i+1}</span><i><em style={{width:100*v/Math.max(1,...latest.samples_ms)+'%'}}/></i><b>{v.toFixed(1)} ms</b></div>)}<div className="pl39-minmax"><span>min <b>{latest.min_ms} ms</b></span><span>mean <b>{latest.mean_ms} ms</b></span><span>max <b>{latest.max_ms} ms</b></span></div></section>
   </div>
  </>}

  {/* Comparison */}
  <section className="panel"><div className="pl39-head"><span className="pl39-head-icon"><Trophy size={16}/></span><div><small>EXPERIMENTS</small><h2>Experiment comparison</h2></div><small className="pl39-aside">{rows.length}/12 runs kept</small></div>
   <p className="pl39-sub">Repeat with different settings on the same image. Throughput is the reciprocal of mean prediction time, not live video FPS or accuracy.</p>
   <div className="history-scroll"><table className="history-table pl39-table"><thead><tr>{['#','Model','Device','Size','Conf','IoU','Runs','Mean latency','vs fastest','Min','Max','Img/s','Objects'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>
    {!rows.length&&<tr><td colSpan={13} className="empty30">No experiments yet — choose an image and run a benchmark to start comparing models, devices and sizes.</td></tr>}
    {rows.map((r,i)=><tr key={i} className={r.mean_ms===best&&rows.length>1?'best':''}><td>{i+1}</td><td><b>{r.model.replace('.pt','')}</b></td><td>{r.device.toUpperCase()}</td><td>{r.resolution}</td><td>{r.confidence}</td><td>{r.iou}</td><td>{r.repeats}</td><td><div className="pl39-cellbar"><i style={{width:100*r.mean_ms/max+'%'}}/><span>{r.mean_ms} ms</span></div></td><td>{r.mean_ms===best?<span className="pl39-best"><Trophy size={11}/>fastest</span>:'×'+(r.mean_ms/best).toFixed(2)}</td><td>{r.min_ms}</td><td>{r.max_ms}</td><td>{r.throughput}</td><td>{r.count}</td></tr>)}
   </tbody></table></div>
   <div className="pl39-actions"><button className="secondary-button" disabled={!rows.length||busy} onClick={()=>downloadBlob(new Blob([JSON.stringify(exportRows(),null,2)],{type:'application/json'}),'benchmark.json')}><FileJson size={13}/>Export JSON</button><button className="secondary-button" disabled={!rows.length||busy} onClick={()=>downloadBlob(new Blob([['model,device,resolution,confidence,iou,repeats,mean_ms,min_ms,max_ms,throughput,count',...rows.map(r=>[r.model,r.device,r.resolution,r.confidence,r.iou,r.repeats,r.mean_ms,r.min_ms,r.max_ms,r.throughput,r.count].join(','))].join('\n')],{type:'text/csv'}),'benchmark.csv')}><FileSpreadsheet size={13}/>Export CSV</button><button className="secondary-button" disabled={busy||!rows.length} onClick={()=>setRows([])}><Trash2 size={13}/>Clear comparison</button></div>
  </section>
 </div>
}
