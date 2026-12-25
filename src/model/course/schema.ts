/** 课程记录和导师指令的 zod 定义。只给宿主端用，客户端只能 import type。 */
import { z } from 'zod'

import { BOOK_ID, MAX_BOOKS, MAX_PAGES } from '../book/types.js'
import type { CourseBook } from '../book/types.js'
import { LocaleSchema, SAFE_KEY } from '../schema.js'
import type { Course, Quiz } from './types.js'

const Key = z.string().regex(SAFE_KEY)
export const LessonId = z.string().regex(/^l\d+$/)
const PauseId = z.string().min(1).max(160)
export const DaySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
export const CourseKindSchema = z.enum(['review', 'long', 'short'])
export const ANSWER_MAX = 300
export const MAX_ROUNDS = 2
export const MAX_LESSONS = 30

const Told = z.object({ question: z.string().min(1).max(200), answer: z.string().trim().min(1).max(ANSWER_MAX).nullable() })
export const BasicsSchema = z.array(Told).min(1).max(6)

const Options = z.array(z.string().trim().min(1).max(120)).min(2).max(5)
  .refine((options) => new Set(options).size === options.length, 'options must all be different')
const Question = z.strictObject({ question: z.string().trim().min(1).max(200), options: Options, multi: z.boolean().optional() })

const Minutes = z.number().int().min(5).max(90)
const Day = z.number().int().min(1).max(365)
/** 第几张，从 1 数起。 */
const Sheet = z.number().int().min(1).max(MAX_PAGES)
const Pages = z.strictObject({ book: z.string().regex(BOOK_ID, 'must be the id of a material in [Course State]'), from: Sheet, to: Sheet }).refine(({ from, to }) => from <= to, 'from must not be after to')
const Span = z.tuple([Sheet, Sheet]).refine(([from, to]) => from <= to)
/** 开课时带来的：哪几份，勾了哪几张。 */
export const PicksSchema = z.array(z.object({ id: z.string().regex(BOOK_ID), picks: z.array(Span).min(1).max(300) })).min(1).max(MAX_BOOKS)
const CourseBookSchema: z.ZodType<CourseBook> = z.object({
  id: z.string().regex(BOOK_ID), name: z.string(), kind: z.enum(['pdf', 'word', 'slides']), pages: Sheet, shift: z.number().int().nonnegative().optional(),
  chapters: z.array(z.object({ title: z.string(), level: z.union([z.literal(1), z.literal(2)]), from: Sheet, to: Sheet })), picks: z.array(z.tuple([Sheet, Sheet])).min(1),
})
const lessonFields = {
  kind: z.enum(['lesson', 'test']),
  title: z.string().trim().min(1).max(60),
  goal: z.string().trim().min(1).max(200),
  points: z.array(z.string().trim().min(1).max(80)).min(1).max(6),
  minutes: Minutes,
  day: Day,
  unit: z.string().trim().min(1).max(30).optional(),
}
/** 学习者自己加的课只写了标题，目标和要点等上课时由导师补。 */
const loose = { ...lessonFields, goal: z.string().trim().max(200), points: z.array(z.string().trim().min(1).max(80)).max(6) }
const Lesson = z.object({ id: LessonId, ...loose, pages: Pages.optional() })

const Name = z.string().trim().min(1).max(200)
export const SOURCE_TEXT_MAX = 12_000
/** 照着学的材料。那段回答的原文只随第一句话发给导师，不存进课程记录。 */
export const SourceSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('file'), name: Name, path: z.string().min(1).max(1000).regex(/^[^\r\n`]+$/) }),
  z.object({ kind: z.literal('chat'), name: Name, text: z.string().trim().min(1).max(SOURCE_TEXT_MAX) }),
])
export type Source = z.infer<typeof SourceSchema>

export const CourseSchema: z.ZodType<Course> = z.object({
  v: z.literal(1), sessionId: Key, kind: CourseKindSchema, topic: z.string().min(1).max(300), locale: LocaleSchema, createdAt: z.string(),
  source: z.object({ kind: z.enum(['file', 'chat']), name: z.string(), path: z.string().optional() }).optional(),
  books: z.array(CourseBookSchema).max(MAX_BOOKS).optional(),
  basics: BasicsSchema.optional(),
  rounds: z.array(z.object({
    id: Key, askedAt: z.string(), questions: z.array(z.object({ question: z.string(), options: z.array(z.string()), multi: z.boolean().optional() })).min(1),
    answers: z.array(z.string().max(1000).nullable()).optional(), answeredAt: z.string().optional(),
  })),
  plan: z.object({ rev: z.number().int().positive(), note: z.string(), lessons: z.array(Lesson), by: z.enum(['tutor', 'learner']) }).optional(),
  confirmedAt: z.string().optional(), startOn: DaySchema.optional(), lastLesson: z.number().int().nonnegative(), open: LessonId.optional(),
  checking: z.object({ lessonId: LessonId, pauses: z.array(PauseId).min(1) }).optional(),
})
export const QuizSchema: z.ZodType<Quiz> = z.object({
  v: z.literal(1), sessionId: Key, lessonId: LessonId, no: z.number().int().positive(), createdAt: z.string(),
  questions: z.array(z.object({ question: z.string(), options: z.array(z.string()), right: z.number().int().nonnegative(), why: z.string(), point: z.number().int().positive().optional(), pause: PauseId.optional() })).min(1),
  answers: z.array(z.number().int().nonnegative().nullable()), answeredAt: z.string().optional(),
})

/* ------------------------------------------------------- 导师的三个工具 */

export const AskArgsSchema = z.strictObject({ questions: z.array(Question).min(1).max(5) })
export const PlanArgsSchema = z.strictObject({
  note: z.string().trim().min(1).max(300),
  lessons: z.array(z.strictObject({ ...lessonFields, pages: Pages.optional() })).min(1).max(MAX_LESSONS),
})
export type PlanArgs = z.infer<typeof PlanArgsSchema>
export const QuizArgsSchema = z.strictObject({
  lesson: LessonId,
  questions: z.array(z.strictObject({
    question: z.string().trim().min(1).max(400), options: Options,
    answer: z.string().trim().min(1).max(120), why: z.string().trim().min(1).max(400),
    /** 考的是这一节的第几个知识点。 */
    point: z.number().int().min(1).max(6).optional(),
    /** 只在学习者点了「考我这几处」时用：考的是第几处，从 1 数起。 */
    place: z.number().int().min(1).max(5).optional(),
  })).min(2).max(12),
})
export type QuizArgs = z.infer<typeof QuizArgsSchema>

/* ------------------------------------------------------- 学习者改路线 */

/** 整张单子交上来：有编号的是原来的课，没编号的是新加的。 */
export const EditSchema = z.array(z.object({ id: LessonId.optional(), ...loose })).min(1).max(MAX_LESSONS)
export type LessonEdit = z.infer<typeof EditSchema>[number]
