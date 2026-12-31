/** 示意图里的膜和离子：认得准，别的粗线、别的点不受影响。 */
import { expect, it } from 'vitest'

import { filmName, ionOf, isMembrane, onFilm } from '../../src/client/lecture/views/scene-cell.js'
import { placesOf } from '../../src/model/lecture/scene.js'
import type { ScenePart } from '../../src/model/lecture/scene.js'

const line = (more: Partial<ScenePart>): ScenePart => ({ id: 'l', is: 'line', x: 30, y: 8, x2: 30, y2: 60, thick: true, ...more })

it('写着「膜」的粗线，和编号是 memPre 的，才画成双层膜', () => {
  expect([line({ text: '突触前膜' }), line({ id: 'memPre' }), line({ id: 'memTop' }), line({ text: 'cell membrane' })].map(isMembrane)).toEqual([true, true, true, true])
  expect([line({ text: 'Br' }), line({ id: 'memory' }), line({ id: 'member' }), line({ text: '突触前膜', thick: undefined }), line({ text: '过膜', arrow: true }), line({ text: '薄膜拍打' })].map(isMembrane)).toEqual([false, false, false, false, false, false])
})

it('离子画成小球，几何题里的点还是点', () => {
  const dot = (text: string): string | undefined => ionOf({ id: 'd', is: 'dot', text, x: 1, y: 1 })
  expect(['Ca²⁺', 'Na⁺', 'K+', 'Cl⁻', 'Ca^{2+}', 'NH₄⁺'].map(dot)).toEqual(['Ca', 'Na', 'K', 'Cl', 'Ca', 'NH'])
  expect(['A', 'P₁', '−3', 'O′', 'x+', '焦点'].map(dot)).toEqual([undefined, undefined, undefined, undefined, undefined, undefined])
})

it('膜的名字写在一头外面；圆心在膜上的才画到膜上面', () => {
  expect(filmName({ x: 100, y: 60 }, { x: 100, y: 300 })).toEqual({ x: 100, y: 48 })
  expect(filmName({ x: 100, y: 10 }, { x: 100, y: 300 })).toEqual({ x: 100, y: 324 })
  const parts: ScenePart[] = [line({ id: 'memPost' }), { id: 'r1', is: 'shape', x: 30, y: 29, r: 3 }, { id: 'd1', is: 'shape', x: 44, y: 29, r: 1.8 }]
  expect([...onFilm(parts, placesOf(parts))]).toEqual(['r1'])
})
