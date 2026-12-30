/** A scope can be the last picture, while a preceding circuit still explains
 * the same collector. Reuse it only for the calculation after the prediction. */
import type { Element } from '../elements.js'
import type { PhysicsAction, Step } from '../types.js'
import { scope } from '../labs/benchwork-cescope.js'
import { checkModel, modelOf, settings, stopTime } from '../physics/registry.js'
import { checkPrediction } from '../physics/prediction.js'
import { normalise, quantities, type Quantity, type Unit } from './bind-quantity.js'
import { bind, paramsAgree } from './conditions.js'
import { crestQuestion } from './collector-guess.js'

type Reading=ReturnType<typeof scope>
const other=/换成|改[成接为]|另[一换]|去掉|并联|断开|接入负载|射极电阻|负载电阻|差分|分压偏置|削顶|饱和|截止|小信号|交流等效|波谷|负峰|PNP|switch|instead|parallel|clipp|saturat|cut.?off|trough|small.signal/i
function setup(text:string):string {
  return normalise(text)
    .replace(/基极(?:平时(?:灌着|流入|流过)?|静止|静态)\s*(?:IB\s*=\s*)?(?=[\d.])/gi,'基极偏置 ')
    .replace(/输入(?:信号)?(?:变化|摆幅|幅度|(?:再)?在上面加)\s*±?\s*(?=[\d.])/g,'幅值 ')
}
function equals(q:Quantity,unit:Unit,value:number):boolean {
  const actual=q.as(unit)
  return actual!==undefined&&Number.isFinite(actual)&&Math.abs(value-actual)<1e-9
}

// A stated base current must actually be IB, not simply one of the numbers
// in the example. Use the same unit conversion as the original conditions.
function wordsAgree(text:string,p:Reading):boolean{
  return quantities(normalise(text)).every(q=>{
    const near=q.left.split(/[,;。]/).at(-1)!
    switch(q.dimension){
      case 'A':return /基极|IB|base/i.test(near)&&!/集电极|IC|collector/i.test(near)?
        equals(q,'μA',p.ib):equals(q,'mA',p.ic)
      case 'Ω':return equals(q,'kΩ',p.rc)
      case 'V':return equals(q,'V',/电源|供电|VCC|supply/i.test(near)?p.vcc:/电阻|[UV]RC|resistor drop/i.test(near)?p.drop:p.vce)
      case '':return /倍|β|beta|gain/i.test(near+' '+q.right)&&equals(q,'',p.beta)
      default:return false
    }
  })
}

type Term=readonly [Unit,number]
function formulaAgrees(tex:string,p:Reading):boolean{
  const expression=normalise(tex).replace(/\s/g,'').replace(/[·*]/g,'×')
  const [name,...right]=expression.split('=')
  const expected=(values:Term[],symbol:RegExp,operation:'×'|'-')=>{
    const inputs=values.slice(0,-1)
    if(right.length<1||right.length>3)return false
    const result=right.at(-1)!
    const last=quantities(result)
    if(last.length!==1||last[0]!.left||last[0]!.right||!equals(last[0]!,...values.at(-1)!))return false
    return right.slice(0,-1).every(piece=>{
      if(symbol.test(piece))return true
      const qs=quantities(piece)
      return piece.includes(operation)&&qs.length===inputs.length&&qs.every((q,i)=>equals(q,...inputs[i]!))
    })
  }
  switch(name?.toUpperCase()){
    case 'IC':return expected([['',p.beta],['μA',p.ib],['mA',p.ic]],/^β×?IB$/i,'×')
    case 'URC':case 'VRC':return expected([['mA',p.ic],['kΩ',p.rc],['V',p.drop]],/^IC×?RC$/i,'×')
    case 'VCE':case 'UCE':case 'VC':return expected([['V',p.vcc],['V',-p.drop],['V',p.vce]],/^[UV]CC-(?:[UV]RC|IC×?RC)$/i,'-')
    default:return false
  }
}

export function collectorScope(shown:PhysicsAction,known:ReadonlyMap<string,Element>,
  steps:readonly Step[],i:number,source:string):Step|undefined{
  const step=steps[i],prediction=steps[i-1]
  if(!step||step.do?.type!=='derive'||step.beside||step.accent||prediction?.do?.type!=='physics'||
    prediction.do.id!==shown.id||!crestQuestion(shown,prediction.say)||checkPrediction(shown))return
  const at=steps.slice(0,i-1).findLastIndex(s=>s.do?.type==='physics')
  const original=steps[at]?.do
  if(original?.type!=='physics'||original.model!=='bjtguide')return
  const diagram=known.get(original.id)
  if(diagram?.type!=='physics'||diagram.model!=='bjtguide'||diagram.guess||checkModel(diagram).length||
    settings(modelOf(diagram.model)!,diagram).mode!==0)return
  const initial=steps.slice(at+1,i-1)
  if(initial.some(s=>s.beside||s.do&&s.do.type!=='write'))return
  const inputs=[source,steps[at]!.say,...initial.flatMap(s=>[s.say,s.do?.type==='write'?s.do.text:'']),prediction.say,shown.guess].join('\n')
  if(other.test(inputs+'\n'+step.say)||!/基极|集电极|collector|base current|I_?[BC]/i.test(step.say))return
  const binding=bind('cescope',setup(inputs))
  if(binding.status!=='ready'||!paramsAgree(shown,binding))return
  const spec=modelOf(shown.model)!,p=settings(spec,shown)
  const point=scope(p,stopTime(shown,p,spec))
  if(point.region!=='active'||!wordsAgree(step.say,point)||!step.do.lines.every(l=>formulaAgrees(l.tex,point)))return
  return {...step,beside:{type:'show',target:diagram.id}}
}
