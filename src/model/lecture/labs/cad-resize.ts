import { clamp } from './lab-kit.js'

/** Linear resize with an exact stop at an interior geometric boundary. */
export function resize(start:number,end:number,limit:number,t:number){
  const f=clamp(t/4)
  const crossing=limit>Math.min(start,end)&&limit<Math.max(start,end)?4*(limit-start)/(end-start):undefined
  const value=t===crossing?limit:f===0?start:f===1?end:start+(end-start)*f
  return {value,crossing}
}
