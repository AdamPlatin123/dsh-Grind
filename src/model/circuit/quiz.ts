/** 新出的题在保存前检查。旧题没有图，读回时不再用今天的出题规则筛。 */
import { num, resistive, units } from './plan.js'
import type { Circuit } from './plan.js'
import { givenErrors, measured, solveDC } from './solve.js'

const refers=/如(?:下|右|左|上|附|电路|接线)?图|(?:看|读|观察|根据|由|按|在|所示|上|下|右|左|电路|接线|附)图(?:中|可|所|示|判断|[，。？：\s]|$)|图(?:中|示)(?:的|电路|元件|开关|电阻|灯泡)|\b(?:circuit (?:shown|below|above|in the figure)|as shown|in (?:this|the) (?:circuit diagram|figure|diagram|schematic)|see (?:fig\.?|the diagram))\b/i
const connections=/接线(?:图|关系|正确|错误|方式)|(?:电路|回路|电源|电阻|支路|串联|并联|灯泡|电流表|电压表|开关\s*[SK])[\s\S]{0,85}(?:支路|电路图|灯泡|干路|分流|接在|接入|接法|短接|短路|串联|并联|开关|闭合|合上|断开|示数|亮度|[ΩΩ])|(?:闭合|合上|断开|打开|拨动|短接)\s*(?:开关|[SK]\d?\b)|(?:流过|通过)\s*(?:电阻|支路|灯泡|[RL]\d)|(?:支路|电流表|电压表|电桥).{0,18}(?:电流|电压|位置|读数|接到|如何连接|平衡)|(?:电阻|灯泡|[RL]\d).{0,30}(?:串联|并联|支路)|\b(?:ammeter|voltmeter|bulb|resistors?|switch|branch|wheatstone)\b.{0,60}\b(?:connect\w*|reads?|reading|series|parallel|closed?|opens?|current|voltage|branch|balance\w*)\b|\b(?:open(?:ing)?|clos(?:e|ing)) (?:the )?switch\b/i
const definition=/什么是|的(?:国际|基本|常用|法定)?单位|定义|单位是|指的是|哪种物理量|英文全称|\b(?:unit of|is defined as|definition of|what is an? (?:ammeter|voltmeter))\b/i
export const needsDiagram=(q:string)=>refers.test(q)||(!definition.test(q)&&connections.test(q))

function numeric(s:string){
  const clean=s.replace(/[−–]/g,'-').replace(/\\(?:mathrm|text|operatorname)|[{}$\s]|\\[,;!]/g,'')
  const m=clean.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)(m|u|µ|μ|k|M)?(A|V|W|安培?|伏特?|瓦特?)?$/)
  if(!m)return
  const factor=m[2]==='m'?.001:m[2]==='k'?1000:m[2]==='M'?1e6:m[2]?1e-6:1
  const unit=m[3]?.replace(/安培?/,'A').replace(/伏特?/,'V').replace(/瓦特?/,'W').toUpperCase()
  return {x:Number(m[1])*factor,unit}
}

function referenced(q:string){
  const plain=q.replace(/[_{}$]/g,'')
  const refs=new Set<string>()
  for(const [v] of plain.matchAll(/(?<![a-zA-Z])[RLSKAVE]\d{1,2}(?![a-zA-Z0-9])/g))refs.add(v)
  for(const m of plain.matchAll(/(?:节点|接点|开关|电阻|灯泡|电流表|电压表|端点|node|terminal|switch|resistor|bulb|voltmeter|ammeter)\s*([A-Z]\d?)(?![a-zA-Z\d])/g))refs.add(m[1]!)
  for(const m of plain.matchAll(/([A-Z])\s*[,，、与和到-]?\s*([A-Z])\s*(?:两点|两端|之间|间的|两节点)/g)){refs.add(m[1]!);refs.add(m[2]!)}
  return refs
}

export function circuitProblems(q:{question:string;options:string[];answer:string;circuit?:Circuit|undefined}):string[]{
  const d=q.circuit
  if(!d)return needsDiagram(q.question)?['Include the actual circuit on this question (circuit.parts, wires, nodes). Do not rely on a previous picture. For a non-circuit question without a diagram, supply the missing conditions in words.']:[]
  const errors=givenErrors(d).map(r=>r[1])
  const visible=new Set([...d.parts.map(p=>p.id),...(d.nodes??[]).map(n=>n.name)])
  for(const k of referenced(q.question))if(!visible.has(k))errors.push(`${k} in the question is missing from circuit.parts / nodes`)
  const s=solveDC(d)
  if(!s.ok){if(!errors.includes(s.issue[1]))errors.push(s.issue[1]);return errors}
  const inverse=/(?:电阻值|阻值|电阻是多少|resistance of|value of R)/i.test(q.question)&&!/(?:等效|总电阻|合成|比值|改变|调节|equivalent|total|change|adjust)/i.test(q.question)
  for(const p of d.parts){
    if(inverse&&resistive(p)&&q.question.includes(p.id)&&!d.hide&&/[ΩΩ]|ohms?/.test(q.answer))
      errors.push(`If ${p.id} is the unknown resistance, supply circuit.hide with that id. Never print a requested input on the diagram.`)
  }
  if(!d.find)return errors
  const sought=d.parts.find(p=>p.id===d.find!.id)!
  if(sought.kind==='source'&&d.find.quantity==='voltage'&&d.hide!==sought.id)
    errors.push('This asks for the printed supply voltage. Hide the supply value or ask about a different quantity.')
  const correct=measured(d,s)!,unit=units[d.find.quantity]
  const ans=numeric(q.answer)
  if(ans){
    const close=(y:number)=>Math.abs(correct-y)<=Math.max(1e-11,Math.abs(correct)*.005)
    if((ans.unit&&ans.unit!==unit)||!close(ans.x))
      errors.push(`${d.find.id} ${d.find.quantity} is ${num(correct)} ${unit} on the given circuit. Check the key, units and wiring together.`)
    else if(q.options.some(o=>{
      if(o===q.answer)return false
      const p=numeric(o)
      return p&&(!p.unit||p.unit===unit)&&Math.abs(ans.x-p.x)<Math.max(1e-12,Math.abs(ans.x)*1e-9)
    }))errors.push('Two choices give the same physical value after converting units.')
  }
  return errors
}
