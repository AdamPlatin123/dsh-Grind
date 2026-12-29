/** 新出的题在保存前检查。旧题没有图，读回时不再用今天的出题规则筛。 */
import { num, resistive, units } from './plan.js'
import type { Circuit, Part } from './plan.js'
import { givenErrors, measured, solveDC } from './solve.js'

// “地图中的城市”和 “current branch” 也会出现在别的课里。只把明确指图或接线的问法退回。
const refers=/(?:^|[，。？！\s])图中|如(?:下|右|左|上|附|电路|接线)?图|(?:看|读|观察|根据|由|按|在|所示|上|下|右|左|电路|接线|附)图(?:中|可|所|示|判断|[，。？：\s]|$)|图(?:中|示)(?:电路|元件|开关|电阻|灯泡)|\b(?:circuit (?:shown|below|above|in the figure)|as shown(?:[.,?]|$| (?:above|below|in the (?:figure|diagram)))|in (?:this|the) (?:circuit diagram|figure|diagram|schematic)|see (?:fig\.?|the diagram))\b/i
const connections=/接线(?:图|关系|正确|错误|方式)|(?:电路|回路|电源|电阻|支路|串联|并联|灯泡|电流表|电压表|开关\s*[SK])[\s\S]{0,85}(?:支路|电路图|灯泡|干路|分流|接在|接入|接法|短接|短路|串联|并联|开关|闭合|合上|断开|示数|亮度|[ΩΩ])|(?:闭合|合上|断开|打开|拨动|短接)\s*(?:开关|[SK]\d?\b)|(?:流过|通过)\s*(?:电阻|支路|灯泡|[RL]\d)|(?:支路|电流表|电压表|电桥).{0,18}(?:电流|电压|位置|读数|接到|如何连接|平衡)|(?:电阻|灯泡|[RL]\d).{0,30}(?:串联|并联|支路)|开关\s*[SK]?\d?\s*(?:的状态|是断开|是闭合|是否闭合)/
const english=/\b(?:ammeter|voltmeter|bulbs?|resistors?|wheatstone|circuit)\b.{0,60}\b(?:connect\w*|reads?|reading|series|parallel|closed?|opens?|current|voltage|branch|balance\w*)\b|\b(?:open(?:ing)?|clos(?:e|ing)) (?:the )?switch\b|\b(?:switch [sk]\d? (?:is )?(?:closed?|opens?)|branch current|current (?:in|through) (?:the |a )?branch)\b/i
const named=/(?<![a-zA-Z])[RLSKAVE]\d{1,2}(?![a-zA-Z0-9])/
const asked=/电流|电压|功率|阻值|电阻|开关|读数|示数|支路|亮度|通路|两端|闭合|断开|[ΩΩ]|\b(?:current|voltage|power|resistance|read(?:s|ing)?|closed?|open|branch)\b/i
const definition=/什么是|的(?:国际|基本|常用|法定)?单位|定义|单位是|指的是|哪种物理量|英文全称|\b(?:unit of|is defined as|definition of|what is an? (?:ammeter|voltmeter))\b/i
const plainText=(q:string)=>q.replace(/[_{}$]/g,'')
export function needsDiagram(q:string){
  if(refers.test(q))return true
  if(definition.test(q))return false
  return connections.test(q)||english.test(q)||(named.test(plainText(q))&&asked.test(q))
}

function numeric(s:string){
  const clean=s.replace(/\\Omega|Ω|欧姆?|ohms?/gi,'Ω').replace(/[−–]/g,'-').replace(/\\(?:mathrm|text|operatorname)|[{}$\s]|\\[,;!]/g,'')
  const m=clean.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)(m|u|µ|μ|k|M)?(A|V|W|Ω|安培?|伏特?|瓦特?)?$/)
  if(!m)return
  const factor=m[2]==='m'?.001:m[2]==='k'?1000:m[2]==='M'?1e6:m[2]?1e-6:1
  const unit=m[3]?.replace(/安培?/,'A').replace(/伏特?/,'V').replace(/瓦特?/,'W').toUpperCase()
  return {x:Number(m[1])*factor,unit}
}

function referenced(q:string){
  const plain=plainText(q)
  const refs=new Set<string>()
  for(const [v] of plain.matchAll(/(?<![a-zA-Z])[RLSKAVE]\d{1,2}(?![a-zA-Z0-9])/g))refs.add(v)
  for(const m of plain.matchAll(/(?:节点|接点|开关|电阻|灯泡|电流表|电压表|端点|node|terminal|switch|resistor|bulb|voltmeter|ammeter)\s*([A-Z]\d?)(?![a-zA-Z\d])/g))refs.add(m[1]!)
  for(const m of plain.matchAll(/([A-Z])\s*[,，、与和到-]?\s*([A-Z])\s*(?:两点|两端|之间|间的|两节点|的电压|的电位差)/g)){refs.add(m[1]!);refs.add(m[2]!)}
  for(const m of plain.matchAll(/\bbetween (?:nodes? )?([A-Z]\d?) and ([A-Z]\d?)\b/g)){refs.add(m[1]!);refs.add(m[2]!)}
  return refs
}

const onOff=(choice:string)=>/^(?:(?:开关|switch)\s*)?(?:[SK]\d?\s*)?(?:闭合|合上|接通|closed|on)$/i.test(choice.trim())?true:
  /^(?:(?:开关|switch)\s*)?(?:[SK]\d?\s*)?(?:断开|未闭合|open|off)$/i.test(choice.trim())?false:undefined

/** 只反推明确问的输入量。求等效电阻时，题图当然要留着支路阻值。 */
function requested(d:Circuit,question:string,answer:string):Part|undefined{
  const plain=plainText(question)
  const state=onOff(answer)
  const namedPart=(p:Part)=>new RegExp('(?<![a-zA-Z0-9])'+p.id+'(?![a-zA-Z0-9])').test(plain)
  if(state!==undefined&&/开关|闭合|断开|switch|\b[SK]\d?\b/i.test(plain)){
    const switches=d.parts.filter(p=>p.kind==='switch')
    return switches.length===1?switches[0]:switches.find(namedPart)
  }
  const unit=numeric(answer)?.unit
  if((!unit||unit==='V')&&/(?:电源|电池)(?:\s*[A-Z]\d?)?(?:的|两端的?)?(?:电压|电动势)(?:是|为|有|等于|应为)?\s*(?:多少|几|多大|[?？])|求(?:出)?(?:电源|电池)电压|(?:find|calculate|what is|determine) (?:the )?(?:supply|source|battery) voltage/i.test(plain))
    return d.parts.find(p=>p.kind==='source')
  if(unit&&unit!=='Ω')return
  if(/等效|总电阻|合成|比值|调节|equivalent|total|adjust/i.test(plain))return
  const possible=d.parts.filter(p=>resistive(p)&&namedPart(p))
  if(!possible.length)return
  if(!/电阻值|阻值|电阻是|电阻为|resistance of|value of R/i.test(plain)&&unit!=='Ω')return
  if(possible.length===1)return possible[0]
  return possible.find(p=>new RegExp('(?:求|计算|resistance of|value of)\\s*'+p.id+'(?![0-9])|'+p.id+'\\s*的?\\s*(?:电阻|阻值)\\s*(?:是|为)?\\s*(?:多少|多大|[?？])','i').test(plain))
}

export function circuitProblems(q:{question:string;options:string[];answer:string;circuit?:Circuit|undefined}):string[]{
  const d=q.circuit
  if(!d)return needsDiagram(q.question)?['Include the actual circuit on this question (circuit.parts, wires, nodes). Do not rely on a previous picture. For a non-circuit question without a diagram, supply the missing conditions in words.']:[]
  const errors=givenErrors(d).map(r=>r[1])
  const visible=new Set([...d.parts.map(p=>p.id),...(d.nodes??[]).map(n=>n.name)])
  for(const k of referenced(q.question))if(!visible.has(k))errors.push(`${k} in the question is missing from circuit.parts / nodes`)
  const s=solveDC(d)
  if(!s.ok){if(!errors.includes(s.issue[1]))errors.push(s.issue[1]);return errors}
  // 只校验题面明确写出的原状态。“如果断开……”允许学生在原图上推演。
  for(const p of d.parts.filter(p=>p.kind==='switch')){
    const stated=plainText(q.question).match(new RegExp('(?:^|[，。,.；;\\s])(?:开关\\s*|switch\\s+)?'+p.id+'\\s*(?:(?:已|已经|处于|现在|现在是)\\s*(闭合|断开)|is (closed|open)\\b)','i'))
    const state=stated?.[1]??stated?.[2]
    if(state!==undefined&&onOff(state)!==p.closed)errors.push(`The stated position of ${p.id} disagrees with the starting circuit.`)
  }
  const hidden=requested(d,q.question,q.answer)
  if(hidden&&d.hide!==hidden.id)
    errors.push(`Set circuit.hide to ${hidden.id} so the requested value or switch position is not printed on the diagram.`)
  if(hidden?.kind==='switch'&&onOff(q.answer)!==hidden.closed)
    errors.push(`The key and the actual state of ${hidden.id} differ.`)
  if(d.find?.quantity==='voltage'&&s.source.id===d.find.id&&d.hide!==s.source.id&&!hidden)
    errors.push('This asks for the printed supply voltage. Hide the supply value or ask about a different quantity.')
  if(!d.find&&hidden?.value===undefined)return errors
  const correct=d.find?measured(d,s)!:hidden!.value!
  const unit=d.find?units[d.find.quantity]:hidden!.kind==='source'?'V':'Ω'
  const target=d.find?d.find.id+' '+d.find.quantity:hidden!.id
  const ans=numeric(q.answer)
  if(ans){
    const close=(y:number)=>Math.abs(correct-y)<=Math.max(1e-11,Math.abs(correct)*.005)
    if((ans.unit&&ans.unit!==unit)||!close(ans.x))
      errors.push(`${target} is ${num(correct)} ${unit} on the given circuit. Check the key, units and wiring together.`)
    else if(q.options.some(o=>{
      if(o===q.answer)return false
      const p=numeric(o)
      return p&&(!p.unit||p.unit===unit)&&Math.abs(ans.x-p.x)<Math.max(1e-12,Math.abs(ans.x)*1e-9)
    }))errors.push('Two choices give the same physical value after converting units.')
  }
  return errors
}
