export type Zone = {left:number;top:number;right:number;bottom:number;line:number}
export type Track = {id:string;label:string;bbox:number[]}
export type Stats = {inside:number;entries:number;exits:number;up:number;down:number;heat:number[]}
export class ZoneCounter {
 private previous = new Map<string,{inside:boolean;side:number}>()
 private totals:Stats={inside:0,entries:0,exits:0,up:0,down:0,heat:Array(144).fill(0)}
 update(objects:Track[],width:number,height:number,zone:Zone):Stats {
  if(width<=0||height<=0)return this.totals
  const next=new Map<string,{inside:boolean;side:number}>()
  let inside=0
  for(const o of objects){
   const x=(o.bbox[0]+o.bbox[2])/2/width,y=(o.bbox[1]+o.bbox[3])/2/height
   if(!Number.isFinite(x)||!Number.isFinite(y)||next.has(o.id))continue
   const within=x>=zone.left&&x<=zone.right&&y>=zone.top&&y<=zone.bottom
   const old=this.previous.get(o.id)
   const side=Math.abs(y-zone.line)<.015?(old?.side??0):y<zone.line?-1:1
   if(within)inside++
   if(old){if(!old.inside&&within)this.totals.entries++;if(old.inside&&!within)this.totals.exits++;if(old.side===-1&&side===1)this.totals.down++;if(old.side===1&&side===-1)this.totals.up++}
   next.set(o.id,{inside:within,side})
   const col=Math.max(0,Math.min(11,Math.floor(x*12))),row=Math.max(0,Math.min(11,Math.floor(y*12)))
   this.totals.heat[row*12+col]++
  }
  this.previous=next;this.totals.inside=inside
  return {...this.totals,heat:[...this.totals.heat]}
 }
}
