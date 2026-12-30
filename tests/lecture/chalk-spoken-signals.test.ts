import { it, expect } from 'vitest'
import type { Chalk } from '../../src/model/lecture/chalk/types.js'
import { revise } from '../../src/model/lecture/chalk/state.js'
import { followCue } from '../../src/model/lecture/visual/cue.js'

const s:Chalk={type:'chalk',domain:'signal',id:'lab',parts:[
  {id:'x',kind:'seq',start:-6,values:[3,0,-4]},
  {id:'h',kind:'seq',start:1,values:[2,1]},
  {id:'y',kind:'conv',inputs:['x','h']},
],at:0}
it('moves from a signed output index to its actual frame and singles out just the spoken product',()=>{
  const cue=followCue(s,'n = −3 时，x[-4] 正好配到 h[1]，贡献是 −4 × 2。')
  expect(cue).toMatchObject({at:2,set:[{id:'y',column:[-4,1]}]})
  const a=revise(s,cue!)
  if(!a.ok)throw Error('first pair')
  expect(followCue(a.scene,'在这里，把各项加起来。')?.set).toEqual([{id:'y',column:false}])
  expect(followCue(a.scene,'再看 y[−4]，这里也有重叠。')).toMatchObject({at:1,set:[{id:'y',column:false}]})
  expect(followCue(a.scene,'回去看 n = -5。')?.at).toEqual(0)
  expect(followCue(s,'看 n = 1 时。')?.at).toBeUndefined()
  expect(followCue(s,'如果 n = -4 呢？')?.at).toBeUndefined()
  expect(followCue(s,'n=-5 时把 x[-4] 和 h[1] 配对。')?.set).toBeUndefined()
  expect(followCue(s,'看 n = -4 和 y[-3] 的区别。')?.at).toBeUndefined()
})
