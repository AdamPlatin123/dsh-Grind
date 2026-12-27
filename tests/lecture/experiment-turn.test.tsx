// @vitest-environment jsdom
import { act, useLayoutEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { LecturePlayer } from '../../src/client/lecture/player.js'
import { Board } from '../../src/client/lecture/views/board.js'
import type { Segment } from '../../src/model/lecture/types.js'
import { Experiment } from '../../src/client/lecture/physics/lab.js'
import { modelOf, settings } from '../../src/model/lecture/physics/registry.js'

it('直接听后马上自己试，上一帧的清理不能挤掉新操作。恢复讲课时清掉的才是试验副本', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  const box = document.body.appendChild(document.createElement('div'))
  const root = createRoot(box)
  const spec = modelOf('force')!
  const initial = settings(spec, { type: 'physics', model: 'force', id: 'box' })
  const press = () => box.querySelector<HTMLButtonElement>('.dt2-lab header button')!.click()
  const phase = () => box.querySelector<HTMLElement>('.dt2-lab')!.dataset.lesson
  const playing = () => box.querySelector<HTMLButtonElement>('[data-continue]')!.click()
  function Lesson() {
    const [following, follow] = useState(true)
    // 模拟按键在按钮出现的同一帧到达，不等 effect 或下一帧。
    useLayoutEffect(press, [])
    return <>
      <Experiment name="force" zh spec={spec} initial={initial} clock={1} following={following} onPause={() => follow(false)} />
      <button data-continue="" onClick={() => follow(true)}>接着讲</button>
    </>
  }
  try {
    act(() => root.render(<Lesson />))
    expect(phase()).toBe('try')
    act(playing)
    expect(phase()).toBe('watch')
    act(press)
    expect(phase()).toBe('try')
    act(press)
    expect(phase()).toBe('watch')
  } finally {
    act(() => root.unmount())
    box.remove()
    vi.unstubAllGlobals()
  }
})

it('单栏改双栏再改回单栏，保留学生刚调整的时间和实验条件，也能一键回到原题', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
  let measure: (width: number) => void
  vi.stubGlobal('ResizeObserver', class {
    constructor(private emit: (entries: {contentRect: {width: number}}[]) => void) {}
    observe(el: Element) {
      if (el.matches('.dt2-wb-sheet')) measure = width => this.emit([{ contentRect: { width } }])
    }
    disconnect() {}
  })
  const box = document.body.appendChild(document.createElement('div'))
  const root = createRoot(box)
  const player = new LecturePlayer({})
  const priorScroll = Element.prototype.scrollTo
  Element.prototype.scrollTo = () => {}
  const segment: Segment = { v: 1, id: 'one', sessionId: 'offline', seq: 1, kind: 'lesson', title: '推箱子',
    createdAt: '2026-12-27T00:00:00Z', steps: [
      { say: '推一只箱子。', do: { type: 'write', id: 'given', text: '箱子' } },
      { say: '推 3 s。', do: { type: 'physics', id: 'box', model: 'force' } },
    ] }
  const mounted = (): HTMLElement => box.querySelector<HTMLElement>('.dt2-lab')!
  const hit = () => mounted().querySelector('button')!.click()
  try {
    player.setInstant(true)
    player.load([segment], { segmentId: 'one', step: 1 })
    act(() => root.render(<Board player={player} view={player.getView()} onReply={async () => undefined} />))
    act(hit)
    const original = mounted()
    const value = () => mounted().querySelector('svg[data-trial]')!.getAttribute('data-trial')
    const before = value()
    const time = original.querySelector<HTMLInputElement>('.dt2-lab-time input')!
    const ruler = original.querySelector<HTMLInputElement>('.dt2-lab-ruler:not([hidden]) input')!
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(time, '1.25')
      time.dispatchEvent(new Event('input', { bubbles: true }))
    })
    const at = value()
    act(() => { ruler.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true })) })
    const changed = value()
    expect(at).not.toBe(before)
    expect(changed).not.toBe(at)
    for (const width of [1150, 385]) {
      act(() => measure(width))
      expect(!!box.querySelector('.dt2-wb-two')).toBe(width === 1150)
      expect(mounted().dataset.lesson).toBe('try')
      expect(mounted() === original).toBe(true)
      expect(value()).toBe(changed)
    }
    act(hit)
    expect(mounted().dataset.lesson).toBe('watch')
    act(hit)
    expect(value()).toBe(before)
  } finally {
    act(() => root.unmount())
    player.dispose()
    Element.prototype.scrollTo = priorScroll
    box.remove()
    vi.unstubAllGlobals()
  }
})
