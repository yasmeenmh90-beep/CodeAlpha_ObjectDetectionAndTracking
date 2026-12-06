import './analytics25.css'
import './analytics37.css'
import {Fragment,useEffect,useState} from 'react'
import {Activity,Boxes,CalendarDays,Clock,Database,Download,FileJson,FileSpreadsheet,Gauge,Layers,Printer,RefreshCw,RotateCcw,ScanEye,Radar,Target,Timer,Zap} from 'lucide-react'
import type {LucideIcon} from 'lucide-react'
import {report,insights,confidenceSummary} from './reportMetrics'
import type {Event} from './reportMetrics'
import {downloadBlob} from './studioExport'
import {iconFor} from './classIcons'

const palette=['#e2bd77','#42d8ef','#b39aff','#63d9a6','#ff8799','#f5a76c']
const tone=(ms:number)=>ms<60?'#4ade80':ms<150?'#fbbf24':'#ff7a8a'

function Bars({values,labels,color,height=150,width=600,format=(v:number)=>v.toLocaleString(),highlight}:{values:number[];labels:string[];color:string;height?:number;width?:number;format?:(v:number)=>string;highlight?:number|null}){
 const max=Math.max(1,...values),w=width,gap=values.length>20?3:8,bw=(w-40-gap*(values.length-1))/Math.max(1,values.length)
 return <svg viewBox={`0 0 ${w} ${height+26}`} className="an37-chart" role="img" aria-label="Bar chart">
  {[0,.5,1].map(f=><g key={f}><line x1="34" x2={w} y1={height-f*(height-12)} y2={height-f*(height-12)} stroke="#ffffff12" strokeDasharray="3 4"/><text x="28" y={height-f*(height-12)+3} textAnchor="end" fontSize="10" fill="#7f8ba0">{format(Math.round(max*f))}</text></g>)}
  {values.map((v,i)=>{const h=Math.max(v>0?2:0,v/max*(height-12)),x=40+i*(bw+gap);return <g key={i}><rect x={x} y={height-h} width={bw} height={h} rx={Math.min(4,bw/3)} fill={color} opacity={highlight===undefined||highlight===null||highlight===i?.9:.45}><title>{labels[i]} · {format(v)}</title></rect>{labels[i]&&<text x={x+bw/2} y={height+16} textAnchor="middle" fontSize="10" fill="#7f8ba0">{labels[i]}</text>}</g>})}
 </svg>
}
function Line({values,mean,p95}:{values:number[];mean:number;p95:number}){
 const max=Math.max(1,p95*1.1,...values),H=150,pts=values.map((v,i)=>[40+i*555/Math.max(1,values.length-1),H-v/max*(H-14)])
 const y=(v:number)=>H-v/max*(H-14)
 return <svg viewBox="0 0 600 176" className="an37-chart" role="img" aria-label="Latency per frame">
  <defs><linearGradient id="an37lat" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#42d8ef" stopOpacity=".3"/><stop offset="1" stopColor="#42d8ef" stopOpacity="0"/></linearGradient></defs>
  {[0,.5,1].map(f=><g key={f}><line x1="34" x2="600" y1={H-f*(H-14)} y2={H-f*(H-14)} stroke="#ffffff12" strokeDasharray="3 4"/><text x="28" y={H-f*(H-14)+3} textAnchor="end" fontSize="10" fill="#7f8ba0">{Math.round(max*f)}</text></g>)}
  {pts.length>1&&<polygon points={`40,${H} `+pts.map(p=>p.join(',')).join(' ')+` ${pts[pts.length-1][0]},${H}`} fill="url(#an37lat)"/>}
  <polyline points={pts.map(p=>p.join(',')).join(' ')} fill="none" stroke="#42d8ef" strokeWidth="1.8" strokeLinejoin="round"/>
  {values.length>0&&<><line x1="40" x2="595" y1={y(mean)} y2={y(mean)} stroke="#e2bd77" strokeDasharray="6 4"/><text x="595" y={y(mean)-4} textAnchor="end" fontSize="10" fill="#e2bd77">mean {mean.toFixed(0)} ms</text><line x1="40" x2="595" y1={y(p95)} y2={y(p95)} stroke="#ff8799" strokeDasharray="2 4"/><text x="595" y={y(p95)-4} textAnchor="end" fontSize="10" fill="#ff8799">p95 {p95.toFixed(0)} ms</text></>}
  <text x="40" y="170" fontSize="10" fill="#7f8ba0">Oldest</text><text x="595" y="170" textAnchor="end" fontSize="10" fill="#7f8ba0">Newest</text>
 </svg>
}
function Head({kicker,title,icon:Icon,children}:{kicker:string;title:string;icon:LucideIcon;children?:React.ReactNode}){return <div className="an37-head"><span className="an37-head-icon"><Icon size={16}/></span><div><small>{kicker}</small><h2>{title}</h2></div>{children}</div>}

export default function ReportStudio(){const [rows,setRows]=useState<Event[]>([]),[error,setError]=useState(''),[loaded,setLoaded]=useState(false),[from,setFrom]=useState(''),[to,setTo]=useState(''),[cls,setCls]=useState('all'),[mode,setMode]=useState('all'),[preview,setPreview]=useState(false),[rev,setRev]=useState(0),[allClasses,setAllClasses]=useState(false),[allSessions,setAllSessions]=useState(false)
 useEffect(()=>{const c=new AbortController();let active=true;fetch('/api/analytics/report',{signal:c.signal}).then(r=>{if(!r.ok)throw Error('Report API unavailable');return r.json()}).then(d=>{if(active){setRows(d);setLoaded(true);setError('')}}).catch(()=>{if(active)setError('Report unavailable; previous snapshot retained')});return()=>{active=false;c.abort()}},[rev])
 const m=report(rows,from,to,cls,mode),x=insights(m.events,cls),conf=confidenceSummary(m.bins)
 const classes=Array.from(new Set(rows.flatMap(r=>Object.keys(r.labels)))).sort(),days=Object.entries(m.days).sort(),labels=Object.entries(m.labels).sort((a,b)=>b[1]-a[1]),total=labels.reduce((n,[,v])=>n+v,0),sessions=Object.entries(m.sessions)
 let offset=0;const gradient=labels.map(([,n],i)=>{const start=offset;offset+=100*n/Math.max(1,total);return palette[i%palette.length]+' '+start+'% '+offset+'%'}).join(',')
 const latestDay=rows.length?rows[rows.length-1].timestamp.slice(0,10):''
 const shiftDay=(d:string,n:number)=>{const t=new Date(d+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)}
 const presets:[string,string,string][]=latestDay?[['All time','',''],['Latest day',latestDay,latestDay],['Last 7 days',shiftDay(latestDay,-6),latestDay]]:[]
 const activePreset=presets.find(([,f,t])=>f===from&&t===to)?.[0]
 const heatDays=Object.keys(x.heat).sort().slice(-14),heatMax=Math.max(1,...heatDays.flatMap(d=>x.heat[d]))
 const sortedSessions=sessions.slice().sort((a,b)=>b[1].frames-a[1].frames),shownSessions=allSessions?sortedSessions:sortedSessions.slice(0,8),sessMax=Math.max(1,...sessions.map(([,s])=>s.count))
 const shownLabels=allClasses?labels:labels.slice(0,8)
 const modeEntries=Object.entries(x.modes).sort((a,b)=>b[1].frames-a[1].frames),frames=m.events.length
 const span=(a:string,b:string)=>{const s=(Date.parse(b)-Date.parse(a))/1000;return s<60?Math.round(s)+' s':s<3600?Math.round(s/60)+' min':(s/3600).toFixed(1)+' h'}
 function csv(){const q=(v:unknown)=>'"'+String(v??'').replaceAll('"','""')+'"';downloadBlob(new Blob([[['id','timestamp','mode','observations','latency_ms','session'].join(','),...m.events.map(e=>[e.id,e.timestamp,e.mode,cls==='all'?e.count:e.labels[cls],e.latency_ms,e.session].map(q).join(','))].join('\n')],{type:'text/csv'}),'visiontrack-report.csv')}
 function pdf(){const win=window.open('','_blank');if(!win){setError('Allow popups to print the report');return}const doc=win.document;doc.title='VisionTrack Intelligence Report';const style=doc.createElement('style');style.textContent='body{font:14px Arial;color:#18202b;margin:40px}h1{color:#84652e}table{border-collapse:collapse;width:100%}td,th{padding:8px;border-bottom:1px solid #ddd;text-align:left}';doc.head.append(style);const content=document.getElementById('report-preview-content');if(content){const copy=content.cloneNode(true) as HTMLElement;copy.hidden=false;doc.body.append(copy);}win.focus();win.print()}
 const kpis:[string,string,string,LucideIcon][]=[
  ['Matching frames',frames.toLocaleString(),days.length?days.length+' observed day'+(days.length===1?'':'s'):'No data',Database],
  ['Observations',m.total.toLocaleString(),x.perFrame.toFixed(1)+' per frame on average',Boxes],
  ['Classes detected',String(labels.length),labels[0]?'Most frequent: '+labels[0][0]:'—',Layers],
  ['Mean latency',m.average.toFixed(1)+' ms','p95 '+x.p95.toFixed(0)+' ms',Timer],
  ['Mean confidence',conf?conf.mean.toFixed(0)+'%':'—',conf?conf.high.toFixed(0)+'% of scores ≥ 70%':'No score metadata',Target],
  ['Tracking sessions',String(sessions.length),x.peakHour!==null?'Busiest hour '+String(x.peakHour).padStart(2,'0')+':00 UTC':'—',Radar],
 ]

 return <div className="report-studio analytics25 an37">
  <section className="panel an37-hero">
   <div className="an37-hero-top"><div><small className="section-kicker">VISIONTRACK / INTELLIGENCE REPORTING</small><h2>Intelligence Analytics</h2><p>Detection activity, model performance and session insights from retained inference events.</p></div>
    <div className="an37-hero-actions"><button className="secondary-button" onClick={()=>setRev(n=>n+1)}><RefreshCw size={14}/>Refresh</button><button className="secondary-button" disabled={!from&&!to&&cls==='all'&&mode==='all'} onClick={()=>{setFrom("");setTo("");setCls("all");setMode('all')}}><RotateCcw size={14}/>Reset filters</button></div></div>
   <div className="an37-filters">
    <div className="an37-presets" role="group" aria-label="Date range">{presets.map(([name,f,t])=><button key={name} aria-pressed={activePreset===name} onClick={()=>{setFrom(f);setTo(t)}}><CalendarDays size={13}/>{name}</button>)}</div>
    <label>From (UTC)<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label>
    <label>To (UTC)<input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label>
    <label>Class<select value={cls} onChange={e=>setCls(e.target.value)}><option value="all">All classes</option>{classes.map(c=><option key={c}>{c}</option>)}</select></label>
    <label>Pipeline<select value={mode} onChange={e=>setMode(e.target.value)}><option value="all">Detection + tracking</option><option value="detection">Detection only</option><option value="tracking">Tracking only</option></select></label>
   </div>
   {error&&<p role="alert" className="detect-error">{error}</p>}
   <small className="an37-meta">{loaded?rows.length.toLocaleString()+' retained events · '+frames.toLocaleString()+' match the filters':'Loading report data'} · UTC dates · observations are not unique objects</small>
  </section>

  <div className="an37-kpis">{kpis.map(([k,v,sub,Icon],i)=><article className="card an37-kpi" key={k} style={{'--c':palette[i%palette.length]} as React.CSSProperties}><div><span><Icon size={15}/></span>{k}</div><strong>{loaded?v:'—'}</strong><small>{loaded?sub:''}</small></article>)}</div>

  {loaded&&!frames?<section className="panel an37-empty"><ScanEye size={28}/><b>No events match these filters</b><small>Widen the date range, choose another class, or run detection to record new events.</small></section>:<>
  <div className="an37-cols">
  <div className="an37-col">
   <section className="panel"><Head kicker="ACTIVITY" title={days.length===1?'Observations by hour · UTC':'Daily observations'} icon={Activity}><small className="an37-aside">{days.length?days[0][0]+(days.length>1?' — '+days[days.length-1][0]:''):''}</small></Head>
    {days.length===1?<Bars values={x.hours} labels={x.hours.map((_,h)=>h%3===0?String(h).padStart(2,'0'):'')} color="#b39aff" highlight={x.peakHour}/>:<Bars values={days.map(d=>d[1])} labels={days.map(([d])=>days.length>12?'':d.slice(5))} color="#b39aff"/>}
    <small className="an37-note">{days.length===1?'Single observed day: hourly view. Highlighted bar is the busiest hour.':'Observed days only; days without events are not shown.'}</small>
   </section>
   <section className="panel"><Head kicker="WHEN DETECTIONS HAPPEN" title="Activity heatmap · day × hour (UTC)" icon={Clock}><small className="an37-aside">{heatDays.length>13?'latest 14 days':''}</small></Head>
    <div className="an37-heat" style={{gridTemplateColumns:`72px repeat(24,1fr)`}}>
     <span/>{Array.from({length:24},(_,h)=><small key={h} className="an37-heat-h">{h%3===0?String(h).padStart(2,'0'):''}</small>)}
     {heatDays.map(d=><Fragment key={d}><small className="an37-heat-d">{d.slice(5)}</small>{x.heat[d].map((n,h)=><i key={h} title={`${d} ${String(h).padStart(2,'0')}:00 UTC · ${n.toLocaleString()} observations`} style={{background:n?`color-mix(in srgb,#42d8ef ${Math.round(15+85*n/heatMax)}%,#0b1018)`:'#ffffff06'}}/>)}</Fragment>)}
    </div>
    <div className="an37-legend"><span>Less</span>{[10,35,60,85,100].map(p=><i key={p} style={{background:`color-mix(in srgb,#42d8ef ${p}%,#0b1018)`}}/>)}<span>More</span>{x.peakHour!==null&&<b>Busiest hour overall: {String(x.peakHour).padStart(2,'0')}:00–{String((x.peakHour+1)%24).padStart(2,'0')}:00 UTC</b>}</div>
   </section>
   <section className="panel"><Head kicker="MODEL PERFORMANCE" title="Inference latency · latest 100 frames" icon={Gauge}/>
    <Line values={m.events.slice(-100).map(e=>e.latency_ms)} mean={m.average} p95={x.p95}/>
    <div className="an37-buckets">{([['< 50 ms','#4ade80'],['50–100 ms','#a3e635'],['100–200 ms','#fbbf24'],['≥ 200 ms','#ff7a8a']] as const).map(([label,c],i)=><div key={label}><small>{label}</small><b style={{color:c}}>{(x.buckets[i]/Math.max(1,frames)*100).toFixed(0)}%</b><i><em style={{width:x.buckets[i]/Math.max(1,frames)*100+'%',background:c}}/></i></div>)}</div>
    <small className="an37-note">Milliseconds per full frame, including all classes. Buckets cover every matching frame.</small>
   </section>
  </div>
  <div className="an37-col">
   <section className="panel"><Head kicker="PIPELINE MIX" title="Detection vs tracking" icon={Zap}/>
    <div className="an37-mix">{modeEntries.map(([name,s],i)=><span key={name} style={{width:s.frames/Math.max(1,frames)*100+'%',background:palette[i===0?1:2]}} title={name+' '+s.frames}/>)}</div>
    <div className="an37-mix-rows">{modeEntries.map(([name,s],i)=><div key={name}><span className="an37-mode-icon" style={{color:palette[i===0?1:2]}}>{name==='tracking'?<Radar size={15}/>:<ScanEye size={15}/>}</span><span><b>{name==='tracking'?'Tracking':name==='detection'?'Detection':name}</b><small>{s.frames.toLocaleString()} frames · {(s.frames/Math.max(1,frames)*100).toFixed(0)}%</small></span><em style={{color:tone(s.latency/s.frames)}}>{(s.latency/s.frames).toFixed(0)} ms</em></div>)}</div>
    <small className="an37-note">Mean latency per pipeline. Tracking adds association work on top of detection.</small>
   </section>
   <section className="panel an37-classes"><Head kicker="RETAINED HISTORY" title="Class distribution" icon={Layers}/>
    {total>0&&<div className="mission-donut" style={{background:'conic-gradient('+gradient+')'}}><div><strong>{total.toLocaleString()}</strong><small>observations</small></div></div>}
    <div className="an37-class-list">{shownLabels.map(([k,n],i)=>{const Icon=iconFor(k),c=palette[i%palette.length];return <div key={k} style={{'--c':c} as React.CSSProperties}><span className="an37-ci"><Icon size={14}/></span><span className="an37-cl"><b>{k}</b><i><em style={{width:Math.max(1.5,100*n/Math.max(1,labels[0]?.[1]??1))+'%'}}/></i></span><small>{n.toLocaleString()}<em>{(100*n/Math.max(1,total)).toFixed(1)}%</em></small></div>})}</div>
    {labels.length>8&&<button className="an37-link" onClick={()=>setAllClasses(v=>!v)}>{allClasses?'Show top 8':'Show all '+labels.length+' classes'}</button>}
   </section>
   <section className="panel"><Head kicker="MODEL CONFIDENCE" title="Confidence distribution" icon={Target}/>
    {conf?<><Bars values={m.bins} labels={m.bins.map((_,i)=>String(i*10))} color="#63d9a6" height={150} width={330}/><div className="an37-conf-stats"><div><small>Mean</small><b>{conf.mean.toFixed(0)}%</b></div><div><small>≥ 70%</small><b>{conf.high.toFixed(0)}%</b></div><div><small>Scores</small><b>{conf.total.toLocaleString()}</b></div></div><small className="an37-note">Score buckets of 10 percentage points. Mean uses bucket midpoints.</small></>:<p className="an37-note">No recorded confidence metadata. Run new inference.</p>}
   </section>
  </div>
  </div>

  <section className="panel"><Head kicker="TRACKING" title="Session comparison" icon={Radar}><small className="an37-aside">sorted by recorded frames</small></Head>
   {sessions.length?<div className="history-scroll"><table className="history-table an37-table"><thead><tr><th>#</th><th>Session</th><th>Frames</th><th>Observations</th><th>Per frame</th><th>Mean latency</th><th>Duration</th></tr></thead><tbody>{shownSessions.map(([id,s],i)=>{const t=x.sessions[id],ms=s.latency/s.frames;return <tr key={id}><td className="an37-rank">{i+1}</td><td title={id}><code>{id.slice(0,10)}…</code>{t&&<small>{new Date(t.first).toLocaleString()}</small>}</td><td>{s.frames.toLocaleString()}</td><td><div className="an37-cellbar"><i style={{width:100*s.count/sessMax+'%'}}/><span>{s.count.toLocaleString()}</span></div></td><td>{(s.count/s.frames).toFixed(1)}</td><td><span className="an37-pill" style={{color:tone(ms),background:tone(ms)+'1a'}}>{ms.toFixed(1)} ms</span></td><td>{t?span(t.first,t.last):'—'}</td></tr>})}</tbody></table></div>:<p className="an37-note">No session metadata yet.</p>}
   {sessions.length>8&&<button className="an37-link" onClick={()=>setAllSessions(v=>!v)}>{allSessions?'Show top 8':'Show all '+sessions.length+' sessions'}</button>}
  </section></>}

  <section className="panel"><Head kicker="SHARE" title="Report export" icon={Download}><small className="an37-aside">uses the current filters</small></Head>
   <div className="an37-export">
    <button disabled={!loaded} onClick={csv}><FileSpreadsheet size={20}/><span><b>CSV</b><small>One row per matching frame</small></span></button>
    <button disabled={!loaded} onClick={()=>downloadBlob(new Blob([JSON.stringify({filters:{from,to,cls,mode},...m},null,2)],{type:'application/json'}),'visiontrack-report.json')}><FileJson size={20}/><span><b>JSON</b><small>Filters, events and aggregates</small></span></button>
    <button disabled={!loaded} aria-pressed={preview} onClick={()=>setPreview(v=>!v)}><Printer size={20}/><span><b>{preview?'Hide':'Show'} printable report</b><small>Preview, then print or save as PDF</small></span></button>
   </div>
   {preview&&<button className="detect-button an37-print" onClick={pdf}><Printer size={14}/>Print / Save PDF</button>}
   <div id="report-preview-content" hidden={!preview} className="an37-preview"><h1>VisionTrack AI — Intelligence Report</h1><p>UTC period: {from||'All'} to {to||'All'} · Class: {cls} · Pipeline: {mode}</p><p>Frames: {m.events.length} · Observations: {m.total} · Mean latency: {m.average.toFixed(2)} ms · p95: {x.p95.toFixed(0)} ms</p><h2>Class breakdown</h2><table><tbody>{labels.map(([k,n])=><tr key={k}><td>{k}</td><td>{n}</td></tr>)}</tbody></table><h2>Session summary</h2><table><tbody>{sessions.map(([id,s])=><tr key={id}><td>{id}</td><td>{s.frames} frames</td><td>{s.count} observations</td></tr>)}</tbody></table><p>Retained sampled inference events; missing historical metadata excluded from confidence and session summaries.</p></div>
  </section>
 </div>
}
