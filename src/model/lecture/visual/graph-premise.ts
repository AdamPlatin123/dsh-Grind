import type { Chalk,Revise } from '../chalk/types.js'
import { connectedExample } from '../chalk/graph-premise.js'
import { withoutNeighbourRule } from '../chalk/graph-read.js'
import { counts } from '../chalk/graph-ask.js'
import { isVertex } from '../chalk/graph-data.js'
import { stepActions,type Step } from '../types.js'
import { held } from './sketch-common.js'

const namesOrEdits=/[→←↔]|[A-Za-z甲乙丙丁]\s*(?:[-—连和与到]|只连)|另接|待会|先不|不要|稍后|先别|下一步|如何连|恰好|正好|只(?:有一条[边路]|连|接)|不超过|至多|最多|度数|自环|只能|重边|必须连成|一定连成/
const example=/例子|举.{0,5}例|例如|比如|比方|举例|为例|拿.+作例/
const strip=(s:string)=>s.replace(/[\s*$]/gu,'')

/** Only a lesson example already on the board qualifies. Do not inspect
 * answers or hints, and do not take over a teacher's planned wiring. */
export function neighbourStep(scene:Chalk,source:string,steps:readonly Step[],index:number,zh:boolean):Revise|undefined{
  if(!scene.example||!index||scene.parts.some(p=>p.kind==='edge'))return
  const step=steps[index]!,a=step.do
  if(step.accent||step.beside||a&&a.type!=='write'&&a.type!=='mark')return
  const text=strip(step.say+(a?.type==='write'?a.text:a?.note??''))
  if(held.test(text)||namesOrEdits.test(text)||/[?？]|猜|假设|如果|是不是|可能/.test(text))return
  if(withoutNeighbourRule(text)===text&&!/(?:没有|不会有|不存在)(?:孤立点|孤点|孤零零)/.test(text))return
  const start=steps.slice(0,index).findLastIndex(s=>s.do?.type==='chalk'&&s.do.id===scene.id)
  if(start<0||!example.test(steps[start]!.say)||held.test(steps[start]!.say))return
  const opening=strip(steps[start]!.say)
  const announced=counts(opening.replace(/村子|村庄|车站|城市|站点/g,'顶点')).n
  if(announced!==undefined&&announced!==scene.parts.filter(isVertex).length)return
  const facts=opening.replace(/(?:标成|标为|编号为?|记作|叫作|叫做)[A-Za-z](?:到|至|[-—])[A-Za-z]/g,'')
    .replace(/(?:每|一)条(?:边|路)只?连[两2]个(?:村子|村庄|点|顶点|城市|车站)/g,'')
  if(namesOrEdits.test(facts))return
  const ask=steps.findIndex((s,i)=>i>index&&s.do?.type==='ask')
  if(ask<0)return
  const prompt=steps[ask]!.do
  if(prompt?.type!=='ask'||!/(?:只凭|只要|一定|必然|保证|必定|能否确保)/.test(prompt.question)||
    !/连通|连成一片|任意|随便|互相|都能|每个/.test(prompt.question))return
  for(const s of steps.slice(start+1,ask)){
    if(stepActions(s).some(x=>x.type==='revise'||x.type==='chalk'||x.type==='ask'||x.type==='cross'))return
    if(namesOrEdits.test(strip(s.say)))return
  }
  return connectedExample(scene,source,zh)
}
