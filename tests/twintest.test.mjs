import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {prepare,predict} from '../web/twintest/match.mjs'
const d=JSON.parse(readFileSync('web/twintest/digits.json'))
const t=prepare(d)
test('original sources are disjoint, twins are perturbed and swaps preserve both histograms',()=>{
 assert.equal(new Set([...d.base,...d.query,...d.control]).size,900)
 for(let i=0;i<200;i++){
   assert.equal(d.samples[d.control[i]][0],d.samples[d.query[i]][0])
   assert.notDeepEqual(d.twins[i],d.samples[d.query[i]][1])
 }
 for(let i=0;i<=200;i+=10){
   const labels=d.random_labels.slice(0,500+i).concat(d.random_controls.slice(i))
   for(let k=0;k<10;k++)assert.equal(labels.filter(x=>x===k).length,70)
 }
})
test('recompute all 42 Python results in the browser engine',()=>{
 for(const r of d.results[0])for(const placebo of [true,false]){
  const rows=predict(d,t,r.swaps,placebo)
  assert.equal(rows.filter(x=>x.correct).length,r[placebo?'placebo':'correct'])
  assert.equal(rows.filter(x=>x.self).length,r.self_matches)
 }
 assert.throws(()=>predict(d,t,-1,false))
})
