// @vitest-environment jsdom
/** issue 89：在主页改了名，课程页、笔记和摸底里写的也得是改过的名字。 */
import type { ReactElement } from 'react'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { CourseBoard } from '../src/client/course/index.js'
import { resetCourseForTests, showNotes, showRoute } from '../src/client/course/state.js'
import { resetStudyForTests } from '../src/client/study/state.js'
import { setLocale } from '../src/client/text.js'
import { courseView } from '../src/model/course/guide.js'
import type { Course } from '../src/model/course/types.js'
import type { StudyTopic } from '../src/model/study.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const at = '2026-12-24T01:00:00.000Z'
const BASE: Course = { v: 1, sessionId: 'a', kind: 'review', topic: '极限和导数', locale: 'zh', createdAt: at, rounds: [], lastLesson: 0 }
const PLANNED: Course = { ...BASE, basics: [], rounds: [{ id: 'r-1', askedAt: at, questions: [{ question: '哪一步你能自己做完？', options: ['求极限', '求导'] }], answers: [null], answeredAt: at }], confirmedAt: at, startOn: '2026-12-24',
  plan: { rev: 1, note: '先补极限', by: 'tutor', lessons: [{ id: 'l1', kind: 'lesson', title: '极限', goal: '会做极限', points: ['要点一'], minutes: 20, day: 1 }] } }
const topic = (own: Partial<StudyTopic>): StudyTopic => ({ sessionId: 'a', mode: 'course', title: '极限和导数', startedAt: at, lastAt: at, ...own }) as StudyTopic
let course: Course
const cleanup: (() => void)[] = []

beforeEach(() => {
  setLocale('zh'); resetCourseForTests(); localStorage.clear()
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  HTMLCanvasElement.prototype.getContext = (() => null) as never
  vi.stubGlobal('fetch', async (url: string) => ({ ok: true, status: 200, json: async () => (url.includes('/notes?') ? { ok: true, notes: [], markdown: '' } : { ok: true, view: courseView({ course, quizzes: [], lectureOf: () => undefined }), tutorRunning: course === BASE }) }))
})
afterEach(async () => { await act(async () => { while (cleanup.length) cleanup.pop()!() }); resetStudyForTests(); vi.unstubAllGlobals() })

async function render(element: ReactElement): Promise<HTMLElement> {
  const container = document.body.appendChild(document.createElement('div'))
  const root = createRoot(container)
  cleanup.push(() => { root.unmount(); container.remove() })
  await act(async () => { root.render(element) })
  return container
}

describe('改过名的课', () => {
  it('课程页的大标题和笔记都跟着改，没改过的照旧', async () => {
    course = PLANNED
    resetStudyForTests({ topics: { a: topic({ title: '期末要考的', original: '极限和导数' }) } })
    const it = await render(<CourseBoard sessionId="a" onHome={() => {}} />)
    await act(async () => { showRoute() })
    expect(it.querySelector('h1')!.textContent).toBe('期末要考的')
    await act(async () => { showNotes() })
    expect(it.querySelector('.dt2-hero-title')!.textContent).toBe('期末要考的')
    // 名字清空就是用回原来的
    await act(async () => { resetStudyForTests({ topics: { a: topic({}) } }); showRoute() })
    expect(it.querySelector('h1')!.textContent).toBe('极限和导数')
  })
})
