import {test} from 'node:test'
import assert from 'node:assert/strict'
import {normalizePreferences,defaults} from '../src/preferences.ts'
test('legacy preferences migrate and invalid values are rejected',()=>{assert.deepEqual(normalizePreferences(null),defaults);const p=normalizePreferences({motion:false,density:'compact',confidence:.7,theme:'__proto__',accent:'url(x)',fontScale:999});assert.equal(p.motion,false);assert.equal(p.confidence,.7);assert.equal(p.theme,'gold');assert.equal(p.accent,'');assert.equal(p.fontScale,100)})
test('valid theme preferences round trip',()=>{const p={...defaults,theme:'emerald',accent:'#abcdef',fontScale:115,shortcuts:false};assert.deepEqual(normalizePreferences(JSON.parse(JSON.stringify(p))),p)})
