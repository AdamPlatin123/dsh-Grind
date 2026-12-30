/** Borrow only the next drawing of a two-lamp problem. The learner's
 * ratings and the wire groups, not the order of parts in JSON, identify it. */
import {checkDrawing} from '../../circuit/lesson.js'
import type {Schematic} from '../../circuit/plan.js'
import {solveDC} from '../../circuit/solve.js'
import {clean,givens} from '../chalk/circuit-values.js'
import {stepActions,type Step} from '../types.js'

interface Setup {steps:Step[];details:string[];issue?:{step:number;message:string}}
const same=(x:number,y:number)=>Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<=1e-9*Math.max(Math.abs(x),Math.abs(y))
const bulb=/灯泡|灯丝|小灯|灯[甲乙]|\b(?:lamps?|bulbs?)\b/i
const series=/串联|串接|串在|串成|\bseries\b/i
const other=/并联|并接|短接|短路|断路|开关|变阻器|非理想|不(?:是|按|能按|能视为|能看作|视为|可看作)?(?:定阻|定值电阻|固定电阻|串联)|不固定|(?<!不)随温度(?:而)?变|\b(?:parallel|shorted|non.ideal|switch)\b/i
const fixed=/定阻|定值电阻|固定电阻|(?:电阻|阻值)(?:均|都|为|是|保持|视为|看作|的值|\s)*(?:固定|恒定|不变|不随温度|定值)|忽略温度对.{0,8}电阻的影响|(?:fixed|constant) resistance|resistance (?:is |remains )?constant/i
const supply=/电源|电池|供电|\b(?:battery|supply|source)\b/i
const pairs=/(?<![\d.+-])(\d+(?:\.\d+)?)\s*V\s*[-—·,、/×]?\s*(\d+(?:\.\d+)?)\s*W(?![a-z])/gi
function read(raw:string){
  const text=clean(raw.replace(/瓦特?|watts?\b/gi,'W').replace(/^\s*[-*]\s+/gm,''))
  const lamps=[...text.matchAll(pairs)].map(m=>({v:Number(m[1]),p:Number(m[2])}))
  const rest=givens(text.replace(pairs,' '))
  return {lamps,source:rest.filter(g=>g.unit==='V'),ohms:rest.filter(g=>g.unit==='Ω')}
}
type Given=ReturnType<typeof read>
function consistent(topic:Given,values:Given){
  const {lamps,source}=values
  return (!lamps.length||lamps.length===2&&lamps.every(({v,p},i)=>v===topic.lamps[i]!.v&&p===topic.lamps[i]!.p))&&
    source.every(g=>!g.symmetric&&g.value===topic.source[0]!.value)
}

function loop(d:Schematic,g:Given){
  const s=solveDC(d.circuit)
  if(!s.ok)return s.issue[0]
  const error=checkDrawing(d)[0]
  if(error)return error
  if(s.source.value!==g.source[0]!.value)return '图中电源电压要与原题供电电压一致。'
  const lamps=d.circuit.parts.filter(p=>p.kind==='lamp')
  if(lamps.length!==2||d.circuit.parts.length!==3)return '原题是一个电源串联两只定阻灯泡，请核对元件。'
  const start=s.group[s.source.a],end=s.group[s.source.b]
  const path=lamps.map(p=>({p,pins:[s.group[p.a],s.group[p.b]]}))
  const first=path.find(e=>e.pins.includes(start))
  const second=path.find(e=>e!==first)
  const mid=first?.pins.find(node=>node!==start)
  if(!first||!second||!mid||mid===end||!second.pins.includes(mid)||!second.pins.includes(end)||!(s.total>0))
    return '从电源正端到负端应先后经过两只灯，没有分支或旁路。'
  const actual=[first,second].map(({p},i)=>{
    const lamp=g.lamps[i]!,reading=s.part[p.id]!
    return {id:p.id,r:p.value!,expected:lamp.v**2/lamp.p,v:Math.abs(reading.volts),p:reading.watts,rated:lamp.v}
  })
  for(const x of actual)if(!same(x.r,x.expected))return x.id+' 的阻值或接线顺序不符，请按原题顺序用 R = U额² / P额 核对每只灯。'
  return actual
}
type Lamps=Exclude<ReturnType<typeof loop>,string>
const quotation=/[“”「」"？?]|你(?:以为|说|觉得|猜)|原以为|误区|猜测|想法|假设|如果|假如|假定|并联|换成|改成|不对|错误|并非|不是说|会不会/
const share='各自分到多少电压，要看它的电阻占总电阻的比例'
const byPower='判断亮度，要比较各自的实际功率'
const both='(?:两(?:只|盏|个)?(?:小?灯泡?)?|它们|甲(?:和|与)乙)'
const drop=new RegExp('^(?:但|所以|这时|因此|可是)?(?:'+both+')?(?:两端)?(?:的?电压)?(没有(?:哪|任何)?一(?:只|盏|个)(?:灯泡?)?|都没(?:有)?|都不|都|各自)(?:单独)?(?:分到|拿到|得到|占着|占有|达到|有|是|为|等于)?\\s*(\\d+(?:\\.\\d+)?)\\s*(V|伏特?)$','i')
const equal=new RegExp('^'+both+'(?:的|两端的?)?(电压|压降|实际功率|功率|亮度)?(?:都|也)?(?:相同|相等|一样)(亮)?$')

// Do not turn a prediction into an answer. Replace only a false, asserted
// comparison with a way of deciding it. Keep true equalities and guesses.
function explain(text:string,lamps:Lamps,power:boolean){
  const [a,b]=[lamps[0]!,lamps[1]!]
  let unclear=false
  const line=text.split(/(?<=[。！？!?；;])/).map(sentence=>{
    if(quotation.test(sentence))return sentence
    return sentence.replace(/[^，,。；;！!\n]+/g,part=>{
      const clause=part.trim(),volts=drop.exec(clause)
      if(volts&&!/额定电压|都标着|标称电压/.test(sentence)){
        const target=Number(volts[2])
        const count=lamps.filter(x=>same(x.v,target)).length
        if(count!==(/[没不]/.test(volts[1]!)?0:2))return '每只灯能否分到 '+volts[2]+' '+volts[3]+'，要看它的电阻占总电阻的比例'
      }
      const pair=equal.exec(clause)
      if(pair&&!same(a.v,b.v)&&/电压|压降/.test(clause))return share
      if(pair&&!same(a.p,b.p)){
        if(/功率/.test(clause))return '各自的实际功率要用同一个电流和各自的电阻来算'
        if(power&&/亮/.test(clause))return byPower
        if(!/电压|压降/.test(clause))unclear=true
      }
      if(/标签|铭牌|额定/.test(sentence)&&/^串(?:起来|联后)就不是它了$/.test(clause)&&lamps.some(x=>same(x.v,x.rated)))
        return '串联后要按每只灯实际分到的电压核对功率'
      return part
    })
  }).join('')
  return {line,unclear}
}

export function seriesSetup(topic:string,steps:readonly Step[]):Setup|undefined{
  const [one,two]=steps,diagram=two?.do
  if(!one||one.do?.type!=='write'||one.beside||one.accent||!two||two.beside||two.accent||
     diagram?.type!=='schematic'||diagram.guess||diagram.circuit.hide)return
  const opening=one.say+'\n'+one.do.text
  if(!bulb.test(topic)||!series.test(topic)||!fixed.test(topic)||!supply.test(topic)||other.test(topic)||
     !bulb.test(opening)||!series.test(opening)||other.test(opening))return
  const given=read(topic)
  if(given.lamps.length!==2||given.lamps.some(l=>l.v<=0||l.p<=0)||given.source.length!==1||
     given.source[0]!.symmetric||given.source[0]!.value<=0||given.ohms.some(x=>x.value!==0))return
  const fail=(step:number,message:string):Setup=>({steps:steps.slice(),details:[],issue:{step,message}})
  const openingValues=[read(one.say),read(one.do.text)]
  if(!openingValues.some(g=>g.lamps.length===2&&g.source.length===1))return
  if(!openingValues.every(g=>consistent(given,g)))return fail(1,'开场说的电压和每只灯的额定电压、功率应与原题一一对应。')
  if(!/^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(diagram.id)||steps.flatMap(stepActions).filter(a=>'id' in a&&a.id===diagram.id).length!==1)
    return fail(2,'请给这张接线图一个有效且不重复的编号。')
  const lamps=loop(diagram,given)
  if(typeof lamps==='string')return fail(2,lamps)
  if(!/灯|回路|电压|电流|电源|接线|串联|电路|电阻|lamp|circuit|voltage|series|current|resistor/i.test(two.say+' '+(diagram.label??'')))return
  if(/先(?:通过|经(?:过)?|过|流过)\s*(?:乙|第二[只盏]|L2).{0,5}再(?:通过|经(?:过)?|过|流过)\s*(?:甲|第一[只盏]|L1)/i.test(two.say))
    return fail(2,'从正极出发时，请使叙述、图中灯泡和题设的编号顺序一致。')
  if(other.test(two.say+' '+(diagram.label??''))||/更亮|更暗|一样亮|brighter|dimmer/i.test(diagram.label??''))
    return fail(2,'请只保留原题接线和已知条件，不要预填亮度比较。')
  for(const g of [...openingValues,read(two.say),read(diagram.label??'')]){
    if(!consistent(given,g)||g.ohms.length&&!(g.ohms.length===2&&g.ohms.every((x,i)=>same(x.value,lamps[i]!.r))))
      return fail(2,'请核对图中电源和两只灯的顺序，电阻值要和讲述一致。')
  }
  const power=/按.{0,5}功率|功率.{0,10}亮/.test(topic)
  const details=['Moved the verified lamp schematic beside the setup, keeping its id.']
  const out=steps.slice()
  out[0]={...one,beside:diagram}
  // Keep authored text and highlight snippets intact. When the teacher
  // names the lamps in traversal order, link those names to the symbols.
  const named=two.say.replace(/(先(?:通过|经(?:过)?|过|流过)甲)([、，, ]*再(?:通过|经(?:过)?|过|流过)乙)(?![（(])/,
    (_,first:string,second:string)=>first+'（'+lamps[0]!.id+'）'+second+'（'+lamps[1]!.id+'）')
  out[1]={...two,say:named.length<=400?named:two.say,do:{type:'show',target:diagram.id}}
  for(let i=2;i<out.length;i++){
    const step=out[i]!,a=step.do
    if(stepActions(step).some(x=>x.type==='rewire'||x.type==='schematic'||x.type==='chalk'||x.type==='cross'))break
    const spoken=explain(step.say,lamps,power)
    const checked=a?.type==='ask'?a.replies?.map(line=>explain(line,lamps,power)):undefined
    if(spoken.unclear||checked?.some(r=>r.unclear))return fail(i+1,'请说明两灯相同的是哪个量。串联只保证电流相同；比较亮度要先约定依据。')
    const say=spoken.line,replies=checked?.map(r=>r.line)
    const changed=a?.type==='ask'&&replies?.some((line,j)=>line!==a.replies![j])
    if(say!==step.say||changed){
      out[i]={...step,say,...(changed&&a?.type==='ask'?{do:{...a,replies}}:{})}
      details.push('Checked the comparison in step '+(i+1)+' against both solved lamps.')
    }
    if(a?.type==='ask')break
  }
  return {steps:out,details}
}
