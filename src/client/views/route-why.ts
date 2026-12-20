/**
 * 「为什么排在这里」的计算（纯函数）：这一课讲什么、需要先会什么、学完能接着学哪些课。
 * 只整理地图和课表里已有的事实，不替导师编理由，也不推导掌握状态。
 *
 * - 「需要先会」和大纲上方的前置提示用同一条规则（`nearestScheduled`）：
 *   提示里说到的前置，只要不是同一课讲的，点开那一课一定找得到。
 * - 「学完才能接着学」从后面各课的「需要先会」反推，两边说法不会对不上。
 */
import type { ConceptStatus, ConceptView } from '../../model/derive.js'
import { nearestScheduled } from '../../model/graph.js'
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

/**
 * 前置在哪：`known` 已经会了，大纲里没排；`reviewed` 已经会了，大纲里也有课讲；
 * `before` 前面的课讲；`after` 排在后面的课；`missing` 大纲里没排。
 */
export type PrerequisitePlace =
  | { readonly kind: 'known' | 'missing' }
  | { readonly kind: 'reviewed' | 'before' | 'after'; readonly code: string }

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
  const links = activeEdges(concepts, edges)
  const scheduled = new Set(lessons.flatMap((l) => l.conceptIds))
  const found = (ids: Iterable<string>): ConceptView[] => [...ids].flatMap((id) => byId.get(id) ?? [])

  /** 本课自己讲的不会问到这里，所以第一个讲它的课不是在前面，就是在后面。 */
  const placeOf = ({ id, status }: ConceptView, index: number): PrerequisitePlace => {
    const taught = lessons.find((l) => l.conceptIds.includes(id))
    if (taught === undefined) return { kind: status === 'shown' ? 'known' : 'missing' }
    const kind = status === 'shown' ? 'reviewed' : taught.index < index ? 'before' : 'after'
    return { kind, code: taught.code }
  }
  /** 直接前置都列，不管排没排课；没排课的再跨过去，加上最近的已排课前置。 */
  const prerequisitesOf = ({ index, conceptIds }: RouteLesson): LessonReasons['prerequisites'] => {
    const own = new Set(conceptIds)
    const direct = links.filter((e) => own.has(e.to)).map((e) => e.from)
    const nearest = conceptIds.flatMap((id) => nearestScheduled(id, links, (other) => scheduled.has(other)))
    const ids = new Set([...direct, ...nearest].filter((id) => !own.has(id)))
    return found(ids).map((c) => ({ id: c.id, label: c.label, place: placeOf(c, index) }))
  }

  return {
    covers: found(new Set(lesson.conceptIds)).map(({ id, label, status }) => ({ id, label, status })),
    prerequisites: prerequisitesOf(lesson),
    leadsTo: lessons.filter((next) =>
      prerequisitesOf(next).some(({ place }) => place.kind === 'before' && place.code === lesson.code)),
  }
}
