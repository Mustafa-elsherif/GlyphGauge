export function distance(a,b){
 let sum=0
 for(let i=0;i<64;i++)sum+=(a[i]-b[i])**2
 return sum
}
export function prepare(d){
 const byID=id=>d.samples[id][1]
 return d.query.map((id,i)=>{
   const q=byID(id)
   const base=d.base.map(b=>distance(q,byID(b)))
   const min=Math.min(...base)
   return {min,best:base.indexOf(min),regular:d.control.map(b=>distance(q,byID(b))),twins:d.twins.map(b=>distance(q,b))}
 })
}
export function predict(d,table,amount,placebo){
 if(!Number.isInteger(amount)||amount<0||amount>200||amount%10)throw Error('use ten-image blocks')
 return table.map(({min,best,regular,twins},i)=>{
   for(let j=0;j<200;j++){
     const v=j<amount?twins[j]:regular[j]
     if(v<min){min=v;best=500+j}
   }
   const twin=best>=500&&best<500+amount,j=best-500
   const source=best<500?d.base[best]:twin?d.query[j]:d.control[j]
   const guess=placebo?(best<500||twin?d.random_labels[best]:d.random_controls[j]):d.samples[source][0]
   const truth=placebo?d.random_labels[500+i]:d.samples[d.query[i]][0]
   return {index:i,source,guess,truth,min,correct:truth===guess,self:best===500+i&&twin,pixels:twin?d.twins[j]:d.samples[source][1]}
 })
}
