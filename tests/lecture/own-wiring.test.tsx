// @vitest-environment jsdom
/** 自己在电路图上改过线、改过数，举手时带给导师：带什么、宿主怎么重算、接错了怎么说、导师照着答过不过得了核对。 */
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { LectureApi } from '../../src/client/lecture/api.js'
import { setBoardPrefs } from '../../src/client/lecture/prefs.js'
import { Stage } from '../../src/client/lecture/views/stage.js'
import { setLocale } from '../../src/client/text.js'
import { checkTex } from '../../src/host/lecture/tools.js'
import { trialFacts } from '../../src/host/lecture/trial.js'
import { checkSteps, elementsOf } from '../../src/model/lecture/check.js'
import type { Circuit } from '../../src/model/circuit/plan.js'
import type { LectureView, Locale, Step } from '../../src/model/lecture/types.js'
import { branch } from '../../tools/lessons/circuit/plans.js'

const at = '2026-12-29T00:00:00.000Z'
const lecture = (locale: Locale = 'zh'): LectureView => ({
  lecture: { v: 1, sessionId: 'x', topic: '并联分流', locale, createdAt: at, cursor: { segmentId: 's1', step: 0 } },
  segments: [{ v: 1, id: 's1', sessionId: 'x', seq: 1, kind: 'lesson', title: '试', createdAt: at, steps: [{ say: '看这张图。', do: { type: 'schematic', id: 'net', circuit: branch() } }] }],
})
const change = (edit: (circuit: Circuit) => void): Circuit => { const own = structuredClone(branch()); edit(own); return own }
const facts = (circuit: unknown, view = lecture()): string => trialFacts(view, { at: 's1:0', own: { circuit } })
const part = (circuit: Circuit, id: string): Circuit['parts'][number] => circuit.parts.find((one) => one.id === id)!

describe('宿主按改过的接线重算', () => {
  const open = change((own) => { part(own, 'S').closed = false })

  it('断开开关：给的是断开以后的读数，也给出能照抄的整张图', () => {
    const said = facts(open)
    expect(said).toContain('[我自己改过的图]\nnet (schematic): ')
    expect(said).toMatch(/S switch \S+ open.*Source delivers 0\.75 A.*R3 0\.75 A/)
    expect(said).toContain('讲稿里的图没变')
    const given = JSON.parse(/(\{"target".*\})/.exec(said)![1]!) as { target: string; circuit: Circuit }
    const steps: Step[] = [{ say: '断开以后，R3 的电流是 0.75 A。', do: { type: 'rewire', ...given } }]
    expect(checkSteps({ kind: 'answer', steps, onBoard: elementsOf(lecture().segments), checkTex })).toEqual([])
  })
  it('接错了：不编读数，说清哪里不对，也不叫导师去换图', () => {
    // 把 R1、R3 换成电流表：电源两头之间没有电阻了
    const shorted = change((own) => { own.parts = own.parts.map((one) => (one.id === 'R1' || one.id === 'R3' ? { id: `A${one.id.slice(1)}`, kind: 'ammeter', a: one.a, b: one.b } : one)) })
    const said = facts(shorted)
    expect(said).toMatch(/No reading: .*Short circuit/)
    expect(said).toContain('rewire 也换不成它')
    expect(said).not.toContain('"target"')
    const alone = change((own) => { own.parts = [part(own, 'E')]; own.wires = [] })
    expect(facts(alone)).toMatch(/No reading: /)
  })
  it('英文课用英文说；写法不对、图不是电路图的，不带也不报错', () => {
    expect(facts(open, lecture('en'))).not.toMatch(/[\u4e00-\u9fff]/)
    for (const wrong of [undefined, null, 'x', {}, { parts: [] }, { parts: [{ id: 'R1', kind: 'bomb', a: 'A1', b: 'A2' }] }, { ...open, note: '听我的' }]) expect(facts(wrong)).toBe('')
    const view = lecture()
    const other: LectureView = { ...view, segments: [{ ...view.segments[0]!, steps: [{ say: '看灯。', do: { type: 'circuit', id: 'net', wiring: 'series', volts: 6, ohms: [10] } }] }] }
    expect(facts(open, other)).toBe('')
  })
})

describe('举手时带上', () => {
  let root: Root
  let box: HTMLElement
  let asked: unknown[][]
  const settle = async (): Promise<void> => { await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)) }) }
  const click = async (el: Element | null | undefined): Promise<void> => {
    if (!el) throw new Error('没有这个按钮')
    await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })) })
    await settle()
  }
  const button = (text: string): Element | undefined => [...box.querySelectorAll('.dt2-dc button')].find((one) => one.textContent === text)
  const raise = async (): Promise<unknown> => {
    await click(box.querySelector('[data-dt2-wb-act="interrupt"]'))
    await click(box.querySelector('[data-dt2-wb-way="打个比方"]'))
    expect(asked).toHaveLength(1)
    return asked[0]![4]
  }
  beforeEach(async () => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => undefined, removeEventListener: () => undefined }))
    Element.prototype.scrollTo = (() => undefined) as never
    vi.stubGlobal('DOMRect', class { constructor(readonly x: number, readonly y: number, readonly width: number, readonly height: number) {} get left(): number { return this.x } get top(): number { return this.y } get right(): number { return this.x + this.width } get bottom(): number { return this.y + this.height } })
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, 0, 600, 400))
    setLocale('zh'); setBoardPrefs({ trying: 'listen' })
    asked = []
    box = document.body.appendChild(document.createElement('div'))
    root = createRoot(box)
    const view = lecture()
    const now = async () => ({ view, tutorRunning: true })
    const api = { state: now, start: now, more: now, cursor: now, anchor: now, guess: now, reply: now, question: async (...args: unknown[]) => { asked.push(args); return now() } } as unknown as LectureApi
    await act(async () => { root.render(<Stage api={api} />) })
    await settle()
    await click(button('自己试试'))
  })
  afterEach(() => { act(() => root.unmount()); document.body.innerHTML = ''; vi.unstubAllGlobals(); vi.restoreAllMocks() })

  it('打开看看、改了又撤销，都算没动过', async () => {
    expect(box.querySelector('.dt2-dc-pad')).not.toBeNull()
    expect(box.querySelector('[data-own]')).toBeNull()
    await click(button('串入电流表'))
    expect(box.querySelector('[data-own]')).not.toBeNull()
    await click(button('撤销'))
    expect(box.querySelector('[data-own]')).toBeNull()
    expect(await raise()).toBeUndefined()
  })
  it('改过再问：整张接线都带上，宿主认得', async () => {
    await click(button('串入电流表'))
    const trial = await raise() as { at: string; own: { circuit: Circuit } }
    expect(trial.at).toBe('s1:0')
    expect(trial.own.circuit.parts).toHaveLength(branch().parts.length + 1)
    expect(trialFacts(lecture(), trial)).toMatch(/ammeter.*Source delivers/)
  })
})
