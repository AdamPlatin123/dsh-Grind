// @vitest-environment jsdom
import katex from 'katex'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { LecturePlayer } from '../../src/client/lecture/player.js'
import { Board } from '../../src/client/lecture/views/board.js'
import { getLocale, setLocale } from '../../src/client/text.js'
import { checkSteps } from '../../src/model/lecture/check.js'
import { StepSchema } from '../../src/model/lecture/schema.js'
import type { Segment } from '../../src/model/lecture/types.js'
import { sketchVisual } from '../../src/model/lecture/visual/sketch.js'

const checkTex = (tex: string) => {
  try { katex.renderToString(tex, { throwOnError: true }); return null } catch (error) { return String(error) }
}

type Sample = [kind: string, line: string, selector: string, count: number, models?: string[]]
const samples: Sample[] = [
  ['timeline', '请把现在完成时表示的时间范围画在时间线上。', '[data-part="relevance"][data-look="ghost"] path', 1],
  ['micro', '画出光电效应中遏止电压与入射光频率的关系，标出阈频。', '[data-part="allowed"] [marker-end]', 1],
  ['micro', '在 PN 结两边加正向电压，观察耗尽层变窄。', '[data-part="biasedBand"] path', 1],
  ['geometry', '画向量 u=(2,1) 和 v=(1,3)，沿着 u 的末端平移 v。', '.dt2-wb-vec-head', 3],
  ['distribution', '画出正态分布曲线，标出均值。', '[data-part^="pdf"] path', 16],
  ['space', '画出日食、月食时太阳地球月亮的位置。', '.dt2-wb-scene-shape', 6],
  ['function', '画出 $y=x^2+2x$ 的图像。', '.dt2-wb-curve', 1],
  ['geometry', '在坐标系中标出点 A(-2,3) 和 B(1,0)。', '.dt2-wb-vec-head', 2],
  ['geometry', '画出圆 O 的切线和半径，切点为 P。', '[data-part="contact"]', 1],
  ['force', '沿斜面把重力分解成两个分量。', '.dt2-wb-scene-line [marker-end]', 3],
  ['micro', '把水分子的键角和孤对电子标出来。', '.dt2-wb-angle', 1],
  ['structure', '把新节点插入链表，指针先指向原后继。', '.dt2-wb-edge', 3],
  ['structure', 'Draw the front and rear of a FIFO queue.', '.dt2-wb-scene-line [marker-end]', 2],
  ['timing', '画出上升沿采样的 D 触发器的建立时间和保持时间。', '[data-part="event"]', 1],
  ['process', '画出“She reads books.”的主谓宾结构。', '.dt2-wb-node-value', 3],
  ['process', '客户端先发送请求，再由服务器返回数据。', '[data-part="response"]', 1],
  ['timeline', '画出时间轴：1919年五四运动，1911年辛亥革命。', '.dt2-wb-timeline li', 2],
  ['timeline', 'Draw a timeline of the surrender dates in 1945.', '.dt2-lab', 1, ['surrender']],
  ['map', '在地图上标出麦哲伦船队的航线。', '.dt2-lab', 1, ['voyage']],
  ['distribution', '画柱状图：甲班有24人，乙班有26人。', '.dt2-wb-bar-track', 2],
  ['timing', '时钟上升沿采样 D，Q 随后翻转。', '[data-part="new"]', 1],
  ['micro', '有丝分裂时，姐妹染色单体向两极分离。', '.dt2-wb-scene-line [marker-end]', 2],
  ['micro', '画出 CH₄ 的空间构型。', '.dt2-lab', 1, ['vsepr']],
  ['space', '画出单位正方体过中心、法向量为 (1,1,1) 的截面。', '.dt2-lab', 1, ['cubeplane']],
]

it.each(samples)('真实 StepSchema、checkSteps 与 LecturePlayer 白板渲染 %s · %s', (kind, say, selector, count, models = []) => {
  const zh = /[\u4e00-\u9fff]/.test(say)
  const step = StepSchema.parse({ say, do: sketchVisual(kind, models, say, [], 'figure', zh) })
  expect(step.do, say).toBeDefined()
  expect(checkSteps({ steps: [step], kind: 'lesson', onBoard: new Map(), checkTex })).toEqual([])
  const segment: Segment = { v: 1, id: 's1', sessionId: 's', seq: 1, kind: 'lesson', title: 'Test', steps: [step], createdAt: '2026-12-29T00:00:00.000Z' }
  const locale = getLocale()
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  const scroll = Element.prototype.scrollTo
  Element.prototype.scrollTo = () => undefined
  const box = document.body.appendChild(document.createElement('div'))
  const root = createRoot(box)
  try {
    setLocale(zh ? 'zh' : 'en')
    const player = new LecturePlayer()
    player.load([segment], { segmentId: 's1', step: 0 })
    act(() => root.render(<Board player={player} view={player.getView()} onReply={async () => undefined} />))
    expect(box.querySelectorAll(selector), box.textContent ?? say).toHaveLength(count)
    expect(box.innerHTML).not.toMatch(/NaN|Infinity|outside the supported range|题设超出可演示的范围/)
    if (step.do?.type === 'scene') {
      for (const part of step.do.parts) expect(box.querySelector('[data-part="' + part.id + '"]')).toBeTruthy()
    }
    if (step.do?.type === 'plane' && step.do.vectors.some(v => v.name === 'shift')) {
      const arrow = (id: string, selector: string) => box.querySelector('[data-vector="' + id + '"] ' + selector)!
      const suffix = (id: string) => arrow(id, 'text').textContent!.split('(').at(-1)!
      const path = () => arrow('shift', '.dt2-wb-vec').getAttribute('d')
      const nudge = (id: string) => {
        act(() => { arrow(id, '[role="slider"]').dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowRight' })) })
      }
      const initial = path(), components = suffix('v')
      expect(box.querySelectorAll('.dt2-wb-grab')).toHaveLength(2)
      expect(suffix('shift')).toBe(components)
      nudge('u')
      const next = path()
      expect(next).not.toBe(initial)
      expect(suffix('shift')).toBe(components)
      nudge('v')
      expect(path()).not.toBe(next)
      expect(suffix('shift')).toBe(suffix('v'))
      expect(suffix('shift')).not.toBe(components)
      act(() => box.querySelector<HTMLButtonElement>('.dt2-wb-play button')!.click())
      expect(path()).toBe(initial)
    }
    if (step.do?.type === 'molecule') {
      expect(box.querySelectorAll('[role="slider"]')).toHaveLength(2)
      expect(box.textContent).toContain('104.5')
      const angle = box.querySelector<HTMLButtonElement>('[data-dt2-wb-show="angle"]')!
      act(() => angle.click())
      expect(box.querySelector('.dt2-wb-angle')).toBeNull()
    }
  } finally {
    act(() => root.unmount())
    box.remove()
    setLocale(locale)
    Element.prototype.scrollTo = scroll
    vi.unstubAllGlobals()
  }
})
