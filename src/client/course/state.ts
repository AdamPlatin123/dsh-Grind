/**
 * 课程界面的状态：正开着哪门课、停在路线还是某一节、摸底题答到哪了。
 *
 * - 课程内容都由宿主端给出，这里只缓存。请求可能乱序返回，只认更晚发出的那一次。
 * - 没交上去的答案也放在这里：面板可能随宿主切换对话重新挂载，放在组件里就丢了。
 */
import { useSyncExternalStore } from 'react'

import { localDay } from '../../model/course/types.js'
import type { CourseView, LessonView, Told } from '../../model/course/types.js'
import type { LessonEdit } from '../../model/course/schema.js'
import { ApiError, post, request } from '../request.js'
import { basicsOf } from './text.js'

export interface CourseReply { readonly view: CourseView | null; readonly tutorRunning: boolean; readonly prompted?: boolean }
export type Tab = 'board' | 'quiz'
export interface CourseState {
  readonly sessionId: string | null
  readonly reply: CourseReply | null
  readonly loadFailed: boolean
  /** 正开着的那一节；null 是在课程路线上。 */
  readonly lesson: string | null
  readonly tab: Tab
  readonly busy: boolean
  readonly error: 'failed' | 'conflict' | null
  /** 正在答的这一批题里，已经选好的答案。`batch` 是标准题或某一批导师的题。 */
  readonly answers: { readonly batch: string; readonly given: readonly (string | null)[] }
  /** 打开白板时先翻到这一段。 */
  readonly part: string | null
  /** 带着这句话去白板上问导师。 */
  readonly question: string | null
  /** 在看小抄。 */
  readonly notes: boolean
}

const NO_ANSWERS: CourseState['answers'] = { batch: '', given: [] }
const INITIAL: CourseState = { sessionId: null, reply: null, loadFailed: false, lesson: null, tab: 'board', busy: false, error: null, answers: NO_ANSWERS, part: null, question: null, notes: false }
let state = INITIAL
let tickets = 0
let applied = 0
/** 从今日回顾点过来的：课一读到就打开这一节。 */
let wanted: { readonly sessionId: string; readonly lessonId: string } | null = null
const listeners = new Set<() => void>()
function patch(next: Partial<CourseState>): void {
  state = { ...state, ...next }
  for (const listener of [...listeners]) listener()
}
export const getCourse = (): CourseState => state
export const useCourse = (): CourseState =>
  useSyncExternalStore((listener) => { listeners.add(listener); return () => { listeners.delete(listener) } }, getCourse, getCourse)

/* ------------------------------------------------------------- 读写 */

async function run(sessionId: string, task: () => Promise<CourseReply>): Promise<boolean> {
  const ticket = (tickets += 1)
  const reply = await task()
  if (state.sessionId !== sessionId || ticket < applied) return true
  applied = ticket
  const first = state.reply === null
  patch({ reply, loadFailed: false, ...(first && wanted?.sessionId !== sessionId ? resting(reply.view) : {}) })
  return true
}
/** 重新打开一门课时，上次的那一节没上完就直接回到那一节；小测答到一半就回到小测。 */
function resting(view: CourseView | null): Pick<CourseState, 'lesson' | 'tab'> {
  const open = view?.lessons.find(({ id }) => id === view.course.open)
  const answering = open?.quiz?.done === false
  return open?.started && (!open.done || answering) ? { lesson: open.id, tab: answering ? 'quiz' : 'board' } : { lesson: null, tab: 'board' }
}

export async function loadCourse(sessionId: string): Promise<void> {
  if (state.sessionId !== sessionId) patch({ ...INITIAL, sessionId })
  try { await run(sessionId, () => request<CourseReply>(`/state?sessionId=${encodeURIComponent(sessionId)}`, undefined, 'course')) } catch { return patch({ loadFailed: true }) }
  const lesson = wanted?.sessionId === sessionId ? state.reply?.view?.lessons.find(({ id }) => id === wanted?.lessonId) : undefined
  if (lesson) { wanted = null; await openLesson(lesson) }
}
export const wantLesson = (sessionId: string, lessonId: string): void => { wanted = { sessionId, lessonId } }

async function act(path: string, body: Record<string, unknown> = {}): Promise<boolean> {
  const { sessionId } = state
  if (sessionId === null || state.busy) return false
  patch({ busy: true, error: null })
  try {
    return await run(sessionId, () => post<CourseReply>(path, { sessionId, ...body }, 'course'))
  } catch (error) {
    const conflict = error instanceof ApiError && error.code === 'conflict'
    if (conflict) await loadCourse(sessionId)
    patch({ error: conflict ? 'conflict' : 'failed' })
    return false
  } finally {
    patch({ busy: false })
  }
}

/* ------------------------------------------------------------- 摸底 */

export interface Batch { readonly id: string; readonly own: boolean; readonly questions: readonly { readonly question: string; readonly options: readonly string[]; readonly multi?: boolean | undefined }[] }
/** 现在该答的那一批题：先是标准题，再是导师出的。都答完了就没有。 */
export function batchOf(view: CourseView): Batch | null {
  const { course, asking } = view
  if (!course.basics) return { id: 'basics', own: false, questions: basicsOf(course.kind, course.locale) }
  return asking && { id: asking.id, own: true, questions: asking.questions }
}
export const givenFor = ({ answers }: CourseState, batch: Batch): readonly (string | null)[] => (answers.batch === batch.id ? answers.given : [])

/** 答一题；答完这一批就整批交上去。没交成功时答案还在，再点一次就行。 */
export async function answer(batch: Batch, text: string | null): Promise<void> {
  const given = givenFor(state, batch)
  const all = given.length >= batch.questions.length ? given : [...given, text]
  patch({ answers: { batch: batch.id, given: all }, error: null })
  if (all.length < batch.questions.length) return
  const done = batch.own
    ? await act('/answers', { roundId: batch.id, answers: all })
    : await act('/basics', { answers: batch.questions.map(({ question }, i): Told => ({ question, answer: all[i] ?? null })) })
  if (!done) patch({ answers: { batch: batch.id, given: all.slice(0, -1) } })
}
export function previousAnswer(batch: Batch): void {
  patch({ answers: { batch: batch.id, given: givenFor(state, batch).slice(0, -1) } })
}

/* ------------------------------------------------------------- 路线 */

export const confirmPlan = (rev: number): Promise<boolean> => act('/plan/confirm', { rev, today: localDay() })
export const savePlan = (rev: number, lessons: readonly LessonEdit[]): Promise<boolean> => act('/plan/edit', { rev, lessons })
export const askPlan = (text: string): Promise<boolean> => act('/plan/ask', { request: text })
export const nudge = (): Promise<boolean> => act('/nudge')

/* ------------------------------------------------------------- 上课和小测 */

export const showRoute = (): void => patch({ lesson: null, error: null, question: null, notes: false })
export const showNotes = (): void => patch({ lesson: null, error: null, notes: true })
export const showTab = (tab: Tab): void => patch({ tab, error: null })
/** 开一节课或回看。上过的停在白板上；只有题的停在题上。 */
export async function openLesson(lesson: LessonView, tab: Tab = 'board', part: string | null = null): Promise<void> {
  if (await act('/lesson', { lessonId: lesson.id })) patch({ notes: false, lesson: lesson.id, part, tab: lesson.kind === 'test' ? 'quiz' : tab })
}
export const requestQuiz = (lessonId: string): Promise<boolean> => act('/quiz', { lessonId })
export const answerQuiz = (lessonId: string, no: number, index: number, choice: number | null): Promise<boolean> => act('/quiz/answer', { lessonId, no, index, choice })

/** 去白板上问这一题；没有白板的测试就在对话里问，返回 false。 */
export async function askAbout(lesson: LessonView, text: string): Promise<'board' | 'chat' | null> {
  if (lesson.kind === 'lesson' && lesson.at) { patch({ tab: 'board', question: text }); return 'board' }
  return await act('/ask', { request: text }) ? 'chat' : null
}
export const questionSent = (): void => patch({ question: null })

/** 测试用。 */
export function resetCourseForTests(next: Partial<CourseState> = {}): void {
  tickets = 0
  applied = 0
  wanted = null
  patch({ ...INITIAL, ...next })
}
