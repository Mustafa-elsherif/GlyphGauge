import {predict,explain} from './infer.mjs';
const $=id=>document.getElementById(id);
const [model,report]=await Promise.all(['model','report'].map(k=>fetch(k+'.json').then(r=>r.json())));
const pad=$('pad');
let raw=[],input=[],sample=3,last=null,timer;
const pct=v=>(v*100).toFixed(1)+'%';
const features=Array.from({length:8},()=>{
  const el=document.createElement('canvas');el.width=el.height=8;
  document.querySelector('.features').append(el);return el;
});
function paint(el,values,influence=false){
  const ctx=el.getContext('2d'),s=el.width/8;
  values.forEach((v,i)=>{
    const t=Math.min(1,Math.abs(v));
    const color=influence?(v<0?[255,130,53]:[153,119,255]):[223,233,255];
    ctx.fillStyle='rgb('+color.map((a,j)=>[22,22,37][j]*(1-t)+a*t).join(',')+')';
    ctx.fillRect((i%8)*s,Math.floor(i/8)*s,s,s);
  });
}
function update(){
  const strength=+$('noise').value/100;
  $('level').textContent=Math.round(strength*100)+'%';
  input=raw.map((x,i)=>Math.min(1,Math.max(0,x+strength*Math.sin(31.7*i+Math.sin(i*753)*43))));
  paint(pad,input);
  const {p,first}=predict(input,model),max=Math.max(...p);
  const blank=raw.every(x=>!x);
  $('digit').textContent=blank?'–':p.indexOf(max);
  $('verdict').textContent=blank?'Draw a digit':max<.9?'Review':pct(max);
  $('scores').innerHTML=p.map((v,i)=>`<div>${i}<i><b style="width:${blank?0:v*100}%"></b></i>${blank?'—':pct(v)}</div>`).join('');
  features.forEach((el,k)=>{
    const vals=Array.from(first).filter((_,i)=>i%8===k);
    paint(el,vals.map(v=>blank?0:v/(Math.max(...vals)||1)));
  });
  document.querySelectorAll('nav button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===sample)));
  clearTimeout(timer);
  timer=setTimeout(()=>{
    const map=blank?Array(64).fill(0):explain(input,model);
    const peak=Math.max(...map.map(Math.abs));
    paint($('heat'),map.map(v=>v/(peak||1)),true);
    $('impact').textContent='Largest absolute change · '+(100*peak).toFixed(2)+' percentage points';
  },65);
}
function select(i){
  sample=i;raw=i<0?Array(64).fill(0):model.examples[i].pixels.slice();$('noise').value=0;update();
}
model.examples.forEach((ex,i)=>{
  const b=document.createElement('button');b.textContent=ex.label;b.onclick=()=>select(i);
  document.querySelector('nav').append(b);
});
$('clear').onclick=()=>select(-1);
$('noise').oninput=update;
function stroke(e){
  const r=pad.getBoundingClientRect(),x=(e.clientX-r.left)*8/r.width,y=(e.clientY-r.top)*8/r.height;
  const [a,b]=last||[x,y];
  const steps=Math.max(1,Math.ceil(4*Math.hypot(a-x,b-y)));
  for(let j=0;j<=steps;j++)raw=raw.map((v,i)=>Math.max(v,Math.min(1,1.2-Math.hypot(i%8+.5-a-(x-a)*j/steps,Math.floor(i/8)+.5-b-(y-b)*j/steps))));
  last=[x,y];update();
}
pad.onpointerdown=e=>{if(sample>=0)select(-1);pad.setPointerCapture(e.pointerId);last=null;stroke(e)};
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))stroke(e)};
pad.onlostpointercapture=()=>{last=null};
document.querySelector('.stats').innerHTML=[['Logistic regression',report.logistic.accuracy],['CNN accuracy',report.cnn.accuracy],['CNN macro F1',report.cnn.macro_f1],['Gaussian noise σ 0.25',report.noisy.accuracy]].map(([k,v])=>`<div><b>${pct(v)}</b>${k}</div>`).join('');
select(3);
