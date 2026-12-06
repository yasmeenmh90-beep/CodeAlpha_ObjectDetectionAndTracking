export type Event={id:number;timestamp:string;mode:string;count:number;latency_ms:number;labels:Record<string,number>;session:string|null;scores:Record<string,number[]>}
export function report(rows:Event[],from:string,to:string,cls:string,mode='all'){
 const events=rows.filter(r=>(!from||r.timestamp.slice(0,10)>=from)&&(!to||r.timestamp.slice(0,10)<=to)&&(cls==='all'||(r.labels[cls]??0)>0)&&(mode==='all'||r.mode===mode))
 const labels:Record<string,number>={},bins=Array<number>(10).fill(0),days:Record<string,number>={},sessions:Record<string,{frames:number;count:number;latency:number}>={}
 let total=0,latency=0
 for(const e of events){const count=cls==='all'?e.count:e.labels[cls]??0;total+=count;latency+=e.latency_ms;const day=e.timestamp.slice(0,10);days[day]=(days[day]??0)+count
 for(const [k,v] of Object.entries(e.labels))if(cls==='all'||k===cls)labels[k]=(labels[k]??0)+v
 for(const [k,v] of Object.entries(e.scores??{}))if(cls==='all'||k===cls)v.forEach((n,i)=>{if(i<10)bins[i]+=n})
 if(e.session){const s=sessions[e.session]??={frames:0,count:0,latency:0};s.frames++;s.count+=count;s.latency+=e.latency_ms}}
 return {events,labels,bins,days,sessions,total,average:events.length?latency/events.length:0}
}

/** Extra Analytics insights over already-filtered events (Phase 37). */
export function insights(events:Event[],cls:string){
 const value=(e:Event)=>cls==='all'?e.count:e.labels[cls]??0
 const hours=Array<number>(24).fill(0)
 const heat:Record<string,number[]>={}
 const modes:Record<string,{frames:number;latency:number}>={}
 const lat=events.map(e=>e.latency_ms).filter(n=>Number.isFinite(n)).sort((a,b)=>a-b)
 const buckets=[0,0,0,0] // <50, 50–100, 100–200, ≥200 ms
 const sessions:Record<string,{first:string;last:string}>={}
 for(const e of events){
  const h=Number(e.timestamp.slice(11,13)),day=e.timestamp.slice(0,10),n=value(e)
  if(h>=0&&h<24){hours[h]+=n;(heat[day]??=Array<number>(24).fill(0))[h]+=n}
  const m=modes[e.mode]??={frames:0,latency:0};m.frames++;m.latency+=e.latency_ms
  buckets[e.latency_ms<50?0:e.latency_ms<100?1:e.latency_ms<200?2:3]++
  if(e.session){const s=sessions[e.session];if(!s)sessions[e.session]={first:e.timestamp,last:e.timestamp};else{if(e.timestamp<s.first)s.first=e.timestamp;if(e.timestamp>s.last)s.last=e.timestamp}}
 }
 const p95=lat.length?lat[Math.min(lat.length-1,Math.ceil(lat.length*.95)-1)]:0
 const peakHour=hours.some(n=>n>0)?hours.indexOf(Math.max(...hours)):null
 return {hours,heat,modes,p95,buckets,sessions,peakHour,perFrame:events.length?events.reduce((s,e)=>s+value(e),0)/events.length:0}
}
/** Mean confidence (bin midpoints) and the share of scores at or above 70 %. */
export function confidenceSummary(bins:number[]){
 const total=bins.reduce((a,b)=>a+b,0)
 if(!total)return null
 const mean=bins.reduce((s,n,i)=>s+n*(i*10+5),0)/total
 const high=bins.slice(7).reduce((a,b)=>a+b,0)/total*100
 return {total,mean,high}
}
