/** 把课程的接口、提示词和工具接到宿主上。入口文件只管开存储、定模式。 */
import type { Context } from '@deepseek-ai/cordis'
import type { SystemPrompt } from '@deepseek-ai/dsh-system-prompt'

import { lessonKey } from '../../model/course/types.js'
import type { WebServerLike } from '../http.js'
import type { WakeResult } from '../lecture/prompt.js'
import type { LectureStore } from '../lecture/store.js'
import type { TeachRoute } from '../lecture/tools.js'
import { COURSE_PREFIX, createCourseHandler } from './http.js'
import { nameChat } from './name-chat.js'
import { hintOf, registerCoursePrompt } from './prompt.js'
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
}

export const registerCourseHttp = (ctx: Context, server: WebServerLike, side: CourseSide): (() => void) =>
  server.register({ kind: 'prefix', path: COURSE_PREFIX, auth: 'required', handler: createCourseHandler({ ...side, save: (...args) => saveNotes(ctx, ...args), name: (...args) => nameChat(ctx, ...args) }) })

export const mountCoursePrompt = (systemPrompt: unknown, { store, lectures, active }: CourseSide): (() => void) =>
  registerCoursePrompt(systemPrompt as SystemPrompt, store, lectures, active)

export const courseTools = (ctx: Context, { store, lectures, active }: CourseSide): ReturnType<typeof createCourseRegistry> =>
  createCourseRegistry(ctx, store, active, (sessionId) => hintOf(store, lectures, sessionId))

/** 白板工具在课程里往哪一节写。 */
export const courseRoute = ({ store, lectures }: Pick<CourseSide, 'store' | 'lectures'>): TeachRoute => ({
  has: (sessionId) => store.has(sessionId),
  keyOf: (sessionId, lesson) => {
    const { course } = store.need(sessionId)
    const id = lesson ?? course.open
    const key = id === undefined ? undefined : lessonKey(sessionId, id)
    if (key === undefined || !lectures?.has(key)) {
      throw new CourseError('conflict', `rejected: ${lesson ? `lesson ${lesson} has not been opened by the learner` : 'no lesson is open'}. ${course.open ? `The open lesson is ${course.open}.` : 'Wait for the learner to open one.'}`)
    }
    return key
  },
  hint: (sessionId) => hintOf(store, lectures, sessionId),
})
