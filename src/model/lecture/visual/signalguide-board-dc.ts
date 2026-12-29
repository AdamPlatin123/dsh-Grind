import type {Part, Schematic} from '../../circuit/plan.js'
import {solveDC} from '../../circuit/solve.js'

// Match complete, unit-bearing components. Never treat a branch voltage as
// the supply, infer a second equal resistor or discard a third component.
const quantities=/(?<![\d.a-zA-Z])(\d+(?:\.\d+)?|\.\d+)\s*[-‑]?\s*(kV|mV|[Vv]|volts?|伏特?|毫伏|千伏|[mMkKμ]?Ω|[千兆毫]?欧姆?|(?:kilo?|mega?|milli)?ohms?)(?![a-zA-ZΩμ/·])/gu
const source='(?:电压源|电源|电池|battery|(?:voltage |power )?supply|(?:voltage )?source)'
const before=new RegExp(source+String.raw`\s*(?:的?\s*(?:电压|电动势|输出|voltage))?\s*(?:等于|[=:为是取有]|is|of|at|provides)?\s*$`,'i')
const after=new RegExp(String.raw`^\s*(?:的\s*)?(?:(?:理想|直流|恒压|ideal|dc)\s*)*`+source,'i')
const series=/串(?:联|接|入|上|起来|在一起)|[先再后又]串|\bseries\b/i
const parallel=/并(?:联|接|入|上|起来|在一起)|[先再后又]并(?!且)|\bparallel\b/i
const complex=/混联|串并|并串|短路|断路|开路|电流源|交流|内阻|变阻|(?:电[容感]|二极管|三极管|运放|开关|电表|电[流压][表计]|检流计|线圈|电位器|灯[泡丝]?|电机|桥式|电桥|接地)|\b(?:mixed|AC|internal resistance|current source|shorted|switch|open circuit|lamp|bulb|LED|capacitor|inductor|[av]meter|ammeter|voltmeter|diode|bridge)\b/i
// Do not draw a complete-looking circuit by dropping an unspecified branch.
const partial=/未知|省略|待定|另[有接加]|另外|其余|其他支路|[第另][一二三四五六七八九十]条?支路|[两二三四五六七八九十](?:节|个|只)(?:相同的?)?(?:电池|电源)|\b(?:unspecified|missing|unknown|additional|another|batteries|sources)\b/i
const resistance=/(?:Ω|欧姆?|ohms?\b)/i
const voltage=/(?:\d\s*[-‑]?\s*(?:[km]?v(?:olts?)?\b|[千毫]?伏))/i
const resistorId=/(?<![a-zA-Z])([rR]\d{1,2})(?![\da-zA-Z])/g
const count=/([一二两三四五六七八九十\d]+)\s*(?:个|只|支|枚|条)?\s*(?:定值)?电阻|(\d+|two|three|four|five)\s+(?:fixed )?resistors?\b/gi
const countOf=(s:string)=>({二:2,两:2,三:3,two:2,three:3} as Record<string,number>)[s.toLowerCase()]??Number(s)

function read(text:string){
  const parallelPath=parallel.test(text)
  if(parallelPath===series.test(text)||complex.test(text)||partial.test(text))return
  if(/[−±~～×÷⁄/]|[负+-]\s*\.?\d|\d\s*[–—]\s*\d|(?:不是|不要|不应|而非|改成|改为|或是|或者|instead of|rather than|either|\bor\b)/i.test(text))return
  const loads:{name?:string|undefined;value:number}[]=[]
  let volts:number|undefined
  for(const m of text.matchAll(quantities)){
    const unit=m[2]!,exp=/^(?:mV|mΩ|毫|milli)/.test(unit)?-3:/^(?:[kK]|千)/.test(unit)?3:/^(?:M|兆|meg)/.test(unit)?6:/^μ/.test(unit)?-6:0
    const value=Number(m[1]+'e'+exp)
    if(!Number.isFinite(value)||value<=0)return
    const left=text.slice(0,m.index),right=text.slice(m.index+m[0].length)
    if(resistance.test(unit)){
      const name=left.match(/(?<![a-zA-Z])(R\d{1,2})\s*(?:(?:的)?(?:阻值|电阻))?\s*(?:等于|[=:为是取]|is)?\s*$/i)?.[1]?.toUpperCase()
      loads.push({name,value})
    }else{
      if(volts!==undefined||(!before.test(left)&&!after.test(right)))return
      volts=value
    }
  }
  if(volts===undefined||loads.length<2||loads.length>3)return
  const names=loads.map(r=>r.name).filter(Boolean)
  const rest=text.replace(quantities,'@')
  if([...rest.matchAll(resistorId)].length!==names.length||
    (names.length&&(new Set(names).size!==loads.length)))return
  const clean=rest.replace(resistorId,'')
  for(const m of clean.matchAll(count))if(countOf(m[1]??m[2]!)!==loads.length)return
  if(/\d/.test(clean.replace(count,'')))return
  return {volts,loads,parallelPath}
}

export function resistorDrawing(line:string,near:string,id:string,zh:boolean):Schematic|undefined{
  const topology=series.test(line)||parallel.test(line)
  if(!topology&&!/(?:电阻|电路|接线|resistors?|circuit|wiring)/i.test(line))return
  // At most one neighbouring statement can complete an explicitly referenced
  // circuit. A complete new circuit stands on its own, even after another one.
  const self=topology&&voltage.test(line)&&resistance.test(line)
  if(!self&&!/(?:这|该|上述|图|接|串联|并联|draw|connect|show|these|this)/i.test(line))return
  const given=read(self?line:near+'。'+line)
  if(!given)return
  const {volts,loads,parallelPath}=given
  const last='ABCD'[loads.length]!,bottom=parallelPath?'3':'2'
  const parts:Part[]=[{id:'V',kind:'source',a:'A1',b:'A'+bottom,value:volts}]
  for(const [i,r] of loads.entries()){
    const a='ABCD'[i]!,b='ABCD'[i+1]!
    parts.push({id:r.name??'R'+(i+1),kind:'resistor',value:r.value,
      a:parallelPath?b+'1':a+'1',b:parallelPath?b+bottom:b+'1'})
  }
  // One uninterrupted rail per node. The native layout splits each at real
  // component terminals so wire currents and junction dots share the netlist.
  const wires=parallelPath?['A1-'+last+'1','A3-'+last+'3']:[last+'1-'+last+'2',last+'2-A2']
  const circuit={parts,wires}
  const s=solveDC(circuit)
  if(!s.ok||parts.slice(1).some(p=>!(s.part[p.id]!.amps>0)))return
  return {type:'schematic',id,circuit,trace:'path',label:parallelPath?
    (zh?'电阻并联 · 共用两端':'Parallel · common terminals'):
    (zh?'电阻串联 · 一条通路':'Series · one path')}
}
