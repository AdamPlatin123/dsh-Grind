/** 导师在课程里写的字：代码，还有跟白板上同一种写法的公式 `$x^2$`。 */
import type { ReactNode } from 'react'

import { tex } from '../lecture/views/tex.js'
import { InlineRichText, RichText } from '../views/rich-text.js'

/** 「$5 和 $10」是钱：开头的 $ 后面、结尾的 $ 前面不能是空格，结尾的 $ 后面不能是数字。 */
const MATH = /(\$\$[^$]+\$\$|\$(?!\s)[^$\r\n]*[^$\s]\$(?!\d))/

function withMath(text: string): ReactNode {
  return text.split(MATH).map((piece, i) =>
    (i % 2 === 1 ? <span key={i} className="dt2-math" dangerouslySetInnerHTML={{ __html: tex(piece.replace(/^\$+|\$+$/g, '')) }} /> : piece))
}

/** 题目、选项、原因：可能有代码块。 */
export const Words = ({ text }: { readonly text: string }): ReactNode => <RichText text={text} plain={withMath} />
/** 课名、目标、要点这类一行的字。 */
export const Line = ({ text }: { readonly text: string }): ReactNode => <InlineRichText text={text} plain={withMath} />
