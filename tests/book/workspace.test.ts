import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import { importable, listWorkspaceFiles } from '../../src/host/book/workspace.js'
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

it('只列现有导入路径认识的教材文件，跳过隐藏项和依赖目录', async () => {
  const root = await fixture()
  const found = await listWorkspaceFiles(root)
  expect(found.root).toBe(root)
  expect(found.files.map(({ relative }) => relative)).toEqual(['notes/deep/a.txt', 'notes/z-lecture.md', 'paper.pdf', 'slides.pptx'])
  expect(found.files.every(({ path }) => path.startsWith(root))).toBe(true)
  expect(found.files.every(({ size }) => size > 0)).toBe(true)
  expect(importable('notes/x.markdown')).toBe(true)
  expect(importable('notes/x.txt')).toBe(true)
  expect(importable('notes/x.png')).toBe(false)
})

it('数量上限由调用方控制，结果稳定且不返回内容', async () => {
  const root = await fixture()
  const one = await listWorkspaceFiles(root, 1)
  expect(one.files).toHaveLength(1)
  expect(Object.keys(one.files[0]!).sort()).toEqual(['name', 'path', 'relative', 'size'])
  const again = await listWorkspaceFiles(root)
  expect(again.files).toEqual((await listWorkspaceFiles(root)).files)
})

it('放行的文本格式与 /import 共用同一规则', () => {
  for (const name of ['a.md', 'a.markdown', 'a.txt', 'a.pdf', 'a.docx', 'a.odt', 'a.pptx']) expect(importable(name), name).toBe(isPaged(name) || isText(name))
  for (const name of ['a.png', 'a.exe', 'a.md.exe', 'a']) expect(importable(name)).toBe(false)
})
