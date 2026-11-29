import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ZoneCounter} from '../src/zoneAnalytics.ts'
const zone={left:.2,top:.2,right:.8,bottom:.8,line:.5}
const track=(x:number,y:number)=>({id:'1',label:'person',bbox:[x-1,y-1,x+1,y+1]})
test('ROI entry, exit and directional crossing',()=>{
 const c=new ZoneCounter()
 assert.equal(c.update([track(50,10)],100,100,zone).inside,0)
 assert.equal(c.update([track(50,30)],100,100,zone).entries,1)
 assert.equal(c.update([track(50,60)],100,100,zone).down,1)
 assert.equal(c.update([track(50,90)],100,100,zone).exits,1)
 assert.equal(c.update([track(50,30)],100,100,zone).up,1)
})
test('missing tracks do not count as exits; duplicate IDs count once',()=>{
 const c=new ZoneCounter()
 assert.equal(c.update([track(50,30),track(50,30)],100,100,zone).inside,1)
 const s=c.update([],100,100,zone)
 assert.equal(s.exits,0);assert.equal(s.heat.reduce((a,b)=>a+b,0),1)
})
test('line deadband suppresses jitter',()=>{
 const c=new ZoneCounter()
 c.update([track(50,40)],100,100,zone)
 assert.equal(c.update([track(50,51)],100,100,zone).down,0)
 assert.equal(c.update([track(50,60)],100,100,zone).down,1)
})
