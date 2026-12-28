// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { things } from '../../src/client/lecture/circle/spots.js'
import { views } from '../../src/client/lecture/labs/ai.js'
import { views as ensemble } from '../../src/client/lecture/labs/ensemble.js'
import { Flight } from '../../src/client/lecture/physics/flight.js'

it('两次抛球叠在一张图里，能分别圈住 A 的虚线、A 的球和 B 的球', () => {
  const p = { speed: 10, angle: 0, gravity: 10, height: 5 }
  const reference = { ...p, angle: 60 }
  const box = document.createElement('div')
  box.innerHTML = renderToStaticMarkup(<svg data-setup="B">
    <Flight uid="pair" name="projectile" p={p} reference={reference} t={1} zh aim={null} />
  </svg>)
  const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 12, 12))
  try {
    const names = [...things(box, 'solid'), ...things(box, 'line')].map(({ key, name }) => [key, name])
    expect(names).toContainEqual(['A-mv-previous', '[A] θ = 60° · x = 5 m, y = 8.66 m'])
    expect(names).toContainEqual(['A-mv-previous-trail', '[A] 小球飞过的路线 · θ = 60°'])
    expect(names).toContainEqual(['B-mv-ball', '[B] t = 1 s, x = 10 m, y = 0 m'])
    expect(names).toContainEqual(['B-mv-trail', '[B] 小球飞过的路线'])
  } finally { rect.mockRestore() }
})

it('一条线由多段画成时，圈到线身和箭头都能按同一组坐标重新找到，跳过内层独立命名的点', () => {
  const box = document.createElement('div')
  box.innerHTML = '<svg data-setup="A"><g data-spot="edge" data-name="A → B" data-spot-kind="line">' +
    '<g transform="rotate(60)"><line x2="10"/><path d="M10 0L9 1V-1Z"/></g>' +
    '<circle r="3" data-spot="target" data-name="B"/></g></svg>'
  const rect = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 12, 12))
  try {
    expect(things(box, 'line').map(({ el, key, name }) => [el.localName, key, name])).toEqual([
      ['line', 'A-edge:0', '[A] A → B'], ['path', 'A-edge:1', '[A] A → B'],
    ])
    expect(things(box, 'solid').map(({ key, name }) => [key, name])).toEqual([['A-target', '[A] B']])
  } finally { rect.mockRestore() }
})

it('梯度下降的起点放在谷底，图上直接写明不会动；放在别处写条件', () => {
  const Scene = views.descent!
  const shown = (start: number, zh: boolean) => renderToStaticMarkup(<svg>
    <Scene name="descent" p={{ start, rate: 0.25 }} t={3} zh={zh} uid="g" compact />
  </svg>).replace(/<[^>]+>/g, '|')
  expect(shown(0, true)).toContain('起点 0 就在最低点，斜率是 0，不会动')
  expect(shown(0, false)).toContain('no movement')
  expect(shown(3, true)).not.toContain('不会动')
  expect(shown(3, true)).toMatch(/学习率/)
})

it('1 态和 100 万态共用一把尺时，小组不能扣出负宽度，每态的读数仍保留', () => {
  const Scene = ensemble.partitionz!
  for (const lower of [1, 1e6]) {
    const p = { temperature: 300, gap: 0, lower, degeneracy: 1e6 / lower }
    const view = renderToStaticMarkup(<svg><Scene name="partitionz" p={p} t={6} zh uid="test" compact /></svg>)
    expect(view).not.toMatch(/width="-|NaN|Infinity/)
    expect(view.match(/每个态/g)).toHaveLength(2)
  }
})
