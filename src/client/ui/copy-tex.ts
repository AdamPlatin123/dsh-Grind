/**
 * 复制带有 KaTeX 公式的文字时，把双层 DOM（隐藏的 MathML + 排版的 HTML）还原成干净的 LaTeX 源码。
 *
 * - 只处理本插件通过 `tex()` 排出的公式（带 `data-dt2-tex`），不碰宿主自己的对话和输入框。
 * - 没选到公式时什么也不做，完全走浏览器默认复制。
 * - 选区刚好从公式开头起、或在公式末尾停时，把整条公式包进来；只选了公式中间一小截时，去掉重复的 MathML，保留选中的字。
 */

const EDITABLE = 'input, textarea, [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]'
const SKIP = new Set(['style', 'script', 'noscript', 'template'])
const BLOCK = new Set([
  'address', 'article', 'aside', 'blockquote', 'dd', 'div', 'dl', 'dt', 'fieldset', 'figcaption', 'figure',
  'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'li', 'main', 'nav', 'ol', 'p',
  'pre', 'section', 'table', 'tbody', 'tfoot', 'thead', 'tr', 'ul',
])
const BLANK = /[\s\u00a0\u200b-\u200d\ufeff]/g

const elementOf = (node: Node): Element | null => (node instanceof Element ? node : node.parentElement)
const closestTex = (node: Node): Element | null => elementOf(node)?.closest('[data-dt2-tex]') ?? null
const editable = (target: Node | EventTarget | null): boolean =>
  target instanceof Node && Boolean(elementOf(target)?.closest(EDITABLE))

/** 节点外层被 `aria-hidden="true"` 藏起来了（如未翻开的填空）；不含公式自己的 `.katex-html`。 */
const hiddenBoxOf = (el: Element): Element | null => el.parentElement?.closest('[aria-hidden="true"]') ?? null

/** 公式在屏幕上看得到的那一层。无样式退回 MathML 时是 `<semantics>` 的第一个子节点。 */
const visibleOf = (texEl: Element): Element =>
  texEl.querySelector('.katex-html') ?? texEl.querySelector('semantics > :first-child') ?? texEl

/** 读出公式的 LaTeX 源码。行内包 `$...$`，独立成行的包 `$$...$$`。 */
function latexOf(texEl: Element): string | undefined {
  const raw = texEl.querySelector('annotation')?.textContent?.trim()
  if (!raw) return undefined
  const body = raw.replace(/^\\displaystyle\s+/, '')
  const block = texEl.getAttribute('data-dt2-tex') === 'block' || texEl.classList.contains('katex-display')
  return block ? `$$${body}$$` : `$${body}$`
}

/** 选区端点落在公式里的哪一头：在看得见的字之前、之后，还是正中间。 */
function placeIn(texEl: Element, node: Node, offset: number): 'before' | 'inside' | 'after' {
  const doc = texEl.ownerDocument
  const shown = visibleOf(texEl)
  const point = doc.createRange()
  point.setStart(node, offset)
  point.collapse(true)
  const box = doc.createRange()
  box.selectNodeContents(shown)
  if (point.compareBoundaryPoints(Range.START_TO_START, box) <= 0) return 'before'
  if (point.compareBoundaryPoints(Range.END_TO_END, box) >= 0) return 'after'
  const left = doc.createRange()
  left.setStart(shown, 0)
  left.setEnd(node, offset)
  if (left.toString().replace(BLANK, '') === '') return 'before'
  const right = doc.createRange()
  right.setStart(node, offset)
  right.setEnd(shown, shown.childNodes.length)
  if (right.toString().replace(BLANK, '') === '') return 'after'
  return 'inside'
}

/** 把改好的片段排成纯文本：保留段落换行、代码块 `<br>` 和表格分列，去掉 `aria-hidden` 装饰与未翻开的填空。 */
function plainTextOf(root: Node): string {
  const out: string[] = []
  const breakLine = (): void => {
    if (out.length > 0 && !out.at(-1)!.endsWith('\n')) out.push('\n')
  }
  const space = (): void => {
    if (out.length > 0 && !/[\s\n]$/.test(out.at(-1)!)) out.push(' ')
  }
  const walk = (node: Node): void => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? ''
      if (text) out.push(text)
      return
    }
    if (!(node instanceof Element)) {
      for (const child of node.childNodes) walk(child)
      return
    }
    const tag = node.localName
    if (SKIP.has(tag) || node.getAttribute('aria-hidden') === 'true') return
    if (tag === 'br') { out.push('\n'); return }
    if (node.classList.contains('dt2-wb-why')) space()
    // 列表标号（•、1.）后面的正文是 flex 同行摆的 `<div>`，接一个空格，不另起一行
    const besideMarker = tag === 'div' && (node.classList.contains('dt2-wb-line-body') || node.parentElement?.classList.contains('dt2-ink-line') === true) && node.previousElementSibling !== null
    if (besideMarker) space()
    const cell = tag === 'td' || tag === 'th'
    if (cell && node.previousElementSibling && out.length > 0 && !/[\t\n]$/.test(out.at(-1)!)) out.push('\t')
    const block = !besideMarker && (BLOCK.has(tag) || node.classList.contains('dt2-wb-sheet-tex') || node.hasAttribute('data-block'))
    if (block) breakLine()
    for (const child of node.childNodes) walk(child)
    if (block) breakLine()
  }
  walk(root)
  return out.join('').replace(/\n+$/, '')
}

export interface CopiedMath {
  readonly text: string
  readonly html: string
}

/** 选区里含本插件排出的公式时，返回清理后的纯文本和 HTML；不含公式返回 `null`，交还浏览器默认复制。 */
export function copyTexFrom(selection: Selection | null): CopiedMath | null {
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null
  const texts: string[] = []
  const htmls: string[] = []
  let touched = false

  for (let i = 0; i < selection.rangeCount; i += 1) {
    const range = selection.getRangeAt(i)
    if (editable(range.startContainer) || editable(range.endContainer)) return null
    const startTex = closestTex(range.startContainer)
    const endTex = closestTex(range.endContainer)
    const cloned = range.cloneRange()
    let partialStart = false
    let partialEnd = false

    if (startTex) {
      const hidden = hiddenBoxOf(startTex)
      if (hidden) cloned.setStartAfter(hidden)
      else {
        const at = placeIn(startTex, cloned.startContainer, cloned.startOffset)
        if (at === 'before') cloned.setStartBefore(startTex)
        else if (at === 'after') cloned.setStartAfter(startTex)
        else partialStart = true
      }
    }
    if (endTex) {
      const hidden = hiddenBoxOf(endTex)
      if (hidden) cloned.setEndBefore(hidden)
      else {
        const at = placeIn(endTex, cloned.endContainer, cloned.endOffset)
        if (at === 'after') cloned.setEndAfter(endTex)
        else if (at === 'before') cloned.setEndBefore(endTex)
        else partialEnd = true
      }
    }
    if (cloned.collapsed) continue

    const fragment = cloned.cloneContents()
    const doc = cloned.startContainer.ownerDocument ?? document
    const formulas = [...fragment.querySelectorAll('[data-dt2-tex]')]
    let changed = false
    if (formulas.length > 0) {
      formulas.forEach((el, index) => {
        if (hiddenBoxOf(el)) { changed = true; return }
        const partial = (index === 0 && partialStart) || (index === formulas.length - 1 && partialEnd)
        if (partial) {
          const mathml = el.querySelector('.katex-mathml')
          const htmlLayer = el.querySelector('.katex-html')
          if (mathml) mathml.remove()
          if (htmlLayer) htmlLayer.removeAttribute('aria-hidden')
          else el.querySelector('annotation')?.remove()
          el.replaceWith(doc.createTextNode(plainTextOf(el)))
          changed = true
          return
        }
        const latex = latexOf(el)
        if (latex !== undefined) {
          el.replaceWith(doc.createTextNode(latex))
          changed = true
        }
      })
    } else if (startTex && startTex === endTex && !hiddenBoxOf(startTex)) {
      // 起止点落在同一条公式中间（如 x = 2^{12} + 1 里只选 2^{12}）：压平为单行，避免浏览器按 .vlist 拆行
      fragment.querySelectorAll('.katex-mathml, annotation').forEach((node) => node.remove())
      fragment.querySelectorAll('.katex-html').forEach((node) => node.removeAttribute('aria-hidden'))
      const flat = plainTextOf(fragment)
      fragment.replaceChildren(doc.createTextNode(flat))
      changed = true
    }

    if (changed) {
      // 同步清理未翻开填空等隐藏节点，避免 text/html 泄漏隐藏答案（保留非本插件的 .katex-html）
      fragment.querySelectorAll('[aria-hidden="true"]:not(.katex-html)').forEach((node) => node.remove())
      touched = true
    }

    texts.push(plainTextOf(fragment))
    const box = doc.createElement('div')
    box.append(fragment)
    htmls.push(box.innerHTML)
  }

  return touched ? { text: texts.join('\n'), html: htmls.join('') } : null
}

/** 挂到文档上监听 `copy`，返回卸载函数。没有 DOM 的环境（纯 node 测试、SSR）不做任何事。 */
export function bindCopyTex(doc?: Document): () => void {
  const target = doc ?? (typeof document === 'undefined' ? undefined : document)
  if (!target) return () => {}
  const onCopy = (event: ClipboardEvent): void => {
    if (event.defaultPrevented || !event.clipboardData || editable(event.target)) return
    const copied = copyTexFrom(target.getSelection())
    if (!copied) return
    event.clipboardData.setData('text/plain', copied.text)
    event.clipboardData.setData('text/html', copied.html)
    event.preventDefault()
  }
  target.addEventListener('copy', onCopy)
  return () => target.removeEventListener('copy', onCopy)
}
