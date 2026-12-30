/** 列出学习会话所在 DSH 工作区里可以直接当教材的文件。只看目录项和大小，不读文件内容。 */
import { readdir, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'

import { isPaged, isText } from '../../model/book/formats.js'

export interface WorkspaceFile {
  /** 绝对路径，交给现有的 /import。 */
  readonly path: string
  readonly name: string
  /** 相对工作区根目录，给界面看。 */
  readonly relative: string
  readonly size: number
}
export interface WorkspaceListing { readonly root: string; readonly files: readonly WorkspaceFile[] }

const SKIP = new Set(['node_modules', '__pycache__', 'dist', 'build', 'target', 'vendor'])
const LIMIT = 500
const MAX_DEPTH = 8
/** 和 /import 认的格式同一套规则：Word、PPT、PDF 和 0.4 起原生读的 Markdown、txt。 */
export const importable = (name: string): boolean => isPaged(name) || isText(name)

export async function listWorkspaceFiles(cwd: string, limit = LIMIT): Promise<WorkspaceListing> {
  const root = resolve(cwd)
  const files: WorkspaceFile[] = []
  let visited = 0
  const walk = async (dir: string, depth: number): Promise<void> => {
    if (depth > MAX_DEPTH || files.length >= limit || visited >= 20_000) return
    let entries
    try { entries = await readdir(dir, { withFileTypes: true }) } catch { return }
    entries.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
    for (const entry of entries) {
      if (files.length >= limit || visited >= 20_000) return
      visited += 1
      if (entry.name.startsWith('.') || SKIP.has(entry.name)) continue
      const full = join(dir, entry.name)
      // 不跟符号链接：工作区里的链接可能指到外面去。
      if (entry.isSymbolicLink()) continue
      if (entry.isDirectory()) { await walk(full, depth + 1); continue }
      if (!entry.isFile() || !importable(entry.name)) continue
      let size = 0
      try { const info = await stat(full); if (!info.isFile()) continue; size = info.size } catch { continue }
      const relative = full.slice(root.length).replace(/^[\\/]+/, '').replace(/\\/g, '/')
      files.push({ path: full, name: entry.name, relative, size })
    }
  }
  await walk(root, 0)
  files.sort((a, b) => (a.relative < b.relative ? -1 : a.relative > b.relative ? 1 : 0))
  return { root, files }
}
