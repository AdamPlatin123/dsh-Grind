import { describe, expect, it } from 'vitest'

import { checkGrow } from '../../src/model/lecture/scene-check.js'
import { grown, placesOf, tagsOf } from '../../src/model/lecture/scene.js'
import type { ScenePart } from '../../src/model/lecture/scene.js'
import { unpictured } from '../../src/model/lecture/pictured.js'
import { pipeRoute, wareBox } from '../../src/model/lecture/ware.js'

const still: ScenePart[] = [
  { id: 'f', is: 'ware', ware: 'distilling-flask', x: 24, y: 30, fill: 0.45, text: '蒸馏烧瓶' },
  { id: 't', is: 'ware', ware: 'thermometer', on: 'f-neck', text: '温度计' },
  { id: 'c', is: 'ware', ware: 'condenser', on: 'f-arm', text: '冷凝管' },
  { id: 'a', is: 'ware', ware: 'adapter', on: 'c-out' },
  { id: 'r', is: 'ware', ware: 'conical-flask', on: 'a-out', fill: 0.2 },
]

describe('实验仪器自己拼到一起', () => {
  it('一件接一件，口对着口', () => {
    expect(checkGrow([], { add: still })).toEqual([])
    const parts = grown([], { add: still })
    const at = placesOf(parts)
    expect(at.get('t-bulb')).toMatchObject({ x: expect.closeTo(at.get('f-neck')!.x), y: expect.closeTo(at.get('f-neck')!.y) })
    expect(at.get('c-top')).toMatchObject({ x: expect.closeTo(at.get('f-arm')!.x), y: expect.closeTo(at.get('f-arm')!.y) })
    // 冷凝管往下斜：进水口比出水口低，接液瓶在最右边
    expect(at.get('c-water-in')!.y).toBeGreaterThan(at.get('c-water-out')!.y)
    expect(at.get('r')!.x).toBeGreaterThan(at.get('c-out')!.x)
  })

  it('温度计能从支管口挪到液体里，名字跟着走', () => {
    const before = grown([], { add: still })
    expect(checkGrow(before, { change: [{ id: 't', on: 'f-liquid' }] })).toEqual([])
    const after = grown(before, { change: [{ id: 't', on: 'f-liquid' }, { id: 'f', text: '烧瓶' }] })
    const at = placesOf(after)
    expect(at.get('t-bulb')!.y).toBeCloseTo(at.get('f-liquid')!.y)
    expect(after.find(({ id }) => id === 'f-name')?.text).toBe('烧瓶')
    expect(tagsOf(after).get('t-name')).toBeDefined()
    expect(grown(after, { change: [{ id: 't', look: 'gone' }] }).some(({ id }) => id.startsWith('t'))).toBe(false)
  })

  it('接错地方说得清：该接在口上，挪到没有的口也退回', () => {
    expect(checkGrow([], { add: [still[0]!, { id: 't', is: 'ware', ware: 'thermometer', on: 'f' }] }).join()).toContain('f-mouth')
    expect(checkGrow([], { add: [still[0]!, { id: 't', is: 'ware', ware: 'thermometer', on: 'f-side' }] }).join()).toContain('f-side')
    expect(checkGrow(grown([], { add: still }), { change: [{ id: 't', on: 'f-side' }] }).join()).toContain('f-side')
    expect(checkGrow([], { add: [{ id: 'flask', is: 'shape', x: 25, y: 45, r: 12 }] }).join()).toContain('distilling-flask')
  })

  it('一根进、一根出的两根导管不叠在一起；倒扣的瓶子从下面绕进去', () => {
    const wash: ScenePart[] = [
      { id: 'a', is: 'ware', ware: 'flask', x: 16, y: 38 }, { id: 'b', is: 'ware', ware: 'bottle', x: 45, y: 50 }, { id: 'c', is: 'ware', ware: 'bottle', x: 75, y: 50 },
      { id: 'p', is: 'pipe', from: 'a-mouth', to: 'b-liquid' }, { id: 'q', is: 'pipe', from: 'b-mouth', to: 'c-liquid' },
    ]
    expect(checkGrow([], { add: wash })).toEqual([])
    const parts = grown([], { add: wash })
    const route = (id: string) => pipeRoute(parts.find((one) => one.id === id)!, parts, placesOf(parts))
    expect(route('q')[0]!.x - route('p').at(-1)!.x).toBeGreaterThan(2)
    const over = grown([], { add: [{ id: 'g', is: 'ware', ware: 'bottle', x: 70, y: 40, turn: 180 }, { id: 't', is: 'ware', ware: 'test-tube', x: 20, y: 20, turn: 80 }, { id: 'p', is: 'pipe', from: 't-mouth', to: 'g-mouth' }] })
    const places = placesOf(over)
    const box = wareBox(over[0]!, places.get('g')!)
    expect(Math.max(...pipeRoute(over.at(-1)!, over, places).map(({ y }) => y))).toBeGreaterThan(box.y + box.h)
  })

  it('说到装置却只有字，提醒画出来', () => {
    const steps = [{ say: '温度计的水银球要放在支管口旁边，蒸气从这里进冷凝管。' }, { say: '把它插进烧瓶的液体里，温度计读的就是液体。', do: { type: 'write', id: 'n', text: '水银球在支管口' } }]
    expect(unpictured({ kind: 'lesson', steps: steps as never, onBoard: new Map() })).toContain('ware')
  })
})
