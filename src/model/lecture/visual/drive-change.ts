/** A new base-current swing replaces a DC drive. Keep only the circuit
 * that was actually on the board at the interruption, never the old IB,
 * a question in the preceding quiz, or the instructor's default values. */
import type { Segment } from '../types.js'
import { elementsOf } from '../elements.js'
import { checkModel, modelOf, settings } from '../physics/registry.js'
import { grounded } from './bind-bjt.js'
import { Conditions } from './bind-core.js'

export function changingDrive(prior:Segment[],question:string):string|undefined {
  if(!/基极|偏置|I_?B|base (?:current|bias)/i.test(question)||
    /换(?:个|一个|一组)|新(?:例|题)|另(?:一|举)|多个|并联|串联|改接|拆掉|分压|接入|负载|电阻|电源|β|V_?CC|R_?C|电路参数|增益|电流放大倍数|(?:另一|别的)电路|different|another|replace|resistor|supply|beta|gain|instead of/i.test(question))return
  const asked=new Conditions(question)
  const drive=grounded(asked,true)
  if(drive.status!=='partial'||drive.params.length!==2||asked.facts.length!==2||
    !['amp','bias'].every(k=>drive.params.some(p=>p.key===k)))return
  const board=elementsOf(prior,true)
  const latest=[...board.values()].findLast(a=>['chalk','physics','circuit','schematic'].includes(a.type))
  if(!latest||latest.type!=='physics'||!['cescope','bjtload'].includes(latest.model)||
     latest.guess||checkModel(latest).length||
     !['vcc','rc','beta'].every(k=>latest.params?.some(p=>p.key===k)))return
  const p=settings(modelOf(latest.model)!,latest)
  return 'VCC='+p.vcc+' V, RC='+p.rc+' kΩ, β='+p.beta+'\n'+question
}
