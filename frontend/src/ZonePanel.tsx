import type {Zone,Stats} from './zoneAnalytics'
export default function ZonePanel({zone,setZone,stats,running}:{zone:Zone;setZone:(z:Zone)=>void;stats:Stats|null;running:boolean}){
 const max=Math.max(1,...(stats?.heat??[]))
 return <section className="panel zone-panel"><h2>Zone intelligence</h2><p className="subtitle">Adjust normalized ROI and horizontal counting line before starting.</p>
 <div className="zone-settings">{(['left','top','right','bottom','line'] as const).map(k=><label key={k}>{k} · {Math.round(zone[k]*100)}%<input type="range" min={k==='right'?zone.left+.05:k==='bottom'?zone.top+.05:0} max={k==='left'?zone.right-.05:k==='top'?zone.bottom-.05:1} step=".01" value={zone[k]} disabled={running} onChange={e=>setZone({...zone,[k]:Number(e.target.value)})}/></label>)}</div>
 <div className="zone-stats">{[['Inside ROI',stats?.inside],['Entries',stats?.entries],['Exits',stats?.exits],['Crossing up',stats?.up],['Crossing down',stats?.down]].map(([label,value])=><div className="card" key={label}><small>{label}</small><strong>{value??0}</strong></div>)}</div>
 <h3>Movement heatmap</h3><p className="subtitle">Relative sampled track-center observations, not unique people.</p><div className="heat-grid" role="img" aria-label="12 by 12 movement density heatmap">{Array.from({length:144},(_,i)=><span key={i} title={String(stats?.heat[i]??0)} style={{background: `rgba(212,175,103,${(stats?.heat[i]??0)/max})`}}/>)}</div></section>
}
