import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { View } from '../../src/client/lecture/chalk/circuit.js'
import { locateRC, loopOf, resistorAt } from '../../src/model/lecture/chalk/circuit-rc.js'
import { preview } from '../../src/model/lecture/chalk/circuit-revise.js'
import { solve } from '../../src/model/lecture/chalk/circuit-solve.js'
import type { Chalk, Inquiry } from '../../src/model/lecture/chalk/types.js'
import type { Step } from '../../src/model/lecture/types.js'
import { rcReminder, rcStage, requestedOnTrace } from '../../src/model/lecture/visual/rc-speech.js'

const scene: Chalk = { type: 'chalk', domain: 'circuit', id: 'lab', at: 0, parts: [
  { id: 'K3', kind: 'switch', a: 'p', b: 'tap', closed: true },
  { id: 'Rx', kind: 'resistor', a: 'tap', b: 'j', value: 5000 },
  { id: 'Cx', kind: 'capacitor', a: 'j', b: '0', value: 80e-6, initial: 0, time: 4 },
  { id: 'E', kind: 'source', a: 'p', b: '0', value: 7 },
] }
const q: Inquiry = { id: 'q', zh: true, context: '', previous: scene,
  text: '未充电的 80 μF 电容串联 5 kΩ 电阻，接上 7 V 电源。闭合开关 400 ms 后，电阻两端还有几伏？' }
const late: Step = { say: '四秒后，电流几乎没有了，电阻上也就没有电压。', do: { type: 'revise', target: 'lab', at: 100 } }
const dc: Step = { say: '直流稳态时，电容相当于断开的开关。', do: { type: 'term', id: 'limit', word: '直流稳态', def: '此时电容等效开路。' } }
const original: Step = { say: '串联接好。', do: scene }
const render = (s: Chalk, hidden = false) => renderToStaticMarkup(<View scene={s} zh narrow hidden={hidden} />)

describe('RC 用实图和题目各自给的时刻', () => {
  it('回路不变，只把有界误差内的口语零改作近似，保留原有提问', () => {
    const opening: Step = { say: '刚合上时，电阻两端的电压是 7 V。', do: { type: 'derive', id: 'eq', lines: [{ tex: 'U_R=7' }] } }
    const ask: Step = { say: '你觉得变化快慢怎样？', do: { type: 'ask', question: '开始还是后来？' } }
    const steps = [original, opening, late, dc, ask]
    const input = { ...q, previous: undefined }
    expect(rcStage(input, steps, 0)).toBeUndefined()
    expect(rcStage(input, steps, 1)).toEqual({ ...opening, beside: { type: 'revise', target: 'lab', focus: ['Rx'], at: 0 } })
    expect(rcStage(input, steps, 2)).toMatchObject({ say: '四秒后，电流几乎没有了，电阻两端的电压接近 0 V。', do: { at: 100, focus: ['Rx'] } })
    expect(rcStage(input, steps, 3)).toBe(dc)
    expect(rcStage(input, steps, 4)).toBeUndefined()
    expect(late.say).toContain('没有电压')
    expect(scene.parts[0]!.closed).toBe(true)
    expect(resistorAt(loopOf(scene)!, 4)).toBeCloseTo(7 * Math.exp(-10), 12)
  })
  it('0.4 s 是题给时刻，4 s 只是演示长度。答过后不重复提示', () => {
    const hint = rcReminder(q, [original, late, dc])
    expect(hint).toContain('2.575156 V')
    expect(hint).toContain('τ = 0.4 s')
    expect(hint).toContain('"at":10')
    const answer: Step = { say: '到 0.4 秒时，电阻上的电压大约是 2.58 V。', do: { type: 'write', id: 'v', text: 'R 上约 2.58 V' } }
    expect(rcStage(q, [answer], 0)).toMatchObject({ beside: { type: 'revise', target: 'lab', focus: ['Rx'], at: 10 } })
    expect(rcReminder(q, [answer])).toBeUndefined()
    expect(rcReminder({ ...q, text: q.text.replace('电阻两端', '电容两端') }, [original])).toContain('4.424844 V')
    const clock = locateRC(scene, loopOf(scene)!, .365, 'Rx')!
    expect(solve(preview(scene, clock)).rc!.time).toBeCloseTo(.365, 12)
  })
  it('未到稳态、念错时刻、换元件、断真开关或问别的题均不悄悄放行', () => {
    const half: Step = { say: '0.4 秒后，电阻两端的电压是 0 V。', do: { type: 'revise', target: 'lab', at: 10 } }
    expect(rcStage(q, [half], 0)).toMatch(/仍约/)
    expect(rcStage(q, [{ ...late, say: '时间常数是 40 ms，四秒后电阻上没有电压。' }], 0)).toMatch(/时间常数/)
    expect(rcStage(q, [{ ...late, say: '四秒后已经进入直流稳态，电阻电压为零。' }], 0)).toMatch(/有限时间/)
    const negated = '四秒后，不能误以为电阻上没有电压。'
    expect(rcStage(q, [{ ...late, say: negated }], 0)).toMatchObject({ say: negated })
    expect(rcStage(q, [{ ...late, say: half.say }], 0)).toMatch(/对齐/)
    expect(rcStage(q, [{ ...dc, say: '现在断开 K3，看电容如何放电。' }], 0)).toBeUndefined()
    expect(rcStage(q, [{ ...dc, do: { type: 'revise', target: 'lab', set: [{ id: 'K3', closed: false }] } }], 0)).toMatch(/实际开关/)
    expect(rcStage({ ...q, text: q.text.replace('5 kΩ', '5 Ω') }, [late], 0)).toBeUndefined()
    expect(rcStage({ ...q, text: '我想听正弦稳态。' }, [dc], 0)).toBeUndefined()
    expect(rcReminder({ ...q, text: q.text.replace('400 ms', '400 ms 和 800 ms') }, [original])).toBeUndefined()
    expect(rcStage({ ...q, previous: { ...scene, guess: '先估计' } }, [late], 0)).toBeUndefined()
  })
  it('电阻和电容的曲线互补，反接变号，单独放电也和求解器同号；有支路不套串联式', () => {
    const reverse = preview(scene, { type: 'revise', target: 'lab', set: [{ id: 'Rx', a: 'j', b: 'tap' }] })
    const discharge: Chalk = { ...scene, parts: [{ ...scene.parts[1]!, a: 'j', b: '0' }, { ...scene.parts[2]!, initial: 7 }] }
    for (const drawing of [scene, reverse, discharge]) {
      for (const at of [0, 10, 71, 100]) {
        const s = solve({ ...drawing, at })
        expect(resistorAt(loopOf(drawing)!, s.rc!.time)).toBeCloseTo(s.branch.get('Rx')!.v, 11)
      }
    }
    const branched = { ...scene, parts: [...scene.parts, { ...scene.parts[1]!, id: 'shunt' }] }
    expect(loopOf(branched)).toBeUndefined()
    expect(rcStage({ ...q, previous: branched }, [dc], 0)).toBeUndefined()
  })
  it('示波器随指向切换，隐藏状态下不含曲线和读数', () => {
    const s = { ...scene, focus: ['Rx'], at: 10 }
    expect(render(s)).toContain('Rx 电压 / V · t = 0.4 s · 2.5752 V')
    expect(render({ ...s, focus: ['Cx'] })).toContain('电容电压 / V · t = 0.4 s · 4.4248 V')
    expect(render(s, true)).not.toMatch(/2\.575|4\.424|时间 \/ s|电压 \/ V|data-current/)
  })
})

it('答后回到问题中的那个时刻。多个时刻、错参数或含猜测的原图都不能被挪动',()=>{
  expect(requestedOnTrace(scene,q.text)).toMatchObject({target:'lab',at:10,focus:['Rx']})
  expect(requestedOnTrace(scene,q.text.replace('5 kΩ','6 kΩ'))).toBeUndefined()
  expect(requestedOnTrace(scene,q.text.replace('400 ms','400 ms 和 500 ms'))).toBeUndefined()
  expect(requestedOnTrace({...scene,guess:'哪处电压高？'},q.text)).toBeUndefined()
})
