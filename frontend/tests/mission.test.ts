import {test} from 'node:test'
import assert from 'node:assert/strict'
import {distribution,eventSeries} from '../src/missionMetrics.ts'
test('distribution excludes zero and sorts actual counts',()=>{assert.deepEqual(distribution({car:3,person:1,truck:0}),[{label:'car',count:3,percent:75},{label:'person',count:1,percent:25}]);assert.deepEqual(distribution({}),[])})
test('event series filters mode and selects metric and latest limit',()=>{const events=[{id:1,timestamp:'a',mode:'tracking',count:2,latency_ms:10,labels:{}},{id:2,timestamp:'b',mode:'detection',count:3,latency_ms:20,labels:{}},{id:3,timestamp:'c',mode:'tracking',count:4,latency_ms:30,labels:{}}];assert.deepEqual(eventSeries(events,'tracking',1,'latency_ms'),[{id:3,time:'c',value:30}]);assert.deepEqual(eventSeries([],'all',30,'count'),[])})
