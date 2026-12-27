/** 讲课的规则改过以后，以前开的课怎么跟上：没听过的自动重写，上过的点了才重讲，路线点头了才重排。走真的接口、工具和存储。 */
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { COURSE_PREFIX } from '../src/host/course/http.js'
import { API_PREFIX as LECTURE_PREFIX } from '../src/host/lecture/http.js'
import { lessonKey } from '../src/model/course/types.js'
import type { CourseView, LessonView } from '../src/model/course/types.js'
import type { LessonNotes } from '../src/model/course/notes.js'
import type { LectureView } from '../src/model/lecture/types.js'
import { ROUTE_RULES } from '../src/model/rules.js'
import { heard, lesson, planned, quiz, start, TEACH } from './course-flow.js'
import type { Started } from './course-flow.js'

/** 把存下来的记录改成老版本写的样子：那时还不记规则是第几版。 */
async function age(root: string): Promise<number> {
  let count = 0
  const strip = (value: unknown): unknown => (Array.isArray(value) ? value.map(strip) : value !== null && typeof value === 'object'
    ? Object.fromEntries(Object.entries(value).flatMap(([key, inner]) => { if (key === 'rules') { count += 1; return [] } return [[key, strip(inner)]] })) : value)
  for (const entry of await readdir(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.json')) continue
    const file = join(entry.parentPath, entry.name)
    await writeFile(file, JSON.stringify(strip(JSON.parse(await readFile(file, 'utf8')))))
  }
  return count
}
const state = async (it: Started): Promise<{ view: CourseView; stale?: string; ahead?: string }> => (await it.call(`${COURSE_PREFIX}/state?sessionId=a`)).body as never
const first = async (it: Started): Promise<LessonView> => (await state(it)).view.lessons[0]!
const board = async (it: Started, id: string, telling?: number): Promise<LectureView> => (await it.call(`${LECTURE_PREFIX}/state?sessionId=${lessonKey('a', id)}${telling === undefined ? '' : `&telling=${telling}`}`)).body.view as never
const notes = async (it: Started): Promise<LessonNotes[]> => (await it.call(`${COURSE_PREFIX}/notes?sessionId=a`)).body.notes as never
const listen = (it: Started, id: string, segmentId: string) => it.call(`${LECTURE_PREFIX}/cursor`, { sessionId: lessonKey('a', id), cursor: { segmentId, step: 1 } })
const NEW = { ...TEACH, title: '极限，换个讲法', steps: [{ say: '换一个情境。', do: { type: 'write', id: 'n', text: '**极限**是靠近的那个数' } }, { say: '讲完了。' }] }

/** 第 1 节上完、测完，第 2 节的开头已经提前备好。 */
async function ahead(): Promise<Started> {
  const it = await planned()
  await heard(it, 'l1')
  await it.use(it.a, 'course_quiz', quiz('l1'))
  for (const index of [0, 1]) await it.post('/quiz/answer', { lessonId: 'l1', no: 1, index, choice: null })
  await it.use(it.a, 'whiteboard_teach', { ...TEACH, lesson: 'l2', last: false, title: '旧的开头' })
  return it
}
/** 同一门课，换成升级以后再打开。 */
async function upgraded(it: Started): Promise<Started> {
  await it.stop()
  expect(await age(it.root)).toBeGreaterThan(0)
  return start('review', it.root)
}

describe('升级以前开的课', () => {
  it('提前备好、还没点开的那一段，请导师重写；上过的、小测和路线一个字不变', async () => {
    const old = await ahead()
    const before = (await state(old)).view
    const it = await upgraded(old)
    const now = await state(it)
    expect(now.stale).toBe('l2')
    expect(now.view.lessons.map(({ title, done, taught, started, quiz: own }) => ({ title, done, taught, started, own }))).toEqual(before.lessons.map(({ title, done, taught, started, quiz: own }) => ({ title, done, taught, started, own })))
    expect(now.view.lessons[0]).toMatchObject({ dated: true })

    const { reply } = await it.post('/freshen')
    expect(it.asked().at(-1)).toMatch(/第 2 节「导数」的第一段请重新备一份/)
    expect(reply).toMatchObject({ ahead: 'l2' })
    expect(reply.stale).toBeUndefined()
    const { text } = await it.sees(it.a)
    expect(text).toContain('Lesson to prepare ahead: l2')
    expect(text).toMatch(/Taught before these rules were last changed: l1\./)
    // 再点一次不会重复叫
    await it.post('/freshen')
    expect(it.asked()).toHaveLength(1)

    await it.use(it.a, 'whiteboard_teach', { ...NEW, lesson: 'l2', last: false, title: '新的开头' })
    expect((await board(it, 'l2')).segments.map(({ id, title }) => [id, title])).toEqual([['s2', '新的开头']])
    expect((await state(it)).stale).toBeUndefined()
    // 点开就能听，不用再叫
    await it.post('/lesson', { lessonId: 'l2' })
    expect(it.asked()).toHaveLength(1)
  })

  it('没叫到导师，旧的开头还在；直接点开也会换', async () => {
    const it = await upgraded(await ahead())
    const agents = it.ctx.get('agents') as unknown as { get: (id: string) => unknown }
    const get = agents.get.bind(agents)
    agents.get = () => undefined
    expect((await it.post('/freshen')).reply).toMatchObject({ prompted: false, stale: 'l2' })
    expect((await board(it, 'l2')).segments.map(({ title }) => title)).toEqual(['旧的开头'])
    agents.get = get

    await it.post('/lesson', { lessonId: 'l2' })
    expect(it.asked().at(-1)).toMatch(/开始上第 2 节「导数」吧。以前备的开头不用了/)
    expect((await board(it, 'l2'))).toMatchObject({ segments: [], lecture: { from: 2 } })
    expect((await board(it, 'l2')).lecture.early).toBeUndefined()
  })

  it('点开时导师也叫不到，就拿旧的开头上课', async () => {
    const it = await upgraded(await ahead())
    ;(it.ctx.get('agents') as unknown as { get: () => unknown }).get = () => undefined
    const { reply } = await it.post('/lesson', { lessonId: 'l2' })
    expect(reply).toMatchObject({ prompted: false })
    expect((await board(it, 'l2')).segments.map(({ title }) => title)).toEqual(['旧的开头'])
    expect((await state(it)).view.lessons[1]).toMatchObject({ started: true })
  })

  it('没上的课要不要重排由学习者定：说不用就不再问，加几节课不算重排，整个重排了才算', async () => {
    const it = await upgraded(await ahead())
    const rules = async (): Promise<number | undefined> => (await state(it)).view.course.plan!.rules
    expect(await rules()).toBeUndefined()
    await it.use(it.a, 'course_plan', { note: '加一节', lessons: [lesson('练习', 2)], after: 'l2' })
    expect(await rules()).toBeUndefined()
    await it.use(it.a, 'course_plan', { note: '重排', lessons: [lesson('导数', 2), lesson('模拟考', 3, 'test')] })
    expect(await rules()).toBe(ROUTE_RULES)
    expect((await state(it)).view.lessons[0]).toMatchObject({ id: 'l1', done: true })

    const other = await upgraded(await ahead())
    const { view } = await other.post('/plan/keep')
    expect(view.course.plan).toMatchObject({ rules: ROUTE_RULES, rev: 1 })
    expect(other.asked()).toHaveLength(0)
  })
})

describe('重讲这一节', () => {
  it('从头重讲：课程进度不退，旧的一遍、小测和笔记都在；听完了才换成新的', async () => {
    const it = await ahead()
    const old = await first(it)
    const [note] = await notes(it)
    const { view } = await it.post('/lesson/again', { lessonId: 'l1', want: '慢一点' })
    expect(it.asked().at(-1)).toContain('请把第 1 节「极限」从头重讲一遍。我想这样听：慢一点')
    expect(view).toMatchObject({ next: 'l2', course: { open: 'l1' } })
    expect(view.lessons[0]).toMatchObject({ done: true, taught: true, quiz: old.quiz, marks: old.marks, on: old.on, heardIn: 1, again: { no: 2, over: false, want: '慢一点' }, past: [{ no: 1 }] })
    expect(view.lessons[0]!.at).toBeUndefined()
    expect((await notes(it))[0]).toEqual({ ...note, heardIn: 1 })

    // 导师看到的：板是空的，要从第一段写起，知道上次是怎么讲的、错在哪
    const { text } = await it.sees(it.a)
    expect(text).toContain('They asked you to teach l1 again from the start; this is time number 2. How they want it this time: "慢一点". Nothing from last time is on the board.')
    expect(text).toMatch(/What it was last time: l1 "极限"/)
    // 「慢一点」说的是这一节怎么讲，不能当成要加课
    expect(text).toMatch(/Otherwise: Call whiteboard_teach now with the first lesson part/)
    expect(text).not.toContain('Earlier lessons that l1')
    expect(text).toMatch(/Still wrong in quizzes[^]*- l1 "1 \+ 1 = \?"/)

    // 段号接着编，旧的一遍不会被盖掉
    await it.use(it.a, 'whiteboard_teach', { ...NEW, lesson: 'l1' })
    expect((await board(it, 'l1')).segments.map(({ id }) => id)).toEqual(['s2'])
    expect((await board(it, 'l1', 1)).segments.map(({ id, title }) => [id, title])).toEqual([['s1', '极限']])
    expect((await it.call(`${LECTURE_PREFIX}/state?sessionId=${lessonKey('a', 'l1')}&telling=9`)).body.view).toBeNull()

    await listen(it, 'l1', 's2')
    const done = await first(it)
    expect(done).toMatchObject({ done: true, again: { no: 2, over: true }, past: [{ no: 1 }], quiz: old.quiz })
    expect(done.heardIn).toBeUndefined()
    expect(done.marks[0]).toMatchObject({ part: 's2' })
    const [fresh] = await notes(it)
    expect(fresh!.heardIn).toBeUndefined()
    expect(fresh!.slips.map(({ text: slip }) => slip)).toEqual(['**极限**是靠近的那个数'])
    expect((await it.sees(it.a)).text).not.toContain('again from the start; this is')
  })

  it('没听过的不能重讲；导师正写着的时候先不接；没叫到导师就什么都没变', async () => {
    const it = await ahead()
    expect((await it.post('/lesson/again', { lessonId: 'l2' })).status).toBe(409)
    expect((await it.post('/lesson/again', { lessonId: 'l3' })).status).toBe(409)
    ;(it.a as { status: string }).status = 'running'
    expect((await it.post('/lesson/again', { lessonId: 'l1' })).status).toBe(409)
    ;(it.a as { status: string }).status = 'idle'
    const before = await board(it, 'l1')
    ;(it.ctx.get('agents') as unknown as { get: () => unknown }).get = () => undefined
    expect((await it.post('/lesson/again', { lessonId: 'l1' })).reply).toMatchObject({ prompted: false })
    expect(await board(it, 'l1')).toEqual(before)
  })

  it('还没开始听就又想换个讲法：不多留一遍；听了一点再换，那一遍也留着', async () => {
    const it = await ahead()
    await it.post('/lesson/again', { lessonId: 'l1' })
    await it.use(it.a, 'whiteboard_teach', { ...NEW, lesson: 'l1' })
    await it.post('/lesson/again', { lessonId: 'l1', want: '换个例子讲' })
    expect(await first(it)).toMatchObject({ again: { no: 2, want: '换个例子讲' }, past: [{ no: 1 }] })
    await it.use(it.a, 'whiteboard_teach', { ...NEW, lesson: 'l1' })
    expect((await board(it, 'l1')).segments.map(({ id }) => id)).toEqual(['s3'])
    await it.call(`${LECTURE_PREFIX}/cursor`, { sessionId: lessonKey('a', 'l1'), cursor: { segmentId: 's3', step: 0 } })
    const { view } = await it.post('/lesson/again', { lessonId: 'l1' })
    expect(view.lessons[0]).toMatchObject({ taught: true, heardIn: 1, again: { no: 3, over: false }, past: [{ no: 1 }, { no: 2 }] })
  })

  it('以前停下来的地方还在，说得出是哪一遍；自己讲过的几遍接着编号', async () => {
    const it = await ahead()
    const path = (name: string, body: Record<string, unknown>) => it.call(`${LECTURE_PREFIX}${name}`, { sessionId: lessonKey('a', 'l1'), ...body })
    await path('/question', { text: '为什么是靠近，不是到达？' })
    await it.use(it.a, 'whiteboard_teach', { kind: 'answer', title: '靠近和到达', steps: [{ say: '因为它不用真的到。' }], lesson: 'l1' })
    await path('/anchor', { segmentId: 's2', anchor: 's1:0' })
    await path('/retell', { lines: [{ text: '极限就是越来越近' }] })
    const HEARD = { marks: [{ line: 1, heard: 'right' }], missed: [{ what: '靠近哪个数', note: '要说清靠近谁。', show: { target: 'n' } }], say: '好。' }
    await it.use(it.a, 'whiteboard_listen', HEARD)
    await it.post('/lesson/again', { lessonId: 'l1' })
    expect((await first(it)).pauses.map(({ kind, telling }) => [kind, telling])).toEqual([['ask', 1], ['left', 1]])
    expect((await it.sees(it.a)).text).toMatch(/Where they paused when you taught it before[^\n]*\n- asked "为什么是靠近，不是到达？"/)
    // 只考停下来的地方，考的是现在这一遍的
    expect((await it.post('/check', { lessonId: 'l1' })).status).toBe(409)

    await it.use(it.a, 'whiteboard_teach', { ...NEW, lesson: 'l1' })
    await listen(it, 'l1', 's3')
    // 新的一遍还没自己讲过，以前讲的那几句留在小抄上
    expect((await notes(it))[0]!.own!.map((pieces) => pieces.map(({ text }) => text).join(''))).toEqual(['极限就是越来越近'])
    await path('/retell', { lines: [{ text: '极限是靠近的那个数' }] })
    expect(JSON.stringify(it.asked().at(-1))).toContain('换我来讲一遍')
    await it.use(it.a, 'whiteboard_listen', HEARD)
    expect((await board(it, 'l1')).lecture.retells!.map(({ no }) => no)).toEqual([2])
    const ids = (await first(it)).pauses.map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
