import { it,expect } from 'vitest'
import { followCue } from '../../src/model/lecture/visual/cue.js'
import { currentChange } from '../../src/client/lecture/chalk/current-change.js'
import type { Chalk } from '../../src/model/lecture/chalk/types.js'

const load=(r:number,focus:string[]):Chalk=>({
  type:'chalk',id:'demo',domain:'circuit',focus,parts:[
    {kind:'source',id:'E',a:'p',b:'0',value:12},
    {kind:'resistor',id:'R1',a:'p',b:'0',value:2000,find:'current'},
    {kind:'resistor',id:'R11',a:'p',b:'0',value:r},
  ]
})
it('追问两条并联支路时分清 R1、R11、干路，用原值和新值分别求解',()=>{
  const past=load(1000,['R1']),now=load(3000,['R1'])
  expect(currentChange(past,now,true)).toBe('R1 电流不变')
  const cue=followCue(now,'变小的是 R11 的电流，干路的总电流也变小。')
  expect(cue?.focus).toEqual(['R11','E'])
  expect(currentChange(past,{...now,focus:cue!.focus},true)).toBe('R11 12 → 4 mA · 干路 18 → 10 mA')
  expect(followCue(now,'先猜 R11 的电流会不会变小？')).toBeUndefined()
  expect(followCue(now,'R111 的电流下降。')).toBeUndefined()
  expect(now.focus).toEqual(['R1'])
})

import { planQuestion } from '../../src/model/lecture/chalk/prepare.js'
import { solve } from '../../src/model/lecture/chalk/circuit-solve.js'

it('先串接 1 只，再分成两条路。要按支路数量和各自的电阻核对',()=>{
  const query=(n:string)=>planQuestion({text:'接 12 V 电源，先串一个 6 Ω 的 R1，分成'+n+'条路，R2 是 9 Ω，R3 是 18 Ω，最后汇合。流过 R3 的电流是多少？',zh:true,id:'live',context:''})
  const first=query('两').steps[0]?.do
  expect(first?.type).toBe('chalk')
  if(first?.type==='chalk')expect(solve(first).branch.get('R3')?.i).toBeCloseTo(1/3)
  expect(query('三').steps).toEqual([])
})
