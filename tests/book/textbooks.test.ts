import { expect, it } from 'vitest'
import { COURSE_PREFIX } from '../../src/host/course/http.js'
import { CourseSchema } from '../../src/model/course/schema.js'
import type { CourseView } from '../../src/model/course/types.js'
import { boot } from '../boot.js'
import { BASICS, lesson, PLAN, QUESTIONS } from '../course-flow.js'
import { seed } from './shelf.js'

async function intake(topic = '大一线性代数', bring = false) {
  const host = await boot()
  const book = await seed(host.root)
  const a = await host.agent('a')
  const books = [{ id: book.id, picks: [[7, 10]] }]
  const post = async (path: string, body: object) => {
    const { status, body: reply } = await host.call(COURSE_PREFIX + path, { sessionId: 'a', ...body })
    return { status, view: reply.view as CourseView }
  }
  await post('/start', { kind: 'long', topic, locale: 'zh', textbooks: true, ...(bring ? { books } : {}) })
  await host.use(a, 'course_ask', QUESTIONS)
  const { view } = await post('/basics', { answers: BASICS })
  const done = await post('/answers', { roundId: view.asking!.id, answers: [null, null] })
  return { ...host, a, done, books, choose: (choice: string, extra = {}) => post('/textbooks', { choice, ...extra }) }
}

it('答完后等本人选书，重开保留书单，补书后工具、规则和可排的页一起变', async () => {
  const h = await intake()
  expect(h.done.view.phase).toBe('textbooks')
  await expect(h.use(h.a, 'course_plan', PLAN)).rejects.toThrow()
  const { view } = await h.choose('find')
  expect(view.course.textbooks?.cards?.[0]?.id).toBe('ntnu-linear')
  expect((await h.sees(h.a)).names).not.toContain('book_read')
  const draft = [{ id: h.books[0]!.id, chosen: [4, 5], range: [7, 10] }]
  const path = COURSE_PREFIX + '/textbooks/draft'
  const chosen = Array.from({ length: 10000 }, (_, i) => i)
  const large = Array.from({ length: 24 }, (_, i) => ({ id: 'b' + String(i).padStart(10, '0'), chosen, range: [1, 10000] }))
  expect((await h.call(path, { sessionId: 'a', draft: large })).status).toBe(200)
  expect((await h.call(path, { sessionId: 'a', draft: [{ ...draft[0], id: '../private' }] })).status).toBe(400)
  expect((await h.call(path, { sessionId: 'a', draft })).status).toBe(200)
  const again = await boot({ dir: h.root })
  const a = await again.agent('a')
  const saved = (await again.call(COURSE_PREFIX + '/state?sessionId=a')).body.view as CourseView
  expect(saved.course.textbooks).toEqual({ ...view.course.textbooks, draft })
  const put = (books: unknown) => again.call(COURSE_PREFIX + '/textbooks', { sessionId: 'a', choice: 'use', books })
  expect((await put([{ id: 'b0000000000', picks: [[1, 1]] }])).status).toBe(404)
  expect((await put(h.books)).body.view).toMatchObject({ phase: 'planning', course: { books: h.books } })
  expect((await again.call(path, { sessionId: 'a', draft })).status).toBe(409)
  const seen = await again.sees(a)
  expect(seen.names).toContain('book_read')
  expect(seen.text).toContain('第二章 冷却')
  expect(seen.text).not.toContain('第三章 渗透')
  const plan = (from: number) => ({ note: '冷却', lessons: [{ ...lesson('冷却'), pages: { book: h.books[0]!.id, from, to: 10 } }] })
  await expect(again.use(a, 'course_plan', plan(6))).rejects.toThrow(/chosen/)
  await expect(again.use(a, 'course_plan', plan(7))).rejects.toThrow(/book_read/)
  await expect(again.use(a, 'book_read', { book: h.books[0]!.id, from: 2 })).rejects.toThrow(/chose/)
  await again.use(a, 'book_read', { book: h.books[0]!.id, from: 7, to: 10 })
  await again.use(a, 'course_plan', plan(7))
  expect((await put(h.books)).status).toBe(409)
})

it('已经带书、旧课不用再选，找不到也能跳过', async () => {
  const h = await intake('冷却', true)
  expect(h.done.view.phase).toBe('planning')
  expect(h.done.view.course.textbooks).toBeUndefined()
  expect(CourseSchema.parse(h.done.view.course).books).toMatchObject(h.books)
  expect((await h.choose('skip')).status).toBe(409)
  const other = await intake('陶笛')
  expect((await other.choose('find')).view.course.textbooks?.cards).toEqual([])
  expect((await other.choose('skip')).view.phase).toBe('planning')
  expect((await other.choose('use', { books: other.books })).status).toBe(409)
})


it('缺书时可主动说出来，联网只试一次，重开不再请求，仍可随时跳过', async () => {
  const h = await intake('拓扑学，我没有教材')
  expect(h.done.view.course.textbooks).toMatchObject({ step: 'find', topic: 'topology', cards: [] })
  const lookup = () => h.call(COURSE_PREFIX + '/textbooks/search', { sessionId: 'a' })
  expect((await lookup()).status).toBe(200)
  expect((await lookup()).status).toBe(409)
  const again = await boot({ dir: h.root })
  await again.agent('a')
  expect((await again.call(COURSE_PREFIX + '/textbooks/search', { sessionId: 'a' })).status).toBe(409)
  const skipped = await again.call(COURSE_PREFIX + '/textbooks', { sessionId: 'a', choice: 'skip' })
  expect(skipped.body.view).toMatchObject({ phase: 'planning' })
})

it('补书后排课中断，可以带着原勾选返回。重新选了必须重新读，排完不能反悔改掉旧课', async () => {
  const h = await intake()
  const id = h.books[0]!.id
  const found = await h.choose('find')
  await h.choose('use', { books: h.books })
  await h.use(h.a, 'book_read', { book: id, from: 7 })
  const revised = await h.choose('revise')
  expect(revised.view.phase).toBe('textbooks')
  expect(revised.view.course.books).toBeUndefined()
  expect(revised.view.course.textbooks).toMatchObject({ ...found.view.course.textbooks, draft: [{ id, chosen: [4, 5], range: [7, 10] }] })
  expect((await h.sees(h.a)).names).not.toContain('book_read')
  await h.choose('use', { books: [{ id, picks: [[3, 6]] }] })
  const plan = { note: '温度', lessons: [{ ...lesson('温度'), pages: { book: id, from: 3, to: 6 } }] }
  await expect(h.use(h.a, 'course_plan', plan)).rejects.toThrow(/book_read/)
  await h.use(h.a, 'book_read', { book: id, from: 3, to: 6 })
  await h.use(h.a, 'course_plan', plan)
  expect((await h.choose('revise')).status).toBe(409)
})
