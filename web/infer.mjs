// Row-major NHWC. Weights are indexed by kernel row, column, input, output.
function conv(input, channels, kernel, bias) {
  const width = bias.length, out = new Float64Array(64 * width);
  for (let y=0;y<8;y++) for(let x=0;x<8;x++){
    const dest=(y*8+x)*width;
    out.set(bias,dest);
    for(let i=0;i<3;i++) for(let j=0;j<3;j++){
      const row=y+i-1,col=x+j-1;
      if(row<0||col<0||row>=8||col>=8) continue;
      for(let c=0;c<channels;c++){
        const a=input[(row*8+col)*channels+c];
        if(!a) continue;
        const start=((i*3+j)*channels+c)*width;
        for(let k=0;k<width;k++)out[dest+k]+=a*kernel[start+k];
      }
    }
    for(let k=0;k<width;k++)out[dest+k]=Math.max(0,out[dest+k]);
  }
  return out;
}
export function predict(input,model){
  if(input.length!==64||!input.every(x=>Number.isFinite(x)&&x>=0&&x<=1))throw Error('Invalid pixels');
  const [w,b,v,d,u,e]=model.weights;
  const first=conv(input,1,w,b),last=conv(first,8,v,d);
  const scores=e.slice();
  for(let i=0;i<64;i++)for(let c=0;c<12;c++){
    const idx=((i>>4)*4+((i%8)>>1))*12+c;
    for(let k=0;k<10;k++) scores[k]+=last[i*12+c]*u[idx*10+k]/4;
  }
  const max=Math.max(...scores);
  const p=scores.map(x=>Math.exp((x-max)/model.temperature));
  const total=p.reduce((a,b)=>a+b,0);
  return {p:p.map(x=>x/total),first};
}
export function explain(input,model){
  const {p}=predict(input,model), k=p.indexOf(Math.max(...p));
  return input.map((v,i)=>{
    if(!v)return 0;
    const copy=input.slice();copy[i]=0;
    return p[k]-predict(copy,model).p[k];
  });
}
