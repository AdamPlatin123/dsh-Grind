import { describe, expect, it } from 'vitest'

import { frontmatterOf, rowsOf, titleOf } from '../../src/model/book/markdown.js'
import { notesBook } from '../../src/model/book/notes.js'
import { FULL, softCut } from '../../src/model/book/text-book.js'
import { pageName, textOnly } from '../../src/model/book/types.js'

describe('Obsidian 的 Markdown 变成行', () => {
  it('属性块只取题目和标签，正文从后面起', () => {
    const got = frontmatterOf('---\ntitle: "数值分析"\ntags:\n  - math\n  - #教材\naliases: [a]\n---\n# 第一章\n')
    expect(got.meta).toEqual({ title: '数值分析', tags: ['math', '教材'] })
    expect(got.body.trim()).toBe('# 第一章')
    expect(frontmatterOf('没有属性块').meta).toEqual({ tags: [] })
    expect(titleOf('---\ntitle: 来自属性\n---\n正文', '备用')).toBe('来自属性')
    expect(titleOf('# 第一个标题\n正文', '备用')).toBe('第一个标题')
    expect(titleOf('只有正文', '文件名')).toBe('文件名')
  })
  it('标题分级、软换行接成一段、汉字之间不留空格', () => {
    const rows = rowsOf('## 第二节 迭代法\n这是第一行\n这是第二行，接着上一行。\n\nand English wraps\nlike this.\n\n### 小节')
    expect(rows).toEqual([{ text: '第二节 迭代法', level: 2 }, { text: '这是第一行这是第二行，接着上一行。' }, { text: 'and English wraps like this.' }, { text: '小节', level: 3 }])
  })
  it('多行的公式块算一行，不会被切开', () => {
    const long = 'x'.repeat(3000)
    const md = `前面一句。\n\n$$\n\\int_0^1 f(x)\\,dx = ${long}\n$$\n\n后面一句。`
    const rows = rowsOf(md)
    expect(rows.map(({ text }) => text.slice(0, 7))).toEqual(['前面一句。', '$$ \\int', '后面一句。'])
    expect(rows[1]!.text.startsWith('$$ \\int_0^1') && rows[1]!.text.endsWith('$$')).toBe(true)
    // 再长也不在公式里断：切出来的每一块都不以单个 `$` 开头或结尾
    const pieces = softCut(rows[1]!).map(({ text }) => text)
    expect(pieces.length).toBeGreaterThan(1)
    for (const piece of pieces) { expect((piece.match(/\$/g) ?? []).length % 2).toBe(0) }
  })
  it('长段在公式外面的句末断开', () => {
    const text = `${'字'.repeat(FULL - 10)}。${'y'.repeat(2000)}`
    const pieces = softCut({ text }).map(({ text: one }) => one)
    expect(pieces.length).toBe(2)
    expect(pieces[0]!.endsWith('。')).toBe(true)
    expect(pieces.join('')).toBe(text)
    // 找不到句末就硬切，不丢字
    const hard = softCut({ text: 'a'.repeat(FULL * 2 + 5) }).map(({ text: one }) => one)
    expect(hard.map((one) => one.length)).toEqual([FULL, FULL, 5])
  })
  it('剥掉 HTML、解开实体，图片留占位，双链留显示文字', () => {
    const rows = rowsOf('<p>速度 v = <sup>2</sup> 米/秒 &amp; more</p>\n![](images/abc.jpg)\n![[Figure 1.png|100x145]]\n见 [[第二章#迭代法|雅可比迭代]] 和 [[第三章]]\n<!-- 注释 --> %%隐藏%% 留下')
    expect(rows.map(({ text }) => text)).toEqual(['速度 v = 2 米/秒 & more', '[图：图片]', '[图：Figure 1.png]', '见 雅可比迭代 和 第三章留下'])
  })
  it('引用、callout、列表、表格、代码块、分隔线', () => {
    const md = ['> [!note] 注意', '> 引用里的话', '> [!tip]-', '继续引用', '- 第一项', '- [ ] 待办', '2. 第二项', '| 列一 | 列二 |', '|---|---|', '| 1 | 2 |', '```py', 'print(1)', 'print(2)', '```', '---', '最后'].join('\n')
    expect(rowsOf(md)).toEqual([
      { text: '注意', level: 3 }, { text: '引用里的话' }, { text: '继续引用' }, { text: '第一项' }, { text: '待办' }, { text: '第二项' },
      { text: '| 列一 | 列二 |' }, { text: '| 1 | 2 |' }, { text: 'print(1)\nprint(2)' }, { text: '最后' },
    ])
  })
  it('去掉开头几行', () => {
    expect(rowsOf('---\ntitle: x\n---\n乱码一\n乱码二\n正文', { drop: 2 }).map(({ text }) => text)).toEqual(['正文'])
  })
})

describe('笔记变成一份资料', () => {
  const parts = [
    { title: '数值计算', rows: [{ text: '数值计算', level: 1 as const }, ...Array.from({ length: 60 }, (_, i) => [{ text: `第 ${i + 1} 节`, level: 2 as const }, { text: `第 ${i + 1} 节的内容。`.repeat(90) }]).flat()] },
    { title: '附录', rows: [{ text: '附录 A', level: 1 as const }, { text: '习题答案' }] },
  ]
  it('每篇一章、小标题二级章，超过 40 个也照列；记着从哪个库来', () => {
    const { book, pages } = notesBook({ id: 'b0123456789', title: '数学教材', vault: 'Vault', path: '数学教材/md', parts, now: new Date('2026-12-29T00:00:00Z') })
    expect(book).toMatchObject({ kind: 'notes', name: '数学教材', origin: { vault: 'Vault', path: '数学教材/md', files: 2 }, addedAt: '2026-12-29T00:00:00.000Z', pages: pages.length })
    expect(book.chapters.filter(({ level }) => level === 1).map(({ title }) => title)).toEqual(['数值计算', '附录'])
    expect(book.chapters.filter(({ level }) => level === 2).length).toBe(60)
    expect(book.chapters.at(-1)).toMatchObject({ title: '附录', from: pages.length })
    expect(book.source).toBeUndefined()
  })
  it('没有题目就用路径当名字；只有字的资料叫「第几段」', () => {
    const { book } = notesBook({ id: 'b0000000000', title: ' ', vault: 'V', path: '文件夹', parts: [{ title: 'a', rows: [{ text: '字' }] }] })
    expect(book.name).toBe('文件夹')
    expect(textOnly(book)).toBe(true)
    expect(pageName(book, 2, 4, 'zh')).toBe('第 2–4 段')
    expect(pageName(book, 2, 2, 'en')).toBe('part 2')
  })
})
