/** 板边那条线：正讲到哪是实线，插话时正课停在哪是虚线，答完回来虚线就没了。 */
// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { LecturePlayer } from '../../src/client/lecture/player.js'
import type { SpeakOptions } from '../../src/client/lecture/voice.js'
import { Board } from '../../src/client/lecture/views/board.js'
import type { Segment, Step } from '../../src/model/lecture/types.js'

let host: HTMLDivElement
let root: Root
beforeEach(() => { (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true; host = document.body.appendChild(document.createElement('div')); Element.prototype.scrollTo = () => undefined; window.matchMedia ??= (() => ({ matches: false })) as unknown as typeof window.matchMedia; root = createRoot(host) })
afterEach(() => { act(() => root.unmount()); host.remove() })

const write = (id: string): Step => ({ say: `${id}。`, do: { type: 'write', id, text: `- ${id}` } })
const seg = (seq: number, steps: Step[], more: Partial<Segment> = {}): Segment => ({ v: 1, id: `s${seq}`, sessionId: 'x', seq, kind: 'lesson', title: `第${seq}段`, steps, createdAt: '', ...more })
const show = (player: LecturePlayer, plain = false): Record<string, string> => {
  act(() => root.render(<Board player={player} view={player.getView()} plain={plain} onReply={async () => undefined} />))
  return Object.fromEntries([...host.querySelectorAll<HTMLElement>('[data-line]')].map((one) => [one.dataset.at!, one.dataset.line!]))
}

it('讲到哪线到哪；插话时停住的那行变虚线；答完回来虚线就没了', () => {
  const lesson = seg(1, [write('a'), write('b'), write('c')])
  let now: SpeakOptions | undefined
  const player = new LecturePlayer(); player.setVoice({ silent: false, speak: (_text, options) => { now = options; return () => undefined } })
  player.load([lesson], { segmentId: 's1', step: 0 }); player.play()
  expect(show(player)).toEqual({ 's1:1': 'now' })
  player.interrupt(); expect(show(player)).toEqual({ 's1:1': 'halted' })
  player.asked(); player.load([lesson, seg(2, [write('x')], { kind: 'answer', anchor: 's1:1', question: '为什么？' })])
  expect(show(player)).toEqual({ 's1:1': 'halted', 's2:0': 'now' })
  now!.onStart(); for (let t = 0; t < 10_000; t += 100) player.tick(100)
  now!.onEnd(); for (let t = 0; t < 1_000; t += 100) player.tick(100)
  expect(player.getView().phase).toBe('answered'); expect(show(player)).toEqual({ 's1:1': 'halted' })
  player.play(); expect(show(player)).toEqual({ 's1:1': 'now' })
})
it('小窗里不加线', () => {
  const player = new LecturePlayer(); player.load([seg(1, [write('a')])]); player.play()
  expect(show(player, true)).toEqual({})
})
