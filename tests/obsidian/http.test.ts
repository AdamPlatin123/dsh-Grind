/** 从 Obsidian 导入：找库、列文件夹、一篇或一个文件夹读成资料，走真的接口和提示词。 */
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { BOOK_PREFIX } from '../../src/host/book/http.js'
import { COURSE_PREFIX } from '../../src/host/course/http.js'
import { OBSIDIAN_PREFIX, vaultOf } from '../../src/host/obsidian/http.js'
import { listVaults, obsidianConfigPath } from '../../src/host/obsidian/vaults.js'
import type { Book } from '../../src/model/book/types.js'
import { boot } from '../boot.js'

let root = ''
const vault = (): string => join(root, 'Vault')
const note = (path: string, text: string): Promise<void> => writeFile(join(vault(), path), text)
beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'dtutor-vault-'))
  for (const dir of ['.obsidian', '数学教材/md', '.trash', '数学笔记/前置知识']) await mkdir(join(vault(), dir), { recursive: true })
  await writeFile(join(vault(), '.obsidian', 'app.json'), '{}')
  await note('数学教材/md/数值计算.md', `---\ntitle: 数值计算\n---\n# 第一章\n${'迭代法收敛。'.repeat(200)}\n## 1.1 雅可比迭代\n内容。`)
  await note('数学教材/md/附录.md', '# 附录\n习题答案。')
  await writeFile(join(vault(), '数学教材', 'ignore.txt'), 'not a note')
  await note('.trash/deleted.md', '# 删掉的\n不该出现')
  await note('数学笔记/前置知识/线性方程组.md', '# 线性方程组\n$$\nAx = b\n$$\n## 高斯消元\n内容。')
  await note('数学笔记/空.md', '\n\n')
})
afterAll(async () => { await rm(root, { recursive: true, force: true }) })

describe('找 Obsidian 的库', () => {
  it('读 obsidian.json，最近打开的在前；文件没有就是空；三个系统各在各的地方', async () => {
    const file = join(root, 'obsidian.json')
    expect(await listVaults(file)).toEqual([])
    await writeFile(file, JSON.stringify({ vaults: { a: { path: join(root, 'A') }, b: { path: join(root, 'B'), open: true }, c: { ts: 1 } } }))
    expect((await listVaults(file)).map(({ name, open }) => [name, open])).toEqual([['B', true], ['A', false]])
    expect(obsidianConfigPath({}, 'darwin')).toContain('Application Support')
    expect(obsidianConfigPath({ APPDATA: 'C:\\Roaming' }, 'win32')).toContain('obsidian.json')
    expect(obsidianConfigPath({}, 'linux')).toContain('.config')
  })
  it('往上找有 .obsidian 的那一层当库；找不到就不说', async () => {
    expect(await vaultOf(join(vault(), '数学教材', 'md', '数值计算.md'))).toEqual({ vault: 'Vault', path: '数学教材/md/数值计算.md' })
    expect((await vaultOf(root)).vault).toBe('')
  })
})

describe('从 Obsidian 导入', () => {
  const post = async (it: Awaited<ReturnType<typeof boot>>, path: string, body?: unknown) => it.call(`${OBSIDIAN_PREFIX}${path}`, body)
  /** 接口的回话是联合类型，这里只取用得到的几样。 */
  interface Entry { kind: string; name: string; bytes: number }
  const list = (body: unknown): { vault: string; parent?: string; entries: Entry[] } => body as { vault: string; parent?: string; entries: Entry[] }
  const bookOf = (body: unknown): Book => (body as { book: Book }).book
  const code = (body: unknown): string => (body as { error: { code: string } }).error.code
  const names = (body: unknown): string[] => list(body).entries.map(({ kind, name }) => `${kind}:${name}`)

  it('列一个文件夹：点开头的不要，只认 .md，文件夹在前，按名字排', async () => {
    const it = await boot()
    const { status, body } = await post(it, '/list', { path: vault() })
    expect(status).toBe(200)
    expect(body.vault).toBe('Vault')
    expect(body.parent).toBeDefined()
    expect(names(body)).toEqual(['folder:数学教材', 'folder:数学笔记'])
    expect(names((await post(it, '/list', { path: join(vault(), '数学教材') })).body)).toEqual(['folder:md'])
    const md = list((await post(it, '/list', { path: join(vault(), '数学教材', 'md') })).body)
    // 中文按 locale 排：数值计算 在 附录 前
    expect(md.entries.map(({ kind, name }) => `${kind}:${name}`)).toEqual(['note:数值计算.md', 'note:附录.md'])
    expect(md.entries[0]!.bytes).toBeGreaterThan(10)
  })
  it('错误：路径不存在、不是文件夹、不是绝对路径、不是笔记', async () => {
    const it = await boot()
    expect(code((await post(it, '/list', { path: join(root, 'nope') })).body)).toBe('not-found')
    expect(code((await post(it, '/list', { path: join(vault(), '数学教材', 'ignore.txt') })).body)).toBe('not-found')
    expect((await post(it, '/list', { path: 'relative/path' })).status).toBe(400)
    expect(code((await post(it, '/import', { path: join(vault(), '数学教材', 'ignore.txt') })).body)).toBe('not-notes')
  })
  it('导入一篇：属性里的题目当名字，记着库和路径；书架里列得出来', async () => {
    const it = await boot()
    const { status, body } = await post(it, '/import', { path: join(vault(), '数学教材', 'md', '数值计算.md') })
    expect(status).toBe(200)
    const book = bookOf(body)
    expect(book).toMatchObject({ kind: 'notes', name: '数值计算', pages: 2, origin: { vault: 'Vault', path: '数学教材/md/数值计算.md', files: 1 } })
    expect(book.chapters.map(({ title, level }) => [title, level])).toEqual([['数值计算', 1], ['第一章', 2], ['1.1 雅可比迭代', 2]])
    const kept = await it.call(`${BOOK_PREFIX}/list`)
    expect((kept.body.books as Book[]).map((one) => one.id)).toContain(book.id)
    // 同一篇再导一次，还是同一份
    expect(bookOf((await post(it, '/import', { path: join(vault(), '数学教材', 'md', '数值计算.md') })).body).id).toBe(book.id)
  })
  it('导入一个文件夹：一篇一章、跳过隐藏目录；只选几篇、去掉开头几行也行', async () => {
    const it = await boot()
    const book = bookOf((await post(it, '/import', { path: join(vault(), '数学教材') })).body)
    expect(book).toMatchObject({ kind: 'notes', name: '数学教材', origin: { vault: 'Vault', path: '数学教材', files: 2 } })
    expect(book.chapters.filter(({ level }) => level === 1).map(({ title }) => title)).toEqual(['数值计算', '附录'])
    const picked = bookOf((await post(it, '/import', { path: join(vault(), '数学教材'), picks: ['md/附录.md'] })).body)
    expect(picked.origin?.files).toBe(1)
    expect(picked.chapters.map(({ title }) => title)).toEqual(['附录'])
    const dropped = bookOf((await post(it, '/import', { path: join(vault(), '数学教材', 'md', '数值计算.md'), drop: 3 })).body)
    expect(dropped.pages).toBe(1)
    expect(dropped.chapters.map(({ title }) => title)).toEqual(['数值计算'])
  })
  it('公式块整块留着；没有笔记、笔记里没有字都说清楚', async () => {
    const it = await boot()
    await mkdir(join(root, 'empty'), { recursive: true })
    expect(code((await post(it, '/import', { path: join(root, 'empty') })).body)).toBe('not-notes')
    expect(code((await post(it, '/import', { path: join(vault(), '数学笔记', '空.md') })).body)).toBe('empty')
    const math = bookOf((await post(it, '/import', { path: join(vault(), '数学笔记') })).body)
    expect(math.origin).toEqual({ vault: 'Vault', path: '数学笔记', files: 1 })
    // book_read 只给开了课的会话
    const m = await it.agent('m')
    await it.call(`${COURSE_PREFIX}/start`, { sessionId: 'm', kind: 'long', topic: '线性方程组', locale: 'zh', books: [{ id: math.id, picks: [[1, math.pages]] }] })
    const read = String((await it.use(m, 'book_read', { book: math.id, from: 1, to: 1 })).text)
    expect(read).toContain('$$ Ax = b $$')
    expect(read).not.toContain('删掉的')
  })
  it('开了课：导师看到两段规则，资料写着从哪个库来，book_read 读得出字、叫「第几段」', async () => {
    const it = await boot()
    const a = await it.agent('a')
    const book = bookOf((await post(it, '/import', { path: join(vault(), '数学教材', 'md', '数值计算.md') })).body)
    const { status } = await it.call(`${COURSE_PREFIX}/start`, { sessionId: 'a', kind: 'long', topic: '数值计算', locale: 'zh', books: [{ id: book.id, picks: [[1, book.pages]] }] })
    expect(status).toBe(200)
    const { text } = await it.sees(a)
    expect(text).toContain('# NOTES FROM OBSIDIAN')
    expect(text).toContain("# THE LEARNER'S OWN MATERIAL")
    expect(text).not.toContain('# AN ONLINE COURSE')
    expect(text).toContain('(notes from the Obsidian vault "Vault", "数学教材/md/数值计算.md", 1 note in 2 parts')
    const read = String((await it.use(a, 'book_read', { book: book.id, from: 1, to: 1 })).text)
    expect(read).toContain('迭代法收敛')
    expect(read).toContain('第 1 段')
  })
})
