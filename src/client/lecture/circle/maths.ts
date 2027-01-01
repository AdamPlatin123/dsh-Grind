/**
 * 公式里圈住了哪几个字，再写回 TeX。
 *
 * 公式的结构在 MathML 里。存成的文件里看到的就是 MathML；在 DSH 里看到的是 KaTeX 另外排的一份，
 * 两份的字一样、先后略有不同，这里把它们对上，就知道每个字画在哪、在式子里是哪一块。
 */
import { union } from './shape.js'
import type { Box } from './shape.js'

export interface Glyph { readonly leaf: Element; readonly box: Box }
const boxOf = ({ left, top, width, height }: DOMRect): Box => ({ x: left, y: top, w: width, h: height })
const LEAF = /^m(?:i|n|o|text)$/
const SILENT = /[\s\u00a0\u200b-\u200d\u2060-\u2064]/

const kids = (node: Element): Element[] => [...node.children].filter(({ localName }) => localName !== 'annotation')
/** KaTeX 那一份里字的先后：分数先写下面，求和号先写下标，矩阵一列一列写。 */
function drawn(node: Element): Element[] {
  const all = kids(node)
  const [a, b, c] = all
  switch (node.localName) {
    case 'mfrac': case 'mroot': case 'munder': return [b, a].filter((one) => one !== undefined)
    case 'munderover': return [b, a, c].filter((one) => one !== undefined)
    case 'mtable': { const rows = all.map(kids); return (rows[0] ?? []).flatMap((_, col) => rows.flatMap((row) => row[col] ?? [])) }
    default: return all
  }
}
const leavesOf = (node: Element, order: (node: Element) => Element[] = kids): Element[] => (LEAF.test(node.localName) ? [node] : order(node).flatMap((child) => leavesOf(child, order)))

/** 两串字对齐，取最长的公共部分；对不上的字就当没有位置。 */
function align(a: readonly string[], b: readonly string[]): [number, number][] {
  const best = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1))
  for (let i = a.length - 1; i >= 0; i -= 1) for (let j = b.length - 1; j >= 0; j -= 1) best[i]![j] = a[i] === b[j] ? best[i + 1]![j + 1]! + 1 : Math.max(best[i + 1]![j]!, best[i]![j + 1]!)
  const out: [number, number][] = []
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) { out.push([i, j]); i += 1; j += 1 } else if (best[i + 1]![j]! >= best[i]![j + 1]!) i += 1
    else j += 1
  }
  return out
}

/** 太长的公式不逐字对，整个算一块。 */
const LONGEST = 600
export function glyphsOf(holder: Element): Glyph[] {
  const math = holder.querySelector('math')
  // 程序不拆开，一行算一块
  const code = holder.querySelector('.dt2-math-code')
  if (code) return [{ leaf: code, box: boxOf(code.getBoundingClientRect()) }]
  if (!math) return []
  const laid = holder.querySelector('.katex-html')
  if (!laid) return leavesOf(math).map((leaf) => ({ leaf, box: boxOf(leaf.getBoundingClientRect()) })).filter(({ leaf, box }) => box.w > 0 && [...(leaf.textContent ?? '')].some((ch) => !SILENT.test(ch)))
  const seen: { ch: string; box: Box }[] = []
  const walker = document.createTreeWalker(laid, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.textContent ?? ''
    for (let i = 0; i < text.length; i += 1) {
      if (SILENT.test(text[i]!)) continue
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      seen.push({ ch: text[i]!, box: boxOf(range.getBoundingClientRect()) })
    }
  }
  const letters = leavesOf(math, drawn).flatMap((leaf) => [...(leaf.textContent ?? '')].filter((ch) => !SILENT.test(ch)).map((ch) => ({ ch, leaf })))
  if (seen.length > LONGEST || letters.length > LONGEST) return []
  const boxes = new Map<Element, Box[]>()
  for (const [i, j] of align(seen.map(({ ch }) => ch), letters.map(({ ch }) => ch))) {
    const { leaf } = letters[j]!
    boxes.set(leaf, [...(boxes.get(leaf) ?? []), seen[i]!.box])
  }
  return leavesOf(math).flatMap((leaf) => { const own = boxes.get(leaf); return own ? [{ leaf, box: union(own) }] : [] })
}

export const sourceOf = (holder: Element): string => holder.querySelector('annotation')?.textContent?.trim() ?? holder.textContent ?? ''

const SPECIAL: Readonly<Record<string, string>> = { '{': '\\{', '}': '\\}', '%': '\\%', '#': '\\#', '&': '\\&', $: '\\$', _: '\\_', '\\': '\\backslash ' }
const ACCENTS: Readonly<Record<string, string>> = { '⃗': 'vec', '→': 'vec', '^': 'hat', 'ˆ': 'hat', '¯': 'bar', '‾': 'bar', ˉ: 'bar', '˙': 'dot', '¨': 'ddot', '~': 'tilde', '˜': 'tilde' }
const NAMES = /^(?:sin|cos|tan|cot|sec|csc|ln|log|exp|lim|max|min|det|dim|gcd|arg|sup|inf|sinh|cosh|tanh)$/
const wrap = (tex: string): string => (/^(?:[^\\{}^_]|\\[a-zA-Z]+)$/u.test(tex) ? tex : `{${tex}}`)

/** 把 MathML 的一块写回 TeX。用的是能照着排回来的写法，不求和原来一字不差。 */
export function texOf(node: Element): string {
  const part = (index: number): string => { const child = kids(node)[index]; return child ? texOf(child) : '' }
  const text = (node.textContent ?? '').replace(/[\u200b-\u200d\u2060-\u2064]/g, '')
  switch (node.localName) {
    case 'mtext': return text.trim() === '' ? ' ' : `\\text{${text}}`
    case 'mi': case 'mn': case 'mo':
      if (/^[a-zA-Z]{2,}$/.test(text)) return NAMES.test(text) ? `\\${text} ` : `\\mathrm{${text}}`
      return Array.from(text, (ch) => SPECIAL[ch] ?? ch).join('')
    case 'mspace': return ' '
    case 'msup': return `${wrap(part(0))}^{${part(1)}}`
    case 'msub': case 'munder': return `${wrap(part(0))}_{${part(1)}}`
    case 'msubsup': case 'munderover': return `${wrap(part(0))}_{${part(1)}}^{${part(2)}}`
    case 'mover': { const accent = ACCENTS[(kids(node)[1]?.textContent ?? '').trim()]; return accent ? `\\${accent}{${part(0)}}` : `\\overset{${part(1)}}{${part(0)}}` }
    case 'mfrac': return `\\frac{${part(0)}}{${part(1)}}`
    case 'msqrt': return `\\sqrt{${kids(node).map(texOf).join('')}}`
    case 'mroot': return `\\sqrt[${part(1)}]{${part(0)}}`
    case 'mtable': return `\\begin{matrix}${kids(node).map((row) => kids(row).map(texOf).join('&')).join('\\\\')}\\end{matrix}`
    default: return kids(node).map(texOf).join('')
  }
}
/** 圈住的那几个字写成 TeX：整块都圈住了就带着它的结构，只圈住一部分就把圈到的接起来。 */
export function pickedTex(node: Element, picked: ReadonlySet<Element>, placed: ReadonlySet<Element>): string {
  const own = leavesOf(node).filter((leaf) => placed.has(leaf))
  if (!own.some((leaf) => picked.has(leaf))) return ''
  if (own.every((leaf) => picked.has(leaf))) return texOf(node)
  const parts = kids(node).map((child) => pickedTex(child, picked, placed))
  const [a = '', b = '', c = ''] = parts
  // 分数、上下标只圈住一部分：两边都沾到了就还写成分数和上下标，不然连在一起会看成另一个式子
  if (node.localName === 'mfrac' && a && b) return `\\frac{${a}}{${b}}`
  if (/^msu[bp]$|^msubsup$/.test(node.localName) && a) {
    const [low, high] = node.localName === 'msup' ? ['', b] : [b, c]
    return `${wrap(a)}${low && `_{${low}}`}${high && `^{${high}}`}`
  }
  return parts.join('')
}
