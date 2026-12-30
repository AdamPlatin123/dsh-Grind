/** Verify named, current readings against the calculator, not against a second parsing of the question. */
import { solve, read } from '../chalk/circuit-solve.js'
import { ohmic } from '../chalk/circuit-net.js'
import { mathState, unitFor } from '../chalk/math-state.js'
import { clockOf, level, motionAt, mag, n } from '../chalk/motion-calc.js'
import { network } from '../chalk/graph-data.js'
import { inspect } from '../chalk/state.js'
import type { Chalk, Reading } from '../chalk/types.js'

const conversions:Record<string,number>={'':1,J:1,kJ:1e3,mJ:1e-3,W:1,kW:1e3,mW:1e-3,C:1,mC:1e-3,μC:1e-6,N:1,kN:1e3,mN:1e-3,nN:1e-9,A:1,mA:1e-3,μA:1e-6,V:1,mV:1e-3,μV:1e-6,
  Ω:1,kΩ:1e3,'m/s':1,'cm/s':.01,'km/h':1/3.6,'m/s2':1,'N/C':1,s:1,ms:1e-3,μs:1e-6}
const quantities=(u:string)=>/^(?:m\/s|cm\/s|km\/h)$/.test(u)?'speed':u.replace(/^[kcmnμ](?=[ANVsΩWJC]$)/,'')
const stat:Record<string,RegExp>={
  '切线斜率':/切线(?:的)?斜率|tangent slope/i,'割线斜率':/割线(?:的)?斜率|secant slope/i,
  '均值':/平均数|算术平均值|均值|平均值|mean/i,'中位数':/中位数|median/i,'极差':/极差|range/i,
  '总体方差':/总体方差|population variance/i,'样本方差':/样本方差|sample variance/i,
}
const spoken=/(?:就是|读到|等于|为|是|=|\bis\b)\s*([+\-]?(?:\d+(?:\.\d+)?|\.\d+))\s*(cm\/s|km\/h|m\/s2?|N\/C|[mμk]?Ω|[nmμk]?[AVNsWJC]|焦耳?|瓦特?|库仑|欧姆?|安培?|伏特?|牛顿?)?(?=\s*(?:[,，。!；;]|$|\.(?!\d)|所以|因而|说明))/g
const except=/如果|假设|假如|要是|若|否则|会是|原来|刚才|之前|开始时|初始|最后|将来|本来|另一个|猜|误以为|误读|不[会是为]|并非|不对|说错|估[计算]|大约|近似|假想|线性外推|理论上|没[有变]|[?？]|(?:改|换|调)(?:成|为|后)|\b(?:if|original|would|initial|estimate|before|suppose|was|instead|about|guess|not|previously|later|final)\b/i

function measurement(s:Chalk,subject:string,prediction:Reading|undefined):Reading|undefined {
  if(s.domain==='linked'&&prediction){
    const law=s.parts.find(p=>p.kind==='feed')?.law
    if(law==='heat'&&/^(?:已?放出(?:的)?热量|产生的热量|累计热量|热量|heat dissipated)$/i.test(subject)||
      law==='charge'&&/^(?:通过的?净?电荷量|累计电荷量|净电荷量|net charge)$/i.test(subject))return prediction
  }
  if(s.domain==='circuit'){
    const result=solve(s)
    const {net}=result
    if(/^(?:输出(?:端)?电压|[UV]_?(?:out|o)|output voltage)$/i.test(subject)&&net.amp)
      return {label:'output',value:read(result,net.amp,'voltage'),unit:'V'}
    if(/^(?:等效电阻|equivalent resistance)$/i.test(subject)&&net.port)
      return {label:'equivalent resistance',value:read(result,net.port,'resistance'),unit:'Ω'}
    if(/^(?:时间常数|time constant)$/i.test(subject)&&result.rc)
      return {label:'τ',value:result.rc.tau,unit:'s'}
    if(net.port)return
    const match=subject.match(/^(?:流过|经过)?\s*(\w+|\d+(?:\.\d+)?\s*(?:k?Ω|欧姆?))\s*(?:电阻)?(?:这条|这个)?(?:支路|两端)?(?:的)?(电流|电压|功率)(?:大小)?$/) ??
      subject.match(/^([A-Za-z]\w*)\s+(current|voltage|power)$/i)
    if(!match)return
    const resistance=match[1]!.match(/^(\d+(?:\.\d+)?)\s*(k?Ω|欧姆?)$/)
    const hits=net.edges.filter(p=>ohmic(p)&&(resistance?p.value===Number(resistance[1])*(resistance[2]==='kΩ'?1e3:1):p.id===match[1]))
    if(hits.length!==1)return
    const edge=hits[0]!
    if(/功率|power/i.test(match[2]!))return {label:edge.id,value:read(result,edge,'power'),unit:'W'}
    const current=/电流|current/i.test(match[2]!)
    const v=read(result,edge,current?'current':'voltage')
    // The learner did not specify a reference direction for an ordinary branch.
    return {label:edge.id,value:Math.abs(v),unit:current?'A':'V'}
  }
  if(s.domain==='math'){
    const a=mathState(s,true)
    const readings:Reading[]=[
      ...a.marks.flatMap(m=>m.value===undefined?[]:[{label:m.label,value:m.value}]),
      ...a.data.flatMap(d=>d.stats.map(t=>({label:t.label,value:t.value,unit:unitFor(d.part,t.part)}))),
    ]
    const hits=readings.filter(m=>Object.hasOwn(stat,m.label)&&subject.match(stat[m.label]!)?.[0]===subject)
    if(hits.length===1)return hits[0]
  }
  if(s.domain==='motion'){
    const bodies=s.parts.filter(p=>p.kind==='body')
    if(bodies.length===1){
      const clock=clockOf(s)
      const frame=motionAt(s,bodies[0]!,clock?level(s)*n(clock,'duration'):0)
      if(/^(?:合力(?:的)?大小|净力大小|net force)$/i.test(subject))return {label:'F',value:mag(frame.net),unit:'N'}
      if(bodies[0]!.m!==undefined&&/^(?:加速度(?:的)?大小|acceleration magnitude)$/i.test(subject))return {label:'a',value:mag(frame.acceleration),unit:'m/s2'}
      if(clock&&/^(?:水平速度|速度的?水平分量|v_?x|horizontal velocity)$/i.test(subject))return {label:'vx',value:frame.velocity.x,unit:'m/s'}
      if(clock&&/^(?:竖直速度|速度的?竖直分量|v_?y|vertical velocity)$/i.test(subject))return {label:'vy',value:frame.velocity.y,unit:'m/s'}
      if(clock&&/^(?:速率|速度(?:的)?大小|speed)$/i.test(subject))return {label:'speed',value:mag(frame.velocity),unit:'m/s'}
    }
    if(!bodies.length&&prediction&&subject===prediction.label)return prediction
  }
}

function cell(s:Chalk,sentence:string):string|undefined {
  if(s.domain!=='graph'||!/行/.test(sentence)||!/列/.test(sentence))return
  const g=network(s)
  if(g.view!=='matrix'&&g.view!=='both')return
  const names=new Map(g.vertices.map((v,i)=>[v.name,i]))
  if(names.size!==g.vertices.length)return
  // Names are data. Match them literally, never as executable patterns.
  const match=sentence.match(/([\p{L}\d_-]{1,32})\s*(?:的)?(?:这|那)?一?行\s*[,，]?\s*([\p{L}\d_-]{1,32})\s*(?:的)?(?:这|那)?一?列(?:的值|的数|这一格)?\s*(?:是|为|等于|=)\s*(-?\d+(?:\.\d+)?)(?=[。!，,;；\s]|$)/u)
  if(!match)return
  const find=(x:string)=>{
    if(names.has(x))return names.get(x)
    const options=g.vertices.filter(v=>{
      const at=x.indexOf(v.name)
      return at>=0&&/^(?:先看|读出|看|第|现在|这里|在|从)?$/.test(x.slice(0,at))
        &&/^(?:的)?(?:这|那)?一?$/.test(x.slice(at+v.name.length))
    })
    if(options.length===1)return names.get(options[0]!.name)
  }
  const a=find(match[1]!),b=find(match[2]!)
  if(a===undefined||b===undefined)return
  const arcs=g.rows[a]!.filter(e=>e.to===b)
  if(g.weighted&&arcs.length!==1)return
  const value=g.weighted?arcs[0]!.edge.weight:arcs.length
  if(Number(match[3])!==value)return 'The adjacency matrix entry for '+g.vertices[a]!.name+' → '+g.vertices[b]!.name+' is '+value+'. A path can have several edges.'
}

export function wrongChalkReading(scene:Chalk,line:string,inviting=!!scene.guess):string|undefined {
  if(!['circuit','math','motion','graph','linked'].includes(scene.domain)||!/\d/.test(line))return
  const text=line.normalize('NFKC').replace(/−/g,'-').replace(/µ/g,'μ').replace(/\\(?:mathrm|text)|[{}$]/g,'')
  for(const sentence of text.match(/[^。!?；;？]+[。!?；;？]?/g)??[]){
    if(except.test(sentence))continue
    if(scene.domain==='graph'){
      const state=inspect(scene,true)
      if(!state.ok)return
      const error=cell(state.resolved,sentence)
      if(error)return error
      continue
    }
    for(const hit of sentence.matchAll(spoken)){
      const lead=sentence.slice(0,hit.index).split(/[,，:：]/).at(-1)!.trim()
      const label=lead.replace(/^(?:所以|此时|现在|此刻|这里|这时|于是|读出|得到|可以看到|the |now )+/i,'').trim()
      if(!label)continue
      const state=inspect(scene,true)
      if(!state.ok)return
      const v=measurement(state.resolved,label,state.study.prediction)
      if(!v||v.choices)continue
      const unit=(hit[2]??'').replace(/欧姆?/,'Ω').replace(/安培?/,'A').replace(/伏特?/,'V').replace(/牛顿?/,'N').replace(/焦耳?/,'J').replace(/瓦特?/,'W').replace(/库仑/,'C')
      const base=v.unit??''
      if(!Object.hasOwn(conversions,base)||!Object.hasOwn(conversions,unit)||quantities(unit)!==quantities(base))continue
      const expected=v.value*conversions[base]!/conversions[unit]!
      const value=Number(hit[1]),digits=hit[1]!.split('.')[1]?.length??0
      if(value<0&&scene.domain==='circuit'&&v.label!=='output')continue
      if(inviting)return 'Do not state the result while asking for a prediction. Give only the conditions until the reveal'
      if(Math.abs(value-expected)>Math.min(.500001*10**(-digits),.025*Math.abs(expected))+1e-9)
        return 'The spoken '+label+' differs from the computed reading ('+Number(v.value.toPrecision(7))+' '+base+'). Correct the explanation without changing the conditions'
    }
  }
}
