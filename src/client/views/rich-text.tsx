import type { ReactNode } from 'react'
import { Fragment } from 'react'

import { normalizeModelText } from '../../model/text.js'

// 围栏独占一行。块元素自带换行，只吃掉紧邻围栏的一个换行，保留其余空行和缩进。
const FENCED_CODE = /(?:\r?\n)?^[ \t]*```[^`\r\n]*\r?\n([\s\S]*?)^[ \t]*```[ \t]*(?:\r?\n|$)/m
const INLINE_CODE = /(?<!`)`([^`\r\n]+)`(?!`)/

/** 代码以外的字怎么画。不给就原样显示。 */
type Plain = (text: string) => ReactNode

/** split 保留捕获组，奇数项是行内代码。 */
function inlineParts(text: string, plain: Plain = (piece) => piece): ReactNode[] {
  return text.split(INLINE_CODE).map((piece, i) => i % 2 === 1 ? <code key={i}>{piece}</code> : <Fragment key={i}>{plain(piece)}</Fragment>)
}

/** 只解析导师文本中的代码块和行内代码，所有内容都作为 React 文本节点输出。 */
export function RichText({ text, plain }: { readonly text: string; readonly plain?: Plain }): ReactNode {
  // 这里的 split 也保留捕获组，奇数项是代码块。代码块内部不再解析行内标记。
  return normalizeModelText(text).split(FENCED_CODE).map((part, index) => {
    if (index % 2 === 1) {
      return <pre className="dt2-code-block" key={index}><code>{part.replace(/\r?\n$/, '')}</code></pre>
    }
    if (!part) return null
    return <span className="dt2-rich-text" key={index}>{inlineParts(part, plain)}</span>
  })
}

/**
 * 只渲染行内代码，给课名、课时目标、版本说明这类放在 `p`、`span`、`button` 里的短文本用。
 * 输出全是行内元素，不会套出非法的 `<pre>`；万一写了代码块，围栏按原文显示。
 */
export function InlineRichText({ text, plain }: { readonly text: string; readonly plain?: Plain }): ReactNode {
  return <span className="dt2-rich-text">{inlineParts(normalizeModelText(text), plain)}</span>
}
