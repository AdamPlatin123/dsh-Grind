/** 联网找资料：先提示缺少什么，再搜索、让模型挑；程序只接受真实候选，入库前查重。 */
import { describe, expect, it, vi } from 'vitest'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Readable } from 'node:stream'

import { materialGaps } from '../src/model/book/materials.js'
import { addMaterials, materialQueries, searchMaterials } from '../src/host/web/materials.js'
import { createWebHandler } from '../src/host/web/http.js'
import type { MaterialAsk } from '../src/host/material-ask.js'
import type { DeepSeekWeb, Hit } from '../src/host/web/deepseek.js'
import type { Books } from '../src/host/book/shelf.js'
import type { Book } from '../src/model/book/types.js'
import { bytesAt } from '../src/host/textbooks/public-web.js'

const hit = (url: string, title: string, text = '正文'.repeat(120)): Hit => ({ title, url, about: `${title} 摘要`, text })

describe('资料缺口和搜索', () => {
  it('没有卷子/考纲/教材时都会提示；已有的按文件名和角色认', () => {
    expect(materialGaps([])).toEqual(['syllabus', 'exam', 'book'])
    expect(materialGaps([
      { name: '热学 考试大纲.pdf' }, { name: '热学 2022 期末.pdf', exam: true }, { name: '热学教材.pdf' },
    ])).toEqual([])
    expect(materialGaps([{ name: '热学 2022 期末.pdf', exam: true }])).toEqual(['syllabus', 'book'])
  })

  it('每个缺口发一句公开搜索词，不把用户的东西发到别处', () => {
    expect(materialQueries('热学', 'zh', ['syllabus', 'exam'])).toEqual([
      { category: 'syllabus', query: '热学 考纲 大纲' }, { category: 'exam', query: '热学 往年试卷 期末' },
    ])
    expect(materialQueries('thermodynamics', 'en', ['book'])).toEqual([{ category: 'book', query: 'thermodynamics textbook' }])
  })

  it('搜索后用模型筛选；只接受输入里存在的网址，每个类别最多三条，PDF 标成 PDF', async () => {
    const syllabus = hit('https://exam.edu.cn/syllabus', '热学 考纲')
    const examPdf = hit('https://exam.edu.cn/2022.pdf', '热学 2022 期末')
    const examHtml = hit('https://exam.edu.cn/past', '热学历年题')
    const book = hit('https://press.edu.cn/thermo', '热学教材')
    const search = vi.fn(async (query: string): Promise<Hit[]> => query.includes('考纲') ? [syllabus] : query.includes('往年') ? [examPdf, examHtml] : [book])
    const ask: MaterialAsk = async ({ user }) => {
      expect(user).toContain('https://exam.edu.cn/2022.pdf')
      return { text: JSON.stringify({ picks: [
        { url: syllabus.url, category: 'syllabus', authority: 'high', reason: '学校官方考纲' },
        { url: examPdf.url, category: 'exam', authority: 'high', reason: '学校官方往年卷 PDF' },
        { url: 'https://fake.invalid/nope', category: 'exam', authority: 'high', reason: '不存在的结果' },
        { url: book.url, category: 'book', authority: 'medium', reason: '正式出版社教材' },
      ] }) }
    }
    const keep = new Map()
    const result = await searchMaterials({ ask, search }, { words: '热学', locale: 'zh', kind: 'review', categories: ['syllabus', 'exam', 'book'] }, new AbortController().signal, keep, () => 1)
    expect(search).toHaveBeenCalledTimes(3)
    expect(result.suggestions.map(({ url, format, category }) => ({ url, format, category }))).toEqual([
      { url: syllabus.url, format: 'web', category: 'syllabus' },
      { url: examPdf.url, format: 'pdf', category: 'exam' },
      { url: book.url, format: 'web', category: 'book' },
    ])
    expect(keep.has(examPdf.url)).toBe(true)
  })

  it('模型没推荐任何结果时返回空，不自动把搜索摘要塞进书库', async () => {
    const search = vi.fn(async () => [hit('https://example.edu/x', '资料')])
    const ask: MaterialAsk = async () => ({ text: JSON.stringify({ picks: [] }) })
    const result = await searchMaterials({ ask, search }, { words: '热学', locale: 'zh', kind: 'short', categories: ['book'] }, new AbortController().signal, new Map())
    expect(result.suggestions).toEqual([])
  })
})

describe('入库前检查', () => {
  it('同一网址已在书库里就不重复加入；无效网址单独报错，不连累其他条目', async () => {
    const books = {
      list: async () => [{ source: { url: 'https://example.edu/a' } }],
      add: vi.fn(), adopt: vi.fn(),
    } as unknown as Books
    const result = await addMaterials(books, [
      { url: 'https://example.edu/a', title: '已有', category: 'book', format: 'web' },
      { url: 'not a url', title: '坏的', category: 'book', format: 'web' },
    ], () => undefined, new AbortController().signal)
    expect(result.added).toEqual([])
    expect(result.failed.map(({ message }) => message)).toEqual(['这个网址已经在书库里了。', '这不是一个可以读取的公网网址。'])
  })

  it('网页会重新读成正文后按 text 资料保存，不把搜索摘要当资料', async () => {
    const adopted: Book[] = []
    const books = {
      list: async () => [],
      adopt: async ({ book }: { readonly book: Book }) => { adopted.push(book); return book },
    } as unknown as Books
    const long = '热学考纲正文，包含课程目标和考试范围。'.repeat(30)
    const result = await addMaterials(books, [{
      url: 'https://school.edu.cn/syllabus', title: '热学考纲', category: 'syllabus', format: 'web',
    }], () => undefined, new AbortController().signal, {
      read: async (url) => ({ url, text: `<html><head><title>热学考纲</title></head><body>${long}</body></html>` }),
    })
    expect(result.failed).toEqual([])
    expect(result.added).toHaveLength(1)
    expect(adopted[0]?.kind).toBe('text')
    expect(adopted[0]?.name).toBe('热学考纲')
  })

  it('公开 PDF 会下载并交给原书库解析；不是 PDF 的内容会被拒绝', async () => {
    const book: Book = {
      v: 1, id: 'b1234567890', name: '热学 2022 期末.pdf', kind: 'pdf', pages: 1, chapters: [], blank: [], tall: 1.414,
      exam: { likely: true, papers: [] }, article: { likely: false, parts: [] }, addedAt: '2026-12-24T00:00:00.000Z',
    }
    const add = vi.fn(async () => book)
    const books = { list: async () => [], add } as unknown as Books
    const result = await addMaterials(books, [{
      url: 'https://school.edu.cn/2022.pdf', title: '热学 2022 期末', category: 'exam', format: 'pdf',
    }], () => undefined, new AbortController().signal, {
      download: (async () => Buffer.from('%PDF-1.7 热学期末试卷')) as unknown as typeof bytesAt,
    })
    expect(result.failed).toEqual([])
    expect(add).toHaveBeenCalledWith(expect.any(Buffer), '热学 2022 期末.pdf')
    expect(result.added[0]?.book.kind).toBe('pdf')
  })
})

describe('网页接口', () => {
  it('POST /materials/search 走搜索和模型筛选，返回候选；没有同意之前的请求不会触达这里', async () => {
    const url = 'https://exam.edu.cn/2022.pdf'
    const deepseek: DeepSeekWeb = {
      ready: async () => true,
      search: async () => [hit(url, '热学 2022 期末')],
      read: async () => ({ title: '', text: '' }),
      images: async () => [],
    }
    const ask: MaterialAsk = async () => ({ text: JSON.stringify({ picks: [{ url, category: 'exam', authority: 'high', reason: '官方试卷' }] }) })
    const handler = createWebHandler({ books: { list: async () => [] } as unknown as Books, deepseek, ask })
    const req = Object.assign(Readable.from([Buffer.from(JSON.stringify({ words: '热学', locale: 'zh', kind: 'review', categories: ['exam'] }))]), { method: 'POST', url: '/diagnostic-tutor/web/materials/search', headers: {} })
    const res = { statusCode: 200, text: '', setHeader() { /* not asserted */ }, end(text: string) { this.text = text } }
    await handler(req as unknown as IncomingMessage, res as unknown as ServerResponse, {})
    expect(res.statusCode).toBe(200)
    expect(JSON.parse(res.text)).toMatchObject({ ok: true, suggestions: [{ url, category: 'exam', format: 'pdf' }] })
  })
})
