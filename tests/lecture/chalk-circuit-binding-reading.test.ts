import { expect,it } from 'vitest'
import { engine } from '../../src/model/lecture/chalk/circuit.js'
import { resistance as r,supplyPart as v } from '../../src/model/lecture/chalk/circuit-values.js'
import type { Chalk } from '../../src/model/lecture/chalk/types.js'
import { ensurePictures } from '../../src/model/lecture/visual/ensure.js'
import type { LectureView,Step } from '../../src/model/lecture/types.js'

const topic = '21 伏的理想电源先接一个 3 欧的电阻，再接并联的 6 欧和 12 欧两个电阻，电流到了岔口是不是就各分一半啊？'
const initial:Chalk = {type:'chalk',domain:'circuit',id:'c1',parts:[v(21),r(3,'R1','P','A'),r(6,'R2','A','0'),r(12,'R3','A','0')]}
const sentence = '两条支路先合成一条。并联的合成电阻用倒数相加：$1/6 + 1/12$ 是 $3/12$，翻过来就是 4 欧。加上干路上串的 3 欧，一共 7 欧，所以整条干路上的电流是 $21/7 = 3$ 安。'
const plan = (text:string,previous=initial) => engine.plan({id:'new',zh:true,text,context:topic,previous})
const lesson = (say:string) => {
  const view:LectureView = {lecture:{v:1,createdAt:'now',sessionId:'lesson',locale:'zh',topic},segments:[]}
  const steps:Step[] = [
    {say:'电流从正极出发，先经过 3 Ω 的电阻，再分成两路。',do:initial},
    {say,do:{type:'derive',id:'calculate',lines:[{tex:'1/R_p=1/6+1/12'},{tex:'R=4+3=7'},{tex:'I=21/7=3'}]}},
    {say:'接着看这两条路各流过多少电流。',do:{type:'revise',target:'c1',focus:['R2','R3']}},
  ]
  return ensurePictures({view,kind:'lesson',title:'电流怎么分',subject:[topic],points:[],prior:[]},
    {kind:'lesson',steps,onBoard:new Map(),checkTex:()=>null})
}
it('reads the resistance calculation without editing the circuit',()=>{
  const applied=lesson(sentence)
  expect(applied.issues).toEqual([])
  expect(applied.gaps).toEqual([])
  expect(applied.steps[1]!.do?.type).toBe('derive')
  expect(applied.steps[2]!.do).toMatchObject({type:'revise',target:'c1',focus:['R2','R3']})
  const draft = plan(sentence)
  expect(draft?.steps[0]?.do,draft?.why).toEqual({type:'revise',target:'c1',focus:['V1']})
})

it('checks another circuit in SI units and does not need the original labels',()=>{
  const prior:Chalk={...initial,id:'supply',parts:[
    v(15,'E2','hot'),r(12000,'Z','ref','0'),r(2000,'Y','hot','ref'),r(4000,'X','ref','0'),
  ]}
  const spoken='两条支路用倒数相加，合成电阻是 3 kΩ。加上原来的 2 kΩ，总电阻是 5 kΩ，所以干路电流为 3 mA。'
  const draft = plan(spoken,prior)
  expect(draft?.steps[0]?.do,draft?.why).toEqual({type:'revise',target:'supply',focus:['E2']})
  expect(plan(spoken.replace('3 mA','3 A'),prior)?.steps).toEqual([])
})
it('does not accept an arithmetic mismatch as an edit, or an edit as a result',()=>{
  for(const text of [
    sentence.replace('4 欧','3 欧'),sentence.replace('7 欧','4 欧'),sentence.replace('3$ 安','9$ 安'),
    sentence.replace('3 欧','13 欧'),sentence.replace('3 欧','6 欧'),
  ]) {
    expect(plan(text)?.steps,text).toEqual([])
    expect(lesson(text).issues.length,text).toBeGreaterThan(0)
  }
  for(const [text,part] of [
    ['把 R1 改成 4Ω，重算总电阻。','R1'],
    ['把 R3 换成 7Ω，等效电阻还是原来的值吗？','R3'],
  ] as const) expect(plan(text)?.steps[0]?.do).toMatchObject({type:'revise',set:[{id:part}]})
  expect(plan('断开 6Ω 支路，重新算总电阻。')?.steps[0]?.do).toMatchObject({type:'revise',set:[{id:'R2'}],add:[{kind:'switch',closed:false}]})
  expect(plan('改成全串联，计算总电阻。')?.steps[0]?.do).toMatchObject({type:'revise',set:expect.any(Array)})
})
