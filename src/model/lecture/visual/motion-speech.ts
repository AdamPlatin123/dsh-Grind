/** A clock step is a frame index. Spoken seconds are not frame indices.
 * Map the two only for one unambiguous time and an unchanged clock. */
import type { Chalk,Part,Revise } from '../chalk/types.js'
import { clockOf,trace } from '../chalk/motion-calc.js'
import { playClock } from '../chalk/motion-clock.js'

const slab=/平行(?:平板|玻璃(?:板|砖))|玻璃(?:砖|板).{0,14}平行|平行.{0,9}(?:两界面|介质)|parallel.{0,15}(?:plate|slab)/i
const incident=/空气|入射|光线|斜着|斜射|air|inciden/i
const apparent=/视深|看起来|反向延长|虚像|物像|眼睛|成像|observer|image|apparent|virtual/i
export function incidentRay(a:Chalk,t:string):Chalk {
  if(!slab.test(t)||!incident.test(t)||apparent.test(t)||a.guess||a.vars?.length||a.at!==undefined)return a
  if(a.domain!=='sightline'&&a.domain!=='motion')return a
  const rays=a.parts.filter(p=>p.kind==='ray'),layers=a.parts.filter(p=>p.kind==='layer')
  if(rays.length!==1||layers.length!==2||a.parts.length!==3)return a
  const ray=rays[0]!
  if(typeof ray.angle!=='number'||typeof ray.n!=='number'||ray.n!==layers[1]!.n||
      layers.some(p=>typeof p.n!=='number')||ray.stop!==undefined&&ray.stop!==layers.length)return a
  // First strike the surface, then refract. Never show the emergent direction
  // while students are being invited to predict it.
  const {stop:_,...initial}=ray
  return {...a,domain:'motion',parts:[initial,...layers],at:0}
}

const rest=/静止开始|从静止|一开始停|开始.{0,2}静止|初速(?:度)?[是为等于:\s=]*[0零]|at rest|from rest/i
const smooth=/(?:光滑|无摩擦).{0,4}水平(?:面|地面|桌面|轨道)|水平(?:面|地面|桌面|轨道).{0,6}(?:光滑|无摩擦)|frictionless horizontal/i
const tilted=/角度|竖直|斜|向[上下]|垂直|°|摩擦系数|摩擦因数|反方向|incline|vertical|upward|downward/i
const atSeconds=/(?:t\s*[=＝]|第|到|到了|走到|调到|回到|停在|拖到|经过|过了|到达|at|after)\s*\$?\s*(\d+(?:\.\d+)?)\s*\$?\s*(?:秒|s\b)/gi
const numberOf=(p:Part,k:string)=>typeof p[k]==='number'?p[k] as number:NaN
function still(a:Chalk,t:string) {
  if(!rest.test(t)||!smooth.test(t)||tilted.test(t)||a.vars?.length)return a
  const bodies=a.parts.filter(p=>p.kind==='body'),forces=a.parts.filter(p=>p.kind==='force')
  if(bodies.length!==1||!forces.length||!forces.every(p=>p.fy===0||p.angle===0||p.angle===180))return a
  const b=bodies[0]!
  if(b.slope!==undefined||b.speed!==0||b.vx!==undefined||b.vy!==undefined||b.mu||b.static)return a
  return {...a,parts:a.parts.map(p=>p===b?{...p,slope:0}:p)}
}

/** Keep author-specified frames and exact switch times intact. */
export function motionStep(action:Chalk|Revise,prior:Chalk|undefined,source:string,line:string):Chalk|Revise {
  if(action.type==='chalk'){
    const a=incidentRay(action,source+'。'+line)
    if(a.domain!=='motion')return a
    const next=still(a,source||line),clock=clockOf(next)
    if(!clock||clock.steps!==undefined||next.at!==0||next.vars?.length)return next
    const b=next.parts.find(p=>p.kind==='body'),duration=numberOf(clock,'duration')
    const forces=next.parts.filter(p=>p.kind==='force')
    if(!b||!(duration>0)||!forces.some(p=>typeof p.end==='number'))return next
    const n=playClock('',b,forces,duration).steps
    return typeof n==='number'?{...next,parts:next.parts.map(p=>p===clock?{...clock,steps:n}:p)}:next
  }
  if(prior?.domain!=='motion'||action.target!==prior.id||action.add||action.set||action.drop||action.vars||!action.at)return action
  const c=clockOf(prior)
  if(!c||!Number.isFinite(numberOf(c,'duration'))||/第.{0,4}帧|回放帧|frame|如果|假设|假如|[?？]/i.test(line))return action
  const times=new Set(Array.from(line.matchAll(atSeconds),m=>Number(m[1])))
  const seconds=action.at
  if(times.size!==1||!times.has(seconds)||seconds>numberOf(c,'duration'))return action
  const at=seconds*Number(c.steps??120)/numberOf(c,'duration')
  if(!Number.isFinite(at)||Math.abs(at-Math.round(at))>1e-8)return action
  return {...action,at:Math.round(at)}
}

export function rayAt(s:Chalk,line:string):number|undefined {
  if(s.domain!=='motion'||!s.parts.some(p=>p.kind==='ray')||/[?？]|待会|稍后|猜|空着|还没|如果|先不|将要|就要|留空/.test(line))return
  if(!/进(?:入)?玻璃|在玻璃里|偏向法线|折射角|折射光|穿过介质|离开玻璃|出射|emergent|enters? (?:the )?glass/i.test(line))return
  const angles=Array.from(line.matchAll(/([+\-−]?\d+(?:\.\d+)?)\s*(?:度|°)/g),m=>Math.abs(Number(m[1]?.replace('−','-'))))
  const beams=trace(s)
  if(angles.length&&beams.length>1){
    const actual=angles.at(-1)!
    const hits=beams.map((b,i)=>i>(s.at??0)&&Math.abs(Math.abs(b.angle)-actual)<.051?i:-1).filter(i=>i>0)
    if(hits.length===1)return hits[0]
  }
}
