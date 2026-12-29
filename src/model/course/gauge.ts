/**
 * 复习之前先看看忘了多少：每一大块一道题，只问第一步做什么。答完分成几堆，导师照着带他过一遍。
 *
 * - 这不是考试，不算分。选对的先当还记得，选错的当有点忘，想不起来的当忘光了；分得不对，学习者自己挪。
 * - 前面的想不起来，要靠它的后面几块就不问了，直接当忘了。
 * - 说一点没学过的人不用这一步，照旧从头教。
 */
import { isNewcomer } from './types.js'
import type { Course, CourseView, PlanLesson } from './types.js'

/** 还记得、有点忘、忘光了。一节课带得多深也是这三种。 */
export type Depth = 'kept' | 'rusty' | 'lost'
export const DEPTHS: readonly Depth[] = ['kept', 'rusty', 'lost']
/** `out`：学习者说这一块不考。 */
export type Heap = Depth | 'out'

export interface Block {
  id: string
  name: string
  question: string
  options: string[]
  right: number
  /** 第一步为什么是它。看结果时给他看，考前那一页也用它。 */
  why: string
  /** 想不起来这几块，这一块就做不了。只写排在前面的。 */
  needs?: string[] | undefined
  /** 往年卷子上的哪个考点。 */
  topic?: string | undefined
  /** 选了第几项。null 是想不起来了，没有就是没答。 */
  said?: number | null | undefined
  /** 学习者自己挪到了哪一堆。 */
  moved?: Heap | undefined
}
export interface Gauge {
  blocks: Block[]
  /** 学习者补的一句：还考什么。 */
  more?: string | undefined
  /** 后面的不答了，没答的都按有点忘来讲。 */
  skippedAt?: string | undefined
  /** 学习者说就照这个排。 */
  settledAt?: string | undefined
}

/** 每种大约带多久，单位分钟。估的，只用来告诉学习者大概要多少时间。 */
export const DEPTH_MINUTES: Readonly<Record<Depth, number>> = { kept: 2, rusty: 6, lost: 12 }

/** 这门课排课之前要不要先看看忘了多少。标准题还没答时也算要，导师好趁那时候先出题。升级以前已经答过摸底题的，照旧直接排课。 */
export const wantsGauge = (course: Course): boolean =>
  course.kind === 'review' && !course.plan && !course.gauge?.settledAt && !course.intakeSkippedAt && course.rounds.length === 0 && !isNewcomer(course)
export const gaugeDue = (course: Course): boolean => course.basics !== undefined && wantsGauge(course)

/** 带了往年卷子的，只看学习者挑了的那几摞。 */
export const blocksOf = ({ gauge, exam }: Pick<Course, 'gauge' | 'exam'>): Block[] =>
  (gauge?.blocks ?? []).filter(({ topic }) => topic === undefined || !exam?.picked || exam.picked.includes(topic))

/** 因为前面的想不起来，就没问的那几块。 */
export function unreached(blocks: readonly Block[]): ReadonlySet<string> {
  const stuck = new Set<string>()
  const out = new Set<string>()
  for (const { id, needs = [], said } of blocks) {
    if (said === undefined && needs.some((one) => stuck.has(one))) out.add(id)
    if (said === null || out.has(id)) stuck.add(id)
  }
  return out
}

export function heapOf(block: Block, missed: ReadonlySet<string>): Heap {
  if (block.moved) return block.moved
  if (block.said === undefined) return missed.has(block.id) ? 'lost' : 'rusty'
  return block.said === null ? 'lost' : block.said === block.right ? 'kept' : 'rusty'
}
export interface Placed { readonly block: Block; readonly heap: Heap; /** 没问，因为前面有一块想不起来。 */ readonly guessed: boolean }
export function placed(course: Pick<Course, 'gauge' | 'exam'>): Placed[] {
  const blocks = blocksOf(course)
  const missed = unreached(blocks)
  return blocks.map((block) => ({ block, heap: heapOf(block, missed), guessed: missed.has(block.id) }))
}

/** 接下来该问哪一块。都问完了，或者说了后面的不答了，就没有。 */
export function nextBlock(course: Pick<Course, 'gauge' | 'exam'>): Block | undefined {
  if (!course.gauge || course.gauge.skippedAt) return undefined
  const blocks = blocksOf(course)
  const missed = unreached(blocks)
  return blocks.find(({ id, said }) => said === undefined && !missed.has(id))
}
export const minutesOf = (list: readonly { readonly heap: Heap }[]): number => list.reduce((sum, { heap }) => sum + (heap === 'out' ? 0 : DEPTH_MINUTES[heap]), 0)

/** 带着过一遍的那种课：听完就算过完，做不做题随他。 */
export const isWalk = ({ depth }: Pick<PlanLesson, 'depth'>): boolean => depth !== undefined
/** 这一节现在讲多细。 */
export const depthNow = ({ depth, pace }: Pick<PlanLesson, 'depth' | 'pace'>): Depth | undefined => pace ?? depth
/** 嫌慢就一带而过，没跟上就再细一层。 */
export const paced = (depth: Depth, to: 'faster' | 'slower'): Depth => (to === 'faster' ? 'kept' : depth === 'kept' ? 'rusty' : 'lost')

/** 考前那一页上的一块：什么样的题、第一步做什么、为什么；当时选错了的，写上选成了什么。 */
export interface FirstStep { readonly name: string; readonly question: string; readonly step: string; readonly why: string; readonly mixed?: string }
/** 过完了的那几块，照带的先后。 */
export function firstSteps({ course, lessons }: Pick<CourseView, 'course' | 'lessons'>): FirstStep[] {
  const blocks = blocksOf(course)
  return [...new Set(lessons.flatMap(({ done, blocks: own = [] }) => (done ? own : [])))].flatMap((id) => {
    const block = blocks.find((one) => one.id === id)
    if (!block) return []
    const { name, question, options, right, why, said } = block
    return [{ name, question, step: options[right]!, why, ...(typeof said === 'number' && said !== right ? { mixed: options[said]! } : {}) }]
  })
}

/** 过了这么多节，下一节开头先回头问几个前面的。 */
const EVERY = 3
/** 这一节开头要回头问哪几块：前面刚过的几节里，忘得多的先问。不用问就是空的。 */
export function askBack(lessons: readonly PlanLesson[], id: string, blocks: readonly Block[]): Block[] {
  const walks = lessons.filter(isWalk)
  const at = walks.findIndex((lesson) => lesson.id === id)
  if (at <= 0 || at % EVERY !== 0) return []
  const back = walks.slice(at - EVERY, at).flatMap(({ depth, blocks: own = [] }) => own.map((block) => ({ block, order: DEPTHS.indexOf(depth!) })))
  return back.sort((a, b) => b.order - a.order).flatMap(({ block }) => blocks.find((one) => one.id === block) ?? []).slice(0, EVERY)
}
