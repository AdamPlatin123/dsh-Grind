/** 方框配图：对得上才配；月亮亮的一半朝着太阳；拿不准就不画。 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { ThingArt } from '../../src/client/ui/things.js'
import { layoutDiagram } from '../../src/model/lecture/layout.js'
import { lightAngle, THINGS, thingsOf } from '../../src/model/lecture/things.js'
import type { DiagramAction } from '../../src/model/lecture/types.js'

const boxes = (...labels: (string | [string, string, number, number])[]): DiagramAction => ({
  type: 'diagram', id: 'd', edges: [],
  nodes: labels.map((one, i) => (typeof one === 'string' ? { id: `n${i}`, label: one, row: 0, col: i } : { id: `n${i}`, label: one[0], value: one[1], row: one[2], col: one[3] })),
})
const drawn = (action: DiagramAction): (string | undefined)[] => action.nodes.map(({ id }) => thingsOf(action).get(id))

describe('方框配什么图', () => {
  it('名字整个对上才配，中英文都认；差一点的只写字', () => {
    expect(drawn(boxes('CPU', '内存', 'RAM', 'Processor', '台灯＝太阳'))).toEqual(['cpu', 'ram', 'ram', 'cpu', 'lamp'])
    expect(drawn(boxes('CPU 寄存器', '地球影子', '人均收入', '原点', 'memory'))).toEqual([undefined, undefined, undefined, undefined, undefined])
  })
  it('写代码的课里，「树」不是真的树', () => {
    expect(drawn(boxes('水', '树'))).toEqual(['drop', 'tree'])
    expect(drawn(boxes('树', '根节点', '子树'))).toEqual([undefined, undefined, undefined])
  })
  it('一个名字只对一样东西，图和名单对得上', () => {
    expect(drawn(boxes('电脑', '手机', '服务器', '文件', '钱', '商店'))).toEqual(['laptop', 'phone', 'server', 'file', 'coins', 'shop'])
    expect(drawn(boxes('Factory', 'Bank', 'Ice', '云', '文件夹'))).toEqual(['factory', 'bank', 'ice', 'cloud', undefined])
  })
  it('「我们」在讲天上的事时是抬头看天的人，别的课里是一群人', () => {
    expect(drawn(boxes('太阳', '我们'))).toEqual(['sun', 'ground'])
    expect(drawn(boxes('学校', '我们'))).toEqual([undefined, 'people'])
  })
  it('讲月食、影子，或者图上没有太阳，就不画月亮', () => {
    expect(drawn(boxes('太阳', '月亮', '地球'))).toEqual(['sun', 'moon', 'earth'])
    expect(drawn(boxes('太阳', '地球', ['月亮', '走进地影', 0, 2]))).toEqual(['sun', 'earth', undefined])
    expect(drawn(boxes('月亮', '地球'))).toEqual([undefined, 'earth'])
    const later = boxes('太阳', '月亮')
    expect(thingsOf(later, [{ value: '发生月食' }]).has('n1')).toBe(false)
  })
})

describe('月亮亮哪边', () => {
  const angle = (sun: [number, number], moon: [number, number]): number => {
    const { nodes, things } = layoutDiagram(boxes(['太阳', '', ...sun], ['月亮', '', ...moon]), 700)
    return Math.round(lightAngle(nodes, things, 'n1')!)
  }
  it('太阳在哪个方向，就亮哪边', () => {
    expect(Math.abs(angle([0, 0], [0, 2]))).toBe(180)
    expect(angle([0, 2], [0, 0])).toBe(0)
    expect(angle([0, 0], [2, 0])).toBe(-90)
    expect(angle([2, 0], [0, 0])).toBe(90)
  })
  it('没转的时候亮的是右半边', () => {
    expect(renderToStaticMarkup(<svg><ThingArt thing="moon" x={0} y={0} /></svg>)).toContain('d="M0 -23A23 23 0 0 1 0 23Z"')
  })
})

it('每样东西都画得出来，读屏时跳过', () => {
  for (const thing of THINGS) expect(renderToStaticMarkup(<svg><ThingArt thing={thing} x={0} y={0} /></svg>), thing).toMatch(new RegExp(`data-dt2-thing="${thing}" aria-hidden="true"`))
})

it('有图的方框高一截，没图的照旧，字和图不叠在一起', () => {
  const { nodes: [cpu, bus] } = layoutDiagram(boxes('CPU', '总线'), 600)
  expect(cpu!.h - bus!.h).toBe(56)
  expect(cpu!.w).toBeGreaterThanOrEqual(92)
})
