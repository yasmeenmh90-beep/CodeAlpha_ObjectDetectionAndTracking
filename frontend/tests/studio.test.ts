import {test} from 'node:test'
import assert from 'node:assert/strict'
import {recordingFormat} from '../src/studioExport.ts'
test('recording format prefers supported webm and falls back to mp4',()=>{assert.equal(recordingFormat(m=>m==='video/webm;codecs=vp8'),'video/webm;codecs=vp8');assert.equal(recordingFormat(m=>m==='video/mp4'),'video/mp4');assert.equal(recordingFormat(()=>false),'')})
