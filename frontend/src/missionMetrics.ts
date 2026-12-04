export type MissionEvent={id:number;timestamp:string;mode:string;count:number;latency_ms:number;labels:Record<string,number>}
export function eventSeries(events:MissionEvent[],mode:string,limit:number,metric:'count'|'latency_ms'){
 return events.filter(e=>mode==='all'||e.mode===mode).slice(-limit).map(e=>({id:e.id,time:e.timestamp,value:e[metric]}))
}
export function distribution(labels:Record<string,number>){
 const entries=Object.entries(labels).filter(([,n])=>Number.isFinite(n)&&n>0).sort((a,b)=>b[1]-a[1])
 const total=entries.reduce((sum,[,n])=>sum+n,0)
 return entries.map(([label,count])=>({label,count,percent:count/total*100}))
}
