// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { views } from '../../src/client/lecture/labs/math.js'

function label(name: string, p: Record<string, number>, t: number, zh: boolean, spot: string) {
  const View = views[name]!
  const box = document.createElement('div')
  box.innerHTML = renderToStaticMarkup(<svg><View uid="math" name={name} p={p} t={t} zh={zh} /></svg>)
  return box.querySelector(`[data-spot="${spot}"]`)!.getAttribute('data-name')
}

it('增广矩阵圈到的是系数与右端常数。回代结束后才是未知数的值', () => {
  const p = { rhsA: 5, rhsB: -2, rhsC: 9 }
  expect(label('elimination', p, 0, true, 'r00')).toBe('R1 · x 的系数 2')
  expect(label('elimination', p, 1, false, 'r10')).toBe('R2 · coefficient of x 0')
  expect(label('elimination', p, 1, true, 'r13')).toBe('R2 · 右边 −12')
  expect(label('elimination', p, 6, true, 'sol2')).toBe('x = 1')
})

it('细条面积很小时，圈问保留有效数字，不能把正面积说成 0', () => {
  const p = { endX: 2, parts: 4, sample: 0.05 }
  expect(label('riemann', p, 5, true, 'part0')).toBe('第 1 条 · 宽 0.5，高 0.000625，面积 0.0003125')
  expect(label('riemann', p, 5, false, 'part0')).toBe('Strip 1 · width 0.5, height 0.000625, area 0.0003125')
})
