import type { ReactNode } from 'react'

import { normalizeModelText } from '../../model/text.js'

// 围栏独占一行。块元素自带换行，只吃掉紧邻围栏的一个换行，保留其余空行和缩进。
const FENCED_CODE = /(?:\r?\n)?^[ \t]*```[^`\r\n]*\r?\n([\s\S]*?)^[ \t]*```[ \t]*(?:\r?\n|$)/m
const INLINE_CODE = /(?<!`)`([^`\r\n]+)`(?!`)/

/** 只解析导师文本中的代码块和行内代码，所有内容都作为 React 文本节点输出。 */
export function RichText({ text }: { readonly text: string }): ReactNode {
  // 两次 split 都保留捕获组，奇数项是代码。代码块内部不再解析行内标记。
  return normalizeModelText(text).split(FENCED_CODE).map((part, index) => {
    if (index % 2 === 1) {
      return <pre className="dt2-code-block" key={index}><code>{part.replace(/\r?\n$/, '')}</code></pre>
    }
    if (!part) return null
    return (
      <span className="dt2-rich-text" key={index}>
        {part.split(INLINE_CODE).map((piece, i) => i % 2 === 1 ? <code key={i}>{piece}</code> : piece)}
      </span>
    )
  })
}
