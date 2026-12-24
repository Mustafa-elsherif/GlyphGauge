import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {run,sweep,qasm} from './engine.mjs'
const cases=JSON.parse(readFileSync(new URL('exact.json',import.meta.url)))
assert.equal(cases.length,24)
for(const ref of cases){
  for(const k of [1,2]){
    const row=run(ref,4,k,.005)
    assert(Math.abs(row.fidelity-ref.benchmark[k-1])<1e-10)
    assert(Math.abs(row.prob.reduce((a,b)=>a+b)-1)<1e-10)
    assert(Math.abs(run(ref,4,k,0).purity-1)<1e-10)
    assert.equal(qasm(ref,row).match(/cx /g).length,32)
  }
  const best=sweep(ref,16,.005)[0]
  assert(best.fidelity>=Math.max(...ref.benchmark)-1e-10)
}
console.log('48 independent fidelity checks passed')

import {sample,distance} from './measure.mjs'
const p0 = [1,...Array(31).fill(0)]
assert.equal(sample(p0,1024,42)[0],1024)
assert.equal(distance(p0,sample(p0,5,42)),0)
assert.throws(()=>sample(p0,-1,0),RangeError)
assert.throws(()=>sample(Array(32).fill(.1),1,0),RangeError)
const flat = Array(32).fill(1/32)
assert.deepEqual(sample(flat,256,13),sample(flat,256,13))
assert.equal(sample(flat,8192,13).reduce((x,y)=>x+y),8192)
assert(distance(flat,sample(flat,8192,13))<.05)
