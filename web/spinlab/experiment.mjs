import {readFileSync,writeFileSync} from 'node:fs'
import {sweep} from './engine.mjs'
const cases=JSON.parse(readFileSync(new URL('exact.json',import.meta.url)))
const results=['initial,h,t,p,chosen_steps,chosen_order,policy,fixed4,deep16,oracle']
for(const p of [0,.005,.02]){
  const grid=cases.map(ref=>({ref,rows:sweep(ref,16,p)}))
  const train=grid.filter(x=>x.ref.h!==1),test=grid.filter(x=>x.ref.h===1)
  const score=(set,n,k)=>set.reduce((a,x)=>a+x.rows.find(r=>r.steps===n&&r.order===k).fidelity,0)/set.length
  const candidates=train[0].rows.map(({steps,order})=>[score(train,steps,order),steps,order])
  const [,n,k]=candidates.sort((a,b)=>b[0]-a[0])[0]
  console.log({p,n,k,policy:score(test,n,k),fixed4:score(test,4,2),deep16:score(test,16,2)})
  for(const x of test) results.push([x.ref.state==='00111'?'wall':'plus',1,x.ref.t,p,n,k,score([x],n,k),score([x],4,2),score([x],16,2),x.rows[0].fidelity].join(','))
}
writeFileSync(new URL('heldout.csv',import.meta.url),results.join('\n')+'\n')
