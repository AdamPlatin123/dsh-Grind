import {inspect,revise} from '../chalk/state.js'
import {net,ohmic,type Edge} from '../chalk/circuit-net.js'
import {isVertex,nameOf} from '../chalk/graph-data.js'
import {clean,givens,type Given} from '../chalk/circuit-values.js'
import type {Chalk} from '../chalk/types.js'
import {curvesFor} from '../chalk/math-curves.js'
import {inverseOf} from '../chalk/circuit-amplifier.js'
import {stepActions,type Step} from '../types.js'

/** A student can already have used the idea before its name turns up.
 * Need a previous, visible instance AND an explanation of that feature.
 * A heading, a later picture, or a hidden prediction is not such evidence. */
export function referred(step:Step,name:string) {
  const t=step.say
  for(const a of stepActions(step)) {
    if(a.type!=='chalk'||a.guess)continue
    // A label follows a feature already used on the board. The wording
    // alone cannot turn two parallel lines into an intersection.
    if(a.domain==='math'&&/^(?:交点|intersection(?: point)?s?)$/i.test(name)&&
       /(?:交|相遇|碰|相碰)(?:于|[一两三\d]次|在|到|了|于|叉|出)|meet|cross|intersect/i.test(t)){
      const curves=a.parts.filter(p=>p.kind==='curve')
      if(curves.length===2)try{
        const parts=[...curves,{id:'mark',kind:'cross',f:curves[0]!.id,g:curves[1]!.id}]
        if(curvesFor({...a,parts},true).marks[0]?.roots?.length)return true
      }catch{ /* a failed calculation cannot justify early naming */ }
    }
    if(a.domain==='circuit'&&/^(?:支路|并联支路|并联|branch(?:es)?|parallel(?: branches)?)$/i.test(name)&&
       /分(?:成|开|两|出)|两条路|两头.{0,6}相同|岔口|split|branch off|same two/i.test(t)){
      // A second resistor alone cannot prove the claimed meter connection.
      if(/^(并联|parallel)/i.test(name)&&(/电压表|伏特表|voltmeter/i.test(t)||a.parts.some(p=>p.kind==='voltmeter')))continue
      const ends=new Set<string>()
      for(const p of a.parts)if(p.kind==='resistor'&&typeof p.a==='string'&&typeof p.b==='string'&&p.a!==p.b){
        const pair=JSON.stringify([p.a,p.b].sort())
        if(ends.has(pair))return true
        ends.add(pair)
      }
    }
    const edges=a.parts.filter(p=>p.kind==='edge')
    if(a.domain==='graph'&&edges.length){
      const walk=a.parts.find(p=>p.kind==='walk')
      const directed=(e:typeof edges[number])=>(e.directed??walk?.directed)===true
      if(/^(有向图|有向边|directed graph)$/i.test(name)&&edges.every(directed)&&
        /只能.{0,10}(?:箭头|方向)|单行|单向|不能(?:反向|倒着)|one.way|only.{0,20}arrow/i.test(t))return true
      if(/^(无向图|无向边|undirected graph)$/i.test(name)&&edges.every(e=>!directed(e))&&
        /来回|都能走|双向|互相|彼此|both ways|two.way/i.test(t))return true
      if(/^(带权图|边权|权重|weighted graph)$/i.test(name)&&edges.every(e=>typeof e.weight==='number')&&
        /多久|花费|时间|分钟|长短|多远|数字|cost|minutes|distance/i.test(t))return true
    }
    if(a.domain==='motion'&&a.parts.some(p=>p.kind==='body')&&a.parts.some(p=>p.kind==='clock')){
      if(/^(加速度|acceleration)$/i.test(name)&&/(?:速度|速率).{0,6}每秒.{0,9}(?:增|减|变|多|少)|每秒.{0,4}(?:速度|速率).{0,7}(?:增|减|变|多|少)|speed.{0,12}per second/i.test(t))return true
      if(/^(速度|速率|velocity|speed)$/i.test(name)&&/静止|停着|开动|快慢|多快|每秒|from rest|at rest|how fast/i.test(t))return true
      if(/^(位移|displacement)$/i.test(name)&&/位置.{0,8}(变|差)|相对起点|离起点|change in position/i.test(t))return true
    }
  }
  return false
}

// An ideal voltmeter is a probe. Its finite input resistance, when taught,
// is a separate parallel load. Equal nominal resistances do not identify it.
function acrossMeter(scene:Chalk,lines:string[],before?:Edge[]){
  const edges=net(scene).edges
  const meters=edges.filter(p=>p.kind==='voltmeter')
  const meter=meters[0]
  if(meters.length!==1||!meter)return false
  const spans=(p:Edge)=>p.a===meter.a&&p.b===meter.b||p.a===meter.b&&p.b===meter.a
  const across=edges.filter(p=>ohmic(p)&&spans(p))
  const clauses=lines.map(clean).flatMap(line=>line.split(/[。？?；;\n]/))
  const connection=clauses.find(t=>/电压表|伏特表|voltmeter/i.test(t)&&
    /(?:搭|跨|接|连).{0,32}(?:两端|两头|两侧)|across (?:the )?/i.test(t))
  if(!connection||/不要|不该|先别|还没|没有|[不没未](?:接|跨|连)|不能|如果|假如|错|not\b|wrong|unless/i.test(connection))return false
  const inner=(g:Given)=>
    /(?:内阻|内部电阻|internal resistance|input resistance)\s*(?:是|为|有|等于|of|is|[:=]|\s)*$/i.test(g.left)||
    /^(?:的)?(?:内阻|内部电阻|电压表|伏特表|voltmeter|internal resistance|input resistance)/i.test(g.right)
  const load=givens(connection).filter(x=>x.unit==='Ω'&&!inner(x))
  const measured=load.at(-1)
  if(!measured||measured.symmetric)return false
  const matches=(p:Edge,g:Given)=>p.value===g.value&&(!g.id||p.id.toLowerCase()===g.id.toLowerCase())
  const loads=edges.filter(p=>ohmic(p)&&matches(p,measured)&&
    (!before||before.some(old=>old.id===p.id&&old.value===p.value&&spans(old))))
  const detail=clauses.filter(t=>/内阻|内部电阻|电压表|伏特表|voltmeter|internal resistance|input resistance/i.test(t)&&
    !/(?:电源|电池|source|battery).{0,6}(?:内阻|internal resistance)/i.test(t))
  const resistance=detail.flatMap(t=>givens(t).filter(x=>x.unit==='Ω'&&inner(x)))
  if(!resistance.length&&!detail.some(t=>/内阻|内部电阻|非理想|internal resistance|input resistance|non.?ideal/i.test(t)))
    return loads.length===1&&across.includes(loads[0]!)
  if(!resistance.length||resistance.some(x=>x.symmetric||x.value<=0))return false
  // On an edited circuit the measured load must already have been there.
  // The newly connected shunt must span the meter pins too, in either order.
  if(before&&loads.length!==1)return false
  return loads.some(r=>across.includes(r)&&across.some(p=>p!==r&&p.kind==='resistor'&&
    !before?.some(old=>old.id===p.id)&&resistance.every(x=>matches(p,x))))
}

/** Follow this drawing's actual edits. An earlier set of labels or a
 * deleted circuit cannot serve as evidence for a later definition. */
function locatedInPicture(prior:readonly Step[],source:Chalk,name:string,said:string) {
  const network=source.domain==='graph'&&/^(?:顶点|结点|节点|边|vertex|vertices|nodes?|edges?)$/i.test(name)
  const supply=source.domain==='circuit'&&/^(?:理想)?(?:电压源|恒压源)$|^(?:ideal )?(?:constant )?voltage source$/i.test(name)
  const parallel=source.domain==='circuit'&&/^(?:并联|并联支路|parallel(?: branches)?)$/i.test(name)
  if(!network&&!supply&&!parallel)return false
  let visible=inspect(source)
  let start=-1,connected=0
  let before:Edge[]|undefined
  for(const [i,step] of prior.entries()){
    for(const a of stepActions(step)){
      if(a===source){start=i;continue}
      if(start<0||!('target' in a)||a.target!==source.id)continue
      if(a.type==='cross'||!visible.ok)return false
      if(a.type==='revise'){
        if(parallel&&a.add?.some(p=>p.kind==='voltmeter')){
          connected=i-start
          before=net(visible.resolved).edges.filter(p=>!a.drop?.includes(p.id))
        }
        visible=revise(visible.scene,a)
      }
    }
  }
  if(!visible.ok||start<0)return false
  const parts=visible.resolved.parts
  const lines=prior.slice(start).map(s=>s.say+(s.do?.type==='write'?' '+s.do.text:''))
  if(network){
    // The names must have been used to explain a relationship. A lone
    // heading or a row of anonymous placeholders is insufficient.
    const words=lines.concat(said).join('\n')
    const named=new Set(parts.filter(isVertex).filter(p=>{
      const label=nameOf(p)
      if(/^[a-zA-Z0-9]+$/.test(label))return !/^\d+$/.test(label)&&new RegExp('(?<![a-zA-Z0-9])'+label+'(?![a-zA-Z0-9])').test(words)
      return words.includes(label)
    }).map(p=>p.id))
    return /连接|相连|连着|相邻|直达|连线|画成线|连到|邻居|从.{1,12}到|connect|neighbor|neighbour|from .{1,16} to /i.test(words)&&
      parts.some(p=>p.kind==='edge'&&p.from!==p.to&&named.has(String(p.from))&&named.has(String(p.to)))
  }
  if(parallel)return acrossMeter(visible.resolved,lines.slice(connected).concat(said),before)
  const sources=parts.filter(p=>p.kind==='source')
  const volts=sources[0]?.value
  if(sources.length!==1||typeof volts!=='number'||!parts.some(p=>p.kind==='resistor'))return false
  const evidence=lines.filter(line=>givens(clean(line)).some(q=>q.unit==='V'&&!q.symmetric&&q.value===volts))
  if(!evidence.length||!evidence.some(line=>/电源|电压|supply|source|voltage/i.test(line)))return false
  const meaning=lines.concat(said).join('\n')
  return /电压.{0,8}(?:不[变动]|不随|保持|恒定|固定)|(?:维持|固定|恒定).{0,8}电压|voltage.{0,24}(?:constant|fixed|unchanged)|holds? (?:the )?voltage/i.test(meaning)&&
    !/内部.{0,5}(?:电阻|压降)|内阻.{0,6}[1-9]|non.?ideal|internal resistance/i.test(meaning)
}

// A worked substitution can have units in place of the symbols on the
// later term card. Count it only when output, operator, both dimensions
// and the numerical equality agree. Partial rows are not evidence.
const units:Record<string,string>={U:'V',V:'V',I:'A',R:'Ω',P:'W',F:'N',m:'kg',a:'m/s^2',v:'m/s',s:'m',d:'m',t:'s',Q:'C',E:'J',W:'J'}
function notation(tex:string) {
  return tex.replace(/\\(?:mathrm|text|mathit)\s*\{([^{}]+)\}/g,'$1').replace(/\\Omega\b/g,'Ω')
    .replace(/\\[,;! ]|\s+/g,'').replace(/\\[dt]?frac\{([^{}]+)\}\{([^{}]+)\}/g,'$1/$2')
    .replace(/\\(?:times|cdot)|×|·/g,'*').replace(/\\div|÷/g,'/').replace(/²|\^\{2\}/g,'^2')
}
function substituted(tex:string,formula:string){
  const rule=/^([A-Za-z])=([A-Za-z])([*/]?)([A-Za-z])$/.exec(notation(formula))
  if(!rule)return false
  const [lhs,expr,value,extra]=notation(tex).split('=')
  if(!expr||!value||extra!==undefined||lhs?.replace(/_(?:\{[a-zA-Z0-9]+\}|[a-zA-Z0-9])$/,'')!==rule[1])return false
  const op=rule[3]||'*'
  const quantity=(s:string,symbol:string)=>{
    const q=/^([+-]?(?:\d+(?:\.\d+)?|\.\d+))([mkμ]?)([a-zA-ZΩ]+(?:\/s(?:\^2)?)?)$/.exec(s)
    if(!q||units[symbol]===undefined)return
    const raw=q[2]!+q[3]!,unit=units[symbol]
    if(raw===unit)return Number(q[1])
    if(!q[2]||q[3]!==unit||unit==='kg')return
    return Number(q[1])*(q[2]==='m'?1e-3:q[2]==='k'?1e3:1e-6)
  }
  const split=expr.search(op==='/'?/\/(?=[+-]?[\d.])/:/\*/)
  if(split<0)return false
  const a=quantity(expr.slice(0,split),rule[2]!),b=quantity(expr.slice(split+1),rule[4]!),c=quantity(value,rule[1]!)
  if(a===undefined||b===undefined||c===undefined)return false
  const calc=op==='/'?a/b:a*b
  return Number.isFinite(calc)&&Number.isFinite(c)&&Math.abs(calc-c)<=1e-9*Math.max(Math.abs(calc),Math.abs(c))
}

// A label attached to a newly drawn direct connection can come before
// the term card. It needs the two named ends on a previously drawn path,
// in the stated order. A word in a heading or a disconnected dot won't do.
function namedArrow(prior:readonly Step[],step:Step,name:string,said:string) {
  const edit=step.do
  if(/并非|不应|别把|不要|没有|not\b|never/i.test(said))return false
  if(edit?.type!=='grow'||edit.clear||edit.change?.length||!edit.add||
    !edit.add.some(p=>p.is==='text'&&p.text===name&&p.look!=='gone'))return false
  const links=edit.add.filter(p=>p.is==='line'&&p.arrow&&p.look!=='gone'&&p.look!=='ghost')
  const arrow=links[0]
  if(!arrow||links.length!==1||arrow.x===undefined||arrow.x2===undefined||arrow.y===undefined||arrow.y2===undefined)return false
  const actions=prior.flatMap(stepActions)
  const scene=actions.find(a=>a.type==='scene'&&a.id===edit.target)
  if(scene?.type!=='scene'||actions.some(a=>'target' in a&&a.target===edit.target&&(a.type==='grow'||a.type==='cross')))return false
  const parts=scene.parts.filter(p=>p.look!=='gone'&&p.look!=='ghost')
  const label=(x:number,y:number)=>{
    const anchor=parts.find(p=>p.is!=='line'&&p.x===x&&p.y===y)
    return anchor&&(parts.find(p=>p.by===anchor.id&&p.is==='text')?.text??anchor.text)
  }
  const src=label(arrow.x,arrow.y),dst=label(arrow.x2,arrow.y2)
  if(!src||!dst||src===dst||!said.includes(src)||!said.includes(dst))return false
  const between=said.slice(said.lastIndexOf(src)+src.length,said.lastIndexOf(dst))
  if(!/直指|指向|连到|直达|直接到|到$|^\s*(?:to|towards?)\s*$/i.test(between))return false
  const lines=parts.filter(p=>p.is==='line'&&p.arrow)
  return lines.some(a=>a.x===arrow.x&&a.y===arrow.y&&a.x2!==undefined&&a.y2!==undefined&&
    lines.some(b=>a!==b&&b.x===a.x2&&b.y===a.y2&&b.x2===arrow.x2&&b.y2===arrow.y2))
}

/** The learner has a concrete instance in view. Only count an explanation
 * spoken before the name, never the definition about to go on the card. */
export function usedBefore(steps:readonly Step[],name:string,at:number):boolean {
  if(at<2)return false
  const current=steps[at-1]!
  const point=current.say.toLowerCase().indexOf(name.toLowerCase())
  const said=point<0?current.say:current.say.slice(0,point)
  const prior=steps.slice(0,at-1)
  if(point<0&&namedArrow(prior,current,name,said))return true
  if(current.do?.type==='term'&&current.do.word===name&&current.do.tex){
    // A name attached to a formula already worked through on the board
    // does not require a second example. Both sides of the identity matter.
    const compact=(s:string)=>s.replace(/\\[,;! ]|\s+/g,'')
    const formula=current.do.tex,rule=compact(formula)
    if(rule.split('=').length===2&&prior.some(step=>
      step.do?.type==='derive'&&step.do.lines.some(row=>{
        const calc=compact(row.tex)
        return (rule.length>=5&&calc.startsWith(rule+'=')&&/\d/.test(calc.slice(rule.length+1)))||substituted(row.tex,formula)
      })))return true
  }
  if(name==='切线'&&current.do?.type==='plane'&&current.beside?.type==='scene'&&
     /速度.{0,4}半径垂直/.test(said)&&prior.some(s=>s.beside?.type==='scene'&&
       s.beside.parts.some(p=>p.is==='shape'&&p.r!==undefined)&&/圆周|绕圈|绕圆|转圈/.test(s.say))){
    const [r,v]=current.do.vectors
    if(r&&v&&!r.from&&v.from===r.name&&r.x!==undefined&&r.y!==undefined&&v.x!==undefined&&v.y!==undefined&&
       Math.hypot(r.x,r.y)>0&&Math.hypot(v.x,v.y)>0&&r.x*v.x+r.y*v.y===0)return true
  }
  const drawings=prior.flatMap(s=>stepActions(s)).filter(a=>a.type==='chalk')
  const seen=drawings.at(-1)
  if(!seen||seen.guess&&seen.domain!=='rig')return false
  if(locatedInPicture(prior,seen,name,said))return true
  const words=prior.map(s=>s.say+(s.do?.type==='write'?'\n'+s.do.text:'')).concat(said).join('\n')
  if(seen.domain==='motion'&&/^(电场强度|electric field strength)$/i.test(name)&&
     seen.parts.some(p=>p.kind==='charge')&&seen.parts.some(p=>p.kind==='probe')&&
     /测点|探子|试探电荷|探针|在那一点|放(?:上|一)[^，。]{0,8}正电荷|test charge|probe/i.test(words)&&
     /电场|场强|electric field/i.test(words))return true
  if(seen.domain==='circuit'&&/^(直流稳态|稳态|DC steady state|steady state)$/i.test(name)&&
     seen.parts.some(p=>p.kind==='capacitor')&&seen.parts.some(p=>p.kind==='resistor')&&
     prior.some(s=>stepActions(s).some(a=>a.type==='revise'&&a.target===seen.id&&typeof a.at==='number'&&a.at>(seen.at??0)))&&
     /几乎.{0,12}电流|电流.{0,8}(?:接近|几乎|趋于|慢慢消失)|current.{0,16}(?:toward|near|approach|almost)/i.test(words)&&
     /停下来|不再变|稳定下来|stay constant|stop changing/i.test(said))return true
  if(seen.domain==='circuit'&&/^(反相放大器|反相比例放大器|负反馈|inverting amplifier|negative feedback)$/i.test(name)&&inverseOf(seen)&&
    /输入.{0,22}反相端|input.{0,30}inverting/i.test(words)&&/输出.{0,25}(?:反馈|接回|送回|反相端)|output.{0,30}(?:feedback|back to|inverting)/i.test(words))return true
  if(seen.domain==='motion'&&seen.parts.some(p=>p.kind==='body'&&p.slope===0&&typeof p.mu==='number'&&p.mu>0&&typeof p.speed==='number'&&p.speed!==0)&&
    /水平(?:地面|面|桌面)|horizontal/i.test(words)&&/滑|slide|slid|moving/i.test(words)){
    if(/^(?:合力|净力|net force)$/i.test(name)&&/按方向.{0,7}(?:合|加)|取.{0,3}[左右].{0,2}为正|vector sum|add the forces/i.test(said)&&
       current.beside?.type==='revise'&&current.beside.target===seen.id)return true
    if(/^(?:滑动摩擦力|动摩擦力|kinetic friction)$/i.test(name)&&/摩擦因数|摩擦系数|coefficient of friction/i.test(words))return true
    if(/^(?:正压力|支持力|normal force)$/i.test(name)&&/摩擦力|摩擦因数|摩擦系数|friction/i.test(words)&&
       /(?:N\s*=\s*mg|法向|垂直|normal force)/i.test(JSON.stringify(current.do)))return true
  }
  if(seen.domain==='motion'&&seen.parts.some(p=>p.kind==='body')&&seen.parts.some(p=>p.kind==='clock')){
    if(/^(加速度|acceleration)$/i.test(name))return /速度.{0,6}每秒.{0,7}(?:增|减|变|多|少)|每秒.{0,4}速度.{0,5}(?:增|减|变|多|少)|speed.{0,16}per second/i.test(words)
  }
  if(seen.domain==='rig'&&/^(力臂|moment arm|lever arm)$/i.test(name)&&seen.parts.some(p=>p.kind==='beam')&&seen.parts.some(p=>p.kind==='force'||p.kind==='load')&&
     /(?:转动点|矩心|支点|轴).{0,25}(?:作用线|力的方向).{0,9}(?:垂直距离|垂距)|perpendicular distance.{0,36}line of action/i.test(said))return true
  if(seen.domain==='signal'&&seen.parts.some(p=>p.kind==='conv')&&/^(脉冲响应|impulse response)$/i.test(name))
    return /(?:送进|输入|放进|给它).{0,5}(?:一个\s*1|单位脉冲|单个\s*1).{1,16}(?:得到|出来|输出|回应).{1,25}(?:下一|随后|以后|接着)/.test(said)
  return false
}
