import {draft} from '../chalk/rig-input.js'
import {solve} from '../chalk/rig-solve.js'
import {conflict} from '../chalk/rig.js'
import {inspect} from '../chalk/state.js'
import type {Chalk,Inquiry,Revise} from '../chalk/types.js'
import type {Step} from '../types.js'

const side=(s:string)=>{
  const l=/左(?:端|支座|侧)|A\s*(?:处|端|点)|\bleft\b|(?:at|support) A\b/i.test(s)
  const r=/右(?:端|支座|侧)|B\s*(?:处|端|点)|\bright\b|(?:at|support) B\b/i.test(s)
  return l===r?undefined:l?'A':'B'
}
const close=(a:number,b:number)=>Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(a),Math.abs(b))

/** A symbol in a formula can differ from the support's ID. Resolve it
 * only if both the student's actual load case and the spoken point
 * independently select the same single reaction. Do not infer from R. */
export function rigTarget(q:Inquiry,s:Chalk|Revise,line:string):Chalk|Revise{
  if(s.type!=='chalk'||s.domain!=='rig'||s.vars?.length||s.example||q.previous)return s
  const setup=s.parts.find(p=>p.kind==='setup')
  if(setup?.ask!=='reaction'||typeof setup.target!=='string'||s.parts.some(p=>p.id===setup.target))return s
  const where=side(q.text.split(/[，,。；;?？!]/).filter(t=>t.trim()).at(-1)??'')
  const named=side(line+' '+(s.guess??''))
  if(!where||where!==named)return s
  const choices=s.parts.filter(p=>p.at===where&&['pin','roller','fixed'].includes(p.kind))
  const target=choices[0]?.id
  if(!target||choices.length!==1)return s
  try{
    const planned=draft(q)
    if(planned.example)return s
    const candidate={...s,parts:s.parts.map(p=>p===setup?{...p,target}:p)}
    const given=solve(planned),actual=solve(candidate),expect=given.result,got=actual.result
    if(!expect||!got||given.solution.status!=='ok'||actual.solution.status!=='ok'||
       given.beams.length!==1||actual.beams.length!==1||given.loads.length!==actual.loads.length||
       given.channels.length!==actual.channels.length||expect.channel.p.at!==where||
       expect.channel.mode!==got.channel.mode||expect.channel.p.kind!==got.channel.p.kind||
       !close(expect.value*given.un,got.value*actual.un)||conflict(q,candidate))return s
    if(choices[0]!.kind!=='roller'&&!setup.component)return s
    return candidate
  }catch{return s}
}

/** While the instructor states the givens, show only the diagram of the
 * loads. Preserve the following prediction, its id and its place in time. */
export function loadSketch(q:Inquiry,step:Step,next:Step|undefined,id:()=>string):Step|undefined{
  if(step.beside||step.accent||step.do?.type!=='write'||q.previous)return
  const a=next?.do
  if(!next||a?.type!=='chalk'||a.domain!=='rig'||!a.guess||a.example||a.track||a.vars?.length)return
  if(!/(?:支座|铰|滚轮|roller|hinge|support)/i.test(step.say)||!/\d/.test(step.say))return
  const raw=rigTarget(q,a,next.say)
  if(raw.type!=='chalk'||!inspect(raw,q.zh).ok)return
  try{
    const expected=draft(q),r=solve(raw),w=solve(expected)
    if(expected.example||w.beams.length!==1||r.beams.length!==1||
       r.loads.length!==w.loads.length||r.channels.length!==w.channels.length||r.ask!=='reaction'||
       !w.result||!r.result||!close(w.result.value*w.un,r.result.value*r.un)||conflict(q,raw))return
    const plan:Chalk={type:'chalk',domain:'rig',id:id(),parts:raw.parts,at:0}
    return {...step,beside:plan}
  }catch{return}
}

/** A lecturer may look at the *same* angled load two ways. The force,
 * its perpendicular arm, and its two projections are not three new loads.
 * Only the simple horizontal single-load case can use these x/y guides. */
export function loadView(scene:Chalk,line:string): Revise|undefined{
  if(scene.domain!=='rig'||/(?:另[外加一]|再加|加上|替换|换成|改成|改为|改到|移动|换一|换个力|增加|减小|增大|反过来|假如|如果|假设|多一|change|add |move |what if|suppose|replace|instead)/i.test(line))return
  const projections=/(?:拆|分解|分成).{0,12}(?:分力|两|分量)|分力|分量|components?|resolv(?:e|ing)/i.test(line)&&
    /垂直|竖直|沿杆|水平|vertical|perpendicular|parallel|horizontal/i.test(line)
  const arm=/力臂|垂距|垂直距离|moment arm|perpendicular distance/i.test(line)
  if(!projections&&!arm)return
  try{
    const r=solve(scene),a=r.selected,b=r.beams[0]
    if(!b||!a||r.ask!=='reaction'||r.loads.length!==1||r.beams.length!==1||
       !r.components||!a.foot||!a.line||!close(b.axis.y,0)||a.p.kind!=='force')return
    return {type:'revise',target:scene.id,at:projections?2:1,focus:[a.id]}
  }catch{return}
}

/** The solver signs moments CCW-positive. In the balance written next
 * to it, F times the unsigned lever arm is the magnitude. Mark that fact
 * only when the product and its units independently match this load. */
export function unsignedProduct(scene:Chalk,step:Step):Step{
  const a=step.do
  if(a?.type!=='derive'||scene.domain!=='rig'||/为正|为负|positive|negative/i.test(step.say))return step
  const r=solve(scene),f=r.selected
  if(!f||f.m>=0||r.loads.length!==1||r.ask!=='reaction'||r.l!=='m'||r.u!=='N')return step
  const lines=a.lines.map(line=>{
    const m=/^\s*(M_\{?([A-Za-z0-9]+)\}?)\s*=\s*(\d+(?:\.\d+)?)\s*(?:\\times|\\cdot|×)\s*(\d+(?:\.\d+)?)\s*=\s*(\d+(?:\.\d+)?)(?:\\?\s)*(?:\\(?:text|mathrm)\{N(?:·|\\cdot\s*|\,| )m\}|N·m)\s*$/.exec(line.tex)
    if(!m||m[2]!==r.origin.id||!close(+m[5]!,-f.m)||!close(+m[3]!*+m[4]!,-f.m)||
       !(close(+m[3]!,f.magnitude)||close(+m[4]!,f.magnitude)))return line
    return {...line,tex:line.tex.replace(m[1]!,'|'+m[1]+'|'),why:line.why?.replace(/力矩\s*=/,'力矩大小 =')}
  })
  return lines.some((x,i)=>x!==a.lines[i])?{...step,do:{...a,lines}}:step
}
