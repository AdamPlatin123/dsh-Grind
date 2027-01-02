/** 带着往年卷子备考：导师分考点、程序数次数、学习者挑、照着挑的排课、真题上白板、照着真题出小测。走真的接口和真的工具。 */
import { describe, expect, it } from 'vitest'

import { COURSE_PREFIX } from '../../src/host/course/http.js'
import { API_PREFIX as LECTURE_PREFIX } from '../../src/host/lecture/http.js'
import { pilesOf } from '../../src/model/book/exam.js'
import { blocksOf } from '../../src/model/course/gauge.js'
import { lessonKey } from '../../src/model/course/types.js'
import type { CourseView } from '../../src/model/course/types.js'
import type { Segment } from '../../src/model/lecture/types.js'
import { boot } from '../boot.js'
import { BASICS, lesson, quiz, QUESTIONS } from '../course-flow.js'
import { seedPapers, TOPICS } from './papers.js'
import { seed } from './shelf.js'

async function start(withBook = false) {
  const it = await boot()
  const papers = await seedPapers(it.root)
  const book = await seed(it.root)
  const a = await it.agent('a')
  const post = async (path: string, body: Record<string, unknown> = {}) => { const { status, body: reply } = await it.call(`${COURSE_PREFIX}${path}`, { sessionId: 'a', ...body }); return { status, view: reply.view as CourseView } }
  const opened = await post('/start', { kind: 'review', topic: '热学期末', locale: 'zh', exams: papers.map(({ id }) => id), ...(withBook ? { books: [{ id: book.id, picks: [[1, 14]] }] } : {}) })
  const told = (): string => JSON.stringify([...a.followup.mock.calls, ...a.steer.mock.calls])
  const now = async () => (await it.call(`${COURSE_PREFIX}/state?sessionId=a`)).body.view as CourseView
  return { ...it, a, papers, book, post, opened, told, now }
}
/** 分好了，摸底也答了，等着挑。 */
async function picking(withBook = false) {
  const it = await start(withBook)
  await it.use(it.a, 'course_topics', { topics: TOPICS })
  await it.post('/basics', { answers: BASICS })
  return it
}
const plan = (...topics: string[][]) => ({ note: '先排考得多的', lessons: topics.map((exam, i) => ({ ...lesson(`第 ${i + 1} 课`), depth: 'rusty', exam })) })
const block = (name: string, topic: string) => ({ name, question: `${name}的题，第一步做什么？`, options: ['先看温差', '先看质量'], answer: '先看温差', why: '温差决定快慢。', topic })
const GAUGE = { blocks: [block('变凉', 't1'), block('水烧开', 't2'), block('渗透', 't3')] }
async function ready() {
  const it = await picking()
  await it.post('/exam/pick', { topics: ['t1', 't2'] })
  await it.post('/gauge/skip')
  await it.use(it.a, 'course_plan', plan(['t1'], ['t2']))
  await it.post('/plan/confirm', { rev: 1, today: '2026-12-25' })
  await it.post('/lesson', { lessonId: 'l1' })
  return it
}
const show = (q: string) => ({ say: '看这道真题。', do: { type: 'exam', id: 'real', q } })
const mark = (snippet: string) => ({ say: '看这几个字。', do: { type: 'mark', target: 'real', snippet, style: 'highlight' } })
const teach = (steps: readonly object[]) => ({ kind: 'lesson', title: '看真题', covers: [1], steps, last: true })

describe('开课', () => {
  it('两张卷子编成 a 和 b，题都编了号；导师知道先分考点，不出题问', async () => {
    const it = await start()
    const { exam, books } = it.opened.view.course
    expect(books).toBeUndefined()
    expect(exam!.papers.map(({ key, name, questions }) => [key, name, questions.map(({ id }) => id).join(' ')])).toEqual([['a', '热学 2022 期末', 'a1 a2 a3 a4 a5'], ['b', '热学 2023 期末', 'b1 b2 b3']])
    const seen = await it.sees(it.a)
    expect(seen.names).toEqual(expect.arrayContaining(['book_read', 'course_topics']))
    expect(seen.text).toContain('# PAST EXAM PAPERS')
    expect(seen.text).toContain('Do not call course_ask')
    expect(it.told()).toContain('我来挑要复习哪些')
    await expect(it.use(it.a, 'course_ask', QUESTIONS)).rejects.toThrow('course_topics')
  })

  it('没带卷子的课看不到分考点的工具；卷子找不到就开不了课', async () => {
    const it = await start()
    const other = await it.agent('b')
    const open = (more: object) => it.call(`${COURSE_PREFIX}/start`, { sessionId: 'b', kind: 'review', topic: '冷却', locale: 'zh', ...more })
    expect((await open({ exams: ['b0000000000'] })).status).toBe(404)
    await open({})
    const seen = await it.sees(other)
    expect(seen.names).toContain('course_gauge')
    expect(seen.names).not.toContain('course_topics')
    expect(seen.text).not.toContain('PAST EXAM PAPERS')
  })

  it('导师翻卷子：每道题前面写着编号', async () => {
    const it = await start()
    const text = String((await it.use(it.a, 'book_read', { book: it.papers[0]!.id, from: 1, to: 2 })).text)
    expect(text).toContain('[a1] 1．一杯咖啡')
    expect(text).toContain('[a4] 4．')
  })
})

describe('分考点', () => {
  it('漏了题就退回去说清楚；次数由程序数，导师说的不算', async () => {
    const it = await start()
    await expect(it.use(it.a, 'course_topics', { topics: TOPICS.slice(0, 2) })).rejects.toThrow('not sorted yet: a3, b3')
    expect(JSON.stringify(await it.use(it.a, 'course_topics', { topics: TOPICS }))).toContain('"times":3')
    expect((await it.sees(it.a)).text).toContain('t1 "变凉有多快": 3 questions in 2 of 2 papers, 27 marks (a1 a4 b1)')
  })

  it('错两次还对不上：第三次照对得上的放好，漏下的学习者看得见', async () => {
    const it = await start()
    for (let i = 0; i < 2; i += 1) await expect(it.use(it.a, 'course_topics', { topics: TOPICS.slice(0, 2) })).rejects.toThrow()
    expect(JSON.stringify(await it.use(it.a, 'course_topics', { topics: TOPICS.slice(0, 2) }))).toContain('"left":["a3","b3"]')
  })

  it('程序漏认的题：导师抄开头几个字，卷子上真有才加，排在后面编新号；没有就退回去', async () => {
    const it = await start()
    const missed = (starts: string) => ({ topics: TOPICS, missed: [{ book: it.papers[0]!.id, sheet: 2, starts, topic: '变凉有多快' }] })
    await expect(it.use(it.a, 'course_topics', missed('根本没有这句话'))).rejects.toThrow('is not on sheet 2')
    await it.use(it.a, 'course_topics', missed('写在下面'))
    const { exam } = (await it.now()).course
    expect(exam!.papers[0]!.questions.map(({ id, by }) => [id, by])).toEqual([['a1', undefined], ['a2', undefined], ['a3', undefined], ['a4', undefined], ['a6', 'tutor'], ['a5', undefined]])
    expect(pilesOf(exam!)[0]).toMatchObject({ times: 4 })
  })

  it('课本上哪几页讲它，也记下来；没带那本课本，退回去', async () => {
    const it = await start(true)
    const withPages = (book: string, from: number, to: number) => ({ topics: TOPICS.map((one, i) => (i === 0 ? { ...one, pages: { book, from, to } } : one)) })
    await expect(it.use(it.a, 'course_topics', withPages('b0000000000', 7, 8))).rejects.toThrow('brought no textbook')
    await it.use(it.a, 'course_topics', withPages(it.book.id, 7, 8))
    expect((await it.now()).course.exam!.topics![0]!.pages).toEqual({ book: it.book.id, from: 7, to: 8 })
  })
})

describe('学习者挑', () => {
  it('摸底和分考点谁先好都行；挑好了才排课', async () => {
    const it = await start()
    await it.post('/basics', { answers: BASICS })
    expect((await it.now()).phase).not.toBe('planning')
    await it.use(it.a, 'course_topics', { topics: TOPICS })
    expect((await it.now()).phase).toBe('picking')
    await expect(it.use(it.a, 'course_plan', plan(['t1']))).rejects.toThrow('has not chosen')
    // 挑的时候导师接着出题：每个考点一道，看看还记得多少
    expect((await it.sees(it.a)).text).toContain('Call course_gauge now with one question for each topic, while the learner is choosing')
    await it.use(it.a, 'course_gauge', GAUGE)
    expect((await it.now()).phase).toBe('picking')
    const { view } = await it.post('/exam/pick', { topics: ['t2', 't1'] })
    expect(view.phase).toBe('gauging')
    expect(blocksOf(view.course).map(({ topic }) => topic)).toEqual(['t1', 't2'])
    expect((await it.sees(it.a)).text).toContain('the learner left this one out')
    await expect(it.use(it.a, 'course_plan', plan(['t1'], ['t2']))).rejects.toThrow('still going through the memory check')
    // 挑了要复习的，不能再说不考
    expect((await it.post('/gauge/move', { block: 'b1', to: 'out' })).status).toBe(400)
    await it.post('/gauge/answer', { block: 'b1', choice: null })
    await it.post('/gauge/answer', { block: 'b2', choice: view.course.gauge!.blocks[1]!.right })
    expect((await it.post('/gauge/settle')).view.phase).toBe('planning')
    expect(it.told()).toContain('还记得：「水烧开」。忘光了：「变凉」。')
  })

  it('一摞都没挑、挑了没有的，不收；放错的题自己换一摞，次数跟着变', async () => {
    const it = await picking()
    expect((await it.post('/exam/pick', { topics: [] })).status).toBe(400)
    expect((await it.post('/exam/pick', { topics: ['t9'] })).status).toBe(400)
    expect(pilesOf((await it.post('/exam/move', { question: 'a5', from: 't2', to: 't1' })).view.course.exam!).map(({ times }) => times)).toEqual([4, 2, 2])
    expect((await it.post('/exam/move', { question: 'a5', from: 't1', to: 't7' })).status).toBe(400)
    expect((await it.post('/exam/move', { question: 'a5', from: 't1' })).view.course.exam!.aside).toEqual(['a5'])
  })

  it('排课：挑了的每个都要讲到，没挑的不排；改了路线、换了名字，照着哪个考点还记得', async () => {
    const it = await picking()
    await it.post('/exam/pick', { topics: ['t1', 't2'] })
    await it.post('/gauge/skip')
    await expect(it.use(it.a, 'course_plan', plan(['t1']))).rejects.toThrow('no lesson covers t2')
    await expect(it.use(it.a, 'course_plan', plan(['t1'], []))).rejects.toThrow('no lesson covers t2')
    await expect(it.use(it.a, 'course_plan', plan(['t1'], ['t2'], ['t3']))).rejects.toThrow('left topic t3 out')
    await it.use(it.a, 'course_plan', plan(['t1'], ['t2']))
    const [first, second] = (await it.now()).lessons
    expect(first!.exam).toEqual(['t1'])
    const edited = await it.post('/plan/edit', { rev: 1, lessons: [{ ...lesson('换个名字'), id: first!.id }, { ...lesson('第 2 课'), id: second!.id }] })
    expect(edited.view.lessons[0]).toMatchObject({ title: '换个名字', exam: ['t1'] })
  })

  it('排好了还能重新挑：导师收到新挑的，照着改', async () => {
    const it = await ready()
    await it.post('/exam/pick', { topics: ['t1', 't3'] })
    expect(it.told()).toContain('请照着改课程路线')
    await expect(it.use(it.a, 'course_plan', { note: '改一下', lessons: [{ ...lesson('渗透'), exam: ['t2'] }] })).rejects.toThrow('left topic t2 out')
  })
})

describe('上课和小测', () => {
  it('真题上白板：写着是哪张卷子第几题，剪哪几块由程序填；圈的字题里没有就退回去', async () => {
    const it = await ready()
    await expect(it.use(it.a, 'whiteboard_teach', teach([show('a9')]))).rejects.toThrow('no question')
    await expect(it.use(it.a, 'whiteboard_teach', teach([show('a1'), mark('勺柄变烫')]))).rejects.toThrow('is not in question a1')
    expect(await it.use(it.a, 'whiteboard_teach', teach([show('a1'), mark('凉得最快')]))).toMatchObject({ ok: true })
    const { segments } = (await it.call(`${LECTURE_PREFIX}/state?sessionId=${lessonKey('a', 'l1')}`)).body.view as { segments: Segment[] }
    expect(segments[0]!.steps[0]!.do).toMatchObject({ type: 'exam', q: 'a1', book: it.papers[0]!.id, label: '2022 年第 1 题' })
    expect(JSON.stringify(segments)).not.toContain('刚倒出来时')
  })

  it('小测照着哪一题出的：答完才说；没有这一题就退回去', async () => {
    const it = await ready()
    await it.use(it.a, 'whiteboard_teach', teach([show('a1')]))
    const like = (q: string) => ({ ...quiz('l1'), questions: quiz('l1').questions.map((one) => ({ ...one, like: q })) })
    await expect(it.use(it.a, 'course_quiz', like('c1'))).rejects.toThrow('no question "c1"')
    await it.use(it.a, 'course_quiz', like('b1'))
    expect((await it.now()).lessons[0]!.quiz!.items[0]!.like).toBeUndefined()
    expect((await it.post('/quiz/answer', { lessonId: 'l1', no: 1, index: 0, choice: 0 })).view.lessons[0]!.quiz!.items[0]!.like).toBe('b1')
  })

  it('有课在用的卷子删不掉', async () => {
    const it = await start()
    expect((await it.call('/diagnostic-tutor/book/forget', { id: it.papers[0]!.id })).body.kept).toBe(true)
  })
})
