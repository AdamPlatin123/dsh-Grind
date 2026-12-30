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
