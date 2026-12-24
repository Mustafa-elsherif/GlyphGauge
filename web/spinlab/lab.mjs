import {sample,distance} from './measure.mjs'
let seed=17
import {sweep,qasm} from './engine.mjs'
const $=id=>document.getElementById(id), percent=x=>(x*100).toFixed(2)+'%'
function save(text,name) {
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}))
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function render(cases){
  const ref=cases.find(c=>c.state===$('state').value&&c.h===+$('h').value&&c.t===+$('t').value)
  const cap=+$('limit').value/8,p=+$('p').value/1000
  const rows=sweep(ref,cap,p), best=rows[0]
  $('noise').textContent=percent(p)
  $('answer').innerHTML='<strong>'+percent(best.fidelity)+'</strong>Best fidelity · '+(best.order===1?'First order':'Symmetric split')+' · '+best.steps+' steps · '+8*best.steps+' CNOTs'
  $('bars').replaceChildren()
  for(let n=1;n<=cap;n++){
    const pair=rows.filter(r=>r.steps===n).sort((a,b)=>a.order-b.order)
    const btn=document.createElement('button')
    const info='Step '+n+' · First '+percent(pair[0].fidelity)+' · Symmetric '+percent(pair[1].fidelity)
    btn.setAttribute('aria-label',info)
    btn.title=info
    for(const r of pair){
      const bar=document.createElement('i')
      bar.style.height=percent(r.fidelity)
      btn.append(bar)
    }
    const label=document.createElement('span')
    label.textContent=n
    btn.append(label)
    btn.onclick=()=>{
      for(const b of $('bars').children)b.setAttribute('aria-pressed',String(b===btn))
      $('detail').textContent=info
    }
    $('bars').append(btn)
  }
  $('bars').children[best.steps-1].click()
  $('counts').innerHTML='<div><span>q4…q0</span><strong>Best</strong><span>Exact</span></div>'
  best.prob.map((v,j)=>[v,j]).sort(([a],[b])=>b-a).slice(0,5).forEach(([v,j])=>{
    $('counts').innerHTML+='<div><code>'+j.toString(2).padStart(5,'0')+'</code><strong>'+percent(v)+'</strong><span>'+percent(ref.real[j]**2+ref.imag[j]**2)+'</span></div>'
  })
  function measure(){
    const shots=Number($('shots').value)
    const counts=sample(best.prob,shots,seed)
    $('gap').textContent='Seed '+seed+' · Total variation distance '+percent(distance(best.prob,counts))
    $('observations').onclick=()=>save(['basis_index,count,probability,shots,seed,h,t,p,order,steps,initial',
      ...counts.map((count,j)=>[j,count,best.prob[j],shots,seed,ref.h,ref.t,p,best.order,best.steps,ref.state==='+++++'?'plus':'wall'].join(','))
    ].join('\n'),'counts.csv')
  }
  $('resample').onclick=()=>{seed=(seed+1)>>>0;measure()}
  $('shots').onchange=measure
  measure()
  $('export').onclick=()=>save(qasm(ref,best),'spin.qasm')
  $('csv').onclick=()=>save(['initial,h,t,p,steps,order,fidelity,purity',...rows.map(r=>[ref.state==='+++++'?'plus':'wall',ref.h,ref.t,p,r.steps,r.order,r.fidelity,r.purity].join(','))].join('\n'),'sweep.csv')
  $('export').disabled=$('csv').disabled=false
}
try{
  const cases=await (await fetch('exact.json')).json()
  document.querySelector('form').oninput=()=>render(cases)
  render(cases)
}catch{
  $('answer').textContent='Unable to load the exact solutions. Serve this folder over HTTP and reload.'
}
