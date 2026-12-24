import { describe, expect, it } from 'vitest'

import { LESSON, ANSWER } from './lesson.js'
import { checkSteps, elementsOf, salvage } from '../../src/model/lecture/check.js'
import { compileExpr } from '../../src/model/lecture/expr.js'
import { findSnippet, parseInk, unitsOf } from '../../src/model/lecture/ink.js'
import { curveAt, findRoute, layoutDiagram, layoutPlot, tokenSpan, wrapText, wrapValue } from '../../src/model/lecture/layout.js'
import { StepSchema } from '../../src/model/lecture/schema.js'
import { sentencesOf, speechMs } from '../../src/model/lecture/timing.js'
import type { DiagramAction, Step } from '../../src/model/lecture/types.js'
import { checkTex } from '../../src/host/lecture/tools.js'

const plain = (text: string): string => unitsOf(parseInk(text)).map((u) => (u.kind === 'char' ? u.ch : `<${u.tex}>`)).join('')
const check = (steps: Step[], kind: 'lesson' | 'answer' = 'lesson'): string[] => checkSteps({ kind, steps, onBoard: new Map(), checkTex }).map((i) => `${i.step}: ${i.message}`)
const bus: DiagramAction = { type: 'diagram', id: 'bus', nodes: [{ id: 'cpu', label: 'CPU', row: 0, col: 0 }, { id: 'mid', label: '缓存', row: 0, col: 1 }, { id: 'ram', label: '内存', row: 0, col: 2 }], edges: [{ from: 'cpu', to: 'ram' }, { from: 'cpu', to: 'mid' }] }

describe('板书文字', () => {
  it('去掉 Markdown 记号，公式算一个整体', () => {
    expect(plain('**地址**是 $x^2$ 和 `mov`')).toBe('地址是 <x^2> 和 mov')
    expect(parseInk('# 标题\n- 一\n2. 二\n$$a+b$$\n```\nlet a\n```').map((b) => b.kind)).toEqual(['heading', 'bullet', 'number', 'math', 'code'])
  })
  it('还原多转义的换行，但不碰公式里的 \\nabla 和 \\neq', () => {
    expect(parseInk('第一行\\n第二行')).toHaveLength(2)
    expect(plain('$\\nabla f \\neq 0$')).toBe('<\\nabla f \\neq 0>')
  })
  it('没配对的 $ 当普通字，不吞掉后面的内容', () => {
    expect(plain('这本书 $5')).toBe('这本书 $5')
  })
  it('找要圈的字时忽略空格、大小写和记号，跨粗体也找得到', () => {
    const units = unitsOf(parseInk('内存 → CPU：回**数据**，$t = t_1$'))
    expect(findSnippet(units, 'cpu：回数据')).toEqual({ from: 5, to: 11 })
    expect(findSnippet(units, '$t=t_1$')).toEqual({ from: 13, to: 13 })
    expect(findSnippet(units, '硬盘')).toBeNull()
    expect(findSnippet(units, '  ')).toBeNull()
  })
})

describe('算式', () => {
  it.each([['x^2 - 2*x + 2', 3, 5], ['-x^2', 3, -9], ['2^3^2', 0, 512], ['sin(pi/2)*e^0', 0, 1], ['sigmoid(0)', 0, 0.5], ['1/(1+x)', 1, 0.5]])('%s', (source, x, y) => {
    expect(compileExpr(source)(x)).toBeCloseTo(y, 9)
  })
  it.each(['2x', 'x +', 'alert(1)', 'constructor(x)', 'x.y', '(x', 'x;x', '__proto__', ''])('拒绝 %j', (source) => {
    expect(() => compileExpr(source)).toThrow(/cannot read/)
  })
})

describe('检查', () => {
  it('示范课和示范回答全部合格', () => {
    const lesson = LESSON.flatMap((part) => part.steps)
    for (const step of [...lesson, ...ANSWER.steps]) expect(StepSchema.safeParse(step).success).toBe(true)
    let onBoard = new Map() as ReturnType<typeof elementsOf>
    for (const part of [...LESSON, ANSWER]) {
      expect(checkSteps({ kind: part.kind, steps: part.steps, onBoard, checkTex })).toEqual([])
      onBoard = new Map([...onBoard, ...elementsOf([{ steps: part.steps }])])
    }
  })
  it('圈的字不存在时，把原文给模型看', () => {
    expect(check([{ say: '写', do: { type: 'write', id: 'a', text: '发地址' } }, { say: '圈', do: { type: 'mark', target: 'a', snippet: '发数据', style: 'circle' } }]))
      .toEqual(['2: snippet "发数据" is not in "a"; copy it exactly from: "发地址"'])
  })
  it('找出引用、格子、公式、算式和提问位置的错误', () => {
    const issues = check([
      { say: '圈', do: { type: 'mark', target: 'nope', snippet: 'x', style: 'circle' } },
      { say: '图', do: { ...bus, nodes: bus.nodes.map((n) => ({ ...n, col: 0 })) } },
      { say: '走', do: { type: 'send', target: 'bus', from: 'mid', to: 'ram', label: '1' } },
      { say: '公式', do: { type: 'write', id: 'f', text: '$\\frac{1$' } },
      { say: '曲线', do: { type: 'plot', id: 'p', fn: '2x', xMin: 0, xMax: 1 } },
      { say: '点', do: { type: 'point', target: 'p', x: 0.5 } },
      { say: '问', do: { type: 'ask', question: '？' } },
      { say: '读 $x$', do: { type: 'write', id: 'f', text: '重复' } },
    ]).join('\n')
    for (const part of ['1: target "nope" is not a write', '2: nodes "cpu" and "mid" share', '3: no edge joins "mid" and "ram"', '4: formula "\\frac{1" does not typeset', '5: cannot read "2x"', '7: ask must be the final step', '8: say is read aloud', '8: id "f" is already used']) expect(issues).toContain(part)
    expect(issues).not.toContain('6:')
  })
  it('改不对时去掉画不出来的动作，话还在', () => {
    const { steps, dropped } = salvage({ kind: 'lesson', onBoard: new Map(), checkTex, steps: [
      { say: '好的', do: { type: 'write', id: 'a', text: '好' } }, { say: '圈 $这里$', do: { type: 'mark', target: 'a', snippet: '坏', style: 'circle' } },
    ] })
    expect(dropped).toEqual([2])
    expect(steps[1]).toEqual({ say: '圈 这里' })
    expect(steps[0]?.do?.type).toBe('write')
  })
})

describe('排版和时长', () => {
  it('方框不重叠，被挡住的线绕开中间的方框', () => {
    const layout = layoutDiagram(bus, 500)
    const [cpu, mid, ram] = layout.nodes
    expect(cpu!.x + cpu!.w).toBeLessThan(mid!.x)
    expect(mid!.x + mid!.w).toBeLessThan(ram!.x)
    const peak = curveAt(layout.edges[0]!, 0.5)
    expect(peak.y < mid!.y || peak.y > mid!.y + mid!.h).toBe(true)
    for (const { a, b } of layout.edges) for (const p of [a, b]) expect(p.y).toBeGreaterThanOrEqual(0)
    expect(peak.y).toBeGreaterThan(0)
    expect(peak.y).toBeLessThan(layout.height)
  })
  it('后面换上的长值也装得进方框，换值前后方框不变', () => {
    // 真模型试讲时写出来的图：值从「5 号格 = 42」换成长一倍的字
    const action: DiagramAction = { type: 'diagram', id: 'bus', nodes: [
      { id: 'cpu', label: 'CPU', row: 0, col: 0, value: 'x = a[5]' }, { id: 'ram', label: '内存', row: 0, col: 3, value: '5 号格 = 42' },
    ], edges: [{ from: 'cpu', to: 'ram', label: '总线' }] }
    const long = '读出 42；格子仍保留 42'
    for (const width of [300, 420, 560, 760]) {
      const layout = layoutDiagram(action, width, [{ node: 'ram', value: long }])
      const ram = layout.nodes[1]!
      const lines = wrapValue(ram, long)
      expect(lines.join('').replace(/ /g, '')).toBe(long.replace(/ /g, ''))
      expect(lines.length).toBeLessThanOrEqual(ram.valueLines)
      expect(ram.h).toBeGreaterThanOrEqual(58 + (lines.length - 1) * 17)
      for (const line of lines) expect(Array.from(line).reduce((n, ch) => n + (/[\u2e80-\uffef]/.test(ch) ? 13 : 7.8), 0)).toBeLessThanOrEqual(ram.w)
      expect(ram.x + ram.w).toBeLessThanOrEqual(layout.width)
      const route = findRoute(layout, 'cpu', 'ram')!
      const [start, end] = tokenSpan(layout, route, 'cpu', 'ram', 80)
      if (end - start < 1) {
        expect(curveAt(route, end).x + 40).toBeLessThanOrEqual(ram.x)
        expect(curveAt(route, start).x - 40).toBeGreaterThanOrEqual(layout.nodes[0]!.x + layout.nodes[0]!.w)
      }
    }
  })
  it('折行先在空格和标点处断，长词才从中间断', () => {
    expect(wrapText('hello big world', 60, 10)).toEqual(['hello big', 'world'])
    for (const line of wrapText('读出 42；格子仍保留 42', 60, 13)) expect(line).not.toMatch(/^[，。；：、]/)
    expect(wrapText('abcdefghijkl', 36, 10)).toEqual(['abcdef', 'ghijkl'])
    expect(wrapText('', 50, 10)).toEqual([])
  })
  it('反方向发送走同一条线', () => {
    const layout = layoutDiagram(bus, 500)
    const go = findRoute(layout, 'cpu', 'ram')!
    const back = findRoute(layout, 'ram', 'cpu')!
    expect(curveAt(go, 0)).toEqual(curveAt(back, 1))
  })
  it('冲到无穷大的曲线仍然画得出主体', () => {
    const plot = layoutPlot({ type: 'plot', id: 'p', fn: '1/x', xMin: -4, xMax: 4 }, 500)
    expect(plot.points.filter(Boolean).length).toBeGreaterThan(120)
    expect(plot.points.every((p) => p === null || (p.y >= 0 && p.y <= plot.height))).toBe(true)
  })
  it('按句子切开，小数点不算句号', () => {
    expect(sentencesOf('先看这里。圆周率是 3.14 左右！对吗？')).toEqual(['先看这里。', '圆周率是 3.14 左右！', '对吗？'])
    expect(sentencesOf('The value is 3.5 here. Then it moves.')).toEqual(['The value is 3.5 here.', 'Then it moves.'])
    expect(sentencesOf('没有句号')).toEqual(['没有句号'])
  })
  it('语速加倍，时间减半', () => { expect(speechMs('一二三四五六七八九十', 2)).toBeCloseTo(speechMs('一二三四五六七八九十') / 2) })
})
