// @vitest-environment jsdom
/** 自己拨过的电路和光线，举手时带给导师：带哪一张、带什么、宿主怎么重算。 */
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { LectureApi } from '../../src/client/lecture/api.js'
import { visibleTrial } from '../../src/client/lecture/experiment/frame.js'
import { setBoardPrefs } from '../../src/client/lecture/prefs.js'
import { Stage } from '../../src/client/lecture/views/stage.js'
import { setLocale } from '../../src/client/text.js'
import { checkTex } from '../../src/host/lecture/tools.js'
import { trialFacts } from '../../src/host/lecture/trial.js'
import { checkSteps, elementsOf } from '../../src/model/lecture/check.js'
import { stateSummary } from '../../src/model/lecture/guide.js'
import type { CircuitAction, LectureView, Locale, OwnFigure, RayAction, Segment, Step } from '../../src/model/lecture/types.js'

const at = '2026-12-25T00:00:00.000Z'
const pair: CircuitAction = { type: 'circuit', id: 'two', wiring: 'series', volts: 6, ohms: [10, 10] }
const ray: RayAction = { type: 'ray', id: 'light', from: 'glass', to: 'air', angle: 30 }
const part = (seq: number, steps: Step[], more: Partial<Segment> = {}): Segment => ({ v: 1, id: `s${seq}`, sessionId: 'x', seq, kind: 'lesson', title: '试', createdAt: at, steps, ...more })
const lecture = (segments: Segment[], locale: Locale = 'zh'): LectureView => {
  const last = segments.at(-1)!
  return { lecture: { v: 1, sessionId: 'x', topic: '电路和光', locale, createdAt: at, cursor: { segmentId: last.id, step: last.steps.length - 1 } }, segments }
}
const board = lecture([part(1, [{ say: '看灯。', do: pair }, { say: '看光。', do: ray }])])

describe('宿主按收到的条件重算', () => {
  const circuit = { wiring: 'series', volts: 6, out: [], closed: true } as const
  const facts = (own: OwnFigure, key = 's1:0', view = board): string => trialFacts(view, { at: key, own })

  it('拧下一个灯：两个都没有电流，和讲稿里的图不一样，也说清讲稿没变', () => {
    expect(stateSummary(board)).toContain('two (circuit: series, 6 V, bulb 1 0.3 A, bulb 2 0.3 A, battery 0.3 A)')
    const said = facts({ ...circuit, out: [1] })
    expect(said).toContain('two (circuit): series, 6 V, bulb 1 0 A (unscrewed), bulb 2 0 A, battery 0 A')
    expect(said).toContain('这张图是我自己改出来的，讲稿里的图没变。要指着图讲，请先用 adjust 把图调成同样的条件。')
    expect(said).not.toContain('开关')
  })
  it('换成并联、调高电压', () => {
    expect(facts({ ...circuit, wiring: 'parallel', volts: 12 })).toContain('parallel, 12 V, bulb 1 1.2 A, bulb 2 1.2 A, battery 2.4 A')
  })
  it('只断开开关：电流都是 0，写明是开关断了；没有别的可调，就不叫导师调图', () => {
    const said = facts({ ...circuit, closed: false })
    expect(said).toContain('series, 6 V, switch open, bulb 1 0 A, bulb 2 0 A, battery 0 A')
    expect(said).toContain('讲稿里的图没变。开关是我断开的，adjust 动不了它，请在不动图的一步里用话说。')
    // 讲稿自己后来换成了并联，也是跟换过的比
    const moved = lecture([part(1, [{ say: '看灯。', do: pair }, { say: '换成并联。', do: { type: 'adjust', target: 'two', wiring: 'parallel' } }])])
    expect(facts({ ...circuit, wiring: 'parallel', closed: false }, 's1:0', moved)).not.toContain('先用 adjust')
    expect(facts({ ...circuit, wiring: 'parallel', closed: false })).toContain('先用 adjust')
  })
  it('导师照提示去答，过得了宿主对说话和图的核对，不会让学习者白等一次', () => {
    const answer = (...steps: Step[]): string[] => checkSteps({ kind: 'answer', steps, onBoard: elementsOf(board.segments), checkTex }).map(({ message }) => message)
    expect(answer({ say: '拧下灯 1，两个灯都是 0 A。', do: { type: 'adjust', target: 'two', out: [1] } })).toEqual([])
    expect(answer({ say: '你把开关断开了，两个灯都是 0 A。' })).toEqual([])
    expect(answer({ say: '先换成并联。', do: { type: 'adjust', target: 'two', wiring: 'parallel' } }, { say: '你又把开关断开了，两个灯都是 0 A。' })).toEqual([])
    expect(answer({ say: '转到 50 度，光全都弹了回来。', do: { type: 'adjust', target: 'light', angle: 50 } })).toEqual([])
    // 断开以后的数放在动图那一步说，会被退回：所以提示里要写明另放一步
    expect(answer({ say: '换成并联又断开开关，两个灯都是 0 A。', do: { type: 'adjust', target: 'two', wiring: 'parallel' } })).toHaveLength(1)
  })
  it('光转过了头就全反射；换了两边的材料也照新的算', () => {
    expect(facts({ from: 'glass', to: 'air', angle: 50 }, 's1:1')).toContain('light (ray): glass to air, in at 50 degrees, all of it reflects back, total reflection above 41.1 degrees')
    expect(facts({ from: 'air', to: 'glass', angle: 50 }, 's1:1')).toContain('air to glass, in at 50 degrees, out at 30.3 degrees')
  })
  it('英文课用英文说', () => {
    const said = facts({ ...circuit, closed: false }, 's1:0', lecture(board.segments, 'en'))
    expect(said).toMatch(/I changed this figure myself.*opened the switch/)
    expect(facts({ ...circuit, out: [2] }, 's1:0', lecture(board.segments, 'en'))).toMatch(/first use adjust/)
    expect(said).not.toMatch(/[\u4e00-\u9fff]/)
  })
  it('条件超出图上能调的范围，或者对不上这张图，就不带', () => {
    const wrong: [OwnFigure, string][] = [
      [{ ...circuit, volts: 0 }, 's1:0'], [{ ...circuit, volts: 25 }, 's1:0'], [{ ...circuit, volts: Number.NaN }, 's1:0'],
      [{ ...circuit, out: [3] }, 's1:0'], [{ ...circuit, out: [0] }, 's1:0'], [{ ...circuit, out: [1.5] }, 's1:0'],
      [{ from: 'glass', to: 'air', angle: 86 }, 's1:1'], [{ from: 'glass', to: 'air', angle: -1 }, 's1:1'], [{ from: 'air', to: 'air', angle: 30 }, 's1:1'],
      [circuit, 's1:1'], [{ from: 'glass', to: 'air', angle: 30 }, 's1:0'],
    ]
    expect(wrong.map(([own, key]) => facts(own, key))).toEqual(wrong.map(() => ''))
  })
  it('图已经不在板上：没有这一步、那一段换掉了，都不带', () => {
    const own = { ...circuit, out: [1] }
    expect(facts(own, 's1:7')).toBe('')
    expect(facts(own, 's9:0')).toBe('')
    expect(facts(own, 's1:0', lecture([part(1, board.segments[0]!.steps, { dropped: true }), part(2, [{ say: '重来。' }])]))).toBe('')
  })
  it('图接到后面一段来，那一步写的是对它做什么，也找得回是哪张', () => {
    const later = lecture([board.segments[0]!, part(2, [{ say: '换成并联。', do: { type: 'adjust', target: 'two', wiring: 'parallel' } }])])
    expect(facts({ wiring: 'parallel', volts: 6, out: [2], closed: true }, 's2:0', later)).toContain('parallel, 6 V, bulb 1 0.6 A, bulb 2 0 A (unscrewed), battery 0.6 A')
  })
})

describe('举手时带哪一张', () => {
  let root: Root
  let box: HTMLElement
  let asked: unknown[][]
  /** 滚出去看不见的那几张，记它的 `data-at`。 */
  let away: Set<string>
  const settle = async (ms = 20): Promise<void> => { await act(async () => { await new Promise((resolve) => setTimeout(resolve, ms)) }) }
  const press = async (selector: string): Promise<void> => {
    const el = box.querySelector(selector)
    if (!el) throw new Error(`没有 ${selector}`)
    await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })) })
    await settle()
  }
  const open = async (view: LectureView): Promise<void> => {
    const now = async () => ({ view, tutorRunning: true })
    const api = { state: now, start: now, more: now, cursor: now, anchor: now, guess: now, reply: now, question: async (...args: unknown[]) => { asked.push(args); return now() } } as unknown as LectureApi
    await act(async () => { root.render(<Stage api={api} />) })
    await settle()
  }
  const raise = async (): Promise<unknown> => {
    await press('[data-dt2-wb-act="interrupt"]')
    await press('[data-dt2-wb-way="打个比方"]')
    expect(asked).toHaveLength(1)
    return asked[0]![4]
  }
  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }))
    Element.prototype.scrollTo = (() => undefined) as never
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return new DOMRect(0, away.has(this.closest<HTMLElement>('[data-at]')?.dataset.at ?? '') ? 2000 : 0, 600, 400)
    })
    vi.stubGlobal('DOMRect', class { constructor(readonly x: number, readonly y: number, readonly width: number, readonly height: number) {} get left(): number { return this.x } get top(): number { return this.y } get right(): number { return this.x + this.width } get bottom(): number { return this.y + this.height } })
    setLocale('zh'); setBoardPrefs({ trying: 'listen' })
    asked = []; away = new Set()
    box = document.body.appendChild(document.createElement('div'))
    root = createRoot(box)
  })
  afterEach(() => { act(() => root.unmount()); document.body.innerHTML = ''; vi.unstubAllGlobals(); vi.restoreAllMocks() })

  it('没动过就不带，问的话和以前一样', async () => {
    await open(board)
    expect(box.querySelector('[data-own]')).toBeNull()
    expect(await raise()).toBeUndefined()
  })
  it('拧下灯 1 再问：带上接法、电压、拧下的灯和开关，不带读数', async () => {
    await open(board)
    await press('[data-dt2-wb-bulb="1"]')
    expect(await raise()).toEqual({ at: 's1:0', own: { wiring: 'series', volts: 6, out: [1], closed: true } })
  })
  it('换了光的两边再问：带上材料和角度', async () => {
    await open(board)
    await press('[data-dt2-wb-swap]')
    expect(await raise()).toEqual({ at: 's1:1', own: { from: 'air', to: 'glass', angle: 30 } })
  })
  it('拧下来又拧回去、点了还原，都算没动过', async () => {
    await open(board)
    await press('[data-dt2-wb-bulb="1"]')
    await press('[data-dt2-wb-bulb="1"]')
    expect(box.querySelector('[data-own]')).toBeNull()
    await press('[data-dt2-wb-gate]')
    expect(box.querySelectorAll('[data-own]')).toHaveLength(1)
    await press('.dt2-wb-play .dt2-btn-link')
    expect(await raise()).toBeUndefined()
  })
  it('两张都改过又没圈：不猜，一张也不带；圈了就带圈住的那张', async () => {
    await open(board)
    await press('[data-dt2-wb-bulb="1"]')
    await press('[data-dt2-wb-swap]')
    expect(box.querySelectorAll('[data-own]')).toHaveLength(2)
    expect(visibleTrial(box, 's1:0')).toMatchObject({ at: 's1:0', own: { out: [1] } })
    expect(visibleTrial(box, 's1:1')).toMatchObject({ at: 's1:1', own: { from: 'air' } })
    expect(await raise()).toBeUndefined()
  })
  it('只剩一张看得见，就带这一张；圈的是没动过的图，不拿别的顶替', async () => {
    await open(board)
    await press('[data-dt2-wb-bulb="1"]')
    expect(visibleTrial(box, 's1:1')).toBeUndefined()
    await press('[data-dt2-wb-swap]')
    away = new Set(['s1:1'])
    expect(await raise()).toMatchObject({ at: 's1:0' })
  })
  it('旁边还开着一个实验，也算两张', async () => {
    await open(board)
    await press('[data-dt2-wb-bulb="1"]')
    expect(visibleTrial(box)).toMatchObject({ at: 's1:0' })
    const lab = document.createElement('div')
    lab.dataset.at = 's1:5'
    lab.innerHTML = '<div class="dt2-lab" data-lesson="try"><svg data-trial=\'{"values":[1],"time":0}\'></svg></div>'
    box.querySelector('.dt2-wb-board')!.append(lab)
    expect(visibleTrial(box)).toBeUndefined()
    expect(visibleTrial(box, 's1:5')).toEqual({ at: 's1:5', setups: [{ values: [1], time: 0 }] })
  })
})
