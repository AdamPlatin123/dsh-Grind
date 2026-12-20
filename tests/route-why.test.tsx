/** 「为什么排在这里」：先测计算（`explainLesson`），再测写出来的句子（`LessonWhy`，中英各一遍）。 */
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, describe, expect, it } from 'vitest'

import { fill, getLocale, getText, setLocale, statusLabel } from '../src/client/text.js'
import { LessonWhy } from '../src/client/views/lesson-why.js'
import type { LessonReasons } from '../src/client/views/route-why.js'
import { activeEdges, explainLesson, routeLessons } from '../src/client/views/route-why.js'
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

  it('says a prerequisite is already known, even when the outline also has a lesson for it', () => {
    expect(places(explain('l-d', edges(['known', 'd'])))).toEqual([['known', { kind: 'known' }]])
    const learned = CONCEPTS.map((c) => (c.id === 'a' ? concept('a', 'shown') : c))
    expect(places(explain('l-d', edges(['a', 'd']), learned))).toEqual([['a', { kind: 'known' }]])
  })

  it('only lists direct prerequisites, once each, and leaves out those taught in the same lesson', () => {
    const links = edges(['loose', 'a'], ['a', 'b'], ['a', 'c'], ['b', 'c'])
    expect(explain('l-bc', links).prerequisites.map((p) => p.id)).toEqual(['a'])
  })

  it('has no prerequisites to list when nothing needs to come first', () => {
    expect(explain('l-a', edges(['a', 'd'])).prerequisites).toEqual([])
  })

  it('lists later lessons that directly build on this one, in lesson order', () => {
    expect(explain('l-a', edges(['a', 'e'], ['a', 'b'])).leadsTo.map((l) => l.code)).toEqual(['1.2', '2.3'])
    // 更早的课、隔着别的知识点的课都不算
    expect(explain('l-bc', edges(['b', 'a'], ['b', 'd'], ['d', 'e'])).leadsTo.map((l) => l.code)).toEqual(['2.1'])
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
