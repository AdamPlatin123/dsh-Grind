/** A new base-current swing replaces a DC drive. Keep only the circuit
 * that was actually on the board at the interruption, never the old IB,
 * a question in the preceding quiz, or the instructor's default values. */
import type { Segment, Step, PhysicsAction } from '../types.js'
import { scope } from '../labs/benchwork-cescope.js'
import { elementsOf } from '../elements.js'
import { checkModel, modelOf, settings } from '../physics/registry.js'
import { sameSettings } from './conditions.js'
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

/** Upgrade the qualitative clipping sketch only when its claim is true of
 * this very circuit. A tangent at a boundary is not a clipped interval. */
export function drivenScope(prior:Segment[],text:string,steps:readonly Step[],index:number,zh:boolean,id:()=>string):Step|string|undefined {
  const step=steps[index],a=step?.do
  if(!step||step.beside||step.accent||!a)return
  if(a.type==='tune'&&index===0&&/失真|削|摆幅|摆动|clip|distort/i.test(step.say)){
    // A new DC level alone cannot show clipping. Bring up the full
    // waveform at its Q point, then move this same cursor to either limit.
    const old=elementsOf(prior,true).get(a.target),change=a.params?.[0]
    if(old?.type!=='physics'||old.model!=='bjtload'||a.params?.length!==1||change?.key!=='ib'||
       a.at!==undefined||a.focus||steps.some(s=>s.do&&'target' in s.do&&s.do!==a&&s.do.target===a.target))return
    const source=changingDrive(prior,text)
    if(!source)return
    const b=grounded(new Conditions(source),true)
    if(b.status!=='ready'||b.params.find(p=>p.key==='bias')?.value!==change.value)return
    const p=settings(modelOf('bjtload')!,old)
    if(b.params.some(x=>!['bias','amp'].includes(x.key)&&p[x.key]!==x.value))return
    const wave:PhysicsAction={type:'physics',id:id(),model:'cescope',at:'start',params:b.params,focus:'vq'}
    if(checkModel(wave).length)return
    return {...step,do:wave}
  }
  if(a.type==='write'||a.type==='derive'||a.type==='mark'){
    const first=steps[0]?.do
    if(!index||first?.type!=='physics'||first.model!=='cescope'||first.guess||
       steps.slice(1,index).some(s=>s.do&&['cross','physics','chalk','circuit','schematic'].includes(s.do.type)))return
    const input=changingDrive(prior,text)
    if(!input)return
    const b=grounded(new Conditions(input),true)
    if(b.status!=='ready'||!sameSettings(first,{...first,params:b.params}))return
    if(steps.slice(1,index).some(s=>s.do?.type==='tune'&&(s.do.target!==first.id||s.do.params?.length)))return
    return {...step,beside:{type:'tune',target:first.id,at:'start',focus:'vq'}}
  }
  if(a.type!=='physics'||a.model!=='bjtguide'||a.guess||checkModel(a).length)return
  const mode=a.params?.find(p=>p.key==='mode')?.value
  if(mode!==8&&mode!==9&&mode!==10)return
  if(steps.slice(index+1).some(s=>s.do?.type==='tune'&&s.do.target===a.id))return
  const source=changingDrive(prior,text)
  if(!source)return
  const binding=grounded(new Conditions(source),true)
  if(binding.status!=='ready')return
  const action:PhysicsAction={type:'physics',id:a.id,model:'cescope',params:binding.params,
    at:mode===9?'trough':'crest',focus:'vce'}
  if(checkModel(action).length)return
  const params=settings(modelOf('cescope')!,action)
  const high=scope(params,4.5).request<0,low=scope(params,1.5).region==='sat'
  if(mode===8?high||low:mode===9?!high:!low)
    return zh?'输入摆幅和这边的削平不相符。请按原电路重新核对截止、饱和边界。':
      'The selected clipping region conflicts with this swing. Check both ends of the load line.'
  const first=steps[0]?.do
  if(index&&first?.type==='physics'&&first.model==='cescope'&&!first.guess&&sameSettings(action,first)&&
    !steps.slice(1,index).some(s=>s.do&&['physics','tune','cross'].includes(s.do.type))&&
    !steps.slice(index+1).some(s=>s.do&&'target' in s.do&&s.do.target===a.id)){
    return {...step,do:{type:'tune',target:first.id,at:action.at,focus:action.focus}}
  }
  return {...step,do:action}
}
