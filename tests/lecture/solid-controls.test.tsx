// @vitest-environment jsdom
import { act, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { Controls } from '../../src/client/lecture/chalk/solid-controls.js'
import { study } from '../../src/model/lecture/chalk/solid-explain.js'
import { world } from '../../src/model/lecture/chalk/solid-space.js'
import { manual } from '../../src/model/lecture/chalk/state.js'
import type { Chalk, Part } from '../../src/model/lecture/chalk/types.js'

const cut = (size: number, center = 0, more: Partial<Part> = {}): Chalk => ({
  id: 'body', type: 'chalk', domain: 'solid', parts: [
    { kind: 'cube', id: 'A', size, x: center }, { kind: 'slice', id: 'S', axis: 'x', pos: center, ...more },
  ],
})

describe('切面控件只给滑动取整，手输保留原值', () => {
  let root: ReturnType<typeof createRoot>
  beforeEach(() => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
    root = createRoot(document.body.appendChild(document.createElement('div')))
  })
  afterEach(() => { act(() => root.unmount()); document.body.innerHTML = '' })
  function show(start: Chalk) {
    let saved = start
    function Live() {
      const [scene, update] = useState(start)
      return <Controls scene={scene} zh w={world(scene)} chosen={scene.parts[0]!} narrow hidden={false} edit={change => {
        const next = manual(scene, change)
        if (!next.ok) throw Error(next.issues.join(', '))
        saved = next.scene
        update(next.resolved)
      }}/>
    }
    act(() => root.render(<Live/>))
    const slide = document.querySelector<HTMLInputElement>('input[type=range]')!
    const type = document.querySelector<HTMLInputElement>('[aria-label="切面常数"]')!
    const enter = (el: HTMLInputElement, value: number) => act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, String(value))
      el.dispatchEvent(new Event('input', { bubbles: true }))
    })
    return {
      type, slide, scene: () => saved, drag: (x: number) => enter(slide, x),
      write: (x: number, key = 'Enter') => {
        act(() => type.focus())
        enter(type, x)
        act(() => { type.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })) })
      },
    }
  }
  it.each([[2, 0, 0.899986, 0.9], [2, 0, -0.899986, -0.9], [2, 0, -0.000014, 0],
    [0.000002, 0, 0.000000899986, 0.0000009], [2, 1000000, 1000000.899986, 1000000.9]])(
    '范围 %s，中心 %s，滑到 %s，实际平面、读数、圈问和编辑框一致', (size, center, raw, expected) => {
      const { scene, drag, type, slide } = show(cut(size, center))
      drag(raw)
      expect(world(scene()).plane?.pos).toBe(expected)
      expect(type.valueAsNumber).toBe(expected)
      expect(slide.valueAsNumber).toBe(expected)
      const equation = 'x = ' + String(expected).replace(/^-/, '−')
      expect(slide.getAttribute('aria-valuetext')).toBe(equation)
      expect(study(scene(), true).facts).toContain('S · ' + equation)
    })
  it('不齐整的端点仍能精确达到，移动中的切面停到实际终帧', () => {
    const { scene, drag, slide } = show({ ...cut(1.987654321, 0, { from: -0.2 }), at: 8 })
    for (const bound of [Number(slide.min), Number(slide.max)]) {
      drag(bound)
      expect(world(scene()).plane?.pos).toBe(bound)
      expect(scene().at).toBe(64)
    }
  })
  it('同样的小数手输不吸附，回车保留有效位，取消不写入', () => {
    const { scene, write, drag, type, slide } = show(cut(2))
    for (const n of [0.899986, 0.1234567890123, -0.000012345678901]) {
      write(n)
      expect(world(scene()).plane?.pos).toBe(n)
      expect(type.valueAsNumber).toBe(n)
      expect(slide.getAttribute('aria-valuetext')).toBe('x = ' + String(n).replace(/^-/, '−'))
      write(0.5, 'Escape')
      expect(type.valueAsNumber).toBe(n)
      expect(world(scene()).plane?.pos).toBe(n)
    }
    drag(0.899986)
    expect(world(scene()).plane?.pos).toBe(0.9)
  })
})
