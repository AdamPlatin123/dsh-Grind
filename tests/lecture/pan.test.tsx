// @vitest-environment jsdom
import type { ReactNode } from 'react'
import { act, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { EDGE, usePan } from '../../src/client/lecture/jot/pan.js'

let root: Root | undefined
let swiping: () => boolean = () => false
const moved = vi.fn()
function Desk({ hand = false }: { readonly hand?: boolean }): ReactNode {
  const box = useRef<HTMLDivElement | null>(null)
  swiping = usePan(box, hand, moved)
  return <div ref={box} className="dt2-wb-board"><div className="dt2-wb-canvas"><div className="dt2-wb-item">
    <section className="dt2-lab" data-lesson="watch">
      <header><strong>标题</strong><button>自己试试</button></header>
      <div className="dt2-lab-stage"><svg><text>说明</text><rect /><circle className="dt2-lab-drag" /></svg></div>
      <div className="dt2-lab-below"><input type="range" /></div>
    </section>
    <div className="dt2-wb-note"><div className="dt2-wb-line"><div className="dt2-wb-line-body"><span data-u="0">板书</span></div></div></div>
    <div className="dt2-wb-said"><div className="dt2-wb-spoken dt2-wb-line"><div className="dt2-wb-line-body"><span data-u="0">讲解</span></div></div></div>
    <div className="dt2-wb-marked dt2-wb-derive-card"><ol className="dt2-wb-derive">
      <li data-on=""><span className="dt2-math"><span>2x + x</span></span></li>
      <li data-on=""><span className="dt2-math">= 3x</span><span className="dt2-wb-why">合并同类项</span></li>
    </ol></div>
  </div></div></div>
}
const cleanup = (): void => { act(() => root?.unmount()); root = undefined; document.body.replaceChildren() }
/** jsdom 不排版：板子宽 390，里面的纸两边各多出一截。 */
const desk = (hand = false): HTMLElement => {
  cleanup()
  const host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
  act(() => root!.render(<Desk hand={hand} />))
  const el = host.querySelector<HTMLElement>('.dt2-wb-board')!
  Object.defineProperties(el, { clientWidth: { value: 390 }, scrollWidth: { value: 390 + EDGE * 2 } })
  el.scrollLeft = EDGE
  return el
}
const drag = (el: HTMLElement, by: number, pointerType: string, target: Element = el): number => {
  const at = (type: string, x: number, on: EventTarget): void => act(() => { on.dispatchEvent(Object.assign(new MouseEvent(type, { bubbles: true, button: 0, clientX: x, clientY: 300 }), { pointerId: 1, pointerType })) })
  at('pointerdown', 200, target); at('pointermove', 200 + by, window); at('pointerup', 200 + by, window)
  return el.scrollLeft - EDGE
}
beforeEach(() => { Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true }); vi.useFakeTimers() })
afterEach(() => { cleanup(); vi.useRealTimers(); moved.mockClear() })

it('空白处：鼠标能左右拖；手指划斜了，板书不跟着横着跑', () => {
  expect(drag(desk(), -80, 'mouse')).toBe(80)
  moved.mockClear()
  expect([drag(desk(), -80, 'touch'), moved.mock.calls.length]).toEqual([0, 0])
})
it('拿着「拖动白板」，手指也能左右拖；已经翻到边上的，手指能划回来', () => {
  expect(drag(desk(true), -80, 'touch')).toBe(80)
  const el = desk()
  el.scrollLeft = EDGE + 200
  expect(drag(el, 150, 'touch')).toBe(50)
})
it('手指按着、松手后还在滑，都算在划；停下来 0.4 秒才轮到白板自己滚', () => {
  const el = desk()
  const touch = (type: string, fingers: number): void => act(() => { el.dispatchEvent(Object.assign(new Event(type, { bubbles: true }), { touches: Array.from({ length: fingers }) })) })
  expect(swiping()).toBe(false)
  touch('touchstart', 1); vi.advanceTimersByTime(1500)
  expect(swiping()).toBe(true)
  touch('touchend', 0); vi.advanceTimersByTime(300); el.dispatchEvent(new Event('scroll')); vi.advanceTimersByTime(300)
  expect(swiping()).toBe(true)
  vi.advanceTimersByTime(200)
  expect(swiping()).toBe(false)
  // 白板自己滚的不算
  el.dispatchEvent(new Event('scroll'))
  expect(swiping()).toBe(false)
})

it.each([
  ['.dt2-wb-item', 80],
  ['.dt2-wb-line', 80],
  ['.dt2-lab svg', 80],
  ['.dt2-lab text', 80],
  ['.dt2-lab rect', 80],
  ['.dt2-lab-drag', 0],
  ['.dt2-lab strong', 0],
  ['.dt2-lab button', 0],
  ['.dt2-lab input', 0],
  ['.dt2-wb-line-body', 80],
  ['[data-u]', 0],
  ['.dt2-wb-said', 80],
  ['.dt2-wb-spoken', 80],
  ['.dt2-wb-said .dt2-wb-line-body', 80],
  ['.dt2-wb-said [data-u]', 0],
  ['.dt2-wb-derive-card', 80],
  ['.dt2-wb-derive', 80],
  ['.dt2-wb-derive li', 80],
  ['.dt2-wb-derive .dt2-math span', 0],
  ['.dt2-wb-derive .dt2-wb-why', 0],
] as const)('静态图形和留白能起拖，控件和可选文字仍可操作（%s）', (selector, distance) => {
  const el = desk()
  expect(drag(el, -80, 'mouse', el.querySelector(selector)!)).toBe(distance)
})
