import { describe, expect, it } from 'vitest'

import { captionOf, tracksOf } from '../../src/client/lecture/views/plot-dot.js'
import { endName } from '../../src/client/lecture/views/plot-names.js'
import { written } from '../../src/model/lecture/bits.js'
import { plainMath } from '../../src/model/lecture/labels.js'
import { layoutPlot } from '../../src/model/lecture/layout.js'
import { dollared } from '../../src/model/lecture/loose.js'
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
    expect(written({ def: '初速率趋近的上限，记作 Vmax。', tex: 'V_{\\max}' })).toEqual({ def: '初速率趋近的上限，记作 $V_{\\max}$。' })
    expect(written({ def: '测得的反应速率，记作 v。', tex: 'v' })).toEqual({ def: '测得的反应速率，记作 $v$。' })
    expect(written({ def: '米氏方程中的常数 Km，数值等于初速率达到一半时的底物浓度。', tex: 'K_m' })).toEqual({ def: '米氏方程中的常数 $K_m$，数值等于初速率达到一半时的底物浓度。' })
    expect(written({ def: '常数 $K_m$，单位与浓度相同。', tex: 'K_{m}' })).toEqual({ def: '常数 $K_m$，单位与浓度相同。' })
    expect(written({ def: '电流通过电阻时的电压降。', tex: 'U=IR' }).tex).toBe('U=IR')
    expect(written({ def: '对角线元素之和，记作 tr(A)。', tex: '\\operatorname{tr}(A)=\\sum a_{ii}' }).tex).toBe('\\operatorname{tr}(A)=\\sum a_{ii}')
    expect(written({ def: '初速率趋近的上限。', tex: 'V_{\\max}' }).tex).toBe('V_{\\max}')
  })
  it('定义末尾平着写的那条式子，和底下排好的分式是同一条，只留排好的', () => {
    const one = { def: '描述初速率与底物浓度关系的方程：v = Vmax[S]/(Km+[S])。', tex: 'v=\\frac{V_{\\max}[S]}{K_m+[S]}' }
    expect(written(one)).toEqual({ def: '描述初速率与底物浓度关系的方程。', tex: one.tex })
  })
  it('Vmax、Km、VBE 在话里也放低下标，和公式里一个样子；公里、代码、别的词不动', () => {
    expect(dollared('把 10.8 当成 Vmax')).toBe('把 10.8 当成 $V_{\\mathrm{max}}$')
    expect(dollared('代入 Vmax、Km 与 [S]')).toBe('代入 $V_{\\mathrm{max}}$、$K_m$ 与 [S]')
    expect(dollared('上限升到 2Vmax')).toBe('上限升到 2$V_{\\mathrm{max}}$')
    expect(dollared('VBE 约 0.7 V')).toBe('$V_{\\mathrm{BE}}$ 约 0.7 V')
    for (const text of ['跑了 10 Km', '跑了 10Km', '`Vmax = 3`', '已经写成 $V_{\\max}$ 了', 'Vine 和 Kmy', 'Vin.ts', '-Vin']) expect(dollared(text)).toBe(text)
    expect(plainMath('无抑制剂：Vmax = 10，Km = 4')).toBe('无抑制剂：V_(max) = 10，K_(m) = 4')
  })
  it('两条线挨着时，名字贴着自己那条，不隔着别人', () => {
    const plot = layoutPlot({ type: 'plot', id: 'v', fn: '10*x/(4+x)', xMin: 0, xMax: 64 } as PlotAction, 600, ['10*x/(8+x)'])
    const lower = plot.extra[0]!.points, end = lower.findLast((point) => point !== null)!
    const name = endName(plot, lower, '加入竞争性抑制剂后：Vmax 仍为 10')!
    expect(name.area.top).toBeGreaterThan(end.y)
  })
  it('图号、页码、日期里的短横不是减号；真在算的还是算式', () => {
    for (const text of ['你圈出的图 5-1 会抬高', '第 2-3 页讲过', '每天 2-3 小时', '2026-12-31 那天', '用式 (3-1) 算']) expect(shownOf(text)).toBe(text)
    expect(shownOf('算 5-1 等于 4')).toBe('算 $5 - 1 = 4$')
    expect(shownOf('把 x=3-1 代入')).toBe('把 $x = 3 - 1$ 代入')
  })
})
