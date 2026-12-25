/** 导师写的字：代码、`**重点**`，还有 `$x^2$` 这样的公式。课程、提问和表格都用它，不会把 $ 和星号原样露出来。 */
import type { ReactNode } from 'react'
import { Fragment } from 'react'

import { InlineRichText, RichText } from '../views/rich-text.js'
import { tex } from './tex.js'

/** 「$5 和 $10」是钱：开头的 $ 后面、结尾的 $ 前面不能是空格，结尾的 $ 后面不能是数字。 */
const MATH = /(\$\$[^$]+\$\$|\$(?!\s)[^$\r\n]*[^$\s]\$(?!\d))/

function withMath(text: string): ReactNode {
  return text.split(MATH).map((piece, i) =>
    (i % 2 === 1 ? <span key={i} className="dt2-math" dangerouslySetInnerHTML={{ __html: tex(piece.replace(/^\$+|\$+$/g, '')) }} /> : piece))
}

/** 加粗。`2**3**2` 和 `**kwargs` 是代码，不算：开头的星号前面不能是字母数字，里外都不能贴着空格。 */
const BOLD = /((?<![\w)\]*])\*\*(?![\s*])[^*\r\n]*[^*\s]\*\*(?!\w))/
function dressed(text: string): ReactNode {
  return text.split(BOLD).map((piece, i) => (i % 2 === 1 ? <b key={i}>{withMath(piece.slice(2, -2))}</b> : <Fragment key={i}>{withMath(piece)}</Fragment>))
}

/** 题目、选项、原因：可能有代码块。 */
export const Words = ({ text }: { readonly text: string }): ReactNode => <RichText text={text} plain={dressed} />
/** 课名、目标、要点这类一行的字。 */
export const Line = ({ text }: { readonly text: string }): ReactNode => <InlineRichText text={text} plain={dressed} />
