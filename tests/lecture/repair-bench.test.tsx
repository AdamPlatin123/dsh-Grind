// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Experiment } from '../../src/client/lecture/physics/lab.js'
import { modelOf, settings } from '../../src/model/lecture/physics/registry.js'
import type { Params } from '../../src/model/lecture/physics/types.js'

let box: HTMLDivElement
let root: ReturnType<typeof createRoot>
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  box = document.body.appendChild(document.createElement('div'))
  root = createRoot(box)
})
afterEach(() => {
  act(() => root.unmount())
  box.remove()
  vi.unstubAllGlobals()
})
const get = (selector: string) => box.querySelector<HTMLInputElement>(selector)!
const compare = () => act(() => get('.dt2-lab-pair').click())
const bar = () => get('.dt2-lab-time input')
const tick = () => bar().getAttribute('aria-valuetext')
const change = (el: HTMLInputElement, n: number) => act(() => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, String(n))
  el.dispatchEvent(new Event('input', { bubbles: true }))
})
function start(name: string, saved: Params = {}, primary: Params = {}) {
  const spec = modelOf(name)!
  const initial = { ...settings(spec, { type: 'physics', model: name, id: 'experiment' }), ...primary }
  act(() => root.render(<Experiment name={name} zh={false} spec={spec} previous={{ ...initial, ...saved }}
    initial={initial} clock={0} onPause={() => {}} />))
  act(() => get('.dt2-lab header button').click())
  return (key: string) => box.querySelectorAll<HTMLInputElement>('.dt2-lab-ruler input')[spec.controls.findIndex(v => v.key === key)]!
}

it('分组位数不同时，回看用各自的正确分母，不报完成 4/1', () => {
  const controls = start('ripple')
  change(controls('width'), 1)
  compare()
  expect(tick()).toMatch(/A.*4 \/ 4.*B.*1 \/ 1/)
  change(bar(), 2)
  expect(tick()).toMatch(/A.*2 \/ 4.*B.*1 \/ 1/)
  expect(get('[data-setup="A"]').getAttribute('data-trial')).toContain('"time":2')
  expect(get('[data-setup="B"]').getAttribute('data-trial')).toContain('"time":1')
})

it('相同的播放进度可以是不同的温度，回看与每组读数对应', () => {
  start('partitionz', { temperature: 300 }, { temperature: 0 })
  compare()
  change(bar(), Number(bar().max) / 4)
  expect(tick()).toMatch(/A.*75 K.*B.*0 K/)
})

it.each([['bernoulli','outlet',.5,5],['plasma','temperature',.001,1],['groupmeans','size',1,20]] as const)
('手调 %s 后进出对比仍可一把拖回原题', (name,key,low,given) => {
  const ruler = start(name, {}, name === 'groupmeans' ? { binary: 1 } : {})
  const max = ruler(key).max
  change(ruler(key), low)
  expect(+ruler(key).value).toBe(low)
  compare()
  expect(ruler(key).max).toBe(max)
  compare()
  change(ruler(key), given)
  expect(+ruler(key).value).toBe(given)
})
it('起点差调一格，键盘、A/B 名字和真实条件都分得出', () => {
  const ruler = start('logistic')
  const el = ruler('delta')
  expect(el.getAttribute('aria-valuetext')).toBe('0.000001')
  act(() => { el.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })) })
  expect(el.getAttribute('aria-valuetext')).toBe('0.00000101')
  compare()
  expect(box.querySelectorAll('.dt2-lab-case')[0]?.textContent).toContain('0.000001')
  expect(box.querySelectorAll('.dt2-lab-case')[1]?.textContent).toContain('0.00000101')
})
