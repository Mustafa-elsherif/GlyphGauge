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
