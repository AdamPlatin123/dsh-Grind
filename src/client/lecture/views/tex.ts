import katex from 'katex'

/** 公式转成浏览器自带的 MathML，不用另外带公式字体。写错的公式原样显示，不会让整页出错。 */
export function tex(source: string, display = false): string {
  return katex.renderToString(source, { displayMode: display, output: 'mathml', throwOnError: false, strict: 'ignore', trust: false })
}
