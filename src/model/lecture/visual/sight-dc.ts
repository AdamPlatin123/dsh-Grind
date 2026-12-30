import { junction, solveDC } from '../../circuit/solve.js'
import type { Schematic } from '../types.js'
import { dot, pointer, scene, segment, tag, type Sketch } from './sketch-common.js'
import type { SceneAction } from '../scene.js'

const symbol = /(?<![\w])R_?\d{1,2}\b/gi
const resistance = /(?<![-.\/\d+])(\d+(?:\.\d+)?)\s*([千毫兆kKmMμ]?)(?:Ω|欧姆?|ohms?\b)/g
const prefixes:Record<string,string>={千:'k',K:'k',毫:'m',兆:'M'}
const scales:Record<string,number>={k:3,m:-3,M:6,μ:-6}
const norm=(s:string)=>s.normalize('NFKC').replace(/[−–]/g,'-').replace(/µ/g,'μ')
export function resistor(line:string){
  const s=norm(line),parts=[...new Set((s.match(symbol)??[]).map(p=>p.toUpperCase().replace('_','')))]
  const values=[...s.matchAll(resistance)]
  const out=values.map(m=> {
    const prefix=prefixes[m[2]!]??m[2]!
    return {ohms:Number(m[1]+'e'+(scales[prefix]??0)),label:m[1]+' '+prefix+'Ω'}
  })
  const invalid=parts.length>1 || out.some(v=>!Number.isFinite(v.ohms)||v.ohms<=0||v.ohms!==out[0]!.ohms) ||
    /[+-]\s*\d|\d\s*\/|\d(?:\.\d+)?[eE][+-]?\d|大约|不是|小于|大于|至少|不超过|小于等于|at least|not |rather than/i.test(s)||
    !out.length && /Ω|欧姆?|ohms?\b/i.test(s)
  return {name:parts[0],value:out[0],invalid}
}

/** R₂ 属于题中的哪条支路，不能只看 id 或把电源 6 V 当成 6 Ω。 */
export function traceResistor(a:Schematic,line:string):string|undefined {
  const r=resistor(line)
  if(r.invalid)return
  const candidates=a.circuit.parts.filter(p=>p.kind==='resistor'&&(!r.name||r.name===p.id)&&(!r.value||p.value===r.value.ohms))
  return candidates.length===1?candidates[0]?.id:undefined
}

export function isolatedResistor(q:Sketch):SceneAction|undefined {
  const s=norm(q.line), {invalid,name,value}=resistor(s)
  // 不知道两端怎么接时最多画元件本身，不把电阻画成一个自带电池的电路。
  if(invalid||!value||value.label.length>16||/支路|[连并串焊跨]接|串联|并联|接在|电流|流过|电压|功率|等效|变阻|电桥|电池|两端|电源|阻值是.{0,14}吗|猜|[?？]|current|circuit|voltage|network|loop|battery|connected/i.test(s))return
  if(/\d/.test(s.replace(symbol,'').replace(resistance,'')))return
  return scene(q,q.zh?'电阻符号':'Resistor symbol',[
    dot('a',12,34),segment('left',12,34,33,34),segment('b',33,27,67,27,{look:'bright',thick:true}),
    segment('c',67,27,67,41,{look:'bright',thick:true}),segment('d',67,41,33,41,{look:'bright',thick:true}),
    segment('e',33,41,33,27,{look:'bright',thick:true}),segment('right',67,34,88,34),dot('f',88,34),
    tag('name',50,17,name??(q.zh?'电阻':'Resistor')),tag('ohms',50,53,value.label),
  ])
}

const amount=/(?<![\d.+\-\/])(\d+(?:\.\d+)?)\s*(mA|μA|A|毫安|微安|安培?|amps?\b)(?![a-zA-Z/])/g
const split=/分成(?:两|2)(?:股|支|条|路)|(?:两|2)(?:路|股|条支路).{0,6}流出|splits? into two/i
function flows(line:string) {
  const s=norm(line)
  const name=s.match(/(?:[节结]点|交汇点|junction|node)\s*([A-Za-z]\d{0,2})(?!\w)/i)?.[1]?.toUpperCase()
  const items=[...s.matchAll(amount)].map(m=>{
    const unit=/微安|μA/.test(m[2]!)?'μA':/毫安|mA/.test(m[2]!)?'mA':'A'
    return {amps:Number(m[1]+'e'+(unit==='A'?0:unit==='mA'?-3:-6)),label:m[1]+' '+unit}
  })
  const two=split.test(s)
  const invalid=items.some(v=>v.amps<=0||!Number.isFinite(v.amps))||
    /\d/.test(s.replace(split,'').replace(amount,'').replace(/(?:[节结]点|node)\s*[A-Za-z]\d{1,2}/gi,'')) ||
    /并非|负|不流|流向未知|反向|参考方向|相反|未定|未知|not |unknown|opposite/i.test(s)
  const incoming=/流入|流进|进入|incoming|flows? in/i.exec(s)
  const leaving=/流出|流走|分成|流向|流往|outgoing|flows? out|splits? into/i.exec(s)
  const balanced=items.length===3 && !!incoming && !!leaving && incoming.index<leaving.index &&
    Math.abs(items[0]!.amps-items[1]!.amps-items[2]!.amps)<=items[0]!.amps*1e-12
  return {name,items,two,balanced,invalid}
}

export function traceJunction(a:Schematic,line:string):string|undefined {
  const {name,items,two,balanced,invalid}=flows(line)
  if(invalid||!name||items.length&&!balanced)return
  const node=a.circuit.nodes?.find(n=>n.name===name)
  const s=solveDC(a.circuit)
  if(!s.ok||!node)return
  const arms=junction(a.circuit,s,node.at)
  if(arms.length<3)return
  const exits=arms.filter(v=>v.incoming<0)
  if((two||balanced)&&(exits.length!==2||arms.length!==3))return
  if(balanced){
    const abs=(v:{incoming:number})=>Math.abs(v.incoming)
    const seen=arms.map(abs).sort((x,y)=>x-y)
    if(items.map(v=>v.amps).sort((x,y)=>x-y).some((x,i)=>Math.abs(seen[i]!-x)>1e-9*x))return
    if(/向右/.test(line)&&!exits.some(e=>e.side==='right'&&Math.abs(abs(e)-items[1]!.amps)<1e-9*abs(e)))return
    if(/向下/.test(line)&&!exits.some(e=>e.side==='down'&&Math.abs(abs(e)-items[2]!.amps)<1e-9*abs(e)))return
  }
  return 'kcl-'+name
}

export function junctionView(q:Sketch):SceneAction|undefined {
  const {name,items,two,balanced,invalid}=flows(q.line)
  if(invalid||(!two&&!balanced)||items.length>0&&!balanced)return
  // 只示意接点，不把另外两支接到某个虚构的电源。说到具体方位时也不能换方向。
  if(/(?:从|由)[上下右]|[上下右](?:方|侧)?流入|向左|向上|向下.{0,18}向右|(?:左|上)侧流出|汇合|流出.{0,10}流入|leftward|upward|merg/i.test(q.line))return
  const [total,right,down]=items
  return scene(q,q.zh?'节点分流 · 只画连接处':'Current split · junction detail',[
    pointer('in',10,28,47,28),pointer('right',50,28,90,28),pointer('down',50,28,50,59),
    {...dot('pin',50,28),r:1.6}, tag('name',50,17,name??(q.zh?'分流点':'Junction')),
    tag('source',24,20,total?.label??(q.zh?'流入':'In')),
    tag('branch',76,20,right?.label??(q.zh?'流出':'Out')),
    tag('return',66,48,down?.label??(q.zh?'流出':'Out')),
  ])
}
