import type {Track} from './zoneAnalytics'
export type Point={x:number;y:number}
export type Region={id:string;name:string;color:string;restricted:boolean;points:Point[]}
export type CountingLine={a:Point;b:Point}
export type Config={regions:Region[];line:CountingLine|null}
export const emptyConfig:Config={regions:[],line:null}
export function contains(p:Point,points:Point[]){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside}return inside}
const cross=(a:Point,b:Point,p:Point)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x)
export function crossing(a:Point,b:Point,line:CountingLine){const s=cross(line.a,line.b,a),t=cross(line.a,line.b,b);if(s*t>=0)return 0;const u=cross(a,b,line.a),v=cross(a,b,line.b);return u*v<=0?(t>0?1:-1):0}
export type RegionStats={inside:number;entries:number;exits:number;dwell:number;alerts:number}
export type Snapshot={regions:Record<string,RegionStats>;forward:number;reverse:number;heat:number[];alerts:string[]}
export class ZoneProCounter{
 private previous=new Map<string,{point:Point;time:number;inside:Set<string>;since:Record<string,number>}>()
 private totals:Snapshot={regions:{},forward:0,reverse:0,heat:Array(400).fill(0),alerts:[]}
 update(objects:Track[],w:number,h:number,config:Config,now:number):Snapshot{
 const next=new Map<typeof objects[number]['id'],{point:Point;time:number;inside:Set<string>;since:Record<string,number>}>()
 for(const r of config.regions){const s=this.totals.regions[r.id]??={inside:0,entries:0,exits:0,dwell:0,alerts:0};s.inside=0;s.dwell=0}
 if(w>0&&h>0)for(const o of objects){if(!o.id||next.has(o.id))continue;const p={x:(o.bbox[0]+o.bbox[2])/2/w,y:o.bbox[3]/h};if(!Number.isFinite(p.x)||!Number.isFinite(p.y))continue;const old=this.previous.get(o.id),inside=new Set<string>(),since:Record<string,number>={}
 for(const r of config.regions){const s=this.totals.regions[r.id],hit=contains(p,r.points),was=old?.inside.has(r.id);if(hit){inside.add(r.id);since[r.id]=was?old!.since[r.id]:now;s.inside++;s.dwell+=Math.max(0,now-since[r.id]);if(old&&!was)s.entries++;if(r.restricted&&!was){s.alerts++;this.totals.alerts.unshift(r.name+' · '+o.label+' #'+o.id+' observed inside');this.totals.alerts.length=Math.min(30,this.totals.alerts.length)}}else if(was)s.exits++}
 if(old&&config.line){const c=crossing(old.point,p,config.line);if(c>0)this.totals.forward++;if(c<0)this.totals.reverse++}
 const x=Math.max(0,Math.min(19,Math.floor(p.x*20))),y=Math.max(0,Math.min(19,Math.floor(p.y*20)));this.totals.heat[y*20+x]++;next.set(o.id,{point:p,time:now,inside,since})}
 this.previous=next;return JSON.parse(JSON.stringify(this.totals)) as Snapshot
 }}
export function loadConfig():Config{try{const c=JSON.parse(localStorage.getItem('visiontrack.zones.v1')??'null');const point=(p:Point)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1;if(c&&Array.isArray(c.regions)&&c.regions.length<=8&&c.regions.every((r:Region)=>typeof r.id==='string'&&typeof r.name==='string'&&/^#[0-9a-f]{6}$/i.test(r.color)&&typeof r.restricted==='boolean'&&Array.isArray(r.points)&&r.points.length>=3&&r.points.length<=20&&r.points.every(point))&&(!c.line||(point(c.line.a)&&point(c.line.b))))return c}catch{}return emptyConfig}
