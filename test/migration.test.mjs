import test from 'node:test'
import assert from 'node:assert/strict'
import {deserialize,serialize} from '../src/core.mjs'
test('0.1.0 JSON imports still work and new exports use the current name',()=>{
  const payload={format:'ReviewNote',version:1,items:[{repo:'demo/example',sha:'a'.repeat(40),path:'README.md',plain:true,start:1,end:2,reason:'确认',suggestion:''}]}
  const values=deserialize(JSON.stringify(payload))
  assert.deepEqual(values,payload.items)
  assert.equal(JSON.parse(serialize(values)).format,'LXLineMemo')
  assert.deepEqual(deserialize(JSON.stringify({...payload,format:'XytlxLineMemo'})),values)
  assert.throws(()=>deserialize(JSON.stringify({...payload,format:'other'})))
})
