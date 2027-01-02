import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import { WORKSPACE_LIMIT, importable, listWorkspaceFiles } from '../../src/host/book/workspace.js'
import { isPaged, isText } from '../../src/model/book/formats.js'

const made: string[] = []
afterEach(async () => { for (const dir of made.splice(0)) await rm(dir, { recursive: true, force: true }) })
async function fixture(): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), 'grind-workspace-'))
  made.push(root)
  await mkdir(join(root, 'notes', 'deep'), { recursive: true })
  await mkdir(join(root, 'node_modules', 'pkg'), { recursive: true })
  await mkdir(join(root, '.obsidian'), { recursive: true })
  await writeFile(join(root, 'notes', 'z-lecture.md'), '# lecture')
  await writeFile(join(root, 'notes', 'deep', 'a.txt'), 'line one\nline two')
  await writeFile(join(root, 'notes', 'diagram.png'), 'not a textbook')
  await writeFile(join(root, 'paper.pdf'), '%PDF-1.7')
  await writeFile(join(root, 'slides.pptx'), 'zip')
  await writeFile(join(root, 'node_modules', 'pkg', 'README.md'), 'dependency')
  await writeFile(join(root, '.obsidian', 'secret.md'), 'hidden')
  await writeFile(join(root, '.hidden.txt'), 'hidden file')
  return root
}

describe('工作区里能当教材的文件', () => {
  it('只列现有导入路径认识的格式，跳过隐藏项和依赖目录', async () => {
    const root = await fixture()
    const found = await listWorkspaceFiles(root)
    expect(found).toMatchObject({ root, truncated: false, limit: WORKSPACE_LIMIT })
    expect(found.files.map(({ relative }) => relative)).toEqual(['notes/deep/a.txt', 'notes/z-lecture.md', 'paper.pdf', 'slides.pptx'])
    expect(found.files.every(({ path }) => path.startsWith(root))).toBe(true)
    expect(found.files.every(({ size }) => size > 0)).toBe(true)
    expect(importable('notes/x.markdown')).toBe(true)
    expect(importable('notes/x.EPUB')).toBe(true)
    expect(importable('notes/x.txt')).toBe(true)
    expect(importable('notes/x.png')).toBe(false)
  })

  it('刚好到上限不算截断，多出一份才标记并只返回前 limit 份', async () => {
    const root = await mkdtemp(join(tmpdir(), 'grind-workspace-'))
    made.push(root)
    for (const name of ['a.md', 'b.txt', 'c.pdf', 'd.pptx']) await writeFile(join(root, name), 'x')
    const exact = await listWorkspaceFiles(root, 4)
    expect(exact).toMatchObject({ truncated: false, limit: 4 })
    expect(exact.files.map(({ name }) => name)).toEqual(['a.md', 'b.txt', 'c.pdf', 'd.pptx'])
    const cut = await listWorkspaceFiles(root, 3)
    expect(cut).toMatchObject({ truncated: true, limit: 3 })
    expect(cut.files.map(({ name }) => name)).toEqual(['a.md', 'b.txt', 'c.pdf'])
    expect(Object.keys(cut.files[0]!).sort()).toEqual(['name', 'path', 'relative', 'size'])
  })

  it('默认最多返回 500 份；恰好 500 份不提示，第 501 份存在时才标截断', async () => {
    expect(WORKSPACE_LIMIT).toBe(500)
    const root = await mkdtemp(join(tmpdir(), 'grind-workspace-'))
    made.push(root)
    await Promise.all(Array.from({ length: 500 }, (_, i) => writeFile(join(root, `f${String(i).padStart(3, '0')}.md`), 'x')))
    const exact = await listWorkspaceFiles(root)
    expect(exact).toMatchObject({ truncated: false, limit: 500 })
    expect(exact.files).toHaveLength(500)
    await writeFile(join(root, 'f500.md'), 'x')
    const over = await listWorkspaceFiles(root)
    expect(over).toMatchObject({ truncated: true, limit: 500 })
    expect(over.files).toHaveLength(500)
    expect([over.files[0]?.name, over.files.at(-1)?.name]).toEqual(['f000.md', 'f499.md'])
  })

  it('放行的格式与原生导入共用同一套规则', () => {
    for (const name of ['a.md', 'a.markdown', 'a.txt', 'a.pdf', 'a.docx', 'a.odt', 'a.pptx']) expect(importable(name), name).toBe(isPaged(name) || isText(name))
    for (const name of ['a.png', 'a.exe', 'a.md.exe', 'a']) expect(importable(name), name).toBe(false)
  })
})
