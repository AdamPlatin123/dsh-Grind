/**
 * Obsidian 的 Markdown 变成一行一行的字：标题记着级别，别的都是正文。只做字，不画图。
 *
 * - 开头的属性块只取题目和标签；正文里 `$$ … $$` 整块算一行，不断开。
 * - HTML 标签剥掉只留字；图片留个「[图：说明]」占位，导师知道这里有图、自己画。
 * - `[[笔记|显示文字]]` 留显示文字；`> [!note] 标题` 当三级标题，引用里的字照样读。
 * - `drop`：去掉正文开头这么多行。MinerU 转出来的书，开头常是版权页的乱码。
 */
export interface NoteRow { readonly text: string; readonly level?: 1 | 2 | 3 | undefined }
export interface NoteMeta { readonly title?: string | undefined; readonly tags: readonly string[] }

const plain = (value: string): string => value.trim().replace(/^["'](.*)["']$/, '$1').trim()

/** 开头的属性块（`---` 到 `---`）。 */
export function frontmatterOf(md: string): { readonly meta: NoteMeta; readonly body: string } {
  const none = { meta: { tags: [] }, body: md }
  if (!/^---\r?\n/.test(md)) return none
  const lines = md.split(/\r?\n/)
  const end = lines.findIndex((line, i) => i > 0 && line.trim() === '---')
  if (end < 0) return none
  const tags: string[] = []
  let title: string | undefined
  let inTags = false
  for (const line of lines.slice(1, end)) {
    const item = /^([\w-]+)\s*:\s*(.*)$/.exec(line)
    if (item) {
      inTags = item[1] === 'tags'
      if (item[1] === 'title' && title === undefined && item[2]) title = plain(item[2])
      if (inTags) for (const one of item[2]?.match(/#[\w\-/\u4e00-\u9fff]+|(?<!#)\b[\w\-/\u4e00-\u9fff]+(?=[,\]\s]|$)/g) ?? []) tags.push(one.replace(/^#/, ''))
      continue
    }
    if (inTags) { const one = /^\s*-\s+(.+)$/.exec(line); if (one) tags.push(plain(one[1]!).replace(/^#/, '')) }
  }
  return { meta: { ...(title ? { title } : {}), tags }, body: lines.slice(end + 1).join('\n') }
}

const ENTITIES: Readonly<Record<string, string>> = { amp: '&', lt: '<', gt: '>', nbsp: ' ', quot: '"', apos: "'", '#39': "'" }
const unescape = (text: string): string => text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, name: string) => {
  if (name[0] === '#') { const code = name[1]?.toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10); return Number.isFinite(code) && code! < 0x110000 ? String.fromCodePoint(code!) : whole }
  return ENTITIES[name.toLowerCase()] ?? whole
})

/** 一行里的各种记号：HTML、图片、双链、注释。留纯字，`$公式$`、`**重点**` 原样留着。 */
export function inline(line: string): string {
  return unescape(line
    .replace(/%%[\s\S]*?%%/g, '')
    .replace(/!\[\[([^\]]*)\]\]/g, (_, inner: string) => `[图：${inner.split('|')[0]!.split('#')[0]!.trim() || '图片'}]`)
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, (_, alt: string) => `[图：${alt.trim() || '图片'}]`)
    .replace(/\[\[([^\]]+)\]\]/g, (_, inner: string) => { const [target, alias] = inner.split('|'); return (alias ?? target)!.replace('#', ' > ').trim() })
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/==([^=]+)==/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1'))
    .replace(/\s+$/g, '')
}

const CJK = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]$/
/** 软换行的几行接成一段：汉字之间不留空格，别的之间留一个。 */
const join = (lines: readonly string[]): string => lines.reduce((out, piece) => !out ? piece : CJK.test(out) && /^[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/.test(piece) ? out + piece : `${out} ${piece}`, '')

const HEADING = /^(#{1,6})\s+(.*)$/
const FENCE = /^\s*(```|~~~)/
const RULE = /^\s*([-*_])(?:\s*\1){2,}\s*$/
const CALLOUT = /^\s*>\s*\[!\w+\]\s*[-+]?\s*(.*)$/
const QUOTE = /^\s*>\s?/
const ITEM = /^\s*(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.*)$/
const TABLE = /^\s*\|.*\|\s*$/
const SEPARATOR = /^\s*\|?[\s:|-]+\|?\s*$/
const IMAGE = /^\s*(?:!\[\[[^\]]*\]\]|!\[[^\]]*\]\([^)]*\))\s*$/

/** 正文变成行。空行分段；标题、列表项、表格行、代码块、公式块各自一行。 */
export function rowsOf(md: string, { drop = 0 }: { readonly drop?: number } = {}): NoteRow[] {
  // 多行的公式块先并成一行，后面就不会在公式中间断开
  const body = frontmatterOf(md).body.replace(/\$\$([\s\S]*?)\$\$/g, (_, inner: string) => `$$ ${inner.replace(/\s*\n\s*/g, ' ').trim()} $$`)
  const lines = body.split('\n').slice(Math.max(0, Math.trunc(drop)))
  const rows: NoteRow[] = []
  let para: string[] = []
  const flush = (): void => { const text = join(para.map((one) => inline(one).trim()).filter(Boolean)); if (text) rows.push({ text }); para = [] }
  const push = (text: string, level?: 1 | 2 | 3): void => { flush(); const own = inline(text).replace(/\s+$/g, ''); if (own) rows.push(level === undefined ? { text: own } : { text: own, level }) }
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    const fence = FENCE.exec(line)
    if (fence) {
      const buf: string[] = []
      while (i + 1 < lines.length && !lines[i + 1]!.includes(fence[1]!)) buf.push(lines[++i]!)
      i++
      push(buf.join('\n'))
      continue
    }
    if (/^\s*\$\$/.test(line)) { push(line.trim()); continue }
    if (!line.trim()) { flush(); continue }
    const heading = HEADING.exec(line)
    if (heading) { push(heading[2]!, Math.min(heading[1]!.length, 3) as 1 | 2 | 3); continue }
    if (RULE.test(line)) { flush(); continue }
    const callout = CALLOUT.exec(line)
    if (callout) { if (callout[1]) push(callout[1], 3); else flush(); continue }
    const bare = line.replace(QUOTE, '')
    const item = ITEM.exec(bare)
    if (item && !TABLE.test(bare)) { push(item[1]!); continue }
    if (TABLE.test(bare)) { if (!SEPARATOR.test(bare)) push(bare); continue }
    if (IMAGE.test(bare)) { push(bare); continue }
    para.push(bare)
  }
  flush()
  return rows
}

/** 这一篇叫什么：属性里的题目，第一个一级标题，再不然就用文件名。 */
export function titleOf(md: string, fallback: string): string {
  const { meta, body } = frontmatterOf(md)
  if (meta.title) return meta.title
  const first = rowsOf(body).find(({ level }) => level === 1)
  return first?.text ?? fallback
}
