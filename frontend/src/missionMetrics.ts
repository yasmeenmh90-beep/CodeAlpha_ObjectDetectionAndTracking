export type MissionEvent={id:number;timestamp:string;mode:string;count:number;latency_ms:number;labels:Record<string,number>}
export function eventSeries(events:MissionEvent[],mode:string,limit:number,metric:'count'|'latency_ms'){
 return events.filter(e=>mode==='all'||e.mode===mode).slice(-limit).map(e=>({id:e.id,time:e.timestamp,value:e[metric]}))
}
export function distribution(labels:Record<string,number>){
 const entries=Object.entries(labels).filter(([,n])=>Number.isFinite(n)&&n>0).sort((a,b)=>b[1]-a[1])
 const total=entries.reduce((sum,[,n])=>sum+n,0)
 return entries.map(([label,count])=>({label,count,percent:count/total*100}))
}
/** Mean, p95 and latest latency across recorded events. */
export function latencyStats(events:MissionEvent[]){
 const v=events.map(e=>e.latency_ms).filter(n=>Number.isFinite(n)&&n>=0)
 if(!v.length)return null
 const s=[...v].sort((a,b)=>a-b)
 return {mean:Math.round(v.reduce((a,b)=>a+b,0)/v.length*10)/10,p95:s[Math.min(s.length-1,Math.ceil(s.length*.95)-1)],latest:v[v.length-1]}
}
/** Average objects per recorded frame, and the busiest frame. */
export function frameDensity(events:MissionEvent[]){
 if(!events.length)return null
 const counts=events.map(e=>e.count)
 return {mean:Math.round(counts.reduce((a,b)=>a+b,0)/counts.length*10)/10,peak:Math.max(...counts)}
}
/** Labels of one event sorted by count, highest first. */
export function topLabels(labels:Record<string,number>|undefined,limit=4){
 return Object.entries(labels??{}).filter(([,n])=>Number.isFinite(n)&&n>0).sort((a,b)=>b[1]-a[1]).slice(0,limit)
}
