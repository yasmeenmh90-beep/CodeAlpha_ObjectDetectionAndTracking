import {test} from 'node:test'
import assert from 'node:assert/strict'
import {report} from '../src/reportMetrics.ts'
test('class and date filters preserve frame latency and actual metadata',()=>{const r=report([{id:1,timestamp:'2026-12-01T00:00:00Z',mode:'tracking',count:3,latency_ms:20,labels:{car:2,person:1},session:'a',scores:{car:[0,0,0,0,0,0,0,0,1,1]}}],'2026-12-01','2026-12-01','car');assert.equal(r.total,2);assert.equal(r.average,20);assert.equal(r.bins[9],1);assert.equal(r.sessions.a.count,2)})
import {insights,confidenceSummary} from '../src/reportMetrics.ts'
test('analytics insights: hours, heat, modes, latency buckets and session span',()=>{
 const ev=[{id:1,timestamp:'2026-12-01T10:05:00Z',mode:'detection',count:4,latency_ms:40,labels:{person:3,car:1},session:null,scores:{}},{id:2,timestamp:'2026-12-01T10:30:00Z',mode:'tracking',count:2,latency_ms:120,labels:{car:2},session:'s',scores:{}},{id:3,timestamp:'2026-12-02T22:00:00Z',mode:'tracking',count:1,latency_ms:250,labels:{person:1},session:'s',scores:{}}]
 const r=insights(ev,'all');assert.equal(r.hours[10],6);assert.equal(r.hours[22],1);assert.equal(r.peakHour,10);assert.deepEqual(r.heat['2026-12-02'][22],1);assert.equal(r.modes.tracking.frames,2);assert.deepEqual(r.buckets,[1,0,1,1]);assert.equal(r.p95,250);assert.equal(r.sessions.s.first,'2026-12-01T10:30:00Z');assert.equal(r.sessions.s.last,'2026-12-02T22:00:00Z');assert.ok(Math.abs(r.perFrame-7/3)<1e-9)
 assert.equal(insights(ev,'car').hours[10],3);assert.equal(insights([],'all').peakHour,null)
 const c=confidenceSummary([0,0,0,0,0,0,0,1,1,2])!;assert.equal(c.total,4);assert.equal(c.mean,(75+85+95*2)/4);assert.equal(c.high,100);assert.equal(confidenceSummary(Array(10).fill(0)),null)
})
test('report mode filter keeps only the chosen pipeline',()=>{const rows=[{id:1,timestamp:'2026-12-01T00:00:00Z',mode:'tracking',count:3,latency_ms:20,labels:{car:3},session:'a',scores:{}},{id:2,timestamp:'2026-12-01T00:00:01Z',mode:'detection',count:1,latency_ms:30,labels:{car:1},session:null,scores:{}}];assert.equal(report(rows,'','','all','tracking').events.length,1);assert.equal(report(rows,'','','all','detection').total,1);assert.equal(report(rows,'','','all').events.length,2)})
