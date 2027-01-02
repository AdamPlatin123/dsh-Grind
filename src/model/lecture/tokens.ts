/** 把一条公式切成记号，给 `aloud.ts` 一个一个念。 */
import { FUNCTIONS } from './signs.js'
import { isWord } from './words.js'

/** `\text{…}` 里是现成的字，整个一块。里面还有上下标、命令的，拆开当公式念。 */
export const WORDS = /^\\(?:text|textbf|textrm|mathrm|operatorname|rm)\*?\s*\{([^{}]*)\}$/
const TOKEN = /\\(?:text|textbf|textrm|mathrm|operatorname|rm)\*?\s*\{[^{}\\_^]*\}|\\[a-zA-Z]+\*?|\\[^a-zA-Z]|:=|=:|\d+(?:\.\d+)?|[a-zA-Z]{2,}|\S/gu
/** `sinx`、`logn`：函数后面紧跟着一个字母。 */
const GLUED = /^(arcsin|arccos|arctan|sin|cos|tan|cot|sec|csc|log|ln|lg)([a-z])$/
/** 连着的字母是一个词就整个念，是几个量就拆开。`log`、`sin` 少写了反斜杠的，也当函数念。 */
const lettersOf = (run: string): readonly string[] => {
  if (`\\${run}` in FUNCTIONS || /^(?:lim|det|max|min|dim|gcd|sup|inf)$/.test(run)) return [`\\${run}`]
  const [, name, letter] = /^(?:cost|sing|tang|tank|logs|logo)$/.test(run) ? [] : GLUED.exec(run) ?? []
  return name && letter ? [`\\${name}`, letter] : isWord(run) ? [run] : [...run]
}
export const tokensOf = (tex: string): string[] => (tex.replace(/_\{(in|on)\}/g, '_{\\text{$1}}').match(TOKEN) ?? [])
  .flatMap((token) => (/^[a-zA-Z]{2,}$/.test(token) ? lettersOf(token) : [/^\\[a-zA-Z]+\*$/.test(token) ? token.slice(0, -1) : token]))

/** 只管排版的，没有东西可念。 */
const LAYOUT = new Set(('quad qquad enspace enskip thinspace medspace thickspace negthinspace negmedspace negthickspace nobreakspace space null relax left right middle big Big bigg Bigg bigl Bigl biggl Biggl bigr Bigr biggr Biggr bigm Bigm biggm Biggm ' +
  'displaystyle textstyle scriptstyle scriptscriptstyle limits nolimits hline hdashline cline newline cr notag nonumber centering strut mathstrut hfill allowbreak nobreak rm bf it sf tt cal tiny scriptsize footnotesize small normalsize large Large LARGE huge Huge').split(' ').map((name) => `\\${name}`))
/** `\\red{x}`、`\\blueD{x}`：上颜色的。 */
const COLORED = /^\\(?:(?:blue|teal|green|gold|red|maroon|purple|mint|gray)[A-I]?|orange|pink|kaBlue|kaGreen|bgroup|egroup|[lr]q|textquote\w+|DOTS[BIX]|substack)$/
export const isSkipped = (token: string): boolean => LAYOUT.has(token) || COLORED.test(token) || /^(?:\\[,;:!> ]|~|\{|\}|&|\\\\)$/.test(token)

const FRAC_CMD = /\\[dtcs]?frac(?![a-zA-Z])/y
const TEX_CMD = /\\(?:[a-zA-Z]+|.)/y
/** 补全 `\frac12`、`\frac{x}23` 省掉的单数字花括号，迭代处理嵌套与矩阵换行 `\\frac12`。 */
export function braceFractions(raw: string): string {
  if (!raw.includes('frac')) return raw
  let out = ''
  let at = 0
  // need 栈顶表示当前花括号层内还需紧接消费的分数参数个数（每遇分数命令加 2）
  const need = [0]
  while (at < raw.length) {
    const ch = raw[at]!
    const top = need.length - 1
    if (need[top]! > 0) {
      if (/\s/.test(ch)) { out += raw[at++]; continue }
      if (ch === '}') { out += raw[at++]; if (need.length > 1) need.pop(); else need[0] = 0; continue }
      need[top]! -= 1
      if (ch === '{') { out += raw[at++]; need.push(0); continue }
      if (/\d/.test(ch)) { out += `{${raw[at++]}}`; continue }
      if (ch === '\\') {
        TEX_CMD.lastIndex = at
        const cmd = TEX_CMD.exec(raw)?.[0] ?? ch
        out += cmd; at += cmd.length
        if (/^\\[dtcs]?frac$/.test(cmd)) need[top]! += 2
        continue
      }
      out += raw[at++]
      continue
    }
    if (ch === '{') { out += raw[at++]; need.push(0); continue }
    if (ch === '}') { out += raw[at++]; if (need.length > 1) need.pop(); continue }
    if (ch === '\\') {
      if (raw[at + 1] === '\\') { out += '\\\\'; at += 2; continue }
      FRAC_CMD.lastIndex = at
      const frac = FRAC_CMD.exec(raw)
      if (frac) { out += frac[0]; at += frac[0].length; need[top]! += 2; continue }
      if (at + 1 < raw.length) { out += raw.slice(at, at + 2); at += 2; continue }
    }
    out += raw[at++]
  }
  return out
}
