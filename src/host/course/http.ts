/** 课程界面用的接口：开课、答摸底题、改路线、开一节课、做小测。学习者做的每件事都从这里进来。 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { z } from 'zod'

import { ANSWER_MAX, BasicsSchema, CourseKindSchema, DaySchema, EditSchema, LessonId } from '../../model/course/schema.js'
import { lessonKey } from '../../model/course/types.js'
import type { CourseView } from '../../model/course/types.js'
import { LocaleSchema, SAFE_KEY } from '../../model/schema.js'
import type { WakeResult } from '../lecture/prompt.js'
import type { LectureStore } from '../lecture/store.js'
import { guarded } from '../trust-fence.js'
import { CourseError } from './store.js'
import type { CourseStore } from './store.js'

export const COURSE_PREFIX = '/diagnostic-tutor/course'
const MAX_BODY = 64 * 1024

export interface CourseHttpDeps {
  readonly store: CourseStore
  readonly lectures: LectureStore | undefined
  readonly wake: (sessionId: string, text: string) => WakeResult
  readonly running: (sessionId: string) => boolean
  /** 学习者答了一题，记进当天的活跃度。 */
  readonly onAnswer?: (count: number) => void
}

const Session = z.object({ sessionId: z.string().regex(SAFE_KEY) })
const Lesson = Session.extend({ lessonId: LessonId })
const Start = Session.extend({ kind: CourseKindSchema, topic: z.string().trim().min(1).max(300), locale: LocaleSchema })
const Basics = Session.extend({ answers: BasicsSchema })
const Answers = Session.extend({ roundId: z.string().regex(SAFE_KEY), answers: z.array(z.string().trim().min(1).max(ANSWER_MAX * 2).nullable()).min(1).max(5) })
const Edit = Session.extend({ rev: z.number().int().positive(), lessons: EditSchema })
const Request = Session.extend({ request: z.string().trim().min(1).max(500) })
const Confirm = Session.extend({ rev: z.number().int().positive(), today: DaySchema })
const QuizAnswer = Lesson.extend({ no: z.number().int().positive(), index: z.number().int().nonnegative(), choice: z.number().int().nonnegative().nullable() })

function send(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(body))
}
const fail = (res: ServerResponse, status: number, code: string, message: string): void => send(res, status, { ok: false, error: { code, message } })

async function readBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of req as AsyncIterable<Buffer>) {
    size += chunk.length
    if (size > MAX_BODY) throw new CourseError('invalid-input', 'request body is too large')
    chunks.push(chunk)
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') as unknown } catch { throw new CourseError('invalid-input', 'request body is not JSON') }
}

/** 叫导师的话会出现在对话里，用学习者自己的语言写。 */
const say = ({ course }: CourseView, zh: string, en: string): string => (course.locale === 'zh' ? zh : en)
const KIND_NAMES = { short: ['短时间搞懂它', 'understand it quickly'], long: ['长期自学', 'study it long-term'], review: ['复习，准备考试', 'review it for an exam'] } as const

export function createCourseHandler({ store, lectures, wake, running, onAnswer }: CourseHttpDeps): ReturnType<typeof guarded> {
  type Extra = Partial<WakeResult>
  const reply = (sessionId: string, extra: Extra = {}): Record<string, unknown> =>
    ({ ok: true, view: store.view(sessionId) ?? null, tutorRunning: running(sessionId) || extra.prompted === true, ...extra })
  /** 两边都答完了，就请导师排课。 */
  const planIfReady = (view: CourseView): Extra =>
    (view.phase === 'planning' ? wake(view.course.sessionId, say(view, '我都答完了，请按我的回答排课。', 'I have answered everything. Please plan the course.')) : {})
  const askQuiz = (view: CourseView, lessonId: string): Extra => {
    const at = view.lessons.findIndex(({ id }) => id === lessonId)
    const lesson = view.lessons[at]
    if (!lesson || (lesson.quiz && !lesson.quiz.done)) return {}
    const name = say(view, `第 ${at + 1} 节「${lesson.title}」`, `lesson ${at + 1}, "${lesson.title}"`)
    return wake(view.course.sessionId, lesson.quiz
      ? say(view, `请给${name}再出一份新的小测。`, `Please make another quiz for ${name}.`)
      : lesson.kind === 'test' ? say(view, `我来做${name}，请出题。`, `I am ready for ${name}. Please write the questions.`)
        : say(view, `请出${name}的小测。`, `Please make the quiz for ${name}.`))
  }

  const routes: Record<string, (body: unknown) => Promise<Record<string, unknown>>> = {
    '/start': async (body) => {
      const input = Start.parse(body)
      const view = await store.start(input)
      const [zh, en] = KIND_NAMES[input.kind]
      return reply(input.sessionId, wake(input.sessionId, say(view, `我想学「${input.topic}」，打算${zh}。先出几道选择题，问清楚我的情况吧。`, `I want to learn "${input.topic}" and ${en}. Please start with a few multiple-choice questions about where I am.`)))
    },
    '/basics': async (body) => {
      const { sessionId, answers } = Basics.parse(body)
      return reply(sessionId, planIfReady(await store.setBasics(sessionId, answers)))
    },
    '/answers': async (body) => {
      const { sessionId, roundId, answers } = Answers.parse(body)
      return reply(sessionId, planIfReady(await store.answerRound(sessionId, roundId, answers)))
    },
    '/plan/edit': async (body) => {
      const { sessionId, rev, lessons } = Edit.parse(body)
      await store.editPlan(sessionId, rev, lessons)
      return reply(sessionId)
    },
    '/plan/ask': async (body) => {
      const { sessionId, request } = Request.parse(body)
      const view = store.need(sessionId)
      if (!view.course.plan) throw new CourseError('conflict', 'there is no route yet')
      return reply(sessionId, wake(sessionId, say(view, `请按我的要求改一下课程路线：${request}`, `Please change the course route: ${request}`)))
    },
    '/plan/confirm': async (body) => {
      const { sessionId, rev, today } = Confirm.parse(body)
      await store.confirm(sessionId, rev, today)
      return reply(sessionId)
    },
    /** 开一节课，或者回看上过的。第一次打开才叫导师备课。 */
    '/lesson': async (body) => {
      const { sessionId, lessonId } = Lesson.parse(body)
      const view = await store.open(sessionId, lessonId)
      const at = view.lessons.findIndex(({ id }) => id === lessonId)
      const lesson = view.lessons[at]!
      if (lesson.started) return reply(sessionId)
      if (lesson.kind === 'test') return reply(sessionId, askQuiz(view, lessonId))
      if (!lectures) throw new CourseError('conflict', 'the whiteboard is not available')
      await lectures.start({ sessionId: lessonKey(sessionId, lessonId), topic: lesson.title, locale: view.course.locale })
      return reply(sessionId, wake(sessionId, say(view, `开始上第 ${at + 1} 节「${lesson.title}」吧。`, `Let's start lesson ${at + 1}, "${lesson.title}".`)))
    },
    '/quiz': async (body) => {
      const { sessionId, lessonId } = Lesson.parse(body)
      const view = await store.open(sessionId, lessonId)
      // 导师可能正好在写这份题，不重复叫
      return reply(sessionId, running(sessionId) && !view.lessons.find(({ id }) => id === lessonId)?.quiz ? {} : askQuiz(view, lessonId))
    },
    '/quiz/answer': async (body) => {
      const { sessionId, lessonId, no, index, choice } = QuizAnswer.parse(body)
      await store.answerQuiz(sessionId, lessonId, no, index, choice)
      onAnswer?.(1)
      return reply(sessionId)
    },
    /** 考试没有白板，答错的题到对话里问。 */
    '/ask': async (body) => {
      const { sessionId, request } = Request.parse(body)
      store.need(sessionId)
      return reply(sessionId, wake(sessionId, request))
    },
    /** 导师中途停了：按现在的情况再叫一次。 */
    '/nudge': async (body) => {
      const { sessionId } = Session.parse(body)
      const view = store.need(sessionId)
      if (running(sessionId) || view.asking) return reply(sessionId)
      return reply(sessionId, view.phase === 'planning' ? planIfReady(view) : wake(sessionId, say(view, '请接着来。', 'Please go on.')))
    },
  }

  return guarded(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1')
    const path = url.pathname.replace(COURSE_PREFIX, '')
    try {
      if (path === '/state' && req.method === 'GET') return send(res, 200, reply(Session.parse({ sessionId: url.searchParams.get('sessionId') }).sessionId))
      const route = Object.hasOwn(routes, path) ? routes[path] : undefined
      if (!route) return fail(res, 404, 'not-found', 'no such route')
      if (req.method !== 'POST') return fail(res, 405, 'method-not-allowed', 'use POST')
      send(res, 200, await route(await readBody(req)))
    } catch (error) {
      if (error instanceof z.ZodError) return fail(res, 400, 'invalid-input', error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; '))
      if (error instanceof CourseError) return fail(res, { 'not-found': 404, conflict: 409, 'invalid-input': 400 }[error.code], error.code, error.message)
      fail(res, 500, 'internal', 'the course could not be saved')
    }
  })
}
