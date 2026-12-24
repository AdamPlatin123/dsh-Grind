/**
 * 学习主题：一个对话就是一个主题，可以同时有一堂白板课（教学）和一份诊断（复习考试）。
 *
 * - 主页列表、顶部的模式开关和宿主端的规则切换都认这里的 `StudyMode`。
 * - 摘要只摆事实（讲到第几段、答了几题），不评价学得怎么样。
 */
import { z } from 'zod'

import type { GoalPhase, GoalView } from './derive.js'
import { progressOf } from './lecture/guide.js'
import type { LectureView } from './lecture/types.js'
import { LocaleSchema, SAFE_KEY } from './schema.js'
import type { Locale } from './schema.js'

export const StudyModeSchema = z.enum(['teach', 'review'])
export type StudyMode = z.infer<typeof StudyModeSchema>

/** 每个对话记一条：现在是哪种模式，上次什么时候学的。 */
export const StudyRecordSchema = z.object({
  v: z.literal(1), sessionId: z.string().regex(SAFE_KEY), mode: StudyModeSchema, openedAt: z.string(),
})
export type StudyRecord = z.infer<typeof StudyRecordSchema>

export interface TeachSummary {
  /** 讲到第几段、那一段的标题。还没开始听就没有。 */
  readonly at?: { readonly part: number; readonly title: string }
  /** 至少备好了一段课。 */
  readonly ready: boolean
  /** 最后一段已经听完。 */
  readonly finished: boolean
}
export interface ReviewSummary {
  readonly phase: GoalPhase
  readonly answered: number
  /** 有一题在等学习者回答。 */
  readonly pending: boolean
}
export interface StudyTopic {
  readonly sessionId: string
  readonly title: string
  readonly background?: string
  readonly locale: Locale
  readonly mode: StudyMode
  readonly lastAt: string
  readonly teach: TeachSummary | null
  readonly review: ReviewSummary | null
}

function summarizeLecture(view: LectureView): TeachSummary {
  const lessons = view.segments.filter(({ kind, dropped }) => kind === 'lesson' && !dropped)
  const { current } = progressOf(view)
  const last = lessons.find((segment) => segment.last)
  const cursor = view.lecture.cursor
  return {
    ready: lessons.length > 0,
    ...(current === undefined ? {} : { at: { part: lessons.filter(({ seq }) => seq <= current.seq).length, title: current.title } }),
    finished: last !== undefined && cursor?.segmentId === last.id && cursor.step === last.steps.length - 1,
  }
}

export function summarizeTopic(input: {
  readonly sessionId: string
  readonly mode: StudyMode
  readonly record: StudyRecord | undefined
  readonly lecture: LectureView | undefined
  readonly goal: GoalView | undefined
}): StudyTopic | undefined {
  const { sessionId, mode, record, lecture, goal } = input
  const lesson = lecture?.lecture
  // 两边都开过时，标题用先开的那个
  const first = lesson && (!goal || lesson.createdAt <= goal.goal.createdAt)
    ? { title: lesson.topic, background: lesson.background, locale: lesson.locale }
    : goal && { title: goal.goal.text, background: goal.goal.intake.background?.text, locale: goal.goal.locale }
  if (!first) return undefined
  const background = first.background ?? lesson?.background ?? goal?.goal.intake.background?.text
  const times = [
    record?.openedAt, lesson?.createdAt, lecture?.segments.at(-1)?.createdAt,
    goal?.goal.createdAt, ...(goal?.probes ?? []).flatMap(({ askedAt, answer }) => [askedAt, answer?.at]),
  ].filter((at): at is string => at !== undefined)
  return {
    sessionId, mode, title: first.title, locale: first.locale,
    ...(background === undefined ? {} : { background }),
    lastAt: times.reduce((a, b) => (a > b ? a : b)),
    teach: lecture ? summarizeLecture(lecture) : null,
    review: goal ? { phase: goal.phase, answered: goal.probes.filter(({ answer }) => answer !== undefined).length, pending: goal.pendingProbe !== null } : null,
  }
}
