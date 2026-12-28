/** 走真的接口和真的工具，把一门课带到想要的地方。导师的话由测试来说。`course.test.ts`、`recall.test.ts` 和 `notes.test.ts` 共用。 */
import { expect } from 'vitest'

import { COURSE_PREFIX } from '../src/host/course/http.js'
import { API_PREFIX as LECTURE_PREFIX } from '../src/host/lecture/http.js'
import { lessonKey } from '../src/model/course/types.js'
import type { CourseView } from '../src/model/course/types.js'
import { boot } from './boot.js'

export const BASICS = [{ question: '什么时候考？', answer: '明天' }, { question: '现在是什么感觉？', answer: null }]
export const QUESTIONS = { questions: [{ question: '下面哪一步你能自己做完？', options: ['求极限', '求导'], multi: true }, { question: '最怕哪种题？', options: ['计算', '证明'] }] }
export const lesson = (title: string, day = 1, kind: 'lesson' | 'test' = 'lesson') => ({ kind, title, ...(kind === 'lesson' ? { en: 'Limit' } : {}), goal: `会做${title}`, points: ['要点'], minutes: 20, day })
export const PLAN = { note: '先补极限', lessons: [lesson('极限'), lesson('导数', 2), lesson('模拟考', 3, 'test')] }
export const quiz = (id: string) => ({ lesson: id, questions: [
  { question: '1 + 1 = ?', options: ['1', '2'], answer: '2', why: '数一数' }, { question: '2 + 2 = ?', options: ['4', '5'], answer: '4', why: '再数一数' },
] })
export const TEACH = { kind: 'lesson', title: '极限', steps: [{ say: '看这里', do: { type: 'write', id: 'n', text: '越来越近' } }, { say: '就这样' }], covers: [1], last: true }

export async function start(kind = 'review', dir?: string, topic = '极限和导数') {
  const it = await boot(dir === undefined ? {} : { dir })
  const a = await it.agent('a')
  const post = async (path: string, body: Record<string, unknown> = {}) => {
    const { status, body: reply } = await it.call(`${COURSE_PREFIX}${path}`, { sessionId: 'a', ...body })
    return { status, view: reply.view as CourseView, reply }
  }
  const asked = (): string[] => [...a.followup.mock.calls, ...a.steer.mock.calls].map((message) => JSON.stringify(message))
  if (dir === undefined) await post('/start', { kind, topic, locale: 'zh' })
  return { ...it, a, post, asked }
}
export type Started = Awaited<ReturnType<typeof start>>
/** 走到排好课、点了头。 */
export async function planned(): Promise<Started> {
  const it = await start()
  await it.use(it.a, 'course_ask', QUESTIONS)
  const { view } = await it.post('/basics', { answers: BASICS })
  await it.post('/answers', { roundId: view.asking!.id, answers: ['求导', null] })
  await it.use(it.a, 'course_plan', PLAN)
  await it.post('/plan/confirm', { rev: 1, today: '2026-12-24' })
  return it
}
export async function heard({ call, use, a, post }: Started, id: string): Promise<void> {
  await post('/lesson', { lessonId: id })
  const board = async () => ((await call(`${LECTURE_PREFIX}/state?sessionId=${lessonKey('a', id)}`)).body.view as { segments: { id: string }[] }).segments
  if ((await board()).length === 0) await use(a, 'whiteboard_teach', TEACH)
  const [segment] = await board()
  expect((await call(`${LECTURE_PREFIX}/cursor`, { sessionId: lessonKey('a', id), cursor: { segmentId: segment!.id, step: 1 } })).status).toBe(200)
}
