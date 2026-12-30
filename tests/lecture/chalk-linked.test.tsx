import { it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { planQuestion,whatIf } from '../../src/model/lecture/chalk/prepare.js'
import { inspect,manual,revise } from '../../src/model/lecture/chalk/state.js'
import { panes } from '../../src/model/lecture/chalk/linked-panels.js'
import type { Chalk } from '../../src/model/lecture/chalk/types.js'
import { followCue } from '../../src/model/lecture/visual/cue.js'
import { View } from '../../src/client/lecture/chalk/linked.js'
import { ActionSchema } from '../../src/model/lecture/schema.js'
const ask=(text:string)=>planQuestion({text,context:'',zh:true,id:'pair'})
const setup='6 V 电源，2 Ω 串联（3 Ω 并联 6 Ω），求 6 Ω 支路在 8 s 内产生的热量。'
const get=(text:string)=>{
  const p=ask(text)
  const first=p.steps[0]?.do
  if(!first||first.type!=='chalk')throw Error(p.why)
  expect(ActionSchema.safeParse(first).success).toBe(true)
  return first
}
const output=(s:Chalk)=>{
  const v=inspect(s)
  if(!v.ok)throw Error(v.issues.join())
  return v.study.prediction!
}

it('两张图从同一个数接下去。断开一条支路、电阻改变和回放都联动，不把电流直接当功率',()=>{
  const scene=get(setup)
  expect(scene.domain).toBe('linked')
  expect(followCue(scene,'经过 4 秒，这里读到多少？')?.at).toBe(20)
  expect(followCue(scene,'经过 8000 ms，热量就是 12 J。')?.at).toBe(40)
  expect(followCue(scene,'先猜 8 s 过去会怎样。')).toBeUndefined()
  expect(followCue(scene,'经过 9 s，读数是多少？')).toBeUndefined()
  expect(output(scene)).toMatchObject({value:0,unit:'J'})
  expect(output({...scene,at:20}).value).toBeCloseTo(6)
  expect(output({...scene,at:40}).value).toBeCloseTo(12)
  const after=whatIf({...scene,at:40},'断开 3 Ω 支路',true)
  if(!after.ok)throw Error(after.why)
  expect(after.state.study.prediction?.value).toBeCloseTo(27)
  const less=whatIf(after.state.scene,'把通电时间改为 2 秒',true)
  if(!less.ok)throw Error(less.why)
  expect(less.state.study.prediction?.value).toBeCloseTo(6.75)
  expect(output({...scene,at:40}).value).toBeCloseTo(12)
  expect(output(get('电源电压 6 V，电阻 12 Ω，求电阻的功率。'))).toMatchObject({unit:'W',value:3})
  expect(ask('电源电压 6 V，2 Ω 和 4 Ω 串联，求电阻的功率。').steps).toHaveLength(0)
  const q=get('电阻 40 Ω，电源 8 V，10 s 内通过的电荷量')
  expect(output({...q,at:40})).toMatchObject({unit:'C',value:2})
})

it('输入单位不一致、反向引用、环和题目缺条件都不会给第二张图拼数字',()=>{
  const original=get(setup)
  for(const fields of [{id:'input',unit:'mW'},{id:'input',from:'integral'},{id:'input',to:'absent'},
    {id:'source',use:'linked'},{id:'integral',use:'linked'},{id:'Q',fn:'3*x'},{id:'Q',p:3},{id:'R3',find:'current'}])
    expect(revise(original,{set:[fields]}).ok).toBe(false)
  expect(ask('6 V 电源，12 Ω 电阻，求产生的热量。').steps).toHaveLength(0)
  expect(ask('电阻 6 Ω，通电 5 秒。产生的热量是多少？').steps).toHaveLength(0)
  expect(ask('6 V 电源，2 Ω 与 3 Ω 并联，通电 5 秒，求产生的热量。').steps).toHaveLength(0)
  const hidden=renderToStaticMarkup(<View scene={original} zh={true} hidden narrow/>)
  expect(hidden).not.toMatch(/原先的条件|Q\s*=|放出的热量|热量.*J|1\.5 W/)
})

it('不靠习题模板，一处改动同时改变线段长度和合力大小。共享的是参数和帧号，不是原稿',()=>{
  const initial:Chalk={type:'chalk',domain:'linked',id:'both',vars:[{name:'dx',value:3,min:-10,max:10,step:1}],parts:[
    {kind:'pane',id:'geom',use:'math'},{kind:'point',id:'A',x:0,y:0},{kind:'point',id:'B',x:'$dx',y:4},{kind:'segment',id:'edge',from:'A',to:'B'},
    {kind:'pane',id:'force',use:'motion'},{kind:'body',id:'box',pane:'force'},{kind:'force',id:'F',on:'box',fx:'$dx',fy:4,pane:'force'},
  ]}
  const before=inspect(initial)
  if(!before.ok)throw Error(before.issues.join())
  expect(output(initial).value).toBe(5)
  const result=manual(initial,{set:[{id:'F',fx:0}]})
  if(!result.ok)throw Error(result.issues.join())
  const pair=panes(result.resolved,true)
  expect(pair.left.scene.parts[1]?.x).toBe(0)
  expect(pair.right.study.prediction?.value).toBe(4)
  expect(initial.vars![0]?.value).toBe(3)
})
