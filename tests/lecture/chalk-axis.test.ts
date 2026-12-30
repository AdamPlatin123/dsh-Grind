import { followCue } from '../../src/model/lecture/visual/cue.js'
import { describe, expect, it } from 'vitest'
import type { Chalk, Inquiry } from '../../src/model/lecture/chalk/types.js'
import { choose } from '../../src/model/lecture/chalk/rank.js'
import { planQuestion, whatIf } from '../../src/model/lecture/chalk/prepare.js'
import { inspect, revise } from '../../src/model/lecture/chalk/state.js'
import { engine as algebra } from '../../src/model/lecture/chalk/algebra.js'
import { engine as math, conflict } from '../../src/model/lecture/chalk/math.js'
import { mathState } from '../../src/model/lecture/chalk/math-state.js'

const ask=(text:string,context='',previous?:Chalk):Inquiry=>({id:'fresh',text,context,previous,zh:/[\u4e00-\u9fff]/.test(text)})
function teach(q:Inquiry){
  const chosen=choose(q)?.engine
  expect(chosen?.domain,q.text).toBe('math')
  expect(algebra.score(q),q.text).toBe(0)
  const plan=planQuestion(q)
  expect(plan.steps.length,plan.why??q.text).toBeGreaterThan(0)
  let scene=q.previous
  const frames=plan.steps.map(({do:d})=>{
    const now=d.type==='chalk'?inspect(d,q.zh):revise(scene!,d,q.zh)
    if(!now.ok)throw Error(now.issues.join(', '))
    scene=now.scene
    expect(scene.example).toBeFalsy()
    expect(conflict(q,now.resolved)).toBeUndefined()
    return {...now,mark:mathState(now.resolved,q.zh).marks.at(-1)!}
  })
  return {frames,...frames.at(-1)!}
}

describe('read the task before treating several equals signs as a system',()=>{
  it('keeps the original two functions and separates signed difference from area',()=>{
    const q=ask('y = 2 x² − 3 x + 1 和 y = x + 1 围起来的面积，我先代了 x = 1，算成 −8/3 了。为什么会是负的？')
    const {frames,mark,scene}=teach(q)
    expect(scene.parts.map(p=>p.fn??p.kind)).toEqual(['2x^2-3x+1','x+1','integral'])
    expect(frames.map(f=>f.mark.region!.shown)).toEqual([0,1,1])
    expect(mark.region!.roots).toEqual([0,2])
    expect(mark.region!.net).toBeCloseTo(-8/3,12)
    expect(mark.region!.area).toBeCloseTo(8/3,12)
    expect(mark.value).toBeCloseTo(8/3,12)
    const changed=scene.parts.map(p=>p.id==='f'?{...p,fn:'x^2-3x+1'}:p)
    expect(conflict(q,{...scene,parts:changed})).toBeTruthy()
  })

  it('recomputes crossings instead of accepting a proposed answer as the interval',()=>{
    const {mark}=teach(ask('y＝９－ｘ² 和 y＝0 所围的面积是多少？我算到的交点是 x=1 和 x=3，没错吧？'))
    expect(mark.region!.roots).toEqual([-3,3])
    expect(mark.region!.area).toBe(36)
    const english=teach(ask('Find the area between y = x² / 2 and y = 2. I got x = 0 and x = 2 as crossings.'))
    expect(english.mark.region!.roots).toEqual([-2,2])
    expect(english.mark.region!.area).toBeCloseTo(16/3,12)
    const cross=teach(ask('y=3x+1 和 y=−x+5 的交点？我算出 x=2，对不对？'))
    expect(cross.mark.part.kind).toBe('cross')
    expect(cross.mark.roots).toEqual([1])
  })

  it('retains an actual horizontal boundary, stated limits and a missing edge',()=>{
    const given='y = x² 和 y = 3x'
    expect(teach(ask('验算 y=0 与 y=x²−9 所围的面积。')).mark.region!.area).toBe(36)
    for(const text of ['我算了 [0,1] 上 '+given+' 间的面积，是 7/6 吗？',
      given+' 在 x=0 到 x=1 之间的面积，我代入 x=.5 试过了。']){
      const {mark}=teach(ask(text))
      expect(mark.part).toMatchObject({from:0,to:1,split:true})
      expect(mark.region!.area).toBeCloseTo(7/6,12)
    }
    const incomplete=planQuestion(ask(given+' 以及 x=1 围成的面积？'))
    expect(incomplete.steps).toEqual([])
    expect(incomplete.why).toContain('边界')
    const range=teach(ask('我算 x=0 到 x=1 时，'+given+' 之间的面积，等于多少？'))
    expect(range.mark.region!.area).toBeCloseTo(7/6,12)
    const probe=teach(ask(given+' 所围的面积，x=1 时哪条在上面？'))
    expect(probe.mark.region!.area).toBeCloseTo(4.5,12)
  })

  it('never truncates an implicit equation to its last letter, or a trial answer to a coefficient',()=>{
    const implicit=planQuestion(ask('求 x + y = 4 与 y=x² 围成的面积'))
    expect(implicit.steps).toEqual([])
    expect(implicit.why).toContain('y = f(x)')
    const missing=planQuestion(ask('y = a x² 与 y = 9 的面积，我算出 A = 2，没错吧？'))
    expect(missing.steps).toEqual([])
    expect(missing.why).toContain('parameter')
    expect(teach(ask('一元二次方程 x²−2x=0 有几个实根？')).mark.roots).toEqual([0,2])
    expect(teach(ask('y = (x−1)²\n y = 4 围起来的面积')).mark.region!.area).toBeCloseTo(32/3,12)
  })

  it('keeps the parameter editable and the course title out of the calculation',()=>{
    const {scene,mark}=teach(ask('f ( x ) = k x ² ＋ 1 和 g ( x ) = 9 夹的面积，k=2。我算成了负数。','解线性方程组'))
    expect(mark.region!.area).toBeCloseTo(64/3,12)
    const next=whatIf(scene,'把 k 改成 8',true)
    if(!next.ok)throw Error(next.why)
    expect(next.state.scene.id).toBe(scene.id)
    expect(mathState(next.state.resolved,true).marks.at(-1)!.region!.area).toBeCloseTo(32/3,12)
    const context=teach(ask('这两条线围的面积，我算 -8/3 对吗？','y = 2 x² − 3x + 1 和 y = x + 1'))
    expect(context.mark.region!.area).toBeCloseTo(8/3,12)
  })

  it('does not let a past algebra check consume a new area question or vice versa',()=>{
    const before=teach(ask('f(x)=x³−4x 和 g(x)=0 夹的面积，我算的是 0。'))
    expect(before.mark.region!.area).toBe(8)
    expect(before.mark.region!.net).toBe(0)
    for(const text of ['解方程组 y = 3x + 1, y = −x + 5','x+y=2，x−y=4','ｘ＋ｙ＝５，ｘ－ｙ＝１']){
      const q=ask(text,'定积分',before.scene)
      expect(math.score(q)).toBe(0)
      expect(choose(q)?.engine.domain).toBe('algebra')
      const step=planQuestion(q).steps[0]?.do
      if(step?.type!=='chalk')throw Error('Expected a fresh system')
      expect(step.parts.every(p=>p.kind==='equation')).toBe(true)
      expect(algebra.score(ask('验算 x=1, y=4',text,step))).toBeGreaterThan(0)
      expect(teach(ask('验算 y＝x²＋2x 和 y＝3 围起来的面积，应该是 −32/3 吗？',text,step)).mark.value).toBeCloseTo(32/3)
    }
  })
})

it('places the strip at the coordinate being explained, ignoring trials and ambiguous boundaries',()=>{
  const p=planQuestion(ask('y=x² 和 y=4 围起来的面积怎么求？'))
  const s=p.steps[0]?.do
  if(s?.type!=='chalk')throw Error(p.why)
  expect(followCue(s,'取 x = -1，这个位置的竖条有多高。')?.set?.[0]).toMatchObject({stage:1,cursor:.25})
  for(const line of ['猜一猜 x=1 处的高度？','取 x=1/2 看竖条。','当 x=-2 和 x=2 时，竖条退化为点。','x=1+2 时的高度。'])
    expect(followCue(s,line)?.set?.[0]?.cursor).toBeUndefined()
})
