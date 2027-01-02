/** 找考纲和往年卷的后台：搜什么先说清楚，模型只能从搜到的里面挑，挑不成也不白搜；放进来的往年卷真当卷子用。 */
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { Books } from '../src/host/book/shelf.js'
import { bytesAt } from '../src/host/textbooks/public-web.js'
import { DeepSeekError } from '../src/host/web/deepseek.js'
import type { Hit } from '../src/host/web/deepseek.js'
import { createWebHandler, WEB_PREFIX } from '../src/host/web/http.js'
import { queriesOf } from '../src/host/web/materials.js'
import { fakeOffice, PDF, readsAs } from './book/shelf.js'

const long = '考试内容：温度、热量、热传递。要求掌握牛顿冷却定律。'.repeat(30)
const hit = (url: string, title: string, text = long): Hit => ({ title, url, about: `${title}的介绍`, text })
const OUTLINE = hit('https://jw.school.edu.cn/outline.html', '热学 考试大纲')
const OUTLINE_PDF = hit('https://jw.school.edu.cn/outline.pdf', '热学 大纲文件')
const PAPER = hit('https://jw.school.edu.cn/2023.pdf', '2023 年《热学》期末试卷')
const PAGE = hit('https://blog.example.com/papers', '热学历年题网页版')
const WALLED = hit('https://wenku.baidu.com/view/1.html', '热学期末试卷 文库')
const words = { words: '某大学 热学', locale: 'zh' }

let dir: string
let books: Books
let found: { syllabus: () => Promise<Hit[]>; exam: () => Promise<Hit[]> }
let answer: () => Promise<string>
const search = vi.fn(async (query: string) => (query.includes('大纲') ? found.syllabus() : found.exam()))
const ask = vi.fn(async (_system: string, _asked: string) => answer())
const read = vi.fn(async (url: string) => ({ url, text: `<title>教务处</title><p>${long}</p><a href="/physics-syllabus.html">大学物理考试大纲</a>` }))
const download = vi.fn(async (_url: string, _options: object) => PDF)
let handler: ReturnType<typeof createWebHandler>
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'dtutor-find-'))
  for (const fn of [search, ask, read]) fn.mockClear()
  download.mockReset().mockResolvedValue(PDF)
  found = { syllabus: async () => [OUTLINE, OUTLINE_PDF], exam: async () => [WALLED, PAGE, PAPER] }
  answer = async () => '```json\n{"picks":[{"n":4,"kind":"exam","why":"网页上有历年题"},{"n":3,"kind":"exam","why":"学校教务处放的期末卷"},{"n":2,"kind":"syllabus","why":"学校的考试大纲"},{"n":9,"kind":"exam","why":"编的"},{"n":1,"kind":"book"}]}\n```'
  books = new Books(fakeOffice().office, dir, readsAs())
  handler = createWebHandler({ books, deepseek: { ready: async () => true, search, read: vi.fn(), images: vi.fn() } as never, read, ask, download: download as never })
})
afterEach(() => rm(dir, { recursive: true, force: true }))
type Offered = { id: string; as: string; title: string; about: string; file: boolean }
const call = async (method: string, path: string, body?: unknown) => {
  const out = { statusCode: 200, text: '', writableEnded: false, setHeader() {}, on() {}, end(text: string) { this.text = text; this.writableEnded = true } }
  await handler(Object.assign(Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))]), { method, url: WEB_PREFIX + path }) as never, out as never, {} as never)
  return { status: out.statusCode, body: JSON.parse(out.text) as { error?: { code: string }; direct: boolean; queries: string[]; books: { title: string; url: string }[]; hits: Offered[]; missed: string[]; picked: boolean; book: { id: string; kind: string; pages: number; name: string; source?: object; chapters: unknown[] }; role?: string } }
}

describe('先说清楚，再搜', () => {
  it('打开和改字都不搜：只说要搜哪两句，列几本核对过出处的教材', async () => {
    const { body } = await call('GET', `/materials?locale=zh&words=${encodeURIComponent('某大学 线性代数 期末考试')}`)
    expect(body).toMatchObject({ direct: true, queries: ['某大学 线性代数 期末考试 考试大纲 考核范围', '某大学 线性代数 期末考试 往年试卷 pdf'] })
    expect(body.books.length).toBeGreaterThan(0)
    expect((await call('GET', '/materials?locale=zh&words=')).body).toMatchObject({ queries: [], books: [] })
    expect((await call('GET', `/materials?locale=zh&words=${encodeURIComponent('某大学 茶艺')}`)).body.books).toEqual([])
    expect(search).not.toHaveBeenCalled()
    expect(ask).not.toHaveBeenCalled()
  })
  it('英文界面搜英文', () => { expect(queriesOf('AP Chemistry', 'en').map(({ query }) => query)).toEqual(['AP Chemistry exam syllabus topics', 'AP Chemistry past exam paper pdf']) })
  it('写明了是哪种考试，就不再添「期末考试」', () => {
    expect(queriesOf('浙江大学 数据结构 期末', 'zh')[1]!.query).toBe('浙江大学 数据结构 期末 往年试卷 pdf')
    expect(queriesOf('408 考研', 'zh')[1]!.query).toBe('408 考研 往年试卷 pdf')
    expect(queriesOf('某大学 热学', 'zh')[1]!.query).toBe('某大学 热学 期末考试 往年试卷 pdf')
  })
  it('没写是什么考试的，不搜', async () => { expect((await call('POST', '/materials', { words: ' ', locale: 'zh' })).status).toBe(400); expect(search).not.toHaveBeenCalled() })
})

describe('搜两次，再挑', () => {
  it('模型照编号挑：编的编号不要，要付费的文库不给它看，理由写在下面', async () => {
    const { body } = await call('POST', '/materials', words)
    expect(search.mock.calls.map(([query]) => query)).toEqual(queriesOf('某大学 热学', 'zh').map(({ query }) => query))
    expect(ask.mock.calls[0]![1]).not.toContain('wenku.baidu.com')
    // 同一类里照模型排的先后；是不是文件一眼看得到
    expect(body.hits.map(({ as, title, about, file }) => [as, title, about, file])).toEqual([
      ['syllabus', OUTLINE.title, '学校的考试大纲', false],
      ['exam', PAGE.title, '网页上有历年题', false],
      ['exam', PAPER.title, '学校教务处放的期末卷', true],
    ])
    expect(body).toMatchObject({ missed: [], picked: true })
  })
  it('几份卷子标题一样，用文件名分清是哪年的', async () => {
    const site = '各个学校计算机/软件专业考研真题 免费分享 https://github'
    const paper = (year: number): Hit => hit(`https://git.example.com/raw/${encodeURIComponent(`浙江大学-878-${year}-真题`)}.pdf`, site)
    found.exam = async () => [paper(2010), paper(2011), hit('https://jw.school.edu.cn/final2019.pdf', 'Final exam'), PAPER]
    answer = async () => 'no json'
    const titles = async (): Promise<string[]> => (await call('POST', '/materials', words)).body.hits.filter(({ as }) => as === 'exam').map(({ title }) => title)
    expect(await titles()).toEqual(['Final exam (final2019)', '2023 年《热学》期末试卷', '浙江大学-878-2010-真题'])
    expect(ask.mock.calls.at(-1)![1]).toMatch(/浙江大学-878-2010-真题\n[\s\S]*浙江大学-878-2011-真题\n/)
  })
  it('十分钟内再点，不搜第二次，也不再问模型', async () => {
    await Promise.all([call('POST', '/materials', words), call('POST', '/materials', words)])
    await call('POST', '/materials', words)
    expect(search).toHaveBeenCalledTimes(2)
    expect(ask).toHaveBeenCalledTimes(1)
  })
  it.each([['没照格式回', async () => '我觉得第一条不错'], ['断了', async () => { throw new Error('quota') }]])('模型%s：用程序排好的，并且说一声', async (_, reply) => {
    answer = reply
    // 搜考纲时也搜出来一份卷子，不当考纲放进来
    const OLD = hit('https://jw.school.edu.cn/2021.pdf', '2021 年《热学》期末试卷')
    found.syllabus = async () => [OLD, OUTLINE]
    const { body } = await call('POST', '/materials', words)
    expect(body.picked).toBe(false)
    expect(body.hits.map(({ as, title }) => [as, title])).toEqual([['syllabus', OUTLINE.title], ['exam', OLD.title], ['exam', PAPER.title], ['exam', PAGE.title]])
  })
  it('一条都不合适，就是没有', async () => { answer = async () => '{"picks":[]}'; expect((await call('POST', '/materials', words)).body).toMatchObject({ hits: [], picked: true }) })
  it('一类没搜成，另一类照样给；再点只补没成的那一类', async () => {
    const { exam } = found
    found.exam = async () => { throw new DeepSeekError('busy') }
    answer = async () => '{"picks":[{"n":1,"kind":"syllabus","why":"大纲"}]}'
    expect((await call('POST', '/materials', words)).body).toMatchObject({ missed: ['exam'], hits: [{ as: 'syllabus' }] })
    found.exam = exam
    expect((await call('POST', '/materials', words)).body.missed).toEqual([])
    expect(search).toHaveBeenCalledTimes(3)
  })
  it('两类都没搜成，说是什么原因', async () => {
    found.syllabus = found.exam = async () => { throw new DeepSeekError('no-balance') }
    expect(await call('POST', '/materials', words)).toMatchObject({ status: 422, body: { error: { code: 'ds-no-balance' } } })
    expect(ask).not.toHaveBeenCalled()
  })
})

describe('放进来', () => {
  const offered = async (title: string): Promise<Offered> => (await call('POST', '/materials', words)).body.hits.find((one) => one.title === title)!
  it('往年卷下载成文件，当卷子用；放两次还是同一份', async () => {
    const { id } = await offered(PAPER.title)
    const { body } = await call('POST', '/add', { hit: id, as: 'exam' })
    expect(body).toMatchObject({ role: 'exam', book: { kind: 'pdf', name: `${PAPER.title}.pdf` } })
    expect(download).toHaveBeenCalledWith(PAPER.url, expect.objectContaining({ most: 30 * 1024 * 1024 }))
    expect((await call('POST', '/add', { hit: id, as: 'exam' })).body.book.id).toBe(body.book.id)
    expect(await books.list()).toHaveLength(1)
  })
  it.each([['没下成', async () => { throw new Error('HTTP 403') }], ['给的是登录页', async () => Buffer.from('<html>请先登录</html>')]])('往年卷%s：不拿搜索里的字顶替，请他自己下', async (_, reply) => {
    const { id } = await offered(PAPER.title)
    download.mockImplementation(reply)
    expect(await call('POST', '/add', { hit: id, as: 'exam' })).toMatchObject({ status: 422, body: { error: { code: 'web-pdf' } } })
    expect(await readdir(dir)).toEqual([])
  })
  it('考纲只读那一页，不把旁边别的科目也读进来；出处留着', async () => {
    const { id } = await offered(OUTLINE.title)
    const { body } = await call('POST', '/add', { hit: id, as: 'syllabus' })
    expect(body.role).toBeUndefined()
    expect(body.book).toMatchObject({ kind: 'web', name: OUTLINE.title, source: { url: OUTLINE.url, by: 'direct', from: 1 } })
    expect(read).toHaveBeenCalledTimes(1)
  })
  it('考纲是文件就收文件，没下成才用搜索时带回来的正文', async () => {
    answer = async () => '{"picks":[{"n":2,"kind":"syllabus","why":""},{"n":1,"kind":"syllabus","why":""}]}'
    const { id } = await offered(OUTLINE_PDF.title)
    expect((await call('POST', '/add', { hit: id, as: 'syllabus' })).body.book.kind).toBe('pdf')
    download.mockRejectedValue(new Error('HTTP 404'))
    expect((await call('POST', '/add', { hit: id, as: 'syllabus' })).body.book).toMatchObject({ kind: 'web', source: { by: 'deepseek' } })
  })
  it('只收搜到的那几条：自己写的网址、没有的编号都不下载', async () => {
    await call('POST', '/materials', words)
    expect((await call('POST', '/add', { url: 'https://10.0.0.1/a.pdf', as: 'exam' })).status).toBe(400)
    expect((await call('POST', '/add', { hit: '1-99', as: 'exam' })).status).toBe(422)
    expect(download).not.toHaveBeenCalled()
  })
})

it('下载一份文件等得久一些，还是照样拦内网', async () => {
  const resolve = async () => ['93.184.216.34']
  const slow = { most: 100, resolve, read: async () => { await new Promise((done) => setTimeout(done, 40)); return { status: 200, data: PDF } } }
  await expect(bytesAt('https://school.example/a.pdf', { ...slow, patience: 10 })).rejects.toThrow()
  await expect(bytesAt('https://school.example/a.pdf', { ...slow, patience: 2000 })).resolves.toEqual(PDF)
  await expect(bytesAt('https://school.example/a.pdf', { ...slow, patience: 2000, resolve: async () => ['192.168.1.2'] })).rejects.toThrow('blocked')
})
