/** The live answer often scrolls an earlier illustration out of view. Bring
 * the answered state to the same spot as the reason, without changing the
 * pre-question drawing, saved lesson or the tutor's reference object. */
import type { Group,Item } from '../fold.js'
import type { Beat } from '../order.js'
import {inspect,revise} from '../../../model/lecture/chalk/state.js'
import {requestedOnTrace} from '../../../model/lecture/visual/rc-speech.js'
import {finishAt,withholdResult} from './withheld.js'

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
  if(!snap.ok||!withholdResult({...question,segment:{...question.segment,reply:undefined}},snap.resolved,snap.study.prediction))return
  if(question.segment.kind==='lesson'&&snap.scene.domain==='circuit'){
    const move=requestedOnTrace(snap.resolved,topic)
    const mark=move&&revise(snap.scene,move)
    if(mark?.ok)return {...item,action:mark.scene,at:group.key,beat:group.beat,moves:[]}
  }
  const to=finishAt(question,snap.resolved,snap.study.end??0)
  const action=to===undefined?snap.scene:{...snap.scene,at:to}
  return {...item,action,at:group.key,beat:group.beat,moves:[]}
}
