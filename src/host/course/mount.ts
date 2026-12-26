/** 把课程的接口、提示词和工具接到宿主上。入口文件只管开存储、定模式。 */
import type { Context } from '@deepseek-ai/cordis'
import type { SystemPrompt } from '@deepseek-ai/dsh-system-prompt'

import { lessonKey, splitKey, waysOf } from '../../model/course/types.js'
import { registerBookHttp } from '../book/http.js'
import { broughtExam } from '../book/exam.js'
import { broughtBooks, clipsFor, nameSheets, pagesFor, questionsFor } from '../book/mount.js'
import type { BookSide } from '../book/mount.js'
import { createBookTool } from '../book/tool.js'
import type { WebServerLike } from '../http.js'
import type { WakeResult } from '../lecture/prompt.js'
import type { LectureStore } from '../lecture/store.js'
import type { TeachRoute } from '../lecture/tools.js'
import { COURSE_PREFIX, createCourseHandler } from './http.js'
import { nameChat } from './name-chat.js'
import { aheadOf, hintOf, registerCoursePrompt } from './prompt.js'
import { saveNotes } from './save-notes.js'
import { CourseError } from './store.js'
import type { CourseStore } from './store.js'
import { createCourseRegistry } from './tools.js'

export interface CourseSide {
  readonly store: CourseStore
  readonly lectures: LectureStore | undefined
  readonly running: (sessionId: string) => boolean
  /** 导师这一轮在按课程的规则做事。 */
  readonly active: (sessionId: string) => boolean
  readonly wake: (sessionId: string, text: string) => WakeResult
  readonly onAnswer: (count: number) => void
  /** 小测里答错的题，后来在每天回顾里答对了没有。 */
  readonly settled?: (sessionId: string, lessonId: string, quizNo: number, index: number) => boolean
  /** 学习者带来的教材和资料。 */
  readonly shelf: BookSide
}

export function registerCourseHttp(ctx: Context, server: WebServerLike, side: CourseSide): () => void {
  const disposers = [registerBookHttp(server, side.shelf), server.register({
    kind: 'prefix', path: COURSE_PREFIX, auth: 'required',
    handler: createCourseHandler({ ...side, save: (...args) => saveNotes(ctx, ...args), name: (...args) => nameChat(ctx, ...args), books: (wanted) => broughtBooks(side.shelf, wanted), exam: (ids) => broughtExam(side.shelf.books, ids) }),
  })]
  return () => { for (const dispose of disposers) dispose() }
}

export const mountCoursePrompt = (systemPrompt: unknown, { store, lectures, active, settled }: CourseSide): (() => void) =>
  registerCoursePrompt(systemPrompt as SystemPrompt, store, lectures, active, settled)

export const courseTools = (ctx: Context, { store, lectures, active, shelf }: CourseSide): ReturnType<typeof createCourseRegistry> =>
  createCourseRegistry(ctx, store, active, (sessionId) => hintOf(store, lectures, sessionId), (isLinked) => createBookTool(ctx, shelf, isLinked), shelf.books)

/** 白板工具在课程里往哪一节写。 */
export const courseRoute = ({ store, lectures, shelf }: Pick<CourseSide, 'store' | 'lectures' | 'shelf'>): TeachRoute => ({
  has: (sessionId) => store.has(sessionId),
  keyOf: (sessionId, lesson) => {
    const { course } = store.need(sessionId)
    // 忘了写是哪一节时：正提前备着下一节，就是那一节
    const id = lesson ?? aheadOf(store, lectures, sessionId) ?? course.open
    const key = id === undefined ? undefined : lessonKey(sessionId, id)
    if (key === undefined || !lectures?.has(key)) {
      throw new CourseError('conflict', `rejected: ${lesson ? `lesson ${lesson} has not been opened by the learner` : 'no lesson is open'}. ${course.open ? `The open lesson is ${course.open}.` : 'Wait for the learner to open one.'}`)
    }
    return key
  },
  hint: (sessionId) => hintOf(store, lectures, sessionId),
  ways: (sessionId) => waysOf(store.need(sessionId).course),
  points: (board) => { const { sessionId, lessonId } = splitKey(board); return store.need(sessionId).course.plan?.lessons.find(({ id }) => id === lessonId)?.points ?? [] },
  pages: (sessionId, steps, onBoard) => pagesFor(shelf, sessionId, steps, onBoard),
  questions: (sessionId, steps, onBoard) => questionsFor(shelf, sessionId, steps, onBoard),
  clips: (sessionId, steps, onBoard) => clipsFor(shelf, sessionId, steps, onBoard),
  named: (sessionId, steps) => nameSheets(shelf, sessionId, steps, store.need(sessionId).course.locale),
})
