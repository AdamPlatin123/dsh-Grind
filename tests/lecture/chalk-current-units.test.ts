import { expect, it } from 'vitest'
import { currentUnits } from '../../src/host/lecture/current-units.js'
import { wrongWork } from '../../src/model/lecture/worked.js'
import { resistance as r, supplyPart as v } from '../../src/model/lecture/chalk/circuit-values.js'
import type { Chalk } from '../../src/model/lecture/chalk/types.js'
import type { Step } from '../../src/model/lecture/types.js'

const topic='理想反相放大器，同相端接地。输入 1 V，输入电阻 2 千欧，反馈电阻 10 千欧，供电 ±12 V。'
const board:Chalk={type:'chalk',domain:'circuit',id:'amp',parts:[
  v(1,'Vin','IN'),r(2000,'R1','IN','M'),r(10000,'R2','M','OUT'),
  {id:'U1',kind:'opamp',plus:'0',minus:'M',a:'OUT',b:'0',low:-12,high:12},
]}
const source:Step={say:'同相端接地。',do:board}
const branch:Step={say:'先看 2 千欧，电压从 1 伏到 0 伏，电流是 $1 \\div 2000 = 0.5$ 毫安。'}
const choice='把 2 千欧换成 4 千欧，其余不变，输出是……'
const why='$1 \\div 4000 = 0.25$ 毫安'
function question(q=choice):Step {
  return {say:q,do:{type:'ask',question:q,options:['−5 V','−2.5 V','−10 V','−20 V'],answer:'−2.5 V',
    replies:['不是。4 千欧把电流减半：'+why+'。','对。4 千欧上 '+why+'，输出为 −2.5 伏。',
      '不是。4 千欧比 2 千欧更大，电流反而更小：'+why+'。','不是。电阻大，电流小：'+why+'。','电流减半到 0.25 毫安。']}}
}
it('converts A to mA in the explanation and in the changed-resistor replies only',()=>{
  const quiz={...question(),say:'把 2 千欧换成 4 千欧，1 伏和 10 千欧都不动，输出会变成多少？'},original=[source,branch,quiz],saved=JSON.stringify(original)
  expect(wrongWork(original)).toHaveLength(5)
  const result=currentUnits(original,topic)
  expect(result[0]).toBe(source)
  expect(result[1]!.say).toContain('$(1 \\div 2000) \\times 1000 = 0.5$ 毫安')
  expect(result[2]!.say).toBe(quiz.say)
  const ask=result[2]!.do
  if(ask?.type!=='ask'||quiz.do?.type!=='ask')throw Error('missing ask')
  expect(ask.question).toBe(choice)
  expect(ask.options).toBe(quiz.do.options)
  expect(ask.answer).toBe(quiz.do.answer)
  for(const reply of ask.replies!.slice(0,4))expect(reply).toContain('$(1 \\div 4000) \\times 1000 = 0.25$ 毫安')
  expect(ask.replies![4]).toBe(quiz.do.replies![4])
  expect(wrongWork(result)).toEqual([])
  expect(JSON.stringify(original)).toBe(saved)
  expect(currentUnits(result,topic)).toBe(result)
})

it('requires the actual voltage across the resistor and the exact missing factor',()=>{
  const lone:Chalk={...board,parts:[v(3),r(7500,'Rx','P','0')]}
  const line={say:'电流为 $3 / 7500 = 0.4$ mA。'}
  const wire='3 伏电源接 7.5 千欧电阻，电流多大？'
  const result=currentUnits([{...source,do:lone},line],wire)
  expect(result[1]!.say).toBe('电流为 $(3 / 7500) \\times 1000 = 0.4$ mA。')
  expect(wrongWork(result)).toEqual([])
  const divider={...board,parts:[v(3),r(7500,'Rx','P','M'),r(7500,'Ry','M','0')]}
  const steps=[{...source,do:divider},line]
  expect(currentUnits(steps,wire)).toBe(steps)
  expect(currentUnits(steps,'3 伏，两个 7.5 千欧电阻串联。')).toBe(steps)
  expect(wrongWork(steps)).not.toEqual([])
})

it('leaves wrong, quoted and ambiguous teacher text for the original checks',()=>{
  for(const say of ['学生写了 $1 / 2000 = 0.5$ 毫安。','你说“$1 / 2000 = 0.5$ 毫安”。',
    '电流是 $1 / 2000 = 0.6$ 毫安。','流过反馈电阻的电流是 $1 / 2000 = 0.5$ 毫安。',
    '3 千欧上是 $1 / 2000 = 0.5$ 毫安。','压降 5 伏时，$1 / 2000 = 0.5$ 毫安。',
    '$1 / 2000 = 0.5$ 安。','$1 / 2000 = 0.0005$ 安。','$2 / 4000 = 0.5$ 毫安。']){
    const original=[source,{say}]
    expect(currentUnits(original,topic),say).toBe(original)
  }
  const original=[source,branch]
  for(const q of ['',topic.replace('2 千欧','3 千欧'),topic.replace('1 V','2 V'),topic.replace('10 千欧','8 千欧'),
    topic.replace('反相放大器','同相放大器'),topic.replace('12 V','3 V')])expect(currentUnits(original,q),q).toBe(original)
  for(const q of ['反馈电阻改成 4 千欧','输入电阻改成 3 千欧','把 3 千欧换成 4 千欧','如果输出 −2.5 V 呢？']){
    const steps=[source,question(q)]
    expect(currentUnits(steps,topic),q).toBe(steps)
  }
})

it('does not infer virtual ground when saturated, change a guess or use a future/past drawing',()=>{
  const limited={...board,parts:board.parts.map(p=>p.id==='U1'?{...p,low:-3,high:3}:p)}
  const clipped=[{...source,do:limited},branch]
  expect(currentUnits(clipped,topic.replace('12 V','3 V'))).toBe(clipped)
  const noLimits={...board,parts:board.parts.map(p=>p.id==='U1'?{id:'U1',kind:'opamp',plus:'0',minus:'M',a:'OUT',b:'0'}:p)}
  const original=[{...source,do:noLimits},branch]
  expect(currentUnits(original,topic.replace('12 V','3 V'))).toBe(original)
  const mixed=[source,{...question(),say:'如果把输入电阻改成 6 千欧呢？'}]
  expect(currentUnits(mixed,topic)).toBe(mixed)
  const small=question('把 2 千欧换成 500 欧，其余不变，输出是……')
  if(small.do?.type==='ask')small.do.replies=['$1 / 500 = 2$ 毫安。']
  const saturation=[source,small]
  expect(currentUnits(saturation,topic)).toBe(saturation)
  const edit:Step={say:'改电源。',do:{type:'revise',target:'amp',set:[{id:'Vin',value:3}]}}
  for(const s of [[branch,source],[source,edit,branch],[{...source,do:{...board,guess:'电流多少？'}},branch],[branch]])
    expect(currentUnits(s,topic)).toBe(s)
})
