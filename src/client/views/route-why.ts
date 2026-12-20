/**
 * 「为什么排在这里」的计算（纯函数）：这一课要补什么、需要先会什么、学完能接着学哪些课。
 * 只整理地图和课表里已有的事实，不替导师编理由，也不推导掌握状态。
 */
import type { ConceptStatus, ConceptView } from '../../model/derive.js'
import type { Edge } from '../../model/schema.js'
import type { Modules } from './outline-ops.js'
import { lessonCode } from './outline-ops.js'

/** 按课序展平的一课。`index` 从 0 开始，`code` 是表格里的编号。 */
export interface RouteLesson {
  readonly index: number
  readonly code: string
  readonly id: string
  readonly title: string
  readonly conceptIds: readonly string[]
}

/** 前置在哪：已经会了、前面的课讲、排在后面的课、大纲里没有。 */
export type PrerequisitePlace =
  | { readonly kind: 'known' | 'missing' }
  | { readonly kind: 'before' | 'after'; readonly code: string }

export interface LessonReasons {
  /** 空表示这一课没有对应的知识点。 */
  readonly covers: ReadonlyArray<{ readonly id: string; readonly label: string; readonly status: ConceptStatus }>
  readonly prerequisites: ReadonlyArray<{ readonly id: string; readonly label: string; readonly place: PrerequisitePlace }>
  readonly leadsTo: readonly RouteLesson[]
}

export function routeLessons(modules: Modules): RouteLesson[] {
  return modules
    .flatMap((mod, mi) => mod.lessons.map(({ id, title, conceptIds }, li) => ({ code: lessonCode(mi, li), id, title, conceptIds })))
    .map((lesson, index) => ({ index, ...lesson }))
}

/** 两端都没归档的前置关系。 */
export function activeEdges(concepts: readonly ConceptView[], edges: readonly Edge[]): Edge[] {
  const active = new Set(concepts.filter((c) => !c.archived).map((c) => c.id))
  return edges.filter((e) => active.has(e.from) && active.has(e.to))
}

/** `concepts` 要包含归档的：历史版本的课可能还引用它们。 */
export function explainLesson(
  lesson: RouteLesson,
  lessons: readonly RouteLesson[],
  concepts: readonly ConceptView[],
  edges: readonly Edge[],
): LessonReasons {
  const byId = new Map(concepts.map((c) => [c.id, c]))
  const own = new Set(lesson.conceptIds)
  const links = activeEdges(concepts, edges)
  const before = lessons.filter((l) => l.index < lesson.index)
  const after = lessons.filter((l) => l.index > lesson.index)

  const placeOf = (concept: ConceptView): PrerequisitePlace => {
    if (concept.status === 'shown') return { kind: 'known' }
    const teaches = (l: RouteLesson): boolean => l.conceptIds.includes(concept.id)
    const earlier = before.find(teaches)
    if (earlier !== undefined) return { kind: 'before', code: earlier.code }
    const later = after.find(teaches)
    return later === undefined ? { kind: 'missing' } : { kind: 'after', code: later.code }
  }

  const prerequisiteIds = new Set(links.filter((e) => own.has(e.to) && !own.has(e.from)).map((e) => e.from))
  const followers = new Set(links.filter((e) => own.has(e.from)).map((e) => e.to))
  const found = (ids: Iterable<string>): ConceptView[] => [...ids].flatMap((id) => byId.get(id) ?? [])

  return {
    covers: found(own).map(({ id, label, status }) => ({ id, label, status })),
    prerequisites: found(prerequisiteIds).map((c) => ({ id: c.id, label: c.label, place: placeOf(c) })),
    leadsTo: after.filter((l) => l.conceptIds.some((id) => followers.has(id))),
  }
}
