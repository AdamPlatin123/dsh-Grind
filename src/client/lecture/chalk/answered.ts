/** The live answer often scrolls an earlier illustration out of view. Bring
 * the answered state to the same spot as the reason, without changing the
 * pre-question drawing, saved lesson or the tutor's reference object. */
import type { Group,Item } from '../fold.js'
import type { Beat } from '../order.js'
import {inspect,revise} from '../../../model/lecture/chalk/state.js'
import {requestedOnTrace} from '../../../model/lecture/chalk/circuit-spoken.js'
import {statedCoulomb} from '../../../model/lecture/chalk/electric-input.js'
import {pureElectric} from '../../../model/lecture/chalk/electric-study.js'
import {probeAt} from '../../../model/lecture/chalk/motion-calc.js'
import type {Chalk} from '../../../model/lecture/chalk/types.js'
import {finishAt,withholdResult} from './withheld.js'

/** Show the total at the existing probe only. A different position or a
 * hypothetical charge needs its own calculation, never this snapshot. */
export function revealedField(scene:Chalk,q:string,spoken:string) {
  if(scene.domain!=='motion'||scene.guess||/假如|如果|换|改|挪|移|再放|拿走|去掉|增|减|翻倍|变成|另一个|若|what if|suppose|move|change|instead/i.test(q))return
  const probes=scene.parts.filter(p=>p.kind==='probe')
  const p=probes[0]
  if(probes.length!==1||!p||p.stage!==3||!pureElectric(scene,p))return
  const E=probeAt(scene,p).E
  if(!/(?:总|合|净)(?:电场|场强)|(?:total|resultant|net) (?:electric )?field/i.test(q)&&
    !(!E.x&&!E.y&&/抵消|零点|zero field|cancel/i.test(q)))return
  if(/(?:[+-]?\d+\.?\d*|[.，。]\d+)\s*(?:[cmμ]?m\b|厘米|毫米|米)/i.test(q))return
  const k=statedCoulomb(spoken)
  if(k===null||k!==undefined&&p.k!==undefined&&k!==p.k)return
  const mark=revise(scene,{set:[{id:p.id,stage:2,...(k===undefined?{}:{k})}]})
  return mark.ok?mark.scene:undefined
}
type Drawing=Extract<Item,{kind:'chalk'}>
export function answeredPicture(groups:readonly Group[],index:number,beats:readonly Beat[],topic=''):Drawing|undefined {
  const group=groups[index]
  const at=group&&beats[group.beat]?.segment.anchor
  if(!group||group.instant===undefined||!at)return
  const question=beats.find(b=>b.key===at)
  if(!question||question.step.do?.type!=='ask'||question.segment.reply===undefined)return
  const before=groups.slice(0,index).findLast(g=>g.segmentId===question.segment.id)
  if(!before||!before.items.some(i=>i.kind==='ask'&&beats[i.beat]?.key===at))return
  const item=before.items.findLast((i):i is Drawing=>i.kind==='chalk'&&i.crossed===undefined)
  if(!item||item.action.guess)return
  let snap=inspect(item.action)
  for(const move of item.moves){
    if(!snap.ok||move.beat>=group.beat)return
    snap=revise(snap.scene,move.action)
  }
  if(!snap.ok)return
  if(snap.scene.domain==='motion'){
    const field=revealedField(snap.scene,question.step.do.question,
      question.segment.steps.slice(0,question.index+1).map(s=>s.say).join('\n'))
    if(field)return {...item,action:field,at:group.key,beat:group.beat,moves:[]}
  }
  if(!withholdResult({...question,segment:{...question.segment,reply:undefined}},snap.resolved,snap.study.prediction))return
  if(question.segment.kind==='lesson'&&snap.scene.domain==='circuit'){
    const move=requestedOnTrace(snap.resolved,topic)
    const mark=move&&revise(snap.scene,move)
    if(mark?.ok)return {...item,action:mark.scene,at:group.key,beat:group.beat,moves:[]}
  }
  const to=finishAt(question,snap.resolved,snap.study.end??0)
  const action=to===undefined?snap.scene:{...snap.scene,at:to}
  return {...item,action,at:group.key,beat:group.beat,moves:[]}
}
