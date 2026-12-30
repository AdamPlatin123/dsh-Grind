import { declareVertices } from './graph-board.js'
import { incompatible,numerical } from './original.js'
import { suggest as propose } from '../chalk/prepare.js'
import { inspect } from '../chalk/state.js'
import type { Match } from '../chalk/rank.js'
import type { Draft,Inquiry } from '../chalk/types.js'
import { ActionSchema } from '../schema.js'
import { inviteOf } from '../guess.js'
import type { Step } from '../types.js'
import type { PartContext } from './demand.js'

interface Scope {steps:readonly Step[]; index:number; frame:PartContext}

export const alteration=/改(?:成|为|到|接|变|一下)|加(?:上|一|条|个|入)|去掉|断开|拆掉|删|移除|多一|少一|换(?!乘)|调(?:到|成|高|低)|重新接|反过来|翻转|再(?:把|从|将)|\b(?:change|what if|instead|add|remove|delete|move|replace|swap|modify|reverse|now|raise|lower|starting at)\b/i
export const graphNames=/双向通行|互相直达|双向直达|(?:把|将).{1,48}(?:当作|当成|作为|看成|表示成).{0,8}(?:点|站)|(?:^|[，,;；。！？、])[^,，、。；;！？]{1,12}(?:和|跟|与)[^,，、。；;！？]{1,12}(?:也|都)?(?:直接|可以|能够)?(?:相连|相接|有(?:一条)?边|连起来|双向通行|互相直达)(?=[，,;；。！？、]|$)|(?:连接|指向|有边|连到)\s*[A-Z甲乙丙丁]|\b(?:connects? to|vertices called|nodes named)\b/i
export const given=/已知|设有|给(?:出|定)|如题|原题|分别为|取值|设为|初始|读数|邻接表为|from [A-Z]\b|\bgiven\b/i
export const suggest=(match:Match,q:Inquiry)=>propose(match,q,action=>ActionSchema.safeParse(action).success)
export const ordinary=new Set(['write','derive','table','term','brace','versus','mark','light','fill'])

export function fitsSource(match:Match,q:Inquiry,first:Draft) {
  // A bare concept permits a labelled example. A learner's concrete numbers never license swapping in such an example.
  if(first.do.type==='chalk'&&first.do.example&&(given.test(q.text)||numerical.test(q.text)))return false
  return first.do.type==='revise'||first.do.domain===match.engine.domain
}

/** A tutor can state the setup just after the motivation. Before choosing an
 * example on the tutor's behalf, use that setup. Never take a result, a later
 * exercise, or anything across an interaction. A graph starts with its named
 * vertices only; an edge has to be spoken or drawn on its own step.
 */
export function declaredSetup(scope:Scope,match:Match,q:Inquiry):Draft|undefined {
  const domain=match.engine.domain
  if(q.previous||numerical.test(q.text)||given.test(q.text)||graphNames.test(q.text)||scope.frame.kind==='answer')return
  for(const s of scope.steps.slice(scope.index+1,scope.index+4)){
    const t=s.say.trim()
    if(s.do&&!ordinary.has(s.do.type)||inviteOf(s.do)||alteration.test(t)||
      /[?？]|因此|那么|算出|结果|答案|得到|原来|其实|可知|所以|等于|相当于|若|如果|猜|试一试|反过来|再看|另一个例|下一|其余|练习|instead|therefore|result|answer|suppose|what if|predict/i.test(t))return
    if(domain==='graph'){
      const seed=declareVertices(q,t,true)
      if(seed&&!incompatible(q,seed)&&inspect(seed).ok)return {say:t,do:seed}
      if(graphNames.test(t)||numerical.test(t))return
    }else if(numerical.test(t)){
      if(!/举.{0,3}例|比如|譬如|例如|给定|就用|有一|设[有为]?|取|已知|电源|入射角|折射率|for example|let |given|take /i.test(t))return
      const input={...q,text:q.text+'。'+t}
      const example=suggest(match,input)?.steps[0]
      if(!example||!fitsSource(match,input,example)||example.do.type!=='chalk'||example.do.guess||
        example.do.example||incompatible(input,example.do))return
      return {say:t,do:{...example.do,example:true}}
    }
  }
}
