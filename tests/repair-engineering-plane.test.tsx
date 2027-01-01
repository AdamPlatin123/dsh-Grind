// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { LecturePlayer } from '../src/client/lecture/player.js'
import { PlaneCard } from '../src/client/lecture/views/plane.js'
import { areaOf, hits } from '../src/client/lecture/views/plot-names.js'
import type { Anchor } from '../src/client/lecture/views/plot-names.js'
import { setLocale } from '../src/client/text.js'
import { demosFor } from '../src/host/lecture/demos.js'
import { layoutPlane, startOf, step } from '../src/model/lecture/plane.js'
import { grown } from '../src/model/lecture/scene.js'
import type { GrowAction, PlaneAction, SceneAction, VectorAction } from '../src/model/lecture/types.js'
import { wording } from './repair-engineering-questions.js'

let root: ReturnType<typeof createRoot>
let id = 0
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  setLocale('zh')
  root = createRoot(document.body.appendChild(document.createElement('div')))
})
afterEach(() => { act(() => root.unmount()); document.body.innerHTML = '' })

const vector = (name: string) => document.querySelector<SVGGElement>(`[data-vector="${name}"]`)!
const rendered = (name: string) => vector(name).querySelector('text')?.textContent ?? ''
const coord = (n: number) => Number(n.toFixed(2))

describe('U23 · 讲稿进度、实际合场与模型时间分开', () => {
  it('EE-3-B · SVG 在各进度显示匀速转角，无起步或收尾变慢', () => {
    const action: PlaneAction = { type: 'plane', id: 'field', vectors: [{ name: 'R', x: 1.5, y: 0 }] }
    const move: VectorAction = { type: 'vector', target: 'field', name: 'R', x: 0, y: -1.5 }
    const item = { kind: 'plane' as const, at: 's:0', beat: -1, action, moves: [{ action: move, beat: 0 }], planned: [move] }
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const player = Object.assign(new LecturePlayer(), { durationOf: () => 1000, elapsedOf: () => t * 1000 })
      act(() => root.render(<PlaneCard key={++id} player={player} width={390} item={item} />))
      const a = -Math.PI * t / 2
      expect(rendered('R')).toBe(`R (${coord(1.5 * Math.cos(a))}, ${coord(1.5 * Math.sin(a))})`)
    }
    const guide = demosFor({ lecture: { v: 1, topic: wording['EE-3-B'], sessionId: 's', locale: 'zh', createdAt: '' }, segments: [] }, undefined, undefined)
    expect(guide).toMatch(/phase components.*physical time.*pole pairs.*60f\/p/i)
  })
})

it('两支箭头停在同一处，或者尖挨着尖，名字也各写各的', () => {
  const sets = [
    [{ name: 'Aw', x: 1, y: -1, label: '变换后 Aw' }, { name: 'w', x: 1, y: -1, label: '待判断 w' }, { name: 'Av', x: 3, y: 3, label: '变换后 Av' }],
    [{ name: 'Av', x: 3, y: 3, label: '变换后 Av' }, { name: 'v', x: 1, y: 1, label: '原箭头 v' }, { name: 'Au', x: 2, y: 1, label: '变换后 Au' }, { name: 'u', x: 1, y: 0, label: '原箭头 u' }],
  ]
  for (const width of [350, 560]) for (const vectors of sets) {
    const player = Object.assign(new LecturePlayer(), { durationOf: () => 1000, elapsedOf: () => 1000 })
    act(() => root.render(<PlaneCard key={++id} player={player} width={width} item={{ kind: 'plane', at: 's:0', beat: -1, action: { type: 'plane', id: 'f', vectors }, moves: [], planned: [] }} />))
    const boxes = vectors.map(({ name }) => { const at = vector(name).querySelector('text')!; return areaOf(Number(at.getAttribute('x')), Number(at.getAttribute('y')), at.getAttribute('text-anchor') as Anchor, at.textContent ?? '') })
    boxes.forEach((box, i) => expect(hits(box, boxes.filter((_, j) => j !== i)), `${width} ${vectors[i]!.name}`).toBe(0))
  }
})

// U29 · CAD-2-C 的原场景与两孔分行的坐标联动对照。
const plate: SceneAction = { type: 'scene', id: 'plate', parts: [{ is: 'shape', id: 'A', x: 45, y: 17, r: 2 },
  { id: 'edge', is: 'line', x: 50, y: 6, x2: 50, y2: 26, arrow: false },
  { is: 'shape', id: 'B', x: 45, y: 52, r: 2 },
  { id: 'other', is: 'line', x: 50, y: 40, x2: 50, y2: 64, arrow: false }] }
const resize: GrowAction[] = [{ type: 'grow', target: 'plate', change: [{ id: 'A', x: 65 },
  { id: 'edge', look: 'gone' },
  { id: 'other', look: 'gone' }], add: [{ id: 'next', is: 'line', x: 70, y: 6, x2: 70, y2: 26, arrow: false },
  { id: 'peer', is: 'line', x: 70, y: 40, x2: 70, y2: 64, arrow: false }] },
  { type: 'grow', target: 'plate', change: [{ id: 'A', x: 45 },
  { id: 'next', look: 'gone' },
  { id: 'peer', look: 'gone' }], add: [{ id: 'edge', is: 'line', x: 50, y: 6, x2: 50, y2: 26, arrow: false },
  { id: 'other', is: 'line', x: 50, y: 40, x2: 50, y2: 64, arrow: false }] }]
const panel: PlaneAction = { type: 'plane', id: 'Wpanel', vectors: [{ name: 'W', x: 8, y: 0, as: 'point', label: '宽度' },
  { name: 'd', x: 1, y: 0, as: 'point', label: '右距' },
  { name: 'top', x: 0, y: 2, as: 'point', label: '甲行' },
  { name: 'B', x: 7, y: -2, as: 'point', label: '乙' },
  { name: 'A', combo: [{ of: 'W', by: 1 },
  { of: 'd', by: -1 },
  { of: 'top', by: 1 }], as: 'point', label: '甲' }], label: '横向每格 10 mm，纵向只分行' }
const planned: VectorAction[] = [{ type: 'vector', target: 'Wpanel', name: 'W', x: 12, y: 0, as: 'point' },
  { type: 'vector', target: 'Wpanel', name: 'W', x: 8, y: 0, as: 'point' }]

const widths = [280, 390, 700]
const grip = (name: string) => vector(name).querySelector<SVGCircleElement>('[role="slider"]')!
function show(width: number, plan: VectorAction[] = [], action = panel) {
  const item = { kind: 'plane' as const, at: 's:0', beat: -1, action, moves: [], planned: plan }
  act(() => root.render(<PlaneCard key={++id} player={new LecturePlayer()} width={width} item={item} />))
  const svg = document.querySelector('svg')!
  const w = Number(svg.getAttribute('width')), h = Number(svg.getAttribute('height'))
  Object.assign(svg, { getBoundingClientRect: () => ({ width: w / 2, height: h / 2, left: 40, top: 30 }) })
  return { w, h }
}
function press(name: string, key: string, count: number) {
  for (let n = 0; n < count; n++) act(() => { grip(name).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })) })
}
function compare(value: number, w: number, h: number) {
  expect(rendered('W')).toContain(`(${value}, 0)`)
  expect(rendered('A')).toContain(`(${value - 1}, 2)`)
  expect(rendered('B')).toContain('(7, -2)')
  expect(rendered('d')).toContain('(1, 0)')
  for (const name of ['A', 'B', 'W', 'd', 'top']) {
    const circle = vector(name).querySelector('circle')!
    const x = Number(circle.getAttribute('cx')), y = Number(circle.getAttribute('cy'))
    expect(Math.min(x, w - x, y, h - y)).toBeGreaterThanOrEqual(5.5)
  }
}

describe('U29 · 03-R10 · CAD-2-C 可预排、可现场改变、可恢复', () => {
  it('原场景增宽与复原正确。坐标同一格 10 mm，轨迹中点也满足边距约束', () => {
    const topic = '两块板左边都固定在 x=0，向右为正，开始都宽 80 mm，孔心在同一个位置。甲锁定孔心距右边 10 mm，乙锁定孔心距左边 70 mm。都加宽到 120 mm，两孔心的横坐标相差多少？'
    const hint = demosFor({ lecture: { v: 1, sessionId: 's', locale: 'zh', topic, createdAt: '' }, segments: [] }, undefined, undefined)
    expect(hint).toMatch(/separate rows.*only the driving width.*extreme.*return/)
    let parts = plate.parts
    for (const [j, actual] of [undefined, ...resize].entries()) {
      if (actual) parts = grown(parts, actual)
      const mm = (id: string) => (parts.find(p => p.id === id)!.x! - 10) * 2
      expect(mm('A')).toBe(j === 1 ? 110 : 70)
      expect(mm('B')).toBe(70)
    }
    const start = startOf(panel), end = step(start, planned[0]!)
    for (const [j, state] of [start, step(start, planned[0]!, 0.5), end, step(end, planned[1]!)].entries()) {
      const mm = (name: string) => 10 * state.arrows.find(a => a.name === name)!.x
      expect(mm('W')).toBe([80, 100, 120, 80][j])
      expect(mm('A')).toBe([70, 90, 110, 70][j])
      expect(mm('B')).toBe(70)
    }
  })
  it.each(widths)('已有后续步骤时预留最大宽度，未预排时用键盘也能到达，宽 %i', width => {
    const initial = layoutPlane(panel, [], width)
    expect(initial.right).toBeCloseTo(9)
    expect(layoutPlane(panel, planned, width).right).toBeGreaterThanOrEqual(13)
    for (const plan of [[], planned]) {
      const { w, h } = show(width, plan)
      const count = 4 / layoutPlane(panel, plan, width).every
      compare(8, w, h)
      press('W', 'ArrowRight', count)
      compare(10, w, h)
      press('W', 'ArrowRight', count)
      compare(12, w, h)
      expect(document.querySelector('button')).not.toBeNull()
      act(() => document.querySelector('button')!.click())
      compare(8, w, h)
    }
  })
  it.each(widths)('指针捕获越过初始右界仍能抵达并收回，宽 %i', width => {
    const { w, h } = show(width)
    const base = layoutPlane(panel, [], width)
    const handle = grip('W')
    Object.assign(handle, { setPointerCapture: () => {} })
    const send = (type: string, x: number) => act(() => {
      handle.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: 40 + base.toX(x) / 2, clientY: 30 + base.toY(0) / 2 }))
    })
    send('pointerdown', 8)
    for (const value of [10, 12, 8]) { send('pointermove', value); compare(value, w, h) }
    send('pointerup', 8)
    send('pointermove', 12)
    compare(8, w, h)
  })
  it.each(widths)('半程和最宽处的孔位数字与板宽标签不重叠，宽 %i', width => {
    for (const plan of [[], planned]) {
      show(width, plan)
      for (const stage of [0, 1, 2]) {
        if (stage) press('W', 'ArrowRight', 4 / layoutPlane(panel, plan, width).every)
        const labels = Array.from(document.querySelectorAll('.dt2-wb-vec-label'), el =>
          areaOf(Number(el.getAttribute('x')), Number(el.getAttribute('y')), el.getAttribute('text-anchor') as Anchor, el.textContent!))
        expect(labels).toHaveLength(5)
        for (const [i, label] of labels.entries()) expect(hits(label, labels.slice(i + 1))).toBe(0)
      }
    }
  })
  it('同一行的两孔初始重合时合并标签，移动后分开，复位后再合并', () => {
    const graph: PlaneAction = { type: 'plane', id: 'centers', label: '1 格 = 10 mm，W 是右边位置', vectors: [
      { name: 'W', x: 8, y: 0, label: '右边', as: 'point' }, { name: 'd', x: 1, y: 0, label: '右距', as: 'point' },
      { name: 'B', x: 7, y: 0, as: 'point', label: '乙' },
      { name: 'A', combo: [{ of: 'W', by: 1 }, { of: 'd', by: -1 }], as: 'point', label: '甲' },
    ] }
    show(280, [], graph)
    expect(rendered('A')).toBe('乙：甲 (7, 0)')
    expect(rendered('B')).toBe('')
    press('W', 'ArrowRight', 4)
    expect(rendered('A')).toBe('甲 (11, 0)')
    expect(rendered('B')).toBe('乙 (7, 0)')
    act(() => document.querySelector('button')!.click())
    expect(rendered('A')).toBe('乙：甲 (7, 0)')
  })
  it('另一根手指和失去捕获后的位移不能改动当前孔位', () => {
    show(280)
    const base = layoutPlane(panel, [], 280)
    const handle = grip('W')
    Object.assign(handle, { setPointerCapture: () => {} })
    const send = (type: string, pointerId: number, at: number) => act(() => {
      const event = new MouseEvent(type, { bubbles: true, clientX: 40 + base.toX(at) / 2, clientY: 30 + base.toY(0) / 2 })
      handle.dispatchEvent(Object.assign(event, { pointerId }))
    })
    send('pointerdown', 1, 8)
    send('pointermove', 2, 12)
    expect(rendered('W')).toBe('宽度 (8, 0)')
    send('pointerup', 2, 12)
    send('pointermove', 1, 10)
    expect(rendered('W')).toBe('宽度 (10, 0)')
    send('lostpointercapture', 1, 10)
    send('pointermove', 1, 12)
    expect(rendered('W')).toBe('宽度 (10, 0)')
  })
  it('只沿横轴挪动时，原本不在网格上的纵坐标不变。拖动或调系数后组合点仍留在窗内', () => {
    const graph: PlaneAction = { ...panel, vectors: [{ name: 'driver', x: 2, y: 0.37, as: 'point' },
      { name: 'tip', as: 'point', combo: [{ of: 'driver', by: 3 }] }] }
    const { w } = show(390, [], graph)
    press('driver', 'ArrowRight', 4)
    expect(grip('driver').getAttribute('aria-valuetext')).toMatch(/, 0\.37$/)
    const x = Number(vector('tip').querySelector('circle')!.getAttribute('cx'))
    expect(x).toBeLessThanOrEqual(w - 5.5)
    const range = document.querySelector<HTMLInputElement>('input[type=range]')!
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(range, '-3')
      range.dispatchEvent(new Event('input', { bubbles: true }))
    })
    const left = Number(vector('tip').querySelector('circle')!.getAttribute('cx'))
    expect(left).toBeGreaterThanOrEqual(5.5)
    expect(left).toBeLessThan(x)
  })
})
