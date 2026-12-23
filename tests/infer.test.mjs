import test from 'node:test';
import assert from 'node:assert/strict';
import {predict,explain} from '../web/infer.mjs';
import model from '../web/model.json' with {type:'json'};
test('calibrated Python / JS parity across all classes',()=>{
 for(const ex of model.examples){
  const {p}=predict(ex.pixels,model);
  assert.ok(p.every((x,i)=>Math.abs(x-ex.expected[i])<1e-5));
  assert.ok(Math.abs(p.reduce((a,b)=>a+b)-1)<1e-10);
 }
});
test('pixel removal leaves empty cells unchanged',()=>{
 const x=model.examples[0].pixels;
 const changes=explain(x,model);
 assert.ok(changes.every((v,i)=>Number.isFinite(v)&&(x[i]||v===0)));
});
test('invalid pixel tensors rejected',()=>{
 for(const x of [[],Array(64).fill(NaN),Array(64).fill(2)])assert.throws(()=>predict(x,model));
});
