import {test} from 'node:test'
import assert from 'node:assert/strict'
import {report} from '../src/reportMetrics.ts'
test('class and date filters preserve frame latency and actual metadata',()=>{const r=report([{id:1,timestamp:'2026-12-01T00:00:00Z',mode:'tracking',count:3,latency_ms:20,labels:{car:2,person:1},session:'a',scores:{car:[0,0,0,0,0,0,0,0,1,1]}}],'2026-12-01','2026-12-01','car');assert.equal(r.total,2);assert.equal(r.average,20);assert.equal(r.bins[9],1);assert.equal(r.sessions.a.count,2)})
