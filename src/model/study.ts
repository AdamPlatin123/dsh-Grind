/**
 * 学习主题：一个对话就是一个主题。新主题都是一门课（`course/`）；更早的主题有一堂白板课（教学）或一份诊断（复习考试），照样能打开。
 *
 * - 主页列表、顶部的模式开关和宿主端的规则切换都认这里的 `StudyMode`。
 * - 摘要只摆事实（讲到第几段、答了几题），不评价学得怎么样。
 */
import { z } from 'zod'

import type { CourseKind, CoursePhase, CourseView } from './course/types.js'
import type { GoalPhase, GoalView } from './derive.js'
import { summarizeLecture } from './lecture/guide.js'
import type { LectureSummary } from './lecture/guide.js'
import type { LectureView } from './lecture/types.js'
import { LocaleSchema, SAFE_KEY } from './schema.js'
import type { Locale } from './schema.js'

export const StudyModeSchema = z.enum(['teach', 'review', 'course'])
export type StudyMode = z.infer<typeof StudyModeSchema>

/** 每个对话记一条：现在是哪种模式，上次什么时候学的。 */
export const StudyRecordSchema = z.object({
  v: z.literal(1), sessionId: z.string().regex(SAFE_KEY), mode: StudyModeSchema, openedAt: z.string(),
})
export type StudyRecord = z.infer<typeof StudyRecordSchema>

export type TeachSummary = LectureSummary
export interface ReviewSummary {
  readonly phase: GoalPhase
  readonly answered: number
  /** 有一题在等学习者回答。 */
  readonly pending: boolean
}
/** 某一天做过的事：白板上听了几步，答了几题。 */
export interface ActivityDay { readonly date: string; readonly steps: number; readonly answers: number }

export interface CourseSummary {
  readonly kind: CourseKind
  readonly phase: CoursePhase
  readonly total: number
  readonly done: number
  /** 接下来那一节：第几节、叫什么、开始过没有。 */
  readonly next?: { readonly no: number; readonly title: string; readonly started: boolean }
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
  readonly course: CourseSummary | null
}

function summarizeCourse({ course, phase, lessons, next }: CourseView): CourseSummary {
  const at = lessons.findIndex(({ id }) => id === next)
  const lesson = lessons[at]
  return {
    kind: course.kind, phase, total: lessons.length, done: lessons.filter(({ done }) => done).length,
    ...(lesson ? { next: { no: at + 1, title: lesson.title, started: lesson.started } } : {}),
  }
}

export function summarizeTopic(input: {
  readonly sessionId: string
  readonly mode: StudyMode
  readonly record: StudyRecord | undefined
  readonly lecture: LectureView | undefined
  readonly goal: GoalView | undefined
  readonly course?: CourseView | undefined
}): StudyTopic | undefined {
  const { sessionId, mode, record, lecture, goal, course } = input
  if (course) {
    const { topic, locale, createdAt } = course.course
    return { sessionId, mode, title: topic, locale, lastAt: record && record.openedAt > createdAt ? record.openedAt : createdAt, teach: null, review: null, course: summarizeCourse(course) }
  }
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
    course: null,
  }
}
