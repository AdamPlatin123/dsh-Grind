import type { PhysicsAction } from '../types.js'
import { ActionSchema } from '../schema.js'
import { checkModel, modelOf, settings } from '../physics/registry.js'
import { checkPrediction } from '../physics/prediction.js'
import { normalise, quantities } from './bind-quantity.js'

const crest=/(?:基极(?:电流|驱动)?|输入(?:信号|电流)?|IB)\s*(?:升到|升至|达到|走到|到达|到|处在|在|取|为|的)?\s*(?:正峰|峰顶|峰值|波峰|最大|最高)|(?:peak|maximum|highest) (?:input|drive|base current|IB)|(?:input|drive|base current|IB).{0,12}(?:peak|crest|maximum|highest)/i
const output=/(?:集电极(?:的)?电压|输出(?:端)?(?:的)?电压|管压降|[VU]CE|collector voltage|output voltage)/i
const other=/负峰|负半周|波谷|谷底|输入.{0,8}(?:最低|最小)|基极.{0,8}(?:最低|最小)|静态|静止|零点|起始|一开始|刚开始|初始|电阻压降|集电极电流|多少毫?安|(?:\d|\.)\s*(?:[mμu]?s\b|[毫微]?秒)|trough|negative peak|minimum (?:drive|input|base)|collector current|at (?:the )?start|bias point/i

/** The animation starts at zero, but the forecast measures a later moment.
 * Change only start/0, and only when the invitation itself names that outcome. */
export function crestQuestion(a:PhysicsAction,say:unknown):boolean{
  if(a.model!=='cescope'||!a.guess||checkModel(a).length)return false
  const spec=modelOf(a.model)
  if(!spec||spec.predictAt!=='crest'||spec.controls.some(c=>!a.params?.some(p=>p.key===c.key)))return false
  const p=settings(spec,a)
  if(!p.amp)return false
  const question=normalise(a.guess)
  if(!crest.test(question)||!output.test(question)||other.test(question+'\n'+(typeof say==='string'?normalise(say):'')))return false
  // Never promote a proposed answer, an incompatible drive or a different unit.
  // A single supplied crest current is checkable from the two original inputs.
  if(/(?:多少|how many)\s*(?:[μum]?A\b|毫安|微安|安培)/i.test(question))return false
  const given=quantities(question)
  return !given.length||given.length===1&&given[0]!.as('μA')===p.bias!+p.amp
}

export function correctCrest(raw:Record<string,unknown>,say:unknown):unknown{
  if(raw.type!=='physics'||raw.model!=='cescope'||!raw.guess||raw.at!=='start'&&raw.at!==0)return raw
  const parsed=ActionSchema.safeParse(raw)
  if(!parsed.success||parsed.data.type!=='physics'||!crestQuestion(parsed.data,say))return raw
  const at=modelOf(parsed.data.model)!.predictAt
  return checkPrediction({...parsed.data,at})===null?{...raw,at}:raw
}
