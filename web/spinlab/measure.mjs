// Deterministic inverse-CDF draws. Each shot samples the same prepared state.
export function sample(prob, shots, seed) {
  if (!Number.isInteger(shots) || shots < 1 || shots > 16384 ||
      !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff ||
      prob.length !== 32 || prob.some(p => !Number.isFinite(p) || p < -1e-10) ||
      Math.abs(prob.reduce((a,b)=>a+b,0)-1) > 1e-9) throw RangeError('Invalid distribution or shot settings')
  const counts = Array(32).fill(0)
  let state = seed
  for (let i=0; i<shots; i++) {
    state = (Math.imul(1664525,state) + 1013904223) >>> 0
    let u = state / 4294967296
    let j = 0
    while (j < 31 && u >= prob[j]) u -= prob[j++]
    counts[j]++
  }
  return counts
}

export function distance(prob, counts) {
  const total = counts.reduce((a,b)=>a+b,0)
  return prob.reduce((sum,p,i)=>sum+Math.abs(p-counts[i]/total),0)/2
}
