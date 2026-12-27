/**
 * 课程界面的状态：正开着哪门课、停在路线还是某一节、摸底题答到哪了。
 *
 * - 课程内容都由宿主端给出，这里只缓存。请求可能乱序返回，只认更晚发出的那一次。
 * - 没交上去的答案也放在这里：面板可能随宿主切换对话重新挂载，放在组件里就丢了。
 */
import { useSyncExternalStore } from 'react'

import { isAgain, localDay, midQuiz } from '../../model/course/types.js'
import type { CourseView, LessonView, Told } from '../../model/course/types.js'
import type { LessonEdit } from '../../model/course/schema.js'
import { ApiError, post, request } from '../request.js'
import { basicsOf } from './text.js'
import { AXES, wayFrom, waysQuestion } from './ways-text.js'
import type { Axis } from './ways-text.js'

export interface CourseReply {
  readonly query?: string
  readonly choices?: [string, string][]
  readonly searching?: boolean
  readonly view: CourseView | null; readonly tutorRunning: boolean; readonly prompted?: boolean; /** 学习者还没点开，导师先备着第一段的那一节。 */ readonly ahead?: string; /** 开头是升级以前备的，还没点开的那一节。 */ readonly stale?: string }
/** `at` 是单元的名字，空的是加在路线最后。 */
export interface More { readonly at: string; readonly asked?: { readonly rev: number; readonly ids: readonly string[] } }
/** `check`：只考停下来的那几处。 */
export type Tab = 'board' | 'quiz' | 'check'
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
  /** 在回看以前讲的第几遍；null 是现在这一遍。 */
  readonly telling: number | null
  /** 带着这句话去白板上问导师。 */
  readonly question: string | null
  /** 这句话是请导师补讲第几个知识点。 */
  readonly point: number | null
  /** 在看小抄。 */
  readonly notes: boolean
  /** 在看考点那一页；摊开的是哪一摞；还没交上去的，挑了哪几摞。 */
  readonly piles: boolean
  readonly pile: string | null
  readonly chosen: readonly string[] | null
  /** 课程页上点开的是哪一节，还有看的是目录还是地图。去了一节再回来还是这样。 */
  readonly picked: string | null
  readonly listed: boolean
  /** 正要直接去某一节，课程页先不画，免得闪一下。 */
  readonly heading: boolean
  /** 正在哪个单元里挑「学细一点」；说过以后记着当时有哪几节，加好了才认得出哪几节是新的。 */
  readonly more: More | null
  /** 下课时说了不用再考的那几节。 */
  readonly declined: readonly string[]
  /** 刚请导师把后面换成新讲法的是哪一节。 */
  readonly renewing: string | null
}

const NO_ANSWERS: CourseState['answers'] = { batch: '', given: [] }
const INITIAL: CourseState = { sessionId: null, reply: null, loadFailed: false, lesson: null, tab: 'board', busy: false, error: null, answers: NO_ANSWERS, part: null, telling: null, question: null, point: null, notes: false, piles: false, pile: null, chosen: null, picked: null, listed: true, heading: false, more: null, declined: [], renewing: null }
let state = INITIAL
let tickets = 0
let applied = 0
/** 打开一门课时停在哪：课程页、该上的那一节，或者指定的某一节。 */
export type Stop = 'route' | 'next' | { readonly lessonId: string }
/** 学习者说了要去哪，课一读到就去。没说就是从对话回来，停在原来的地方。 */
let wanted: { readonly sessionId: string; readonly to: Stop } | null = null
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
/** 从对话回到白板时，上次的那一节没上完就回到那一节；小测答到一半就回到小测。从主页点一门课不走这里，先到课程页。 */
function resting(view: CourseView | null): Pick<CourseState, 'lesson' | 'tab'> {
  const open = view?.lessons.find(({ id }) => id === view.course.open)
  const checking = open && (view?.course.checking?.lessonId === open.id || open.check?.done === false)
  if (open && checking && !isAgain(open)) return { lesson: open.id, tab: 'check' }
  const answering = open?.quiz?.done === false && (open.taught || midQuiz(open))
  return open?.started && (!open.done || answering || isAgain(open)) ? { lesson: open.id, tab: answering && !isAgain(open) ? 'quiz' : 'board' } : { lesson: null, tab: 'board' }
}
/** 「接着上」落在哪一边：小测做到一半就接着做，讲完了去小测，其余回白板。主页和课程页都问这里。 */
export const tabOf = (lesson: LessonView): Tab => (isAgain(lesson) ? 'board' : lesson.kind === 'test' || midQuiz(lesson) || lesson.taught ? 'quiz' : 'board')

export async function loadCourse(sessionId: string): Promise<void> {
  const going = wanted?.sessionId === sessionId && wanted.to !== 'route'
  if (state.sessionId !== sessionId) patch({ ...INITIAL, sessionId, heading: going })
  try { await run(sessionId, () => request<CourseReply>(`/state?sessionId=${encodeURIComponent(sessionId)}`, undefined, 'course')) } catch {
    // 课已经在屏幕上了，就停在课程页，不要过一会儿突然跳走
    if (state.reply) wanted = null
    return patch({ loadFailed: true, heading: false })
  }
  const view = state.reply?.view
  if (wanted?.sessionId !== sessionId || !view) return
  const { to } = wanted
  wanted = null
  const lesson = to === 'route' || (view.phase !== 'learning' && view.phase !== 'finished') ? undefined : view.lessons.find(({ id }) => id === (to === 'next' ? view.next : to.lessonId))
  if (lesson) await openLesson(lesson, to === 'next' ? tabOf(lesson) : 'board')
  patch({ heading: false })
}
export function headTo(sessionId: string, to: Stop): void {
  wanted = { sessionId, to }
  // 这门课还停在上次的那一节，先收起来
  if (state.sessionId === sessionId) patch({ lesson: null, notes: false, piles: false, question: null, error: null, picked: null, heading: to !== 'route' })
}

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

export interface Batch { readonly id: string; readonly own: boolean; readonly questions: readonly { readonly question: string; readonly options: readonly string[]; readonly multi?: boolean | undefined; readonly tag?: string | undefined; readonly note?: string | undefined; readonly hints?: readonly string[] | undefined; readonly samples?: readonly string[] | undefined }[] }
/** 现在该答的那一批题：先是标准题，再是导师出的。都答完了就没有。 */
export function batchOf(view: CourseView): Batch | null {
  const { course, asking } = view
  if (!course.basics) return { id: 'basics', own: false, questions: [...basicsOf(course.kind, course.locale), ...AXES.map((axis) => waysQuestion(axis, course.locale))] }
  return asking && { id: asking.id, own: true, questions: asking.questions }
}
export const givenFor = ({ answers }: CourseState, batch: Batch): readonly (string | null)[] => (answers.batch === batch.id ? answers.given : [])

/** 答一题；答完这一批就整批交上去。没交成功时答案还在，再点一次就行。 */
export async function answer(batch: Batch, text: string | null): Promise<void> {
  const given = givenFor(state, batch)
  const all = given.length >= batch.questions.length ? given : [...given, text]
  patch({ answers: { batch: batch.id, given: all }, error: null })
  if (all.length < batch.questions.length) return
  // 标准题的最后两道问的是讲法和学法，单独记，以后好换
  const [plain, locale] = [batch.questions.length - AXES.length, state.reply?.view?.course.locale ?? 'zh']
  const ways = Object.fromEntries(AXES.flatMap((axis, i) => { const said = all[plain + i]; return said == null ? [] : [[axis, wayFrom(axis, said, locale)]] }))
  const done = batch.own
    ? await act('/answers', { roundId: batch.id, answers: all })
    : await act('/basics', { answers: batch.questions.slice(0, plain).map(({ question }, i): Told => ({ question, answer: all[i] ?? null })), ...ways })
  if (!done) patch({ answers: { batch: batch.id, given: all.slice(0, -1) } })
}
export function previousAnswer(batch: Batch): void {
  patch({ answers: { batch: batch.id, given: givenFor(state, batch).slice(0, -1) } })
}

/** 选择教材或带上勾选的页。 */
export const searchBooks = (): Promise<boolean> => act('/textbooks/search')
export const selectTopic = (topic: string): Promise<boolean> => act('/textbooks', { choice: 'find', topic })
export const chooseBooks = (choice: 'find' | 'own' | 'skip' | 'use' | 'revise', books?: { id: string; picks: [number, number][] }[]): Promise<boolean> => act('/textbooks', { choice, books })

/** 换讲法或者学法。null 是交给导师定。 */
export const chooseWay = (axis: Axis, value: string | null): Promise<boolean> => act('/way', { [axis]: value })

/* ------------------------------------------------------------- 考点 */

/** 打开考点那一页；说了是哪一摞，就直接摊开它。 */
export const showPiles = (pile: string | null = null): void => patch({ lesson: null, error: null, notes: false, piles: true, pile, chosen: null })
export const openPile = (pile: string | null): void => patch({ pile })
export const choosePiles = (chosen: readonly string[]): void => patch({ chosen })
export async function sendPiles(topics: readonly string[]): Promise<void> { if (await act('/exam/pick', { topics })) patch({ chosen: null, piles: false, pile: null }) }
export const moveQuestion = (question: string, from: string | undefined, to: string | undefined): Promise<boolean> => act('/exam/move', { question, ...(from === undefined ? {} : { from }), ...(to === undefined ? {} : { to }) })
/** 跟导师说怎么重新分。 */
export const askSort = (request: string): Promise<boolean> => act('/ask', { request })

/* ------------------------------------------------------------- 路线 */

export const confirmPlan = (rev: number): Promise<boolean> => act('/plan/confirm', { rev, today: localDay() })
export const savePlan = (rev: number, lessons: readonly LessonEdit[]): Promise<boolean> => act('/plan/edit', { rev, lessons })
export const askPlan = (text: string): Promise<boolean> => { patch({ more: null }); return act('/plan/ask', { request: text }) }
/** 排课的规则改过了，没上的课还是照旧。 */
export const keepPlan = (): Promise<boolean> => act('/plan/keep')
/** 提前备好的开头是升级以前写的：请导师重写。学习者没点什么，按钮不用跟着变灰，没成也不用说。 */
export async function freshen(): Promise<void> {
  const { sessionId } = state
  if (sessionId !== null) await run(sessionId, () => post<CourseReply>('/freshen', { sessionId }, 'course')).catch(() => undefined)
}
export const openMore = (at: string | null): void => patch({ more: at === null ? null : { at }, error: null })
/** 想多学一点。原来有哪几节先记下来，等导师加好了，指给学习者看新的在哪。 */
export async function askMore(at: string, text: string): Promise<void> {
  const view = state.reply?.view
  if (!view?.course.plan) return
  patch({ more: { at, asked: { rev: view.course.plan.rev, ids: view.lessons.map(({ id }) => id) } } })
  if (!(await act('/plan/ask', { request: text }))) patch({ more: { at } })
}
export const nudge = (): Promise<boolean> => act('/nudge')

/* ------------------------------------------------------------- 上课和小测 */

export const showRoute = (): void => patch({ lesson: null, error: null, question: null, point: null, notes: false, piles: false })
export const showNotes = (): void => patch({ lesson: null, error: null, notes: true, piles: false })
export const pickStop = (picked: string): void => patch({ picked })
export const showList = (listed: boolean): void => patch({ listed })
export const showTab = (tab: Tab): void => patch({ tab, error: null, telling: null })
/** 开一节课或回看。上过的停在白板上；只有题的停在题上。 */
export async function openLesson(lesson: LessonView, tab: Tab = 'board', part: string | null = null, telling: number | null = null): Promise<void> {
  // 上的就是该上的那一节，上完回来课程页自己指到下一节；回看别的，回来还停在那一站
  const picked = lesson.id === state.reply?.view?.next ? null : lesson.id
  if (await act('/lesson', { lessonId: lesson.id })) patch({ notes: false, piles: false, picked, lesson: lesson.id, part, telling, tab: lesson.kind === 'test' ? 'quiz' : tab })
}
/** 从头重讲一节，`want` 是想怎么听。没叫到导师就什么都没变，返回 false。 */
export async function teachAgain(lesson: LessonView, want?: string): Promise<boolean> {
  if (!(await act('/lesson/again', { lessonId: lesson.id, ...(want ? { want } : {}) })) || state.reply?.prompted === false) return false
  patch({ notes: false, piles: false, picked: lesson.id, lesson: lesson.id, part: null, telling: null, question: null, point: null, tab: 'board' })
  return true
}
/** 上到一半，讲课的规则改过了：后面没听的换成新讲法，从停下的地方接着听。没叫到导师就什么都没变，返回 false。 */
export async function renewRest(lesson: LessonView): Promise<boolean> {
  if (!(await act('/lesson/rest', { lessonId: lesson.id })) || state.reply?.prompted === false) return false
  patch({ renewing: lesson.id, notes: false, piles: false, picked: lesson.id, lesson: lesson.id, part: null, telling: null, question: null, point: null, tab: 'board' })
  return true
}
/** 上到一半，说照旧接着上。 */
export const keepLesson = (lesson: LessonView): Promise<boolean> => act('/lesson/keep', { lessonId: lesson.id })
export const requestQuiz = (lessonId: string): Promise<boolean> => act('/quiz', { lessonId })
/** 只考停下来的那几处。上次没答完的就接着答。 */
export async function startCheck(lessonId: string): Promise<void> { if (await act('/check', { lessonId })) patch({ tab: 'check' }) }
export const declineCheck = (lessonId: string): void => patch({ declined: [...state.declined, lessonId] })
export const answerQuiz = (lessonId: string, no: number, index: number, choice: number | null): Promise<boolean> => act('/quiz/answer', { lessonId, no, index, choice })

/** 去白板上问这一题；没有白板的测试就在对话里问，返回 false。 */
export async function askAbout(lesson: LessonView, text: string): Promise<'board' | 'chat' | null> {
  if (lesson.kind === 'lesson' && lesson.at) { patch({ tab: 'board', telling: null, question: text, point: null }); return 'board' }
  return await act('/ask', { request: text }) ? 'chat' : null
}
/** 整节放完了，有一点找不到在哪讲的：打开白板，请导师当场补讲，讲完还停在这一节。 */
export async function makeUp(lesson: LessonView, point: number, text: string): Promise<void> {
  await openLesson(lesson)
  if (state.lesson === lesson.id && state.error === null) patch({ question: text, point })
}
export const questionSent = (): void => patch({ question: null, point: null })

/** 测试用。 */
export function resetCourseForTests(next: Partial<CourseState> = {}): void {
  tickets = 0
  applied = 0
  wanted = null
  patch({ ...INITIAL, ...next })
}
