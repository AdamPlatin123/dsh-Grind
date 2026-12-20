/**
 * 「为什么排在这里」：先测计算（`explainLesson`），再和大纲上方的提示（`checkBlueprint`）对照，
 * 最后测写出来的句子（`LessonWhy`，中英各一遍）。
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, describe, expect, it } from 'vitest'

import { fill, getLocale, getText, setLocale, statusLabel } from '../src/client/text.js'
import { LessonWhy } from '../src/client/views/lesson-why.js'
import type { LessonReasons } from '../src/client/views/route-why.js'
import { activeEdges, explainLesson, routeLessons } from '../src/client/views/route-why.js'
import { checkBlueprint } from '../src/model/blueprint.js'
import type { ConceptStatus, ConceptView } from '../src/model/derive.js'
import type { Edge } from '../src/model/schema.js'
import type { Modules } from './outline-fixtures.js'
import { lesson } from './outline-fixtures.js'

const concept = (id: string, status: ConceptStatus, extra: Partial<ConceptView> = {}): ConceptView =>
  ({ id, label: `知识点 ${id}`, status, probeCount: 0, evidence: [], ...extra })
const edges = (...pairs: ReadonlyArray<readonly [string, string]>): Edge[] => pairs.map(([from, to]) => ({ from, to }))

/** 1.1 讲 a，1.2 讲 b 和 c，2.1 讲 d，2.2 没有知识点，2.3 讲 e。 */
const MODULES: Modules = [
  { id: 'm-1', title: '一', lessons: [lesson('l-a', 'A 课', 30, ['a']), lesson('l-bc', 'BC 课', 30, ['b', 'c'])] },
  {
    id: 'm-2',
    title: '二',
    lessons: [lesson('l-d', 'D 课', 30, ['d']), lesson('l-none', '复习', 30, []), lesson('l-e', 'E 课', 30, ['e'])],
  },
]
const CONCEPTS = [
  concept('a', 'gap'), concept('b', 'misconception'), concept('c', 'partial'), concept('d', 'unprobed'),
  concept('e', 'claimed'), concept('known', 'shown'), concept('loose', 'gap'),
]

function explain(id: string, links: readonly Edge[], concepts: readonly ConceptView[] = CONCEPTS, modules = MODULES): LessonReasons {
  const lessons = routeLessons(modules)
  return explainLesson(lessons.find((l) => l.id === id)!, lessons, concepts, links)
}
const places = (reasons: LessonReasons) => reasons.prerequisites.map((p) => [p.id, p.place])
const codes = (reasons: LessonReasons) => reasons.leadsTo.map((l) => l.code)
/** 这几个知识点改成「会」。 */
const knowing = (...ids: string[]) => CONCEPTS.map((c) => (ids.includes(c.id) ? concept(c.id, 'shown') : c))
/** 只有一个模块的课表：每项是一课讲的知识点，编号依次是 1.1、1.2……，课的 id 是 l-1、l-2…… */
const table = (...lessons: string[][]): Modules =>
  [{ id: 'm-1', title: '一', lessons: lessons.map((ids, i) => lesson(`l-${i + 1}`, `第 ${i + 1} 课`, 30, ids)) }]

describe('explainLesson', () => {
  it('numbers lessons across modules the way the table does', () => {
    expect(routeLessons(MODULES).map((l) => [l.index, l.code, l.id])).toEqual([
      [0, '1.1', 'l-a'], [1, '1.2', 'l-bc'], [2, '2.1', 'l-d'], [3, '2.2', 'l-none'], [4, '2.3', 'l-e'],
    ])
  })

  it('lists every concept of the lesson with the status the server gave', () => {
    expect(explain('l-bc', []).covers).toEqual([
      { id: 'b', label: '知识点 b', status: 'misconception' },
      { id: 'c', label: '知识点 c', status: 'partial' },
    ])
  })

  it('says a prerequisite is taught in an earlier lesson', () => {
    expect(places(explain('l-d', edges(['a', 'd'])))).toEqual([['a', { kind: 'before', code: '1.1' }]])
  })

  it('says a prerequisite comes in a later lesson', () => {
    expect(places(explain('l-a', edges(['d', 'a'])))).toEqual([['d', { kind: 'after', code: '2.1' }]])
  })

  it('points to the earlier lesson when both an earlier and a later one teach the prerequisite', () => {
    const modules: Modules = [...MODULES, { id: 'm-3', title: '三', lessons: [lesson('l-a2', '再练 A', 30, ['a'])] }]
    expect(places(explain('l-d', edges(['a', 'd']), CONCEPTS, modules))).toEqual([['a', { kind: 'before', code: '1.1' }]])
  })

  it('says a prerequisite is not in the outline', () => {
    expect(places(explain('l-d', edges(['loose', 'd'])))).toEqual([['loose', { kind: 'missing' }]])
  })

  it('says a prerequisite is already known, and where the outline covers it anyway', () => {
    expect(places(explain('l-d', edges(['known', 'd'])))).toEqual([['known', { kind: 'known' }]])
    // 前面的课讲、后面的课讲，说法一样
    expect(places(explain('l-d', edges(['a', 'd']), knowing('a')))).toEqual([['a', { kind: 'reviewed', code: '1.1' }]])
    expect(places(explain('l-a', edges(['d', 'a']), knowing('d')))).toEqual([['d', { kind: 'reviewed', code: '2.1' }]])
  })

  it('does not claim a review lesson on a known concept has to come before others', () => {
    expect(codes(explain('l-a', edges(['a', 'd'])))).toEqual(['2.1'])
    expect(codes(explain('l-a', edges(['a', 'd']), knowing('a')))).toEqual([])
  })

  it('lists a prerequisite once, stops at a scheduled one, and leaves out those taught in the same lesson', () => {
    const links = edges(['loose', 'a'], ['a', 'b'], ['a', 'c'], ['b', 'c'])
    expect(explain('l-bc', links).prerequisites.map((p) => p.id)).toEqual(['a'])
  })

  it('looks past unscheduled prerequisites to the nearest scheduled ones, after all direct ones', () => {
    const one = edges(['a', 'known'], ['known', 'd'], ['e', 'd'])
    expect(places(explain('l-d', one))).toEqual([
      ['known', { kind: 'known' }], ['e', { kind: 'after', code: '2.3' }], ['a', { kind: 'before', code: '1.1' }],
    ])
    expect(codes(explain('l-a', one))).toEqual(['2.1'])
    // 跨过两个：中间那个不是直接前置，不列
    const two = edges(['a', 'loose'], ['loose', 'known'], ['known', 'd'])
    expect(places(explain('l-d', two))).toEqual([['known', { kind: 'known' }], ['a', { kind: 'before', code: '1.1' }]])
    // 学习者把课挪到了前面：提示说「要先学的 d 排得更晚」，这里要找得到 d
    expect(places(explain('l-a', edges(['d', 'known'], ['known', 'a'])))).toEqual([
      ['known', { kind: 'known' }], ['d', { kind: 'after', code: '2.1' }],
    ])
  })

  it('does not list a concept of the same lesson found behind an unscheduled one', () => {
    expect(places(explain('l-bc', edges(['b', 'known'], ['known', 'c'])))).toEqual([['known', { kind: 'known' }]])
  })

  it('credits only the first of two lessons that teach the same prerequisite', () => {
    const twice = table(['a'], ['a'], ['d'])
    const links = edges(['a', 'd'])
    expect(places(explain('l-3', links, CONCEPTS, twice))).toEqual([['a', { kind: 'before', code: '1.1' }]])
    expect(codes(explain('l-1', links, CONCEPTS, twice))).toEqual(['1.3'])
    expect(codes(explain('l-2', links, CONCEPTS, twice))).toEqual([])
  })

  it('has no prerequisites to list when nothing needs to come first', () => {
    expect(explain('l-a', edges(['a', 'd'])).prerequisites).toEqual([])
  })

  it('lists later lessons that build on this one, in lesson order', () => {
    expect(codes(explain('l-a', edges(['a', 'e'], ['a', 'b'])))).toEqual(['1.2', '2.3'])
    // 更早的课、中间还隔着一课的都不算
    expect(codes(explain('l-bc', edges(['b', 'a'], ['b', 'd'], ['d', 'e'])))).toEqual(['2.1'])
    expect(explain('l-e', edges(['a', 'e'])).leadsTo).toEqual([])
  })

  it('has nothing to say for a lesson without concepts', () => {
    expect(explain('l-none', edges(['a', 'd']))).toEqual({ covers: [], prerequisites: [], leadsTo: [] })
  })

  it('ignores links that touch an archived concept, but still names it when an old version teaches it', () => {
    const archived = CONCEPTS.map((c) => (c.id === 'a' ? { ...c, archived: true } : c))
    const links = edges(['a', 'd'], ['loose', 'd'])
    expect(activeEdges(archived, links)).toEqual(edges(['loose', 'd']))
    expect(explain('l-d', links, archived).prerequisites.map((p) => p.id)).toEqual(['loose'])
    expect(explain('l-a', links, archived)).toEqual({
      covers: [{ id: 'a', label: '知识点 a', status: 'gap' }], prerequisites: [], leadsTo: [],
    })
  })
})

describe('agreement across the board', () => {
  const MAP = [
    concept('a', 'gap'), concept('x', 'shown'), concept('y', 'unprobed'), concept('b', 'partial'),
    concept('c', 'misconception'), concept('v', 'shown'),
  ]
  const LINKS = edges(['a', 'x'], ['x', 'b'], ['x', 'y'], ['y', 'c'], ['v', 'b'], ['b', 'c'])
  /** 有的漏排 x、y，有的前置排反，有的同一课里讲前后两个，有的一个知识点讲两遍。 */
  const TABLES = [
    table(['a'], ['b'], ['c']),
    table(['b'], ['a']),
    table(['c'], ['a']),
    table(['c'], ['b'], ['v'], ['a']),
    table(['v'], ['b', 'a'], ['c']),
    table(['c', 'a'], ['b'], ['a']),
    table(['y'], ['x'], ['a'], ['b', 'c'], ['v']),
    table(['a'], ['x', 'v'], ['a', 'y'], ['b'], ['c']),
  ]

  it('names every prerequisite that the notes above the outline complain about', () => {
    let compared = 0
    for (const modules of TABLES) {
      const conceptsOf = new Map(routeLessons(modules).map((l) => [l.id, l.conceptIds]))
      for (const { code, lessonId, prerequisiteId } of checkBlueprint(modules, { concepts: MAP, edges: LINKS }, 'learner').warnings) {
        if (code !== 'prerequisite-order' || conceptsOf.get(lessonId!)!.includes(prerequisiteId!)) continue
        expect(explain(lessonId!, LINKS, MAP, modules).prerequisites.map((p) => p.id)).toContain(prerequisiteId)
        compared += 1
      }
    }
    expect(compared).toBeGreaterThan(5)
  })

  it('says A leads to B exactly when B says it needs something taught in A', () => {
    let linked = 0
    for (const modules of TABLES) {
      const lessons = routeLessons(modules)
      for (const a of lessons) {
        for (const b of lessons) {
          const leads = codes(explain(a.id, LINKS, MAP, modules)).includes(b.code)
          const needs = explain(b.id, LINKS, MAP, modules).prerequisites
            .some(({ place }) => place.kind === 'before' && place.code === a.code)
          expect(leads, `${a.conceptIds} → ${b.conceptIds}`).toBe(needs)
          if (leads) linked += 1
        }
      }
    }
    expect(linked).toBeGreaterThan(3)
  })
})

const initialLocale = getLocale()
afterAll(() => setLocale(initialLocale))

for (const locale of ['zh', 'en'] as const) {
  describe(`LessonWhy (${locale})`, () => {
    const copy = getText(locale)
    const text = (id: string, links: readonly Edge[], modules = MODULES): string => {
      setLocale(locale)
      const lessons = routeLessons(modules)
      const html = renderToStaticMarkup(
        <LessonWhy lesson={lessons.find((l) => l.id === id)!} lessons={lessons} concepts={CONCEPTS} edges={links} />,
      )
      return html.replace(/<[^>]+>/g, '|').replace(/&#x27;/g, '\'').replace(/\|+/g, '|')
    }

    it('writes where each prerequisite stands', () => {
      const links = edges(['known', 'd'], ['a', 'd'], ['e', 'd'], ['loose', 'd'])
      const shown = text('l-d', links)
      expect(shown).toContain(`|${copy.whyTitle}|${copy.whyCovers}|知识点 d |${statusLabel(copy, 'unprobed')}|`)
      const expected = locale === 'zh'
        ? ['知识点 known|（你已经会了）', '知识点 a|（1.1 讲）', '知识点 e|（排在后面的 2.3）', '知识点 loose|（大纲里没排）']
        : ['知识点 known| (you already know this)', '知识点 a| (taught in 1.1)', '知识点 e| (comes later, in 2.3)', '知识点 loose| (not in the outline)']
      for (const part of expected) expect(shown).toContain(part)
      expect(shown).not.toContain(copy.whyLeadsTo)
      // 已经会了，大纲里又排了一课
      const reviewing: Modules = [...MODULES, { id: 'm-3', title: '三', lessons: [lesson('l-known', '复习', 30, ['known'])] }]
      expect(text('l-d', links, reviewing)).toContain(locale === 'zh'
        ? '知识点 known|（你已经会了，3.1 也会讲）'
        : '知识点 known| (you already know this; 3.1 also covers it)')
    })

    it('says so when nothing comes first, and when the lesson has no concepts', () => {
      expect(text('l-a', [])).toContain(`|${copy.prerequisitesLabel}|${copy.whyNoPrerequisites}|`)
      expect(text('l-none', [])).toBe(`|${copy.whyTitle}|${copy.whyNoConcepts}|`)
    })

    it('names at most four lessons it leads to, then only the total', () => {
      const build = (n: number): Modules => [{
        id: 'm-1',
        title: '一',
        lessons: [lesson('l-a', 'A 课', 30, ['a']), ...Array.from({ length: n }, (_, i) => lesson(`l-${i}`, `后续 ${i}`, 30, ['d']))],
      }]
      const four = text('l-a', edges(['a', 'd']), build(4))
      expect(four).toContain('|1.5| |后续 3|')
      expect(four).not.toContain(fill(copy.whyMoreLessons, { n: 4 }))
      const five = text('l-a', edges(['a', 'd']), build(5))
      expect(five).toContain('|1.5| |后续 3|')
      expect(five).not.toContain('后续 4')
      expect(five).toContain(`|${fill(copy.whyMoreLessons, { n: 5 })}|`)
    })
  })
}
