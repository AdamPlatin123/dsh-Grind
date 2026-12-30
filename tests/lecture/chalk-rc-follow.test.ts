import { describe, expect, it } from 'vitest'
import { loopOf, resistorAt } from '../../src/model/lecture/chalk/circuit-rc.js'
import { preview } from '../../src/model/lecture/chalk/circuit-revise.js'
import type { Chalk, Inquiry, Revise } from '../../src/model/lecture/chalk/types.js'
import { elementsOf } from '../../src/model/lecture/elements.js'
import type { LectureView, Segment, Step } from '../../src/model/lecture/types.js'
import { ensurePictures } from '../../src/model/lecture/visual/ensure.js'
import { rcStage, requestedOnTrace } from '../../src/model/lecture/visual/rc-speech.js'

const scene: Chalk = { type:'chalk', domain:'circuit', id:'box', at:100, parts:[
  { kind:'source', id:'E', a:'hot', b:'0', value:10 },
  { kind:'resistor', id:'R8', a:'hot', b:'x', value:4000 },
  { kind:'capacitor', id:'C4', a:'x', b:'0', value:100e-6, initial:0, time:2 },
] }
const original = '把未充电的 100 μF 电容与 4 kΩ 电阻串联接入 10 V 电源。400 ms 后，电阻两端还有几伏？'
const question = '把 R8 从 4 kΩ 换成 8 kΩ，其他不变。同样过 400 ms，电阻两端电压更高还是更低？'
const q: Inquiry = { text:question, context:'电路\n' + original, id:'probe', previous:scene, zh:true }
const patch: Revise = { type:'revise', target:'box', set:[{ id:'R8', value:8000 }] }
const first: Step = { say:'更高。把电阻换成 8 kΩ，电容从 0 V 开始。', do:patch }
const second: Step = { say:'时间常数从 0.4 秒变成了 0.8 秒。', do:{ type:'write', id:'period',
  text:'原来 τ = 400 ms，现在 τ = 8 kΩ × 100 μF = 800 ms。同样 0.4 s，只过了半个时间常数。' } }
const third: Step = { say:'0.4 秒时，电阻两端还有 6.07 V，电容两端是 3.93 V。', do:{ type:'derive', id:'new',
  lines:[{ tex:'U_R=10e^{-0.5} = 6.07\\,\\mathrm{V}' },{ tex:'6.07\\,\\mathrm{V} > 3.68\\,\\mathrm{V}' }] } }

describe('追问只换一个元件，两次读数用同一物理时刻', () => {
  it('经过举手上板入口，只有第一步改电阻，原图、原算式和话都保留', () => {
    const prior: Segment[] = [{ v:1, id:'base', seq:1, kind:'lesson', sessionId:'t', createdAt:'2026-12-30T00:00:00.000Z',
      title:'RC', steps:[{ say:'先接好。', do:scene }] }]
    const view = { lecture:{ locale:'zh', topic:original, raised:true, hands:[{ id:'h', question }] }, segments:prior } as unknown as LectureView
    const plan = ensurePictures({ view, kind:'answer', title:'换个电阻', subject:[original], points:[], replyTo:['h'], prior },
      { kind:'answer', steps:[first,second,third], onBoard:elementsOf(prior,true), checkTex:() => null })
    expect(plan.issues).toEqual([])
    expect(plan.gaps).toEqual([])
    expect(plan.steps).toEqual([{ ...first, do:{ ...patch, at:20, compare:true, focus:['R8'] } },second,third])
    const current = preview(scene, plan.steps[0]!.do as Revise)
    expect(loopOf(current)!.clock.time).toBeCloseTo(.4)
    expect(resistorAt(loopOf(current)!, .4)).toBeCloseTo(10 * Math.exp(-.5))
    expect(requestedOnTrace(scene, original)).toMatchObject({ at:20 })
    expect(scene.parts[1]!.value).toBe(4000)
    expect(scene.at).toBe(100)
  })

  it('换电容也只改一次，旧、新时间常数与电压各自核对；不要拿旧结果当新结果', () => {
    const change: Revise = { ...patch, set:[{ id:'C4', value:50e-6 }] }
    const opening = { say:'更高。现在电容是 50 μF。', do:change }
    const ask = { ...q, text:'电容改为 50 μF。还是等 0.4 秒，电容电压更高还是更低？' }
    const aligned = rcStage(ask,[opening],0)
    expect(aligned).toMatchObject({ do:{ ...change, focus:['C4'], at:20, compare:true } })
    const active = { ...ask, previous:preview(scene,(aligned as Step).do as Revise) }
    const follow = (say: string) => rcStage(active,[aligned as Step,{ say }],1)
    expect(follow('时间常数从 400 ms 变成 200 ms，电容上有 8.65 V。')).toMatchObject({ say:expect.any(String) })
    expect(follow('时间常数从 200 ms 变成 400 ms。')).toMatch(/核对/)
    expect(follow('电容电压还是 6.32 V。')).toMatch(/核对/)
    expect(rcStage(active,[aligned as Step,opening],1)).toMatch(/只换/)
  })

  it('拒绝换错元件、带入错误条件、偷换读数时刻和额外接线', () => {
    for (const bad of [
      { set:[{ id:'C4', value:8000 }] }, { at:100 }, { set:[{ id:'R8', value:8 }] },
      { set:[{ id:'R8', value:8000, b:'0' }] }, { drop:['E'] }, { set:[...patch.set!,{ id:'E', value:11 }] },
    ]) expect(rcStage(q,[{ ...first, do:{ ...patch, ...bad } }],0)).toMatch(/只换/)
    for (const text of [question.replace('R8','R9'), question.replace('400 ms','800 ms'),
      question.replace('其他不变','电容改为 200 μF'), question.replace('4 kΩ','1 kΩ')])
      expect(rcStage({ ...q, text },[first],0)).toMatch(/只换/)
    expect(rcStage(q,[{ ...first, say:'更低。把电阻换成 8 kΩ。' }],0)).toMatch(/核对/)
    expect(rcStage({ ...q, context:original.replace('10 V','8 V') },[first],0)).toMatch(/只换/)
    expect(rcStage({ ...q, text:'电阻 8 kΩ，时间常数是什么？' },[first],0)).toBeUndefined()
    expect(rcStage({ ...q, previous:undefined },[first],0)).toBeUndefined()
  })

  it('省略跨度时改完 R 后默认跨度也会变，重新按秒定位，不把两张不同时钟的图并排', () => {
    const previous = { ...scene, parts:scene.parts.map(p => p.id==='C4'?{ ...p, time:undefined }:p) }
    expect(rcStage({ ...q, previous },[first],0)).toMatchObject({ do:{ at:10, compare:false } })
  })
})
