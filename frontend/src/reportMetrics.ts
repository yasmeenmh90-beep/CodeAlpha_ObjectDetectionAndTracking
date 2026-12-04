export type Event={id:number;timestamp:string;mode:string;count:number;latency_ms:number;labels:Record<string,number>;session:string|null;scores:Record<string,number[]>}
export function report(rows:Event[],from:string,to:string,cls:string){
 const events=rows.filter(r=>(!from||r.timestamp.slice(0,10)>=from)&&(!to||r.timestamp.slice(0,10)<=to)&&(cls==='all'||(r.labels[cls]??0)>0))
 const labels:Record<string,number>={},bins=Array<number>(10).fill(0),days:Record<string,number>={},sessions:Record<string,{frames:number;count:number;latency:number}>={}
 let total=0,latency=0
 for(const e of events){const count=cls==='all'?e.count:e.labels[cls]??0;total+=count;latency+=e.latency_ms;const day=e.timestamp.slice(0,10);days[day]=(days[day]??0)+count
 for(const [k,v] of Object.entries(e.labels))if(cls==='all'||k===cls)labels[k]=(labels[k]??0)+v
 for(const [k,v] of Object.entries(e.scores??{}))if(cls==='all'||k===cls)v.forEach((n,i)=>{if(i<10)bins[i]+=n})
 if(e.session){const s=sessions[e.session]??={frames:0,count:0,latency:0};s.frames++;s.count+=count;s.latency+=e.latency_ms}}
 return {events,labels,bins,days,sessions,total,average:events.length?latency/events.length:0}
}
