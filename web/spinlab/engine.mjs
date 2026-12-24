// Row-major density matrix, q0 is the least significant bit.
const bits = n => n ? (n&1)+bits(n>>1) : 0
const energy = Array.from({length:32},(_,i)=>4-2*bits((i^(i>>1))&15))
export function run(ref,steps,order,p){
  if(!Number.isInteger(steps)||steps<1||steps>16||![1,2].includes(order)||!(p>=0&&p<=.5)) throw RangeError()
  const r=new Float64Array(1024), im=new Float64Array(1024)
  if(ref.state==='00111') r[7*33]=1
  else r.fill(1/32)
  const dt=ref.t/steps, a=ref.h*dt/order
  const c=Math.cos(a), s=Math.sin(a)
  function rotate(){
    // Left multiplication by RX and right multiplication by its adjoint.
    for(let mask=1;mask<1024;mask*=2){
      const v=mask<32?-s:s
      for(let i=0;i<1024;i++) if(!(i&mask)){
        const j=i|mask, x=r[i], y=im[i]
        r[i]=c*x-v*im[j]; im[i]=c*y+v*r[j]
        r[j]=c*r[j]-v*y; im[j]=c*im[j]+v*x
      }
    }
  }
  const cos=[],sin=[]
  for(let i=0;i<1024;i++){
    const x=i>>5,y=i&31, phase=dt*(energy[x]-energy[y])
    const damp=(1-2*p)**bits(x^y)
    cos.push(damp*Math.cos(phase)); sin.push(damp*Math.sin(phase))
  }
  for(let k=0;k<steps;k++){
    rotate()
    for(let i=0;i<1024;i++){
      const x=r[i]
      r[i]=x*cos[i]-im[i]*sin[i]
      im[i]=im[i]*cos[i]+x*sin[i]
    }
    if(order===2) rotate()
  }
  let fidelity=0,purity=0
  const {real:u,imag:v}=ref
  for(let i=0;i<1024;i++){
    const x=i>>5,y=i&31
    fidelity+=r[i]*(u[x]*u[y]+v[x]*v[y])+im[i]*(v[x]*u[y]-u[x]*v[y])
    purity+=r[i]**2+im[i]**2
  }
  return {steps,order,p,fidelity,purity,prob:Array.from({length:32},(_,i)=>r[33*i])}
}
export function sweep(ref,cap,p){
  const rows=[]
  for(let n=1;n<=cap;n++) for(const k of [1,2]) rows.push(run(ref,n,k,p))
  return rows.sort((a,b)=>b.fidelity-a.fidelity)
}
export function qasm(ref,{steps,order}){
  const dt=ref.t/steps
  const out=['OPENQASM 2.0;','include "qelib1.inc";','qreg q[5];','creg c[5];']
  if(ref.state==='00111') for(let j=0;j<3;j++) out.push('x q['+j+'];')
  else out.push('h q;')
  const rx='rx('+(-2*dt*ref.h/order)+') q;'
  for(let i=0;i<steps;i++){
    out.push(rx)
    for(let j=0;j<4;j++){
      const cx='cx q['+j+'],q['+(j+1)+'];'
      out.push(cx,'rz('+(-2*dt)+') q['+(j+1)+'];',cx)
    }
    if(order===2) out.push(rx)
  }
  return out.concat('measure q -> c;','').join('\n')
}
