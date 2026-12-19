import { describe, expect, it } from 'vitest'

import { checkBlueprint, fallbackBlueprint } from '../src/model/blueprint.js'
import type { Edge, Goal } from '../src/model/schema.js'

const goal: Goal = {
  v: 1, id: 'g1', text: 'Learn caching', locale: 'en', createdAt: '2026-12-19T00:00:00Z',
  intake: {}, diagnosisEndedByLearner: true,
}
const concept = (id: string) => ({ id, label: id, status: 'gap' as const })
const chain = (ids: string[]) => ids.slice(1).map((to, i) => ({ from: ids[i]!, to }))

function expectGroups(ids: string[], edges: Edge[], expected: string[][]) {
  const map = { goal, concepts: ids.map(concept), edges }
  const draft = fallbackBlueprint(map)
  expect(draft).toEqual(fallbackBlueprint(map))
  expect(draft).toMatchObject(expected.map((group, i) => ({
    id: `m-${i + 1}`, title: group.join(', '),
    lessons: group.map(id => ({ id: `l-${id}`, title: id, conceptIds: [id], minutes: 30 })),
  })))
  expect(checkBlueprint(draft, map)).toEqual({ errors: [], warnings: [] })
  expect(checkBlueprint(draft, map, 'fallback')).toEqual({ errors: [], warnings: [] })
}

describe('fallback module grouping', () => {
  it('balances a straight chain in prerequisite order even when concepts are supplied backwards', () => {
    const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g']
    expectGroups([...ids].reverse(), chain(ids), [['a', 'b', 'c'], ['d', 'e'], ['f', 'g']])
  })

  it('keeps a wide shallow layer together', () => {
    const peers = ['b', 'c', 'd', 'e', 'f', 'g']
    expectGroups(['a', ...peers], peers.map(to => ({ from: 'a', to })), [['a'], peers])
  })

  it('keeps the branching and joining points of a diamond separate', () => {
    const edges = [...chain(['a', 'b', 'd']), ...chain(['a', 'c', 'd'])]
    expectGroups(['a', 'b', 'c', 'd'], edges, [['a'], ['b', 'c'], ['d']])
  })

  it('shares the remaining seven modules evenly across 35 levels after two roots', () => {
    const roots = ['a', 'b']
    const tail = Array.from({ length: 35 }, (_, i) => `c${i + 1}`)
    const edges = [...roots.map(from => ({ from, to: 'c1' })), ...chain(tail)]
    const groups = Array.from({ length: 7 }, (_, i) => tail.slice(i * 5, i * 5 + 5))
    expectGroups([...roots, ...tail], edges, [roots, ...groups])
  })

  it('avoids singleton tails from the first four-lesson chain through the 40-concept limit', () => {
    for (let n = 4; n <= 40; n++) {
      const ids = Array.from({ length: n }, (_, i) => `c${i + 1}`)
      const map = { goal, concepts: ids.map(concept), edges: chain(ids) }
      const draft = fallbackBlueprint(map)
      const sizes = draft.map(module => module.lessons.length)
      expect(sizes.length).toBe(Math.min(8, Math.ceil(n / 3)))
      expect(Math.min(...sizes)).toBeGreaterThanOrEqual(2)
      expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1)
      expect(draft.flatMap(module => module.lessons.flatMap(lesson => lesson.conceptIds))).toEqual(ids)
      expect(checkBlueprint(draft, map)).toEqual({ errors: [], warnings: [] })
    }
  })
})

describe('fallback module titles', () => {
  it.each([
    ['zh', '、', 59],
    ['en', ', ', 58],
  ] as const)('keeps a title of exactly 120 characters including the %s separator', (locale, join, length) => {
    const a = 'A'.repeat(60)
    const b = 'B'.repeat(length)
    const concepts = [{ ...concept('a'), label: a }, { ...concept('b'), label: b }]
    const map = { goal: { ...goal, locale }, concepts, edges: [] }
    const draft = fallbackBlueprint(map)
    expect(draft[0]?.title).toBe(a + join + b)
    expect(draft[0]?.title).toHaveLength(120)
    expect(checkBlueprint(draft, map).errors).toEqual([])
  })

  it('stops at C when its separator would exceed 120, without skipping ahead to D or losing lessons', () => {
    const labels = ['A'.repeat(50), 'B'.repeat(50), 'C'.repeat(17), 'D']
    const concepts = labels.map(label => ({ ...concept(label[0]!.toLowerCase()), label }))
    const map = { goal, concepts, edges: [] }
    const draft = fallbackBlueprint(map)
    expect(draft[0]?.title).toBe(labels.slice(0, 2).join(', '))
    expect(draft[0]?.lessons.map(lesson => lesson.title)).toEqual(labels)
    expect(checkBlueprint(draft, map).errors).toEqual([])
  })
})
