import {test} from 'node:test'
import assert from 'node:assert/strict'
import {evaluate} from '../src/alertRules.ts'
test('count and class rules',()=>{const s={count:2,latency_ms:1,objects:[{label:'car',bbox:[0,0,10,10]},{label:'person',bbox:[0,0,10,10]}]};assert.equal(evaluate({threshold:1,label:'car',severity:'warning',region:null},s).conditions.length,1);assert.equal(evaluate({threshold:2,label:'car',severity:'warning',region:null},s).conditions.length,0)})
