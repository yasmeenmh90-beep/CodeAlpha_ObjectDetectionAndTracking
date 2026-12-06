import {test} from 'node:test'
import assert from 'node:assert/strict'
import {distribution,eventSeries,latencyStats,frameDensity,topLabels} from '../src/missionMetrics.ts'
test('distribution excludes zero and sorts actual counts',()=>{assert.deepEqual(distribution({car:3,person:1,truck:0}),[{label:'car',count:3,percent:75},{label:'person',count:1,percent:25}]);assert.deepEqual(distribution({}),[])})
test('event series filters mode and selects metric and latest limit',()=>{const events=[{id:1,timestamp:'a',mode:'tracking',count:2,latency_ms:10,labels:{}},{id:2,timestamp:'b',mode:'detection',count:3,latency_ms:20,labels:{}},{id:3,timestamp:'c',mode:'tracking',count:4,latency_ms:30,labels:{}}];assert.deepEqual(eventSeries(events,'tracking',1,'latency_ms'),[{id:3,time:'c',value:30}]);assert.deepEqual(eventSeries([],'all',30,'count'),[])})

test('overview latency, density and label helpers',()=>{const ev=[1,2,3,4,5,6,7,8,9,10].map(i=>({id:i,timestamp:'t',mode:'detection',count:i%3,latency_ms:i*10,labels:{person:i,car:2}}));const l=latencyStats(ev)!;assert.equal(l.mean,55);assert.equal(l.p95,100);assert.equal(l.latest,100);assert.deepEqual(frameDensity(ev),{mean:1,peak:2});assert.equal(latencyStats([]),null);assert.equal(frameDensity([]),null);assert.deepEqual(topLabels({car:2,person:5,bad:0},4),[['person',5],['car',2]]);assert.deepEqual(topLabels(undefined),[])})
