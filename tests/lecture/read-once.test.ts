import { describe, expect, it } from 'vitest'

import { captionOf, tracksOf } from '../../src/client/lecture/views/plot-dot.js'
import { calledAs } from '../../src/client/lecture/views/terms.js'
import { layoutPlot } from '../../src/model/lecture/layout.js'
import { shownOf } from '../../src/model/lecture/said.js'
import type { PlotAction, PointAction } from '../../src/model/lecture/types.js'

describe('同一个数、同一个记号只写一遍', () => {
  const action = { type: 'plot', id: 'v', fn: '10*x/(1+x)', xMin: 0, xMax: 40 } as PlotAction
  const plot = layoutPlot(action, 600)
  const caption = (x: number, label?: string, held = false): string => {
    const point = { type: 'point', target: 'v', x, ...(label ? { label } : {}) } as PointAction
    const [track] = tracksOf([{ action: point, beat: 0 }] as unknown as Parameters<typeof tracksOf>[0])
    return captionOf(plot, track!, { x, y: plot.fn(x) }, held)
  }
  it('点的标签已经说了两个数，后面不再跟坐标；没说全的才跟，小数只写看得出的几位', () => {
    expect(caption(20, '20 → 9.5')).toBe('20 → 9.5')
    expect(caption(20, '第三组')).toBe('第三组  (20, 9.52)')
    expect(caption(20)).toBe('(20, 9.52)')
    expect(caption(20, '20 → 9.4')).toContain('(20, 9.52)')
    expect(caption(20, '20 → 9.5', true)).toBe('(20, 9.52)')
  })
  it('定义里写了「记作 Vmax」，公式就写进这句话里', () => {
    expect(calledAs('初速率趋近的上限，记作 Vmax。', 'V_{\\max}')).toBe('初速率趋近的上限，记作 $V_{\\max}$。')
    expect(calledAs('测得的反应速率，记作 v。', 'v')).toBe('测得的反应速率，记作 $v$。')
    expect(calledAs('对角线元素之和，记作 tr(A)。', '\\operatorname{tr}(A)=\\sum a_{ii}')).toBeUndefined()
    expect(calledAs('初速率趋近的上限。', 'V_{\\max}')).toBeUndefined()
  })
  it('图号、页码、日期里的短横不是减号；真在算的还是算式', () => {
    for (const text of ['你圈出的图 5-1 会抬高', '第 2-3 页讲过', '每天 2-3 小时', '2026-12-31 那天', '用式 (3-1) 算']) expect(shownOf(text)).toBe(text)
    expect(shownOf('算 5-1 等于 4')).toBe('算 $5 - 1 = 4$')
    expect(shownOf('把 x=3-1 代入')).toBe('把 $x = 3 - 1$ 代入')
  })
})
