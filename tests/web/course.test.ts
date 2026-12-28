/** 照网上的一门课排课：导师看得到大纲、按它的规则来；网页没有可摆的页，要写在板上。走真的接口和工具。 */
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { webBook } from '../../src/host/book/web-book.js'
import { Books } from '../../src/host/book/shelf.js'
import { COURSE_PREFIX } from '../../src/host/course/http.js'
import { pageOf } from '../../src/host/web/page.js'
import { pageName } from '../../src/model/book/types.js'
import type { CourseView } from '../../src/model/course/types.js'
import { fakeOffice, readsAs, seed } from '../book/shelf.js'
import { boot } from '../boot.js'
import { BASICS, lesson, QUESTIONS } from '../course-flow.js'

const rows = pageOf(`<h1>操作系统</h1><p>先会 C 语言和指针。</p><h2>日程</h2><table>${['进程', '虚拟内存', '页表', '系统调用', '锁', '文件系统'].map((topic, i) => `<tr><td>${i + 1}</td><td>${topic}</td><td>实验 ${i + 1}</td><td>${'读一读讲义，再把实验做完。'.repeat(30)}</td></tr>`).join('')}</table>`).rows
const site = { title: '操作系统', url: 'https://os.edu/', by: 'direct' as const, parts: [{ title: '操作系统', url: 'https://os.edu/', rows }, { title: '实验', url: 'https://os.edu/labs.html', rows: [{ text: '实验 1：写一个 sleep 命令。'.repeat(30) }] }] }

async function start(withBook = false) {
  const it = await boot()
  const book = await new Books(fakeOffice().office, join(it.root, 'diagnostic-tutor', 'books'), readsAs()).adopt(webBook(site))
  const paper = withBook ? await seed(it.root) : undefined
  const a = await it.agent('a')
  const post = async (path: string, body: Record<string, unknown> = {}) => { const { status, body: reply } = await it.call(`${COURSE_PREFIX}${path}`, { sessionId: 'a', ...body }); return { status, view: reply.view as CourseView } }
  const opened = await post('/start', { kind: 'long', topic: '操作系统', locale: 'zh', books: [{ id: book.id, picks: [[1, book.pages]] }, ...(paper ? [{ id: paper.id, picks: [[7, 10]] }] : [])] })
  return { ...it, a, book, post, opened }
}

describe('照网上的课学', () => {
  it('课里记下网址和读了几页；导师看得到大纲，用的是网课那段规则', async () => {
    const it = await start()
    expect(it.opened.view.course.books).toMatchObject([{ kind: 'web', name: '操作系统', source: { url: 'https://os.edu/', by: 'direct', from: 2 } }])
    const { text, names } = await it.sees(it.a)
    expect(names).toContain('book_read')
    expect(text).toContain('# AN ONLINE COURSE')
    expect(text).not.toContain('# THE LEARNER\'S OWN MATERIAL')
    expect(text).toContain(`(a website, https://os.edu/, 2 pages in ${it.book.pages} parts; a part counts as one sheet)`)
    expect(text).toContain('"实验"')
    const read = String((await it.use(it.a, 'book_read', { book: it.book.id, from: 1, to: it.book.pages })).text)
    expect(read).toContain('先会 C 语言和指针。')
    expect(read).toContain('2 | 虚拟内存 | 实验 2 | ')
    expect(read).toContain('第 1 段')
  })
  it('同时带着课本：两段规则都在', async () => {
    const { text } = await (async () => { const it = await start(true); return it.sees(it.a) })()
    expect(text).toContain('# AN ONLINE COURSE')
    expect(text).toContain('Printed page = sheet - 2')
  })
  it('能照着排课；想把网页摆上板，会说清楚摆不了', async () => {
    const it = await start()
    await it.use(it.a, 'course_ask', QUESTIONS)
    const { view } = await it.post('/basics', { answers: BASICS })
    await it.post('/answers', { roundId: view.asking!.id, answers: ['求导', null] })
    await it.use(it.a, 'course_plan', { note: '照着日程的顺序', lessons: [{ ...lesson('进程和线程'), pages: { book: it.book.id, from: 1, to: 1 } }, lesson('试一试')] })
    const plan = await it.post('/plan/confirm', { rev: 1, today: '2026-12-28' })
    expect(plan.view.lessons[0]).toMatchObject({ pages: { book: it.book.id, from: 1, to: 1 } })
    await it.post('/lesson', { lessonId: 'l1' })
    const teach = (step: object) => it.use(it.a, 'whiteboard_teach', { kind: 'lesson', title: '进程', covers: [1], steps: [step], last: true })
    await expect(teach({ say: '看这一页。', do: { type: 'page', id: 'p', book: it.book.id, page: 1 } })).rejects.toThrow('website')
  })
  it('说到它的时候叫「第几段」，不叫第几页', () => {
    expect(pageName({ kind: 'web', shift: undefined } as never, 3, 5, 'zh')).toBe('第 3–5 段')
    expect(pageName({ kind: 'web', shift: undefined } as never, 3, 3, 'en')).toBe('part 3')
  })
})
