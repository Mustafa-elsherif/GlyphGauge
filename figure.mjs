import model from './web/model.json' with {type:'json'};
import {predict,explain} from './web/infer.mjs';
import {writeFileSync} from 'node:fs';
let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 978 308" font-family="Arial,sans-serif"><title>Input, learned responses and pixel influence</title><rect width="978" height="308" rx="22" fill="#efedf8"/>';
const pixels=model.examples[3].pixels;
const {first}=predict(pixels,model);
const influence=explain(pixels,model);
function grid(values,x,size){
 const scale=Math.max(...values.map(Math.abs))||1;
 svg+='<rect x="'+x+'" y="68" width="180" height="180" rx="12" fill="#15162b"/>';
 values.forEach((v,i)=>{svg+=`<rect x="${x+10+(i%8)*size}" y="${78+Math.floor(i/8)*size}" width="19" height="19" rx="2" opacity="${Math.abs(v)/scale}" fill="${v<0?'#ff8f47':'#bda7ff'}"/>`});
}
const channel=k=>Array.from(first).filter((_,i)=>i%8===k);
['Test input','Conv 1 · filter 2','Conv 1 · filter 5','Pixel influence'].forEach((label,i)=>{
 const x=42+238*i;
 svg+=`<text x="${x}" y="45" font-size="19" fill="#282442">${label}</text>`;
 grid([pixels,channel(1),channel(4),influence][i],x,20);
});
svg+='<text x="42" y="284" font-size="16" fill="#282442">Maps individually normalized · Violet supports the prediction in the influence map. Orange opposes it.</text></svg>';
writeFileSync('vision.svg',svg);
