/** 公式排版。 */
import katex from 'katex'

let dressed = false
/**
 * 宿主自己的对话也用 KaTeX，页面上本来就带着它的样式和 Computer Modern 字体，正好和白板的字是一家。
 * 借来用，不另外带一份；万一哪个版本没带，就退回浏览器自带的 MathML。
 */
function hostDressed(): boolean {
  if (dressed || typeof document === 'undefined' || !document.body) return dressed
  const probe = document.createElement('span')
  probe.className = 'katex'
  probe.style.display = 'none'
  probe.append(Object.assign(document.createElement('span'), { className: 'katex-mathml' }))
  document.body.append(probe)
  dressed = getComputedStyle(probe.firstElementChild!).position === 'absolute'
  probe.remove()
  return dressed
}

/** 写错的公式原样显示，不会让整页出错。 */
export function tex(source: string, display = false): string {
  return katex.renderToString(source, { displayMode: display, output: hostDressed() ? 'htmlAndMathml' : 'mathml', throwOnError: false, strict: 'ignore', trust: false })
}
