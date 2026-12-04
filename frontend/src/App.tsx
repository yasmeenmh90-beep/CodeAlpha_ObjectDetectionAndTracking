import SettingsStudio from './SettingsStudio'
import {readPreferences,savePreferences} from './preferences'
import type {Preferences} from './preferences'
import Analytics from './Analytics'
import ZoneStudio from './ZoneStudio'
import TrackingLab from './TrackingLab'
import VideoStudio from './VideoStudio'
import DetectionLab from './DetectionLab'
import { useEffect, useState } from 'react'
import { Search, ChevronRight, Command, X, Activity, BarChart3, Camera, CircleDot, Cpu, Database, Film, LayoutDashboard, Menu, Radar, ScanEye, Settings2, SlidersHorizontal, Video, HardDrive } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

type Dashboard = { total_detections: number; active_tracks: number; processed_frames: number; fps: number; sessions: number; engine_status: string }
type Hardware = { platform: string; architecture: string; cpu_percent: number; memory_percent: number; memory_total_gb: number; acceleration: string }
const sections: { title: string; icon: LucideIcon; description: string }[] = [
  { title: 'Overview', icon: LayoutDashboard, description: 'Computer vision operations at a glance' },
  { title: 'Live Studio', icon: Camera, description: 'Live webcam object detection' },
  { title: 'Video Intelligence', icon: Video, description: 'Sampled-frame detection from local video' },
  { title: 'Tracking Lab', icon: Radar, description: 'Persistent tracking IDs and trajectories' },
  { title: 'Zone Intelligence', icon: CircleDot, description: 'Region-of-interest analytics and crossing counts' },
  { title: 'Analytics', icon: BarChart3, description: 'Stored object statistics and trends' },
  { title: 'Model Playground', icon: SlidersHorizontal, description: 'YOLO image detection and confidence controls' },
  { title: 'System Monitor', icon: Activity, description: 'Live host resource telemetry' },
  { title: 'Detection History', icon: Database, description: 'Stored inference events and CSV export' },
  { title: 'Settings', icon: Settings2, description: 'Workspace appearance and inference defaults' },
]

export default function App() {
  const [preferences,setPreferences]=useState<Preferences>(readPreferences)
  function updatePreferences(p:Preferences){setPreferences(p);savePreferences(p)}
  const [selected, setSelected] = useState('Overview')
  const [palette,setPalette]=useState(false)
  const [query,setQuery]=useState('')
  useEffect(()=>{const handler=(e:KeyboardEvent)=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setPalette(v=>!v)}if(e.key==='Escape')setPalette(false)};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[])
  function navigate(title:string){setSelected(title);setPalette(false);setQuery('')}
  const [compact, setCompact] = useState(false)
  const [online, setOnline] = useState(false)
  const [dashboard, setDashboard] = useState<Dashboard | null>(null)
  const [hardware, setHardware] = useState<Hardware | null>(null)
  useEffect(() => {
    let active = true
    async function refresh() {
      try {
        const responses = await Promise.all(['/api/health', '/api/dashboard', '/api/system'].map(path => fetch(path)))
        if (!responses.every(response => response.ok)) throw Error('Backend offline')
        const [health, metrics, system] = await Promise.all(responses.map(response => response.json()))
        if (active) { setOnline(health.status === 'ok'); setDashboard(metrics); setHardware(system) }
      } catch {
        if (active) { setOnline(false); setDashboard(null); setHardware(null) }
      }
    }
    void refresh()
    const timer = window.setInterval(() => void refresh(), 5000)
    return () => { active = false; window.clearInterval(timer) }
  }, [])
  const page = sections.find(section => section.title === selected)!
  const PageIcon = page.icon
  const pageIndex=sections.indexOf(page)
  const accents=['gold','cyan','cyan','violet','violet','cyan','violet','cyan','gold','gold']
  const groups=[{name:'COMMAND',items:sections.slice(0,1)},{name:'VISION WORKSPACES',items:sections.slice(1,5)},{name:'INTELLIGENCE',items:sections.slice(5,9)},{name:'PREFERENCES',items:sections.slice(9)}]
  const cards = [
    { label: 'Total detections', value: dashboard?.total_detections, icon: ScanEye },
    { label: 'Processed frames', value: dashboard?.processed_frames, icon: Radar },
    { label: 'CPU utilization', value: hardware ? hardware.cpu_percent.toFixed(1)+'%' : undefined, icon: Activity },
    { label: 'Memory utilization', value: hardware ? hardware.memory_percent.toFixed(1)+'%' : undefined, icon: Film },
  ]
  return <div className={`layout ${compact ? 'compact' : ''} ${preferences.motion?'':'no-motion'} ${preferences.density==='compact'?'dense':''}`}>
    <aside className="sidebar">
      <div className="brand"><span className="logo"><ScanEye size={25}/></span>{!compact && <span className="brand-text"><b>VISIONTRACK <em>AI</em></b><small>ULTIMATE WORKSTATION</small></span>}</div>
      
      <nav aria-label="Main navigation">{groups.map(group=><div className="nav-group" key={group.name}>{!compact&&<p className="nav-label">{group.name}</p>}{group.items.map(({title,icon:Icon})=><button key={title} title={title} type="button" aria-current={selected===title?'page':undefined} className={'nav-item '+(selected===title?'current':'')} onClick={()=>navigate(title)}><Icon size={17}/>{!compact&&<><span>{title}</span>{selected===title&&<ChevronRight size={13} className="nav-arrow"/>}</>}</button>)}</div>)}</nav>
      <div className="sidebar-bottom"><Cpu size={16}/>{!compact && <span>LOCAL-FIRST · ULTIMATE</span>}</div>
    </aside>
    <div className="workspace">
      <header className="topbar"><div className="breadcrumb"><button title="Toggle navigation" aria-label="Toggle navigation" onClick={() => setCompact(!compact)}><Menu size={20}/></button><span>Workspace</span><span>/</span><b>{selected}</b></div><div className="header-actions"><button className="command-trigger" onClick={()=>setPalette(true)}><Search size={15}/><span>Find workspace</span><kbd>⌘ K</kbd></button><span role="status" className={`connect ${online ? 'online' : 'offline'}`}><span className="dot"/>{online ? 'Backend connected' : 'Backend offline'}</span></div></header>
      <main key={selected} className={"content ultimate-page accent-"+accents[pageIndex]}>
        <div className="page-heading"><div className="page-symbol"><PageIcon size={25}/></div><div><div className="eyebrow">WORKSPACE / {String(pageIndex+1).padStart(2,'0')}</div><h1>{selected}</h1><p className="subtitle">{page.description}</p></div><span className="edition-mark">ULTIMATE / 11</span></div>
        {selected === 'Overview' ? <>
          <section className="hero"><div><small>LOCAL COMPUTER VISION</small><h2>Visual intelligence, in focus.</h2><p>Launch a live stream, inspect an image or explore tracked movement.</p><div className="video-controls"><button className="detect-button" onClick={()=>setSelected('Live Studio')}>Launch live studio</button><button className="secondary-button" onClick={()=>setSelected('Model Playground')}>Analyze image</button></div></div><div className="hero-radar" aria-hidden="true"><div className="radar-sweep"/><div className="radar-ring"/><ScanEye size={54}/></div></section><div className="cards">{cards.map(({label, value, icon: Icon}) => <div key={label} className="card"><div className="card-caption">{label}<Icon size={20}/></div><strong>{value ?? '—'}</strong><small>Live workspace metric</small></div>)}</div>
          <div className="quick-launch">{sections.slice(1,5).map(({title,icon:Icon,description})=><button key={title} onClick={()=>navigate(title)}><Icon size={22}/><span><b>{title}</b><small>{description}</small></span><ChevronRight size={15}/></button>)}</div><div className="panels">
            <section className="panel"><div className="panel-head"><div><small>LIVE PIPELINE</small><h2>Detection engine</h2></div><span className="tag">STANDBY</span></div><div className="viewport"><div className="corners"><ScanEye size={62}/></div><h3>Awaiting video input</h3><p>Image inference is available in Model Playground. Open Live Studio for webcam detection.</p><small>NO ACTIVE VIDEO SOURCE</small></div></section>
            <section className="panel"><div className="panel-head"><div><small>LOCAL HARDWARE</small><h2>System intelligence</h2></div><Cpu className="gold" size={20}/></div><div className="device"><Cpu size={24}/><div><small>Compute accelerator</small><b>{hardware?.acceleration ?? 'Unavailable'}</b></div></div>
            {([{label:'CPU utilization',value:hardware?.cpu_percent},{label:'Memory utilization',value:hardware?.memory_percent}] as const).map(({label,value}) => <div className="usage" key={label}><div><span>{label}</span><b>{value === undefined ? '—' : `${value.toFixed(1)}%`}</b></div><div className="track"><span style={{width:`${value ?? 0}%`}}/></div></div>)}
            <p className="hardware"><HardDrive size={16}/>{hardware ? `${hardware.memory_total_gb} GB RAM` : 'Memory unavailable'}</p><p className="hardware"><Cpu size={16}/>{hardware ? `${hardware.platform} · ${hardware.architecture}` : 'Hardware unavailable'}</p></section>
          </div>
        </> : selected === 'Settings' ? <SettingsStudio value={preferences} onChange={updatePreferences}/> : selected === 'Analytics' ? <Analytics key="analytics"/> : selected === 'Detection History' ? <Analytics key="history" history/> : selected === 'Zone Intelligence' ? <ZoneStudio/> : selected === 'Tracking Lab' ? <TrackingLab/> : selected === 'Live Studio' ? <VideoStudio key="camera" camera/> : selected === 'Video Intelligence' ? <VideoStudio key="file" camera={false}/> : selected === 'Model Playground' ? <DetectionLab/> : selected === 'System Monitor' ? <div className="system-grid">{[{label:'CPU utilization',value:hardware?.cpu_percent,icon:Cpu},{label:'Memory utilization',value:hardware?.memory_percent,icon:HardDrive}].map(({label,value,icon:Icon})=><section className="panel gauge-panel" key={label}><Icon size={24}/><h2>{label}</h2><div className="gauge" style={{background:'conic-gradient(var(--accent) '+(value??0)+'%, #232b39 0)'}}><strong>{value===undefined?'—':value.toFixed(1)+'%'}</strong></div><small>Live host telemetry · 5 second refresh</small></section>)}<section className="panel"><h2>Host configuration</h2>{[['Platform',hardware?.platform],['Architecture',hardware?.architecture],['Installed RAM',hardware?hardware.memory_total_gb+' GB':undefined],['Acceleration',hardware?.acceleration],['Engine',dashboard?.engine_status]].map(([k,v])=><div className="setting-row" key={k}><span>{k}</span><b>{v??'Unavailable'}</b></div>)}</section></div> : <section className="panel placeholder"><PageIcon size={48} className="gold"/><h2>{selected}</h2><p>{page.description}. This feature is not yet implemented.</p><span className="tag">UPCOMING PHASE</span></section>}
        <footer>VISIONTRACK AI · CODEALPHA INTERNSHIP · TASK 04</footer>
      </main>
    </div>
    {palette&&<div className="command-backdrop" onClick={()=>setPalette(false)}><section className="command-dialog" role="dialog" aria-modal="true" aria-label="Find workspace" onClick={e=>e.stopPropagation()}><div className="command-input"><Search size={20}/><input autoFocus placeholder="Search workspaces…" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){const match=sections.find(s=>s.title.toLowerCase().includes(query.toLowerCase()));if(match)navigate(match.title)}}}/><button aria-label="Close search" onClick={()=>setPalette(false)}><X size={18}/></button></div><div className="command-results">{sections.filter(s=>s.title.toLowerCase().includes(query.toLowerCase())).map(({title,icon:Icon,description})=><button key={title} onClick={()=>navigate(title)}><Icon size={19}/><span><b>{title}</b><small>{description}</small></span><ChevronRight size={14}/></button>)}</div><small className="command-hint"><Command size={12}/> K to toggle · Esc to close · Enter to open first match</small></section></div>}
  </div>
}
