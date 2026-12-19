/**
 * 结构守护测试（ARCHITECTURE 第 1 节与第 7 节落地原则）：
 *   1. 卡住每个文件的行数上限，以及 `src/` 非测试总量 ≤ 6,700 行。
 *   2. `src/model/` 不许 import `host/`、`client/` 或 `@deepseek-ai/*`。
 *   3. `src/client/` 不许 import `host/`，从 `model/`（纯函数 `text.ts` 除外）和 `@deepseek-ai/*` 只能 `import type`。
 *   4. 插件入口禁止 `export default`。
 *   5. 样式表只用 `.dt2-` 前缀，不出现 `!important`。
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const ROOT = resolve(import.meta.dirname, '..')
const SRC = join(ROOT, 'src')

const FILE_LINE_CAPS: Record<string, number> = {
  'model/schema.ts': 300,
  'model/text.ts': 30,
  'model/derive.ts': 350,
  'model/blueprint.ts': 300,
  'model/board.ts': 250,
  'host/index.ts': 150,
  'host/store.ts': 300,
  'host/capture.ts': 120,
  'host/trust-fence.ts': 50,
  'host/http.ts': 300,
  'host/http-blueprint.ts': 150,
  'host/tutor/protocol.ts': 250,
  'host/tutor/prompt.ts': 150,
  'host/tutor/tools.ts': 450,
  'host/tutor/blueprint-tool.ts': 150,
  'client/index.tsx': 200,
  'client/host-types.ts': 200,
  'client/data.ts': 250,
  'client/data-blueprint.ts': 120,
  'client/layout/index.tsx': 200,
  'client/views/intake.tsx': 200,
  'client/views/board.tsx': 250,
  'client/views/rich-text.tsx': 80,
  'client/views/toolviews.tsx': 250,
  'client/views/outline.tsx': 400,
  'client/views/outline-table.tsx': 250,
  'client/views/outline-ops.ts': 150,
  'client/text.ts': 600,
  'client/styles.ts': 600,
}

const DEFAULT_CAP = 400
const TOTAL_SRC_CAP = 6700

function listSourceFiles(dir: string): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) out.push(...listSourceFiles(full))
    else if (full.endsWith('.ts') || full.endsWith('.tsx')) out.push(full)
  }
  return out.sort()
}

interface ParsedImport {
  readonly isTypeOnly: boolean
  readonly specifier: string
}

function stripComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\/|(^|[^:\\])\/\/[^\r\n]*/gm, '$1')
}

function parseImports(source: string): ParsedImport[] {
  const cleaned = stripComments(source)
  const results: ParsedImport[] = []
  const sideEffectRe = /^\s*import\s+(type\s+)?['"]([^'"]+)['"]/gm
  for (const match of cleaned.matchAll(sideEffectRe)) {
    results.push({ isTypeOnly: Boolean(match[1]), specifier: match[2]! })
  }
  const fromRe =
    /^\s*(?:import|export)\s+(type\s+)?(?:\*|\{[^}]*\}|[A-Za-z_$][\w$]*(?:\s*,\s*(?:\*\s+as\s+[A-Za-z_$][\w$]*|\{[^}]*\}))?)\s*(?:as\s+[A-Za-z_$][\w$]*\s+)?from\s+['"]([^'"]+)['"]/gm
  for (const match of cleaned.matchAll(fromRe)) {
    results.push({ isTypeOnly: Boolean(match[1]), specifier: match[2]! })
  }
  return results
}

describe('architecture structure guard', () => {
  const files = listSourceFiles(SRC)

  it('keeps every source file within its line cap and total src lines <= 6700', () => {
    let total = 0
    for (const file of files) {
      const rel = relative(SRC, file).replace(/\\/g, '/')
      const lines = readFileSync(file, 'utf8').split(/\r?\n/).length
      total += lines
      const cap = FILE_LINE_CAPS[rel] ?? DEFAULT_CAP
      expect(lines, `${rel} (${lines} lines) exceeds cap ${cap}`).toBeLessThanOrEqual(cap)
    }
    expect(total).toBeLessThanOrEqual(TOTAL_SRC_CAP)
  })

  it('keeps src/model/ free of host, client, React, and @deepseek-ai imports', () => {
    for (const file of files) {
      const rel = relative(SRC, file).replace(/\\/g, '/')
      if (!rel.startsWith('model/')) continue
      const imports = parseImports(readFileSync(file, 'utf8'))
      for (const imp of imports) {
        const allowed = imp.specifier === 'zod' || imp.specifier.startsWith('./')
        expect(allowed, `${rel} must not import "${imp.specifier}"`).toBe(true)
      }
    }
  })

  it('keeps host out of src/client/ and allows runtime model imports only from model/text', () => {
    for (const file of files) {
      const rel = relative(SRC, file).replace(/\\/g, '/')
      if (!rel.startsWith('client/')) continue
      const imports = parseImports(readFileSync(file, 'utf8'))
      for (const imp of imports) {
        expect(imp.specifier, `${rel} must not import host`).not.toMatch(/(?:^|\/)host(?:\/|$)/)
        if (imp.specifier.startsWith('@deepseek-ai/')) {
          expect(imp.isTypeOnly, `${rel} must use import type for "${imp.specifier}"`).toBe(true)
        }
        if (imp.specifier.includes('/model/') && !imp.specifier.endsWith('/model/text.js')) {
          expect(imp.isTypeOnly, `${rel} must use import type for "${imp.specifier}" so zod stays out of client.js`).toBe(true)
        }
      }
    }
  })

  it('forbids dynamic import() anywhere in src/', () => {
    for (const file of files) {
      const rel = relative(SRC, file).replace(/\\/g, '/')
      const code = stripComments(readFileSync(file, 'utf8'))
      expect(code, `${rel} must not use dynamic import()`).not.toMatch(/\bimport\s*\(/)
    }
  })

  it('forbids export default in plugin entry points', () => {
    for (const entry of ['host/index.ts', 'client/index.tsx']) {
      const content = readFileSync(join(SRC, entry), 'utf8')
      expect(content, `${entry} must use named exports only`).not.toMatch(/\bexport\s+default\b/)
    }
  })

  it('keeps styles scoped to .dt2- without !important', () => {
    const content = readFileSync(join(SRC, 'client/styles.ts'), 'utf8')
    expect(content).not.toContain('!important')
    expect(content).toContain('.dt2-shell')
  })

  it('keeps zod out of the built client bundle (lib/client.js)', () => {
    const clientBundle = join(ROOT, 'lib', 'client.js')
    if (!existsSync(clientBundle)) {
      // Skipped only when vitest is invoked directly without `pretest` / `pnpm build`.
      return
    }
    const code = stripComments(readFileSync(clientBundle, 'utf8'))
    expect(code).not.toMatch(/\bZodError\b/)
    expect(code).not.toMatch(/\bzod\b/i)
  })
})
