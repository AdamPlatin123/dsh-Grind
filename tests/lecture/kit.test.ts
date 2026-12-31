import { describe, expect, it } from 'vitest'

import { shelfHint } from '../../src/host/lecture/live-board.js'
import { drawingNudge } from '../../src/host/lecture/nudge.js'
import type { Element } from '../../src/model/lecture/check.js'
import { Kit } from '../../src/model/lecture/chalk/kit-build.js'
import { filled, formula, shown } from '../../src/model/lecture/chalk/kit-expr.js'
import { stackRun } from '../../src/model/lecture/chalk/kit-moves.js'
import { swap } from '../../src/model/lecture/chalk/kit-parts.js'
import { place } from '../../src/model/lecture/chalk/kit-place.js'
import { materials, materialsIn } from '../../src/model/lecture/chalk/kit-shelf.js'
import type { Input, Material } from '../../src/model/lecture/chalk/kit-types.js'
import { engine } from '../../src/model/lecture/chalk/kit.js'
import { inspect } from '../../src/model/lecture/chalk/state.js'
import type { Chalk, Field, Part } from '../../src/model/lecture/chalk/types.js'
import type { Step } from '../../src/model/lecture/types.js'
import { undrawnMaterial } from '../../src/model/lecture/undrawn.js'

const scene = (parts: Part[], more: Partial<Chalk> = {}): Chalk => ({ type: 'chalk', id: 'k', domain: 'kit', parts, ...more })
const use = (of: string, fields: Record<string, Field> = {}, more: Partial<Chalk> = {}): Chalk => scene([{ id: 'm', kind: 'use', of, ...fields }], more)
const reads = (one: Chalk): Record<string, number> => Object.fromEntries(new Kit(one, true, false).board().reads.map(({ id, value }) => [id, value]))

/** 每次都一样的随机数。 */
const dice = (seed: number) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
const roll = (input: Input, next: () => number): Field => {
  if (input.pick) return input.pick[Math.floor(next() * input.pick.length)]!
  if (input.en !== undefined) return input.en as Field
  if (typeof input.value !== 'number' || input.min === undefined || input.max === undefined) return input.value
  const step = input.step ?? 1, spread = next() < 0.3 ? (next() < 0.5 ? 0 : 1) : next()
  return Math.min(input.max, Number((input.min + Math.round((input.max - input.min) * spread / step) * step).toPrecision(8)))
}

describe('算式', () => {
  it('照数学的写法算，省乘号、比较、条件都认', () => {
    const at = (source: string, values: Record<string, number> = {}): number => formula(source)((name) => values[name])
    expect(at('2x^2-3(x+1)', { x: 2 })).toBe(-1)
    expect(at('-x^2', { x: 3 })).toBe(-9)
    expect(at('if(a<b,a,b)+choose(5,2)', { a: 1, b: 4 })).toBe(11)
    expect(at('sq.b/2', { 'sq.b': 6 })).toBe(3)
    expect(filled('x = {b/2:1}', (one) => at(one, { b: 3 }), shown)).toBe('x = 1.5')
    expect(() => at('a+', { a: 1 })).toThrow()
    expect(() => at('nobody', {})).toThrow()
  })
})

describe('素材库', () => {
  it('名字不重复，每一样都有中英文名、用在哪、能看见什么', () => {
    const all = materials()
    expect(new Set(all.map(({ name }) => name)).size).toBe(all.length)
    for (const { title, shows, inputs } of all) {
      expect(title.every(Boolean)).toBe(true)
      expect(shows.length).toBeLessThan(230)
      for (const input of Object.values(inputs)) expect(Boolean(input.label ?? input.is ?? input.pick)).toBe(true)
    }
  })

  it('英文课上不留中文，标签长了也不叠', () => {
    for (const { name } of materials()) {
      const made = use(name, {}, { example: true }), { end } = new Kit(made, false, false).board()
      for (let at = 0; at <= end; at += 1) {
        const board = new Kit({ ...made, at }, false, false).board()
        expect(board.marks.flatMap((mark) => ('text' in mark ? [mark.text] : [])).concat(board.reads.map(({ text }) => text)).join(' '), name).not.toMatch(/[\u4e00-\u9fff]/)
        for (const w of [350, 640]) expect(place(board, w).clashes, name).toEqual([])
      }
    }
  })

  // 条件换来换去都得画得出来：字不叠，每一步都有东西，遮住时不漏答案
  it.each(materials().map((one) => [one.name, one] as const))('%s 换什么条件都画得对', (name, one: Material) => {
    const next = dice(name.length * 7919 + 17)
    let drawn = 0
    for (let i = 0; i < (Number(process.env.ROLLS) || 24); i += 1) {
      const fields = i === 0 ? {} : Object.fromEntries(Object.entries(one.inputs).map(([key, input]) => [key, roll(input, next)]))
      const made = use(name, fields, { example: true }), problems = engine.check(made)
      if (problems.some((text) => text.startsWith('m (' + name + '): '))) continue
      expect(problems, JSON.stringify(fields)).toEqual([])
      drawn += 1
      const { facts, end = 0 } = engine.study(made, false)
      expect(facts.join(' '), JSON.stringify(fields)).not.toMatch(/NaN|undefined|Infinity|[\u4e00-\u9fff]/)
      const board = new Kit({ ...made, at: end }, false, true).board()
      const paper = place(board, 640)
      expect(paper.items.every((item) => !('x' in item) || (Number.isFinite(item.x) && Number.isFinite(item.y)))).toBe(true)
    }
    expect(drawn).toBeGreaterThan(name.startsWith('sort') ? 1 : 0)
  })
})

/** 图上这一刻真看得见的字。 */
const seen = (one: Chalk, hidden = false): string => new Kit(one, true, hidden).board().marks.flatMap((mark) => (!mark.off && 'text' in mark ? [mark.text] : [])).join(' ')

describe('算得对', () => {
  it.each([
    ['complete-square', { b: 2, c: 8 }, { 'm/full': 9, 'm/root': 2 }],
    ['parabola', { a: 1, b: 2, c: -8 }, { 'm/first': -4, 'm/second': 2, 'm/delta': 36 }],
    ['parabola', { a: 2, b: -5, c: 3 }, { 'm/first': 1, 'm/second': 1.5, 'm/delta': 1 }],
    ['line-circle', { r: 5, d: 3 }, { 'm/count': 2, 'm/chord': 8 }],
    ['normal', { mu: 170, sigma: 6, from: 164, to: 176 }, { 'm/P': 0.6826895 }],
    ['binomial', { n: 10, p: 0.3, from: 2, to: 4 }, { 'm/P': 0.7004233, 'm/mean': 3 }],
    ['lift-scale', { m: 60, g: 9.8, a: 2 }, { 'm/N': 708 }],
    ['speed-time', { v0: 2, a: 1.5, t: 4 }, { 'm/s': 20, 'm/v': 8 }],
    ['page-walk', { address: 4206, bits: [2, 2, 10], entries: [3, 7] }, { 'm/physical': 7278 }],
    ['subnet', { ip: '192.168.10.77', prefix: 26 }, { 'm/hosts': 62 }],
    ['lost-packet', { count: 5, lost: 2, rtt: 100, timeout: 250 }, { 'm/done': 240 }],
    ['sine-wave', { A: 2, w: 2, phi: 'pi/3' }, { 'm/T': Math.PI, 'm/start': -Math.PI / 6 }],
    ['similar-triangles', { part: 4, whole: 6, base: 9 }, { 'm/DE': 6, 'm/areas': 4 / 9 }],
    ['venn', { A: 'A', B: 'B', a: 18, b: 25, both: 8, all: 40 }, { 'm/union': 35, 'm/neither': 5 }],
    ['histogram', { data: [152, 155, 158, 161, 162, 163, 165, 170], from: 150, width: 5, bin: 3 }, { 'm/share': 3 / 8 }],
    ['mean-value', { f: 'x^3-3x', a: -2, b: 2 }, { 'm/k': 1, 'm/c': -1.155 }],
    ['density-cdf', { law: 'uniform', a: 0, b: 10, x: 4 }, { 'm/F': 0.4, 'm/mean': 5 }],
    ['density-cdf', { law: 'exponential', rate: 0.5, x: 2 }, { 'm/F': 1 - Math.exp(-1), 'm/mean': 2 }],
    ['connected-blocks', { m1: 2, m2: 3, F: 10 }, { 'm/a': 2, 'm/T': 4 }],
    ['work-area', { f: '3x', from: 0, to: 4 }, { 'm/W': 24 }],
    ['vertical-loop', { m: 0.5, v: 4, r: 1, g: 9.8 }, { 'm/top': 3.1, 'm/low': 32.5 }],
    ['string-table', { a: 'ABCBDAB', b: 'BDCABA', how: 'lcs' }, { 'm/best': 4 }],
    ['string-table', { a: 'horse', b: 'ros', how: 'edit' }, { 'm/best': 3 }],
    ['disk-head', { start: 53, asks: [98, 183, 37, 122, 14, 124, 65, 67], how: 'fcfs' }, { 'm/total': 640 }],
    ['disk-head', { start: 53, asks: [98, 183, 37, 122, 14, 124, 65, 67], how: 'sstf' }, { 'm/total': 236 }],
    ['disk-head', { start: 53, asks: [98, 183, 37, 122, 14, 124, 65, 67], how: 'look', way: 'up' }, { 'm/total': 299 }],
    ['disk-head', { start: 53, asks: [98, 183, 37, 122, 14, 124, 65, 67], how: 'scan', way: 'up' }, { 'm/total': 331 }],
    ['send-window', { how: 'goback', count: 4, window: 3, lost: 2 }, { 'm/again': 3 }],
    ['send-window', { how: 'selective', count: 4, window: 3, lost: 2 }, { 'm/again': 1 }],
    ['send-window', { how: 'stop', count: 4, lost: 2, rtt: 100, timeout: 160 }, { 'm/again': 1, 'm/done': 560 }],
    ['address-modes', { how: 'indexed', field: 100, reg: 200 }, { 'm/EA': 300, 'm/trips': 1 }],
    ['switch-learning', { ports: 4, frames: ['A>C', 'C>A', 'B>A'] }, { 'm/known': 3 }],
  ] as const)('%s %o', (name, fields, wanted) => {
    const got = reads(use(name, fields as unknown as Record<string, Field>, { example: true }))
    for (const [id, value] of Object.entries(wanted)) expect(got[id], id).toBeCloseTo(value, 5)
  })

  it('省了乘号的 3x 也换得到：导数曲线正好在转弯的地方过零', () => {
    expect(swap('x^3-3x', 'a')).toBe('(a)^3-3(a)')
    const { marks } = new Kit(use('rise-fall', { f: 'x^3-3x', from: -2.5, to: 2.5 }), true, false).board()
    const rate = marks.find(({ id }) => id === 'm/rate')
    const at = (x: number): number => (rate?.k === 'path' ? rate.pts.reduce((best, one) => (Math.abs(one.x - x) < Math.abs(best.x - x) ? one : best)).y : NaN)
    expect(at(0)).toBeCloseTo(-3, 2)
    expect(Math.abs(at(1))).toBeLessThan(0.1)
  })

  it('循环队列绕一圈，满了进不去；单调栈找得到下一个更大的', () => {
    expect(seen(use('ring-queue', { size: 3, run: ['a', 'b', 'c'] }))).toContain('满了，c 进不去')
    expect(engine.check(use('ring-queue', { size: 3, run: ['-'] })).join()).toContain('nothing is left')
    expect(stackRun([5, 2, 4, 6, 1, 3]).at(-1)!.found).toEqual([6, 4, 6, undefined, 3, undefined])
    expect(seen(use('byte-order', { value: '12345678' }))).toMatch(/大端[\s\S]*78 56 34 12/)
  })

  it('子网那张图写出来的网络地址也对', () => {
    expect(seen(use('subnet', { ip: '192.168.10.77', prefix: 26 }))).toContain('192.168.10.64/26')
  })
})

describe('拼图', () => {
  const chase = scene([
    { id: 'ax', kind: 'axes', x: [0, 16], xLabel: 't / s', yLabel: 's / m' }, { id: 'T', kind: 'let', is: '2*v/a' },
    { id: 'car', kind: 'curve', y: 'v*x', text: '货车' }, { id: 'police', kind: 'curve', y: 'a*x^2/2', text: '警车', tone: 'violet' },
    { id: 'meet', kind: 'dot', x: 'T', y: 'v*T', text: '追上 {T} s', tone: 'hot', secret: true }, { id: 'when', kind: 'read', is: 'T', text: '追上要几秒', unit: 's', ask: true },
  ], { vars: [{ name: 'v', label: '货车速度', value: 12, min: 1, max: 40, step: 1 }, { name: 'a', label: '警车加速度', value: 2, min: 0.5, max: 8, step: 0.5 }] })

  it('没有现成素材的题，光用零件也拼得出来，数跟着条件变', () => {
    expect(engine.check(chase)).toEqual([])
    expect(reads(chase)).toEqual({ when: 12 })
    expect(reads({ ...chase, vars: chase.vars!.map((one) => (one.name === 'v' ? { ...one, value: 20 } : one)) })).toEqual({ when: 20 })
    // 车速调大，相遇的地方跑出了导师写的横轴：横轴放宽，曲线也接着画到头
    const far = new Kit({ ...chase, vars: chase.vars!.map((one) => (one.name === 'v' ? { ...one, value: 20 } : one)) }, true, false).board()
    expect(far.frames[0]!.x![1]).toBeGreaterThan(20)
    const car = far.marks.find(({ id }) => id === 'car')
    expect(car?.k === 'path' && car.pts.at(-1)!.x).toBeGreaterThan(20)
  })

  it('素材上面接着加自己的零件，用得到素材的条件', () => {
    const both = scene([{ id: 'm', kind: 'use', of: 'parabola', a: 1, b: 2, c: -8 }, { id: 'low', kind: 'dot', x: '-m.b/2', y: 'm.c-m.b^2/4', text: '最低 {m.c-m.b^2/4}', tone: 'green' }])
    expect(engine.check(both)).toEqual([])
    expect(seen(both)).toContain('最低 −9')
    expect(engine.holds!(both, 'm.root1')).toBe(true)
    expect(String(engine.holds!(both, 'm.nobody'))).toContain('m.root1')
  })

  it('先猜的时候答案不露：点、标注、导师自己写的式子都遮住', () => {
    expect(seen(chase)).toContain('追上 12 s')
    expect(seen(chase, true)).not.toMatch(/追上/)
    const lift = scene([{ id: 'm', kind: 'use', of: 'lift-scale', m: 60, g: 9.8, a: 2 }, { id: 'mine', kind: 'text', x: 0, y: 2.1, text: '示数 {m.m*(m.g+m.a)} N' }])
    expect(seen(lift)).toContain('N = 708 N')
    expect(seen(use('lift-scale', { m: 60, g: 9.8, a: 2 }), true)).toContain('N = ? N')
    expect(seen(use('data-dots', { data: [2, 3, 3, 4, 8] }), true)).not.toContain('平均')
  })

  it('好几个读数时，猜哪一个要点明', () => {
    const asks = { guess: '较大的根是几？' }
    expect(engine.check(use('parabola', { a: 1, b: 2, c: -8 }, asks)).join()).toContain('m.second')
    const told = use('parabola', { a: 1, b: 2, c: -8 }, { ...asks, focus: ['m.second'] })
    expect(engine.check(told)).toEqual([])
    expect(engine.study(told, true).prediction).toMatchObject({ label: 'x₂', value: 2 })
  })

  it('数和算式混着写的一串也收', () => {
    const mixed = use('data-dots', { data: [2, '3', 'n', 4, 8] }, { vars: [{ name: 'n', value: 3, min: 0, max: 9, step: 1 }] })
    expect(inspect(mixed)).toMatchObject({ ok: true })
  })

  it('用一句话改条件，认不出就说能改哪些', () => {
    const now = use('parabola', { a: 1, b: 2, c: -8 }), say = (text: string) => engine.plan({ previous: now, text, zh: true } as never)
    expect(say('把 b 改成 6，c 改成 5')?.steps[0]?.do).toMatchObject({ type: 'revise', target: 'k', set: [{ id: 'm', b: 6, c: 5 }] })
    expect(say('c = -3')?.steps[0]?.do).toMatchObject({ set: [{ id: 'm', c: -3 }] })
    expect(say('变大一点')).toMatchObject({ steps: [], why: expect.stringContaining('a、b、c') })
    const list = engine.plan({ previous: use('data-dots', { data: [2, 3, 8] }), text: '数据换成 3, 1, 2, 9', zh: true } as never)
    expect(list?.steps[0]?.do).toMatchObject({ set: [{ id: 'm', data: [3, 1, 2, 9] }] })
  })
})

describe('导师知道什么时候该有图', () => {
  const said: Step[] = [
    { say: '要解的方程是 $x^2+2x=8$，先移项。', do: { type: 'write', id: 'w1', text: '$$x^2+2x-8=0$$' } },
    { say: '这种方程叫一元二次方程。' }, { say: '两边各加一个数，左边就成了一个完全平方，这叫配方法。' }, { say: '所以配方以后开方，就得到两个根。' },
  ] as Step[]
  const blank = new Map<string, Element>()

  it('讲的东西画得出来，却只有文字：指出哪一步、哪一样、怎么填', () => {
    const found = undrawnMaterial({ kind: 'lesson', title: '配方法', steps: said, onBoard: blank })
    expect(found?.material.name).toBe('complete-square')
    expect(found?.message).toMatch(/kit[\s\S]*complete-square/)
  })

  it('已经画了、只是顺口一提、或者是回答，就不催', () => {
    const drawn = [...said, { say: '看这张图。', do: use('complete-square', { b: 2, c: 8 }) }] as Step[]
    expect(undrawnMaterial({ kind: 'lesson', title: '配方法', steps: drawn, onBoard: blank })).toBeUndefined()
    expect(undrawnMaterial({ kind: 'answer', title: '配方法', steps: said, onBoard: blank })).toBeUndefined()
    const passing = [{ say: '今天讲怎么写实验报告。' }, { say: '先写目的。' }, { say: '误差可以用标准差来写，以后再讲。' }] as Step[]
    expect(undrawnMaterial({ kind: 'lesson', title: '写实验报告', steps: passing, onBoard: blank })).toBeUndefined()
  })

  it('同一样东西一节课最多提两次', () => {
    const nudge = drawingNudge(), part = { kind: 'lesson' as const, title: '配方法', steps: said, onBoard: blank }
    const given = [1, 2, 3].map(() => nudge('课', part, '', []))
    expect(given.slice(0, 2).every(({ bare, undrawn }) => (bare ?? undrawn ?? '').length > 0)).toBe(true)
    expect(given[2]!.undrawn ?? '').not.toContain('complete-square')
  })

  it('备课时按这一节讲什么把素材递过去，卡上点了名的排最前', () => {
    const hint = shelfHint({ title: '一元二次方程', now: '用配方法解方程' } as never, ['projectile'], 3000)
    expect(hint.indexOf('projectile')).toBeGreaterThan(0)
    expect(hint.indexOf('projectile')).toBeLessThan(hint.indexOf('complete-square'))
    expect(shelfHint({ title: '唐诗里的月亮' } as never, [], 3000)).toBe('')
    expect(shelfHint({ title: '一元二次方程' } as never, [], 420).length).toBeLessThanOrEqual(420)
  })

  it('不搭边的话不认：匹配只看这门课真正的说法', () => {
    expect(materialsIn(['我们从这个位置开始读书']).map(({ name }) => name)).toEqual([])
    expect(materialsIn(['虚拟地址怎么查页表']).map(({ name }) => name)).toContain('page-walk')
  })
})
