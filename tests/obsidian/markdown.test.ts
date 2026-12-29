/** 交给现有 `src/host/book/notes.ts` 之前的 Obsidian 预处理：双链、属性、callout 照留，公式和代码里的字不动。 */
import { describe, expect, it } from 'vitest'

import { textBook } from '../../src/host/book/notes.js'
import { frontmatterOf, prepareNote } from '../../src/host/obsidian/markdown.js'
import { pageText } from '../../src/model/book/find.js'
import { pageName } from '../../src/model/book/types.js'

const readCombined = (notes: readonly { readonly body: string }[], title = '合集') => {
  const text = `${notes.map((note) => note.body).join('\n\n')}\n`
  return textBook(new TextEncoder().encode(text), 'b0123456789', `${title}.md`, new Date('2026-12-29T00:00:00Z'))
}

describe('Obsidian 属性块', () => {
  it('只取 title 和 tags，正文从后面起；没有属性块就原样返回', () => {
    const got = frontmatterOf('---\ntitle: "数值分析"\ntags:\n  - math\n  - #教材\naliases: [a]\n---\n# 第一章\n')
    expect(got.meta).toEqual({ title: '数值分析', tags: ['math', '教材'] })
    expect(got.body.trim()).toBe('# 第一章')
    const inline = frontmatterOf('---\ntags: [a, b]\n...\n正文\n')
    expect(inline.meta.tags).toEqual(['a', 'b'])
    expect(frontmatterOf('---\ntags: [数学, 物理]\n---\n正文').meta.tags).toEqual(['数学', '物理'])
    expect(frontmatterOf('---\ntags: [math, 物理]\n---\n正文').meta.tags).toEqual(['math', '物理'])
    expect(inline.body).toBe('正文\n')
    expect(frontmatterOf('没有属性块').meta).toEqual({ tags: [] })
  })
})

describe('prepareNote', () => {
  it('属性 title 当章名、tags 留一行；双链留显示文字，图片嵌块交给现有的 notes.ts', () => {
    const note = prepareNote('---\ntitle: 迭代法\ntags: [math, 数值]\n---\n# 旧标题\n见 [[第二章#迭代法|雅可比迭代]] 和 [[第三章]]，![[Figure 1.png]]\n> [!note] 注意 [[第四节]]\n', { fallback: '文件名' })
    expect(note?.title).toBe('迭代法')
    expect(note?.body.startsWith('# 迭代法\nTags: math, 数值\n')).toBe(true)
    const { pages } = readCombined([note!])
    const all = pages.map(pageText).join('\n')
    expect(all).toContain('见 雅可比迭代 和 第三章，')
    expect(all).toContain('[图片：Figure 1.png]')
    expect(all).toContain('注意 第四节')
  })

  it('一篇一章：原有的 # 标题降一级，读成 kind: text 的资料，按「第几段」说', () => {
    const a = prepareNote('---\ntitle: 数值计算\n---\n# 第一章\n正文一。\n## 1.1 雅可比迭代\n内容。', { fallback: 'a' })!
    const b = prepareNote('# 附录\n习题答案。', { fallback: '附录' })!
    const { book } = readCombined([a, b])
    expect(book.kind).toBe('text')
    expect(book.chapters.filter(({ level }) => level === 1).map(({ title }) => title)).toEqual(['数值计算', '附录'])
    expect(pageName(book, 1, 2, 'zh')).toBe('第 1–2 段')
    expect(pageName(book, 2, 2, 'en')).toBe('part 2')
  })

  it('上游点名的三句公式和代码原样保留；数学和代码里的双链、%% 也不动', () => {
    const cases = [
      '当 $a<b$ 且 $c>d$ 时成立',
      '$P(A|B) == Q$, $R==1$',
      '`if (a<b && b>c) x == y;`',
    ]
    const fenced = '```c\nif (a<b && b>c) x == y;\n// # 不是标题 [[代码里的链接]]\n```'
    const md = [...cases, fenced, '公式里的 $a [[x]] %% y$ 不改', '代码 `%% [[x]]` 不改'].join('\n\n')
    const note = prepareNote(md, { fallback: '公式' })!
    const { pages } = readCombined([note])
    const all = pages.map(pageText).join('\n')
    for (const line of [...cases, 'if (a<b && b>c) x == y;', '// # 不是标题 [[代码里的链接]]', '$a [[x]] %% y$', '`%% [[x]]`']) {
      expect(all).toContain(line)
    }
  })

  it('去掉开头 N 行在属性块之后算；正文没有字就跳过这一篇', () => {
    const note = prepareNote('---\ntitle: x\n---\n乱码一\n乱码二\n正文', { drop: 2, fallback: '备用' })!
    expect(note.title).toBe('x')
    expect(note.body).toContain('正文')
    expect(note.body).not.toContain('乱码')
    expect(prepareNote('\n\n', { fallback: '空' })).toBeUndefined()
    expect(prepareNote('%%只有注释%%', { fallback: '空' })).toBeUndefined()
  })
})
