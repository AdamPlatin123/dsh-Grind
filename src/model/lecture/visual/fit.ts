/** 只看讲到的那一拍。元素类型、对象、接法、题给量、停点分别核对。 */
import { inSight } from './sight-check.js'
import { solveDC } from '../../circuit/solve.js'
import type { Element } from '../elements.js'
import { subjects } from './need-objects.js'
import { applicable, selectModels } from '../physics/choose.js'
import { modelOf, settings, stopTime, checkModel } from '../physics/registry.js'
import { analogModel, analogTopic, hasFilter } from './analog.js'
import type { Demand } from './demand.js'
import { atRequestedStop, bind, paramsAgree, qualitative, when } from './conditions.js'
import type { Action, PhysicsAction, PlotAction, SceneAction, Schematic } from '../types.js'

const normalize = (s:string) => s.toLowerCase().normalize('NFKC').replace(/[\s，。、:,.()（）]/g,'')
function mentions(d:Demand, about:string):boolean {
  const raw=d.line+' '+d.context.slice(0,3).join(' ')
  const phrase=normalize(raw)
  const words=about.match(/[\u3400-\u9fff]{2,}|[a-zA-Z][\w₀-₉]{1,}/g)??[]
  if (words.some(w=>normalize(w).length>1 && phrase.includes(normalize(w)) && !/图示|示意|电路|图像|示例|形状|理解|图形|原理|接线|过程|这张|例子|模型/.test(w))) return true
  return subjects.some(s=>s.kind===d.kind && s.object.test(about) && s.object.test(raw))
}

function namedModel(a:PhysicsAction,d:Demand,current:boolean):boolean {
  const model=a.model
  const spec=modelOf(model)
  if (!spec || checkModel(a).length || !atRequestedStop(a,d)) return false
  if (d.analog) {
    const focus=d.analog
    if (focus.blocked) return false
    if (model===focus.guide) {
      if (settings(spec,a).mode!==focus.mode || !qualitative(d)) return false
      return true
    }
    if (!focus.models.includes(model)) return false
    if (model==='rectcap' && !hasFilter(d.conditions)) return false
    if (model==='cescope' && focus.kind==='wiring' && /经.{0,5}(?:RB|基极电阻)|VBB|分压|偏置电阻/.test(d.line)) return false
  } else {
    if (analogModel(model)) return false
    if (d.models.length) {
      if (!d.models.includes(model)) return false
    } else {
      const local=subjects.filter(s=>s.kind===d.kind && s.object.test(d.line))
      const related=local.some(s=>s.models.split(' ').includes(model)) ||
        selectModels([d.line], d.context).includes(model) ||
        (subjects.some(s=>s.kind===d.kind && s.models.split(' ').includes(model) &&
          d.context.slice(0,3).some(t=>s.object.test(t) && selectModels([t]).includes(model))))
      if (!related && !(current && d.goal?.with===model)) return false
      if (!applicable(model,d.line,[d.line,...d.context.slice(0,2)].join(' '))) return false
    }
  }
  const binding=bind(model,d.conditions)
  if (!paramsAgree(a,binding)) return false
  // 导师可以明确选一组示范条件，学生原题里的量优先，不能静默借用另一组数。
  if (d.analog && !a.guess && binding.status!=='ready') {
    const provided = new Set((a.params??[]).map(p=>p.key))
    if (spec.controls.some(c=>!c.windowFor && !(model==='invamp' && c.key==='neg') && !provided.has(c.key))) return false
  }
  if (!current && binding.status==='none' && /(?:改为|换成|重做|另一组|change .{0,12} to|instead)/i.test(d.line)) return false
  const key=when(model,d)
  if (!a.guess && key!==undefined) {
    const p=settings(spec,a)
    const required=stopTime({...a,at:key},p,spec)
    if (!Number.isFinite(required) || Math.abs(required-stopTime(a,p,spec))>1e-9) return false
  }
  return true
}

const formula = (s:string)=>s.replace(/([x)])²/g,'$1^2').replace(/([x)])³/g,'$1^3').normalize('NFKC')
  .replace(/[\s*×·]/g,'').replace(/−/g,'-').toLowerCase()
function graph(a:PlotAction,d:Demand,safe:Action|undefined):boolean {
  if (d.kind!=='function' && d.kind!=='wave' && d.kind!=='distribution') return false
  if (safe?.type==='plot') {
    if (formula(a.fn)!==formula(safe.fn)) return false
    if (/(?:区间|范围|从\s*[−\d-]+.{0,5}到|interval|range)/i.test(d.line) &&
      (a.xMin>safe.xMin||a.xMax<safe.xMax)) return false
    return true
  }
  if (safe?.type==='physics')return false
  return d.kind==='function' && !/切线|交点|面积|特征曲线|tangent|shaded area/i.test(d.line) ||
    mentions(d,[a.label,a.yLabel,a.xLabel].join(' '))
}

/** 只在题设已能唯一重建一组串/并联电阻时调用。排版、接线柱编号和线段长短不参与比较。 */
function sameNetwork(a:Schematic,b:Schematic,d:Demand):boolean {
  const source=solveDC(a.circuit),wanted=solveDC(b.circuit)
  if (!source.ok || !wanted.ok || a.circuit.parts.length!==b.circuit.parts.length)return false
  const rest=a.circuit.parts.slice()
  for(const item of b.circuit.parts) {
    const match=rest.findIndex(p=>p.kind===item.kind && p.value===item.value &&
      (!/^R\d+$/i.test(item.id)||!d.conditions.normalize('NFKC').includes(item.id)||item.id===p.id) &&
      Math.abs(Math.abs(source.part[p.id]!.amps)-Math.abs(wanted.part[item.id]!.amps))<1e-9)
    if(match<0)return false
    rest.splice(match,1)
  }
  return true
}

const circuitPicture = /电路图|接线|电流|电源|连接|串联|并联|电阻|闭合|schematic|voltage|battery|circuit/i
function scene(a:SceneAction,d:Demand):boolean {
  const labels=[a.label,...a.parts.flatMap(p=>[p.text,p.note,p.thing])].join(' ')
  const lines=a.parts.filter(p=>p.is==='line')
  if(d.analog) {
    if (lines.length<2) return false
    switch (d.kind) {
      case 'bias': return /Q\s*点|\bQ\b|工作点|operating point/i.test(labels) && /负载线|[VI][Cc]|load line/i.test(labels)
      case 'equivalent': {
        // 两个电阻和一个 gm 标签不能交代高频支路，也不能替代题里点名的负载。
        const requested = d.line+' '+d.context.slice(0,2).join(' ')
        if (/高频|结电容|high.frequency|junction capacitan/i.test(requested) &&
            !/C[_ ]?[πμ]|C[_ ]?(?:pi|mu|be|bc)|结电容|junction capacitan/i.test(labels)) return false
        if (/未旁路|不旁路|unbypassed/i.test(requested) && !/R[_ ]?E|射极电阻|emitter resistor/i.test(labels)) return false
        if (/输出电阻|output resistance/i.test(requested) && !/r[_ ]?[ₒo0]|输出电阻|output resistance/i.test(labels)) return false
        if (/独立负载|负载电阻|load resistor/i.test(requested) && !/R[_ ]?L|负载|load/i.test(labels)) return false
        return /r[πΠ]|r[_ ]?(pi|be)|基极电阻/i.test(labels) && /g[_ ]?m|受控源|跨导|controlled source/i.test(labels)
      }
      case 'wave': return /波形|输入|正弦|sinusoid|input|waveform/i.test(labels)&&/整流|输出|负载|rectif|output|load/i.test(labels)
      case 'function':
        if (d.analog.guide==='signalguide' && [2,4,6].includes(d.analog.mode)) {
          if(!/Vin|vi\b|输入|input/i.test(labels)||!/Vo\b|Vout|输出|output/i.test(labels))return false
          const slope=d.analog.mode===2?1:-1
          return lines.some(p=>slope*((p.x2??0)-(p.x??0))*((p.y2??0)-(p.y??0))>0)
        }
        return /I[_D]?|电流|current/i.test(labels) && /[VU]|电压|voltage/i.test(labels)
      case 'wiring': return mentions(d,labels)&&/电阻|基极|负端|正端|极管|\b[BCER]\b|input|op.amp|diode/i.test(labels)
      case 'process': return /反馈|feedback/i.test(labels)
    }
  }
  if (!a.parts.some(p=>!['text','word'].includes(p.is))) return false
  if (d.kind==='force' && /受力|分解|箭头|方向|分力|components?|force diagram/i.test(d.line) && !lines.length) return false
  return mentions(d,labels) || (!!d.goal?.id && d.goal.id===a.id && d.goal.with==='scene')
}

export function fits(a:Element, d:Demand, safe?:Action, current=false):boolean {
  if (d.goal?.id && a.id!==d.goal.id && (a.type===d.goal.with || a.type==='physics' && a.model===d.goal.with)) return false
  const grounded=inSight(a,d,safe)
  if(grounded!==undefined)return grounded
  if (d.generic) {
    if (['table','term','write','derive','versus','brace','ask'].includes(a.type))return false
    const about=a.type==='physics' ? modelOf(a.model)?.title : 'label' in a ? a.label : undefined
    if(about && mentions(d,about))return true
    if(a.type==='scene')return scene(a,d)
    if(a.type==='diagram')return mentions(d,a.nodes.map(n=>n.label).join(' '))
    return !!(d.goal?.id && d.goal.id===a.id && a.type===d.goal.with)
  }
  if (d.device) {
    if (a.type==='physics') return d.models.includes(a.model) && namedModel(a,d,current) &&
      (d.device.name!=='phase' && d.device.name!=='supports' || bind(a.model,d.conditions).status==='ready')
    if (a.type==='scene' && safe?.type==='scene' && JSON.stringify(a.parts)===JSON.stringify(safe.parts))return true
    // 没有自动图时仍允许导师自己画，但须有该器件对应的引脚或横纵轴。
    if (a.type!=='scene' || !a.parts.some(p=>p.is==='line')) return false
    const s=[a.label,...a.parts.map(p=>p.text)].join(' ')
    switch(d.device.name) {
      case 'supports':return /支座|support|roller/i.test(s) && a.parts.some(p=>p.arrow) && /反力|分量|法向|normal|reaction/i.test(s)
      case 'phase':return /相量|相位|phasor|phase/i.test(s) && /电流|\bI\b|current/i.test(s) && /电压|\bU\b|voltage/i.test(s)
      case 'feedback-leg':return /R_?f|反馈电阻|feedback resistor/i.test(s) && /反相输入|−\s*端|−\s*input|inverting input/i.test(s) && /输出|output/i.test(s)
      case 'terminals':return /NPN/i.test(s) && /PNP/i.test(s) && /发射极|emitter/i.test(s)
      case 'npn-flow':case 'pnp-flow':return s.toLowerCase().includes(d.device.name.slice(0,3)) && !/(?:反向|reversed)/i.test(s) && a.parts.filter(p=>p.arrow).length>=3
      case 'common-base':return /共基|common.base/i.test(s) && /输入|input/i.test(s) && /输出|output/i.test(s)
      case 'discharge':return /电容|\bC\b|capacitor/i.test(s) && /负载|R_?L|load/i.test(s)
      case 'inverter':return /pMOS/i.test(s) && /nMOS/i.test(s) && /输出|output|V_?out/i.test(s)
      case 'channel':return /V_?DS|漏源电压/i.test(s) && /I_?D|漏极?电流/i.test(s)
      default:return s.toLowerCase().includes(d.device.name) && /发射极|emitter|\bE\b/i.test(s)
    }
  }
  if(a.type==='physics')return namedModel(a,d,current)
  if(a.type==='scene') {
    if (safe?.type==='scene' && JSON.stringify(a.parts)===JSON.stringify(safe.parts))return true
    return scene(a,d)
  }
  if (a.type==='page'||a.type==='clip'||a.type==='exam'||a.type==='picture') {
    // 一张器件照片、封面或电路板外观不能当成讲解接法、特性曲线和等效模型的证据。
    if (a.type==='picture' && /封面|插画|装饰|肖像|外观|背景|portrait|logo|cover art|exterior|stock photo/i.test(a.label??''))return false
    if (a.type==='picture' && d.analog) {
      const label=a.label??'', role=analogTopic(label,d.line)
      return !!role && !role.blocked && d.analog.guide===role.guide && d.analog.mode===role.mode &&
        /原理图|电路图|接线图|等效|示意|特性曲线|负载线|波形|方框图|schematic|load.line|characteristic|diagram|waveform/i.test(label)
    }
    if (d.goal?.id===a.id && d.goal.with===a.type) return true
    return !!a.label && mentions(d,a.label) && (!d.analog || !d.analog.blocked)
      || a.type!=='picture' && current && /教材|书上|原题|题图|第\s*\d+\s*页|文中|文献|textbook|source page/i.test(d.line)
  }
  if (d.analog) {
    if (d.analog.mode===3 && d.analog.guide==='signalguide' && a.type==='diagram')
      return /反馈|feedback/i.test([...a.nodes.map(n=>n.label),...a.edges.map(e=>e.label)].join(' ')) && a.edges.length>=2
    return false
  }
  switch (a.type) {
    case 'plot': return graph(a,d,safe)
    case 'timeline': return d.kind==='timeline' && (safe?.type==='timeline' ?
      safe.events.every(e=>a.events.some(t=>normalize(t.when)===normalize(e.when) && (normalize(t.what)===normalize(e.what)||normalize(t.what).includes(normalize(e.what))))) :
      a.events.some(e=>d.line.includes(e.when)||mentions(d,e.what)))
    case 'diagram': {
      if (!['process','structure','timing'].includes(d.kind)) return false
      if (safe?.type==='diagram') {
        const name=(id:string)=>normalize(safe.nodes.find(n=>n.id===id)?.label??'')
        const local=(id:string)=>normalize(a.nodes.find(n=>n.id===id)?.label??'')
        if (!safe.nodes.every(n=>a.nodes.some(p=>local(p.id)===name(n.id))) ||
          !safe.edges.every(e=>a.edges.some(edge=>local(edge.from)===name(e.from)&&local(edge.to)===name(e.to)))) return false
      }
      return safe?.type==='diagram' || mentions(d,a.nodes.map(n=>n.label).join(' '))
    }
    case 'bars': return safe?.type==='bars' ?
      safe.items.every(x=>a.items.some(y=>normalize(x.label)===normalize(y.label)&&x.value===y.value)) && a.unit===safe.unit :
      d.kind==='distribution' && (current || mentions(d,a.items.map(n=>n.label).join(' ')))
    case 'circuit': case 'schematic': return safe?.type==='schematic' ? a.type==='schematic' && sameNetwork(a,safe,d) : d.kind==='wiring' && circuitPicture.test(d.line+' '+d.context.slice(0,2).join(' '))
    case 'plane': return safe?.type==='plane' ? safe.vectors.every(v=>a.vectors.some(w=>w.name===v.name &&
      v.x===w.x && v.y===w.y && v.from===w.from && v.as===w.as)) : !safe && (d.kind==='geometry'||d.kind==='field'||d.kind==='force') &&
      (current || mentions(d,[a.label,...a.vectors.map(v=>v.name)].join(' ')))
    case 'molecule': return d.kind==='micro' && (safe?.type==='molecule' ?
      safe.formula===a.formula && (safe.show??[]).every(k=>a.show?.includes(k)) : mentions(d,a.formula))
    case 'ray': return safe?.type==='ray' ? a.angle===safe.angle && a.from===safe.from && a.to===safe.to : /光路|光线|入射光|light ray|折射|入射|临界角|全反射|refraction|incidence|critical angle/i.test(d.line+' '+d.context[0])
    default: return false
  }
}
