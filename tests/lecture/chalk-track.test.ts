import {expect,it} from 'vitest'
import {planQuestion,whatIf} from '../../src/model/lecture/chalk/prepare.js'
import {inspect,manual,revise} from '../../src/model/lecture/chalk/state.js'
import {response} from '../../src/model/lecture/chalk/track.js'
import type {Chalk} from '../../src/model/lecture/chalk/types.js'
import {ActionSchema} from '../../src/model/lecture/schema.js'

function end(text:string){
  const plan=planQuestion({text,id:'s',context:'',zh:true})
  let board:Chalk|undefined
  for(const step of plan.steps){
    const a=ActionSchema.parse(step.do)
    if(a.type==='chalk')board=a
    if(board&&a.type==='revise'){
      const frame=revise(board,a)
      if(!frame.ok)throw Error(frame.issues.join(' '))
      board=frame.scene
    }
  }
  if(!board)throw Error(plan.why)
  return board
}

it('plots branch current by re-solving the actual parallel circuit at each resistance, including a value between samples',()=>{
  const text='6 V 电源，2 Ω 串联（3 Ω 并联 6 Ω），求 6 Ω 支路的电流。'
  const board=end(text+'让 R3 在 2 Ω 到 15 Ω 之间变化。')
  expect(board.track).toBe('R3')
  const original=inspect(board)
  if(!original.ok)throw Error(original.issues.join())
  const pts=response(board,board.vars![0]!,original.study.prediction!,true)
  expect(pts.length).toBe(21)
  for(const v of pts)expect(v.y).toBeCloseTo(18/(5*v.x+6),11)
  const change=manual(board,{set:[{id:'R3',value:5.713}]})
  if(!change.ok)throw Error(change.issues.join())
  expect(change.study.prediction?.value).toBeCloseTo(18/(5*5.713+6),12)
  expect(original.study.prediction?.value).toBeCloseTo(.5)
  expect(change.scene.parts.find(p=>p.id==='R3')?.value).toBe('$R3')
  for(const s of ['让 R3 在 2 V 到 8 V 之间变化。','让 R3 在 7 Ω 到 16 Ω 之间变化。','让 R7 在 1 Ω 到 9 Ω 之间变化。'])
    expect(whatIf(board,s,true).ok,s).toBe(false)
  const off=whatIf(board,'收起关系图',true)
  expect(off.ok&&off.state.scene.track).toBeUndefined()
})

it('does not sample across uncomputable conditions or infer a result from a nearby sample',()=>{
  const original=end('6 V 电源，2 Ω 串联（3 Ω 并联 6 Ω），求 6 Ω 支路的电流。')
  const x=whatIf(original,'让 R3 从 0 到 0.012 kΩ 变化。',true)
  if(!x.ok)throw Error(x.why)
  const s=x.state.scene,k=s.vars![0]!
  expect(k.max).toBe(12)
  const path=response(s,k,x.state.study.prediction!,true)
  expect(path[0]!.y).toBeUndefined()
  expect(path.at(-1)?.y).toBeCloseTo(18/66)
  expect(manual(s,{set:[{id:'R3',value:0}]}).ok).toBe(false)
})

it('keeps elapsed time fixed while the force changes and uses the same x for both views of a derivative',()=>{
  const s=end('一个质量为 0.5 kg 的小球从静止开始，向右施加 2 N 的力，2 s 后速度多大？让 F1 在 0 N 到 3 N 之间变化。')
  const t=end('y=x² 在 x=2 处的切线。让 P.x 从 -3 到 3 变化。')
  for(const [scene,multiplier] of [[s,4],[t,2]] as const){
    const a=inspect(scene)
    if(!a.ok)throw Error(a.issues.join())
    expect(scene.track).toBeTruthy()
    for(const pair of response(scene,scene.vars![0]!,a.study.prediction!,true))expect(pair.y).toBeCloseTo(multiplier*pair.x,7)
  }
  const halfway=revise(s,{at:60})
  if(!halfway.ok)throw Error(halfway.issues.join())
  expect(halfway.study.prediction?.value).toBeCloseTo(4)
  expect(response(halfway.scene,s.vars![0]!,halfway.study.prediction!,true).at(-1)?.y).toBeCloseTo(6)
})
