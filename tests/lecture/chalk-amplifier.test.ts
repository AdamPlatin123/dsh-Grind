import { expect, it } from 'vitest'
import { amplifierPlan, amplifierScore, inverseOf } from '../../src/model/lecture/chalk/circuit-amplifier.js'
import { inspect, revise } from '../../src/model/lecture/chalk/state.js'
import type { Chalk, Inquiry, Revise } from '../../src/model/lecture/chalk/types.js'
import { opampStage } from '../../src/model/lecture/visual/opamp-scene.js'
import { checkSteps } from '../../src/model/lecture/check.js'
import { SegmentSchema } from '../../src/model/lecture/schema.js'
import { stepActions, type Step } from '../../src/model/lecture/types.js'
import { noteElement, type Element } from '../../src/model/lecture/elements.js'

const question='理想运放，输出限于 ±10 V。同相端接地，0.4 V 的输入经过 3 kΩ 接到反相端，输出经过 18 kΩ 接回反相端。求输出电压。'
const q=(text=question,previous?:Chalk):Inquiry=>({text,previous,id:'lab',context:'',zh:true})
const drawing=(text:string)=>{
  const p=amplifierPlan(q(text))
  const first=p?.steps[0]?.do
  if(!first||first.type!=='chalk')throw Error(p?.why??'missing circuit')
  expect(inspect(first).ok).toBe(true)
  return first
}
const raw:Chalk={type:'chalk',id:'a',domain:'signal',at:0,title:'运放（限幅 ±10 V）',
  parts:[{id:'amp1',kind:'invamp',vin:.4,rin:3000,rf:18000,limit:10,focus:'output'}]}
const step:Step={say:'同相端接地，输入 0.4 V 经 3 kΩ 接到反相端，18 kΩ 从输出接回反相端。',do:raw}
const fresh=()=>'new'
const stage=(s:Step,ask=q())=>opampStage(ask,[s],0,fresh)

it('binds both paths independently in Chinese and English, including swapped order and scaled voltage units',()=>{
  for(const [text,output] of [
    [question,-2.4],
    ['±8.5 V 限幅的反相比例运算电路。反馈电阻 22 千欧，输入电阻 4.7 千欧，输入 −600 mV。',.6*22/4.7],
    ['反相放大器，Vin=-400mV，R_in=3k，R_f=18k，输出范围 −8 到 +4 V。',2.4],
    ['理想运放，同相输入端接地，输入 0.6 V 经 R1=2 kΩ 接到反相端，输出经 R2=10 kΩ 接回反相端，限幅 ±5 V。',-3],
    ['Ideal inverting op-amp with Vin=125mV, Rin=1.5 kΩ, Rf=12 kΩ and ±8 V rails.',-1],
    ['反相放大器，Rin=3kΩ，Rf=9kΩ，输入 0 V。',0],
  ] as const){
    const a=drawing(text),loop=inverseOf(a)!
    expect(loop.amp.plus).toBe('0')
    expect(loop.s.branch.get(loop.amp.id)!.v).toBeCloseTo(output,10)
    expect(loop.s.potential.get(loop.amp.minus)).toBe(0)
    expect(a.example).toBeUndefined()
  }
})

it('rewrites only the matching shorthand, keeps its IDs and reuses the diagram while writing or filling a table',()=>{
  const steps:Step[]=[step,
    {say:'反相输入端经电阻接信号。',do:{type:'term',id:'a1',word:'反相放大器',def:'输出接回反相端。'}},
    {say:'18 kΩ 把输出接回反相端。',do:{type:'term',id:'a2',word:'负反馈',def:'输出经电阻接回反相端。'}},
    {say:'先看反相端电位和 3 kΩ 上的电流，再和 ±10 V 比较。',do:{type:'table',id:'table',rows:[['节点','电位'],['反相端','?']]}},
    {say:'在线性区，两输入端同电位。',do:{type:'fill',target:'table',row:1,col:1,values:['0 V']}}]
  const board=new Map<string,Element>()
  for(let i=0;i<steps.length;i++){
    const previous=board.get('a')
    const result=opampStage(q(question,previous?.type==='chalk'?previous:undefined),steps,i,fresh)
    if(!result||typeof result==='string')throw Error(result??'lost diagram')
    steps[i]=result
    for(const a of stepActions(result))noteElement(board,a)
  }
  expect(steps[0]?.do).toMatchObject({type:'chalk',id:'a',domain:'circuit',focus:['amp1']})
  expect(steps.map(s=>s.beside?.type)).toEqual([undefined,'show','revise','revise','show'])
  expect(steps[2]?.beside).toMatchObject({target:'a',focus:['Rf']})
  expect(steps[4]?.do?.type).toBe('fill')
  expect(SegmentSchema.safeParse({v:1,id:'seg',sessionId:'lesson',seq:1,kind:'lesson',title:'反相反馈',steps,createdAt:'today'}).success).toBe(true)
  expect(checkSteps({kind:'lesson',steps,onBoard:new Map(),checkTex:()=>null})).toEqual([])
  expect(stage({say:step.say})).toMatchObject({do:{type:'chalk',domain:'circuit',id:'new'}})
  expect(stage({say:step.say,do:{type:'write',id:'note',text:'先辨认两个输入端。'}})).toMatchObject({beside:{type:'chalk',id:'new'}})
  expect(raw.domain).toBe('signal')
})

it('changes only the source, follows both rails, solves the summing node and returns to linear operation',()=>{
  let old=drawing(question)
  const before=structuredClone(old)
  for(const [text,output,minus,rail] of [
    ['若把输入改成 2.25 V 呢？',-10,.5,'low'],
    ['那改成 −2.25 伏呢？',10,-.5,'high'],
    ['Vin=0.1V',-.6,0,'linear'],
  ] as const){
    const edit=amplifierPlan(q(text,old))!.steps[0]!
    if(edit.do.type!=='revise')throw Error('expected a revision')
    expect(stage({say:'沿用电阻和输出限制。'},q(text,old))).toMatchObject({do:edit.do})
    const next=revise(old,edit.do)
    if(!next.ok)throw Error(next.issues.join())
    old=next.scene
    const loop=inverseOf(old)!
    expect(loop.s.amplifier?.rail).toBe(rail)
    expect(loop.s.branch.get(loop.amp.id)!.v).toBeCloseTo(output,11)
    expect(loop.s.potential.get(loop.amp.minus)).toBeCloseTo(minus,11)
    expect((loop.input.value-minus)/loop.rin.value+(output-minus)/loop.rf.value).toBeCloseTo(0,13)
    expect(old.parts.slice(1)).toEqual(before.parts.slice(1))
    if(rail!=='linear'){
      expect(edit.say).toContain('0.5 V')
      expect(typeof stage({say:'反相端还是虚地，两个输入端仍然同电位。'},q(text,old))).toBe('string')
    }
  }
  expect(before.parts[0]!.value).toBe(.4)
  const edge=drawing('反相放大器，输入1.25V，Rin=2kΩ，Rf=8kΩ，限幅 ±5 V。')
  expect(inverseOf(edge)!.s.amplifier?.rail).toBe('linear')
})

it('demands the original polarity, units, rail limits and input instead of accepting unknown parts or numbers',()=>{
  for(const text of [
    '同相放大器，Vin=0.4V，Rg=3kΩ，Rf=18kΩ，限幅±10V。',
    '反相放大器，输入电阻 3 kΩ，反馈电阻 18 kΩ，限幅±10V。',
    '反相放大器，输入 0.4 V，R1=3kΩ，R2=18kΩ。',
    '反相放大器，输入 0.4 V，Rin=3 kΩ，Rf=18 kΩ，是否饱和？',
    question.replace('同相端接地','同相端接 1 V'),question.replace('接回反相端','接回同相端'),question.replace('3 kΩ','3'),
  ]){
    expect(amplifierPlan(q(text))?.steps.length??0,text).toBe(0)
    expect(typeof stage(step,q(text))).toBe('string')
  }
  for(const patch of [{vin:.45},{rin:3},{rf:3000},{limit:11},{limit:undefined},{plus:'IN'},{kind:'unknown',vin:.4}]){
    const attempted=stage({...step,do:{...raw,parts:[{...raw.parts[0]!,...patch}]}})
    expect(typeof attempted==='string'||!attempted).toBe(true)
  }
  expect(typeof stage({...step,say:'输入经 18 kΩ 接入，输出经 3 kΩ 接回反相端。'})).toBe('string')
  expect(amplifierScore(q('一阶系统的单位负反馈，输入 1 V'))).toBe(0)
  expect(stage({...step,do:{...raw,guess:'输出电压是多少？'}})).toMatchObject({do:{domain:'circuit',guess:'输出电压是多少？'}})
  expect(stage({say:'先猜输出电压。'})).toBeUndefined()
  const old=drawing(question)
  const move:Revise={type:'revise',target:old.id,set:[{id:'U1',vin:2.25}]}
  expect(stage({say:'只改输入。',do:move},q('输入改为 2.25 V。',old))).toMatchObject({do:{type:'revise',set:[{id:'Vin',value:2.25}]}})
  expect(typeof stage({say:'只改输入。',do:move},q('输入改为 2 V。',old))).toBe('string')
})

it('does not silently treat an output, relative increment or limit as a new input',()=>{
  const old=drawing(question)
  for(const text of ['输出换成 2.25 V','上限改成 2 V','输入增加了 2 V','2.25 V 的输出能否实现？','输入改成2.25']){
    expect(amplifierPlan(q(text,old))?.steps,text).toEqual([])
  }
  const edit=amplifierPlan(q('把反馈电阻换成 21 kΩ',old))!.steps[0]!
  expect(edit.do).toMatchObject({type:'revise',set:[{id:'Rf',value:21000}]})
  expect(edit.say).toContain('−2.8 V')
  expect(amplifierPlan(q('输入换成2.25V输出多少？',old))?.steps[0]?.say).toContain('0.5 V')
  expect(typeof stage({say:'换输入。',do:{type:'revise',target:old.id,set:[{id:'Vin',value:.75}]}},
    q('输入改成 2.25 V',old))).toBe('string')
  const same=structuredClone(old)
  const op=same.parts.find(p=>p.kind==='opamp')!,rin=same.parts.find(p=>p.id==='Rin')!
  op.plus='IN';rin.a='0'
  expect(inspect(same).ok).toBe(true)
  expect(typeof stage({say:step.say,do:same})).toBe('string')
  const bound=structuredClone(old)
  bound.vars=[{name:'volts',value:.4,min:-4,max:4,step:.1}]
  bound.parts[0]!.value='$volts'
  expect(amplifierPlan(q('把输入改成 2.25 V',bound))?.steps[0]?.do).toMatchObject({vars:[{name:'volts',value:2.25}]})
  expect(amplifierPlan(q('把输入改成 5 V',bound))?.steps).toEqual([])
})

it('can trace a source from the minus pin, restoring only missing rails and checking the entire voltage drop',()=>{
  const topic='理想运放同相端接地，输出又经过 12 千欧电阻反馈到反相端，反相端经 3 千欧电阻连接到 0.6 伏，供电正负 9 伏。'
  const scene=drawing(topic)
  const active=inverseOf(scene)!
  expect([active.input.value,active.rin.value,active.rf.value]).toEqual([.6,3000,12000])
  const original:Chalk={...scene,parts:scene.parts.map(p=>{
    if(p.kind!=='opamp')return p
    const {low:_,high:__,...rest}=p
    return rest
  })}
  const s={say:'输出经反馈电阻接回反相端。',do:original}
  const fixed=stage(s,q(topic))
  if(!fixed||typeof fixed==='string'||fixed.do?.type!=='chalk')throw Error(String(fixed))
  expect(inverseOf(fixed.do)!.amp).toMatchObject({low:-9,high:9})
  expect(original.parts.find(p=>p.kind==='opamp')).not.toHaveProperty('low')
  const line=(tex:string)=>stage({say:'算一下输出。',do:{type:'derive',id:'result',lines:[{tex}]}},q(topic))
  const drop='V_{out}=0\\,\\mathrm{V}-0.2\\,\\mathrm{mA}\\times12\\,\\mathrm{k}\\Omega'
  expect(typeof line(drop)).toBe('object')
  expect(typeof line(drop.replace('0.2','0.3'))).toBe('string')
  expect(typeof line(drop.replace('-0.2','+0.2'))).toBe('string')
  expect(typeof line('V_{out}=0\\,\\mathrm{V}')).toBe('string')
  expect(typeof stage(s,q(topic.replace('3 千欧','6 千欧')))).toBe('string')
  expect(typeof stage({say:s.say,do:drawing(topic.replace('9 伏','6 伏'))},q(topic))).toBe('string')
})
