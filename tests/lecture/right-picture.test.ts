/** 真课里挑出来的毛病：树画反了没人拦、字叠字也要导师重写、对的二进制被当成算错、没说出专业词就想不起该画什么。 */
import { describe, expect, it } from 'vitest'
import { checkGrow } from '../../src/model/lecture/scene-check.js'
import { cross, outside, placesOf, rectOf, tagsOf, type ScenePart } from '../../src/model/lecture/scene.js'
import { sideless, undrawnMaterial } from '../../src/model/lecture/undrawn.js'
import { wrongSums } from '../../src/model/sums/check.js'
import { heapRun, treeRun, walkRun, treeOf } from '../../src/model/lecture/chalk/kit-trees.js'
import type { Element } from '../../src/model/lecture/check.js'
import type { Step } from '../../src/model/lecture/types.js'

const graph = { type: 'chalk', id: 'tree', domain: 'graph', parts: [{ id: 'a', kind: 'vertex', label: '30' }, { id: 'w', kind: 'walk', directed: true, view: 'graph', algorithm: 'none' }] } as unknown as Element

describe('二叉树要用分得出左右的图', () => {
  it('讲左右孩子却拿点线图画，说清楚换哪一样', () => {
    const say = '28 比 25 大，所以它是 25 的右孩子。'
    expect(sideless({ title: '插入 28 之后', steps: [{ say, do: graph }] as Step[], onBoard: new Map() })).toMatch(/no left and right[\s\S]*binary-tree/)
    expect(sideless({ title: '平衡二叉树', steps: [{ say, do: { type: 'revise', target: 'tree', set: [] } }] as unknown as Step[], onBoard: new Map([['tree', graph]]) })).toMatch(/search-tree/)
  })
  it('真的在讲图论就不管', () => {
    expect(sideless({ title: '最短路', steps: [{ say: '从 A 出发，先到最近的 B。', do: graph }] as Step[], onBoard: new Map() })).toBeUndefined()
  })
  it('小的总在左、大的总在右，转完还是', () => {
    for (const { root } of treeRun([50, 30, 70, 20, 40, 35, 45, 60, 80, 10], 'avl')) {
      const order = walkRun(root, 'in').map(({ id }) => Number(id))
      expect(order).toEqual([...order].sort((a, b) => a - b))
    }
    expect(walkRun(treeOf(['A', 'B', 'C', 'D', 'E', '-', 'F']), 'post').map(({ name }) => name).join('')).toBe('DEBFCA')
    const heap = heapRun([4, 10, 3, 5, 1, 8, 7], 'max', 'build', 0).at(-1)!.row
    expect(heap.every((v, i) => i === 0 || v <= heap[Math.floor((i - 1) / 2)]!)).toBe(true)
  })
})

describe('手画的图', () => {
  const words = (id: string, text: string, x: number, y: number): ScenePart => ({ id, is: 'text', text, x, y })
  it('字压着字、压着点、伸出画布，自己挪开，不退给导师', () => {
    const parts: ScenePart[] = [{ id: 'B', is: 'dot', text: 'B', x: 70, y: 60 }, words('base', '梯脚离墙 6 米', 71, 61), words('more', '再往外滑 2 米', 72, 62), words('edge', '梯子顶端往下降了多少', 97, 20)]
    expect(checkGrow([], { add: parts })).toEqual([])
    const places = placesOf(parts), tags = tagsOf(parts, places), at = parts.map((part) => rectOf(part, tags.get(part.id) ?? places.get(part.id)!))
    at.forEach((one, i) => { expect(outside(one)).toBeLessThan(one.w * one.h * 0.04); at.slice(i + 1).forEach((two) => expect(cross(one, two)).toBeLessThan(Math.min(one.w * one.h, two.w * two.h) * 0.12)) })
  })
})

describe('该有图的时候想得起来', () => {
  const plain = (say: string): Step => ({ say })
  const steps = [plain('15 除以 7 余 1，先看 1 号格。'), plain('22 除以 7 也余 1，那一格已经有数了。'), plain('往后找空位。')]
  it('还没说出专业词，按题目也想得起', () => {
    const topic = '哈希表长度是 7，依次放 15、22、8，最后各放在哪'
    expect(undrawnMaterial({ kind: 'lesson', title: '先给 15 找个位置', steps, onBoard: new Map(), topic })?.material.name).toBe('hash-probe')
    expect(undrawnMaterial({ kind: 'lesson', title: '先给 15 找个位置', steps, onBoard: new Map([['tree', graph]]), topic })).toBeUndefined()
    expect(undrawnMaterial({ kind: 'lesson', title: '先给 15 找个位置', steps, onBoard: new Map() })).toBeUndefined()
  })
})

describe('十进制和它的二进制', () => {
  it('相等的不当成算错，不等的照样说', () => {
    expect(wrongSums('128 = 10000000')).toEqual([])
    expect(wrongSums('6.75 = 110.11')).toEqual([])
    expect(wrongSums('129 = 10000000')).toHaveLength(1)
  })
})
