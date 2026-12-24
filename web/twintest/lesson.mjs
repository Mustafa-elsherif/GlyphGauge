import {prepare,predict} from './match.mjs'
const $=id=>document.getElementById(id)
const d=await (await fetch('digits.json')).json()
const table=prepare(d)
let placebo=true,rows,picked=0
function draw(name,pixels){
 const c=$(name).getContext('2d')
 pixels.forEach((v,i)=>{
   c.fillStyle='rgb('+[255-v*14,255-v*13,255-v*10].join(',')+')'
   c.fillRect(i%8,Math.floor(i/8),1,1)
 })
}
function inspect(i){
 picked=i
 const x=rows[i]
 draw('left',d.samples[d.query[i]][1]);draw('right',x.pixels)
 $('a').textContent='Label '+x.truth+' · #'+d.query[i]
 $('b').textContent='Vote '+x.guess+' · #'+x.source
 $('metric').textContent='Squared distance '+x.min
 $('stamp').textContent=x.self?'SAME SOURCE':x.correct?'CORRECT':'MISS'
 $('why').textContent=x.self?'The training neighbor was made from this exact test image. It inherited its label. This vote rewards memorization.':(x.correct?'The closest image comes from a different source but carries the same label.':'The nearest image voted for the wrong label.')+(placebo?' The answer was deliberately shuffled.':'')
 Array.from($('dots').children).forEach((b,j)=>b.classList.toggle('picked',j===i))
}
function render(){
 const n=Number($('amount').value)
 rows=predict(d,table,n,placebo)
 const correct=rows.filter(r=>r.correct).length
 const shared=rows.filter(r=>r.self).length
 const mean=d.results.reduce((s,t)=>s+t[n/10][placebo?'placebo':'correct'],0)/40
 $('accuracy').textContent=correct/2+'%'
 $('mean').textContent=mean.toFixed(2)+'%'
 $('percent').textContent=n/2+'%'
 $('count').textContent=correct+' / 200 correct · '+shared+' matched their own twin'
 $('shuffle').setAttribute('aria-pressed',String(placebo))
 $('true').setAttribute('aria-pressed',String(!placebo))
 $('dots').replaceChildren()
 for(const r of rows){
  const b=document.createElement('button')
  b.textContent=r.self?'◉':r.correct?'●':'×'
  b.setAttribute('aria-label','Test image '+(r.index+1))
  b.className=r.correct?'ok':''
  b.onclick=()=>inspect(r.index)
  $('dots').append(b)
 }
 $('find').disabled=!shared
 $('find').textContent=shared?'Find a shared source':'No own-twin matches'
 inspect(picked)
}
$('next').onclick=()=>inspect((picked+1)%rows.length)
$('find').onclick=()=>inspect(rows.find(x=>x.self&&x.index>picked)?.index??rows.find(x=>x.self).index)
$('shuffle').onclick=()=>{placebo=true;render()}
$('true').onclick=()=>{placebo=false;render()}
$('amount').oninput=render
$('clean').onclick=()=>{$('amount').value=0;render()}
render()
