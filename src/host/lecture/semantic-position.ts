/** The public tool accepts a cue. Saved lessons and the player only see an exact
 * frame, resolved against the drawing *after* the edits in that same step. */
import { frameOf } from '../../model/lecture/chalk/graph-run.js'
import { inspect,revise } from '../../model/lecture/chalk/state.js'
import type { Element } from '../../model/lecture/elements.js'
import type { Chalk,Revise } from '../../model/lecture/chalk/types.js'

type Cue = { name:string; board:string; type:'chalk'|'revise' }
export type Cues = Map<number,Cue>
const row=(x:unknown):x is Record<string,unknown>=>typeof x==='object'&&!!x&&!Array.isArray(x)

export function takeCues(input:unknown,cues:Cues):unknown {
  if(!row(input)||!Array.isArray(input.steps))return input
  const steps=input.steps.map((step,i)=>{
    if(!row(step)||!row(step.do))return step
    const a=step.do
    if((a.type!=='revise'&&a.type!=='chalk')||typeof a.at!=='string'||a.at.length>32)return step
    const board=a.type==='chalk'?a.id:a.target
    if(typeof board!=='string')return step
    const name=a.at.trim().toLowerCase()
    if(/^\d+$/.test(name))return {...step,do:{...a,at:Number(name)}}
    cues.set(i,{name,board,type:a.type})
    // 0 is only a probe for validation. bindCue is mandatory before use.
    return {...step,do:{...a,at:0}}
  })
  return {...input,steps}
}

function ordinal(name:string,say:string) {
  const n=['','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth'].indexOf(name)
  if(!/访问顺序|标记顺序|依次访问|遍历顺序|visit(?:ed|ing)? (?:in )?order|order of visit/i.test(say)||
     /出队|出栈|轮次|第.{1,5}[步帧]|dequeue|frame|iteration/i.test(say))return
  if(n>0)return n
}

function position({name}:Cue,say:string,drawing:Chalk,last:number) {
  if(name==='start')return 0
  if(name==='end'&&last>0)return last
  if(drawing.domain!=='graph')return
  const {g,trace}=frameOf(drawing,true)
  if(g.algorithm==='none')return
  const event=g.algorithm==='dijkstra'?'settle':'visit'
  const match=/^(visit|settle):([1-9]\d?)$/.exec(name)
  const n=match?match[1]===event?Number(match[2]):undefined:event==='visit'?ordinal(name,say):undefined
  if(!n)return
  // Skip already-seen neighbors and backtracking. Frame n generally does
  // not represent visit n. Unreachable vertices are never substituted.
  const at=trace.findIndex(f=>f.order.length===n)
  if(at>=0)return at
}

export function bindCue(a:Chalk|Revise,known:ReadonlyMap<string,Element>,cue:Cue,say:string) {
  if(cue.type!==a.type||cue.board!==(a.type==='chalk'?a.id:a.target))return
  const prior=a.type==='revise'?known.get(a.target):undefined
  const snapshot=a.type==='chalk'?inspect(a):prior?.type==='chalk'?revise(prior,a):undefined
  if(!snapshot?.ok)return
  return position(cue,say,snapshot.resolved,snapshot.study.end??0)
}
