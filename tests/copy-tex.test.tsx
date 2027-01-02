/** 复制带 KaTeX 公式的内容：不重复、不拆行，只处理本插件排出的公式。 */
// @vitest-environment jsdom
import katex from 'katex'
import { afterEach, describe, expect, it } from 'vitest'

import { bindCopyTex } from '../src/client/ui/copy-tex.js'
import { tex } from '../src/client/ui/tex.js'

afterEach(() => {
  document.getSelection()?.removeAllRanges()
  document.body.innerHTML = ''
})

/** 模拟 DSH 带 KaTeX 样式时的双层输出（htmlAndMathml）并打上本插件标记。 */
const dual = (source: string, display = false): string =>
  katex.renderToString(source, { displayMode: display, output: 'htmlAndMathml', throwOnError: true, strict: 'ignore', trust: false })
    .replace(/^<span class="katex(?:-display)?"/, `$& data-dt2-tex="${display ? 'block' : 'inline'}"`)

function visibleTexts(root: Element): Text[] {
  const texts: Text[] = []
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.textContent?.trim()) texts.push(node as Text)
  }
  return texts
}

function fireCopy(target: EventTarget = document.body): { readonly prevented: boolean; readonly data: Readonly<Record<string, string>> } {
  const data: Record<string, string> = {}
  const event = new Event('copy', { bubbles: true, cancelable: true }) as ClipboardEvent
  Object.defineProperty(event, 'clipboardData', {
    value: { setData: (type: string, value: string) => { data[type] = value } },
  })
  target.dispatchEvent(event)
  return { prevented: event.defaultPrevented, data }
}

function select(start: Node, startOffset: number, end: Node, endOffset: number): void {
  const range = document.createRange()
  range.setStart(start, startOffset)
  range.setEnd(end, endOffset)
  const sel = document.getSelection()!
  sel.removeAllRanges()
  sel.addRange(range)
}

function selectContents(node: Node): void {
  const range = document.createRange()
  range.selectNodeContents(node)
  const sel = document.getSelection()!
  sel.removeAllRanges()
  sel.addRange(range)
}

describe('复制带 KaTeX 公式的文本', () => {
  it('双层 KaTeX 行内公式整段复制成单行 $...$，不再重复或拆行', () => {
    const stop = bindCopyTex(document)
    try {
      const host = document.createElement('div')
      host.innerHTML = `<div class="dt2-wb-line"><div class="dt2-wb-line-body"><span data-u="0" class="dt2-wb-on">同样大小带来一个纯数学的方便：页 4 KB = </span><span data-u="1" class="dt2-wb-math dt2-wb-on">${dual('2^{12}')}</span><span data-u="2" class="dt2-wb-on"> 字节，任何虚拟地址的二进制低 12 位就正好是页内第几个字节，高位就正好是第几页——不用减不用加，直接切。</span></div></div>`
      document.body.append(host)
      selectContents(host)
      const { prevented, data } = fireCopy(host)
      expect(prevented).toBe(true)
      expect(data['text/plain']).toBe('同样大小带来一个纯数学的方便：页 4 KB = $2^{12}$ 字节，任何虚拟地址的二进制低 12 位就正好是页内第几个字节，高位就正好是第几页——不用减不用加，直接切。')
      expect(data['text/html']).toContain('$2^{12}$')
      expect(data['text/html']).not.toContain('katex-mathml')
      expect(data['text/html']).not.toContain('katex-html')

      // 复制事件直接落在 document 上时也不误判为输入框
      expect(fireCopy(document).prevented).toBe(true)
    } finally {
      stop()
    }
  })

  it('一行里有两个公式：整行还原、跨第一个局部到第二个完整、只选中间纯文字不拦截', () => {
    const stop = bindCopyTex(document)
    try {
      const host = document.createElement('div')
      host.innerHTML = `<div class="dt2-wb-line"><div class="dt2-wb-line-body">页大小 ${dual('2^{12}')} 字节，共有 ${dual('\\frac{N}{2^{12}}')} 页。</div></div>`
      document.body.append(host)

      // 1. 整行包含两个公式
      selectContents(host)
      const full = fireCopy(host)
      expect(full.prevented).toBe(true)
      expect(full.data['text/plain']).toBe('页大小 $2^{12}$ 字节，共有 $\\frac{N}{2^{12}}$ 页。')
      expect(full.data['text/plain']).not.toContain('\n')

      const htmlLayers = [...host.querySelectorAll('.katex-html')]
      const firstTexts = visibleTexts(htmlLayers[0]!)
      const secondTexts = visibleTexts(htmlLayers[1]!)

      // 2. 从第一个公式后半截（指数 12）拖到第二个完整公式末尾
      select(firstTexts.at(-1)!, 0, secondTexts.at(-1)!, secondTexts.at(-1)!.length)
      const cross = fireCopy(host)
      expect(cross.prevented).toBe(true)
      expect(cross.data['text/plain']).toBe('12 字节，共有 $\\frac{N}{2^{12}}$')
      expect(cross.data['text/plain']).not.toContain('\n')

      // 3. 只选两个公式中间的纯文字（起于公式 1 末尾、止于公式 2 开头）：不拦截
      select(firstTexts.at(-1)!, firstTexts.at(-1)!.length, secondTexts[0]!, 0)
      expect(fireCopy(host).prevented).toBe(false)
    } finally {
      stop()
    }
  })

  it('分数：行内分数、Roomy 的 \\displaystyle 分数、块级分数和只选分数一半', () => {
    const stop = bindCopyTex(document)
    try {
      const host = document.createElement('div')
      host.innerHTML = [
        `<p>比值是 ${dual('\\frac{a}{b}')}，放大分数是 ${dual('\\displaystyle \\frac{1}{2}')}</p>`,
        `<div class="dt2-wb-line dt2-wb-line-math"><div class="dt2-wb-line-body">${dual('\\frac{1}{n}\\sum_{i=1}^{n} x_i', true)}</div></div>`,
      ].join('')
      document.body.append(host)

      selectContents(host)
      const all = fireCopy(host)
      expect(all.prevented).toBe(true)
      expect(all.data['text/plain']).toBe('比值是 $\\frac{a}{b}$，放大分数是 $\\frac{1}{2}$\n$$\\frac{1}{n}\\sum_{i=1}^{n} x_i$$')

      // 只选行内分数的一部分（前文拖到分数内部第一个可见节点）：不重复、不拆行
      const firstFrac = host.querySelector('.katex-html')!
      const fracTexts = visibleTexts(firstFrac)
      select(host.firstElementChild!.firstChild!, 0, fracTexts[0]!, fracTexts[0]!.length)
      const part = fireCopy(host)
      expect(part.prevented).toBe(true)
      expect(part.data['text/plain']).toBe(`比值是 ${fracTexts[0]!.textContent}`)
      expect(part.data['text/plain']).not.toContain('\n')
    } finally {
      stop()
    }
  })

  it('无样式退回 MathML（如离线分享页）时通过 tex() 排出的公式同样还原为 $...$ 与 $$...$$', () => {
    const stop = bindCopyTex(document)
    try {
      const host = document.createElement('div')
      host.innerHTML = `<div class="dt2-wb-line"><div class="dt2-wb-line-body">页大小 ${tex('2^{12}')} 字节</div></div><div class="dt2-wb-line"><div class="dt2-wb-line-body">${tex('E = mc^2', true)}</div></div>`
      document.body.append(host)
      selectContents(host)
      const { prevented, data } = fireCopy(host)
      expect(prevented).toBe(true)
      expect(data['text/plain']).toBe('页大小 $2^{12}$ 字节\n$$E = mc^2$$')
    } finally {
      stop()
    }
  })

  it('从公式第一个字起拖选、在公式末尾停，或只选整条公式，都还原成完整 LaTeX', () => {
    const stop = bindCopyTex(document)
    try {
      const host = document.createElement('p')
      host.innerHTML = `页 4 KB = ${dual('2^{12}')} 字节`
      document.body.append(host)
      const texts = visibleTexts(host.querySelector('.katex-html')!)
      const [first, last] = [texts[0]!, texts.at(-1)!]

      // 1. 只选整条公式（端点在 .katex-html 内部起止）
      select(first, 0, last, last.length)
      expect(fireCopy(host).data['text/plain']).toBe('$2^{12}$')

      // 2. 从公式第一个字开始往后选到正文
      select(first, 0, host.lastChild!, host.lastChild!.textContent!.length)
      expect(fireCopy(host).data['text/plain']).toBe('$2^{12}$ 字节')

      // 3. 从正文往后选到公式最后一个字结束
      select(host.firstChild!, 0, last, last.length)
      expect(fireCopy(host).data['text/plain']).toBe('页 4 KB = $2^{12}$')

      // 4. 拖到公式前停在第一个字 offset 0：不误带上公式
      select(host.firstChild!, 0, first, 0)
      expect(fireCopy(host).prevented).toBe(false)
    } finally {
      stop()
    }
  })

  it('只选公式里的一截（前半截、后半截或中间一段）时，不重复、不拆行、不带出隐藏 MathML', () => {
    const stop = bindCopyTex(document)
    try {
      const host = document.createElement('p')
      host.innerHTML = `页 = ${dual('x = 2^{12} + 1')} 字节`
      document.body.append(host)
      const texts = visibleTexts(host.querySelector('.katex-html')!)
      const node2 = texts.find((node) => node.textContent === '2')!
      const node12 = texts.find((node) => node.textContent === '12')!

      // 1. 从正文拖到公式前半截（x = 2）：不重复、不拆行
      select(host.firstChild!, 0, node2, node2.length)
      const half = fireCopy(host)
      expect(half.prevented).toBe(true)
      expect(half.data['text/plain']).toBe('页 = x=2')
      expect(half.data['text/plain']).not.toContain('\n')
      expect(half.data['text/html']).not.toContain('katex-mathml')

      // 2. 从公式后半截（12 + 1）往后拖到正文：不重复、不拆行
      select(node12, 0, host.lastChild!, host.lastChild!.textContent!.length)
      const tail = fireCopy(host)
      expect(tail.prevented).toBe(true)
      expect(tail.data['text/plain']).toBe('12+1 字节')
      expect(tail.data['text/plain']).not.toContain('\n')

      // 3. 起止都在同一条公式中间（只选 2^{12}）：压平为单行，不拆行也不重复
      select(node2, 0, node12, node12.length)
      const mid = fireCopy(host)
      expect(mid.prevented).toBe(true)
      expect(mid.data['text/plain']).toBe('212')
      expect(mid.data['text/plain']).not.toContain('\n')
      expect(mid.data['text/html']).toBe('212')
    } finally {
      stop()
    }
  })

  it('推导、表格（含表头和图注）、列表与代码块都保持可读排版', () => {
    const stop = bindCopyTex(document)
    try {
      const host = document.createElement('div')
      host.innerHTML = [
        `<div class="dt2-wb-line dt2-wb-line-bullet"><span class="dt2-wb-marker">•</span><div class="dt2-wb-line-body">要点 ${dual('a + b')}</div></div>`,
        `<ol class="dt2-wb-derive"><li><span class="dt2-math">${dual('2x^2 = 8', true)}</span><span class="dt2-wb-why">两边同除以 ${dual('2')}</span></li><li><span class="dt2-math">${dual('x = \\pm 2', true)}</span><span class="dt2-wb-why">开方</span></li></ol>`,
        `<figure class="dt2-wb-table"><div class="dt2-wb-table-scroll"><table><thead><tr><th>量</th><th>公式<small>(SI)</small></th></tr></thead><tbody><tr><td>方差</td><td>${dual('\\sigma^2 = E[(X-\\mu)^2]')}</td></tr><tr><td>页大小</td><td>${dual('2^{12}')}</td></tr></tbody></table></div><figcaption>表 1：${dual('k')} 步汇总</figcaption></figure>`,
        `<div class="dt2-wb-line dt2-wb-line-code"><div class="dt2-wb-line-body"><span>a = 1</span><span><br></span><span>b = 2</span></div></div>`,
      ].join('')
      document.body.append(host)
      selectContents(host)
      const { prevented, data } = fireCopy(host)
      expect(prevented).toBe(true)
      expect(data['text/plain']).toBe([
        '• 要点 $a + b$',
        '$$2x^2 = 8$$ 两边同除以 $2$',
        '$$x = \\pm 2$$ 开方',
        '量\t公式(SI)',
        '方差\t$\\sigma^2 = E[(X-\\mu)^2]$',
        '页大小\t$2^{12}$',
        '表 1：$k$ 步汇总',
        'a = 1',
        'b = 2',
      ].join('\n'))
    } finally {
      stop()
    }
  })

  it('未翻开的填空不会把答案复制到纯文本或 HTML；翻开后可正常复制', () => {
    const stop = bindCopyTex(document)
    try {
      // 1. 可见公式 + 未翻开的公式填空与文字填空：text/plain 和 text/html 都不含隐藏答案
      const mixed = document.createElement('div')
      mixed.innerHTML = [
        `<p>已知 ${dual('x = 2')}，结论：<span class="dt2-cloze" aria-expanded="false"><span aria-hidden="true">${dual('x^2 = 4')}</span></span>，要点：<span class="dt2-cloze" aria-expanded="false"><span aria-hidden="true"><strong>隐藏文字</strong></span></span>。</p>`,
        `<div class="dt2-ink-line"><div><span class="dt2-cloze" data-block="" aria-expanded="false"><span aria-hidden="true">${dual('E = mc^2', true)}</span></span></div></div>`,
        `<p>结束</p>`,
      ].join('')
      document.body.append(mixed)
      selectContents(mixed)
      const resMixed = fireCopy(mixed)
      expect(resMixed.prevented).toBe(true)
      expect(resMixed.data['text/plain']).toBe('已知 $x = 2$，结论：，要点：。\n结束')
      expect(resMixed.data['text/plain']).not.toContain('x^2 = 4')
      expect(resMixed.data['text/plain']).not.toContain('隐藏文字')
      expect(resMixed.data['text/plain']).not.toContain('mc^2')
      expect(resMixed.data['text/html']).not.toContain('x^2 = 4')
      expect(resMixed.data['text/html']).not.toContain('隐藏文字')
      expect(resMixed.data['text/html']).not.toContain('mc^2')

      // 2. 选区里只有未翻开的公式填空：同样不漏答案、不留多余换行
      const hiddenOnly = document.createElement('p')
      hiddenOnly.innerHTML = `提示：<span class="dt2-cloze" aria-expanded="false"><span aria-hidden="true">${dual('2^{12}')}</span></span>可见`
      document.body.append(hiddenOnly)
      selectContents(hiddenOnly)
      const resHidden = fireCopy(hiddenOnly)
      expect(resHidden.prevented).toBe(true)
      expect(resHidden.data['text/plain']).toBe('提示：可见')
      expect(resHidden.data['text/html']).not.toContain('2^{12}')

      // 3. 填空翻开后（aria-expanded="true", aria-hidden="false"）：正常复制出公式
      const opened = document.createElement('p')
      opened.innerHTML = `提示：<span class="dt2-cloze" aria-expanded="true"><span aria-hidden="false">${dual('2^{12}')}</span></span>可见`
      document.body.append(opened)
      selectContents(opened)
      const resOpened = fireCopy(opened)
      expect(resOpened.prevented).toBe(true)
      expect(resOpened.data['text/plain']).toBe('提示：$2^{12}$可见')
    } finally {
      stop()
    }
  })

  it('不含本插件公式、宿主自己的 KaTeX、或输入框与可编辑区域里复制时，完全不拦截', () => {
    const stop = bindCopyTex(document)
    try {
      // 1. 普通纯文本
      const plain = document.createElement('p')
      plain.textContent = '只有普通文字，没有公式。'
      document.body.append(plain)
      selectContents(plain)
      expect(fireCopy(plain).prevented).toBe(false)

      // 2. 宿主自己的 KaTeX（不带 data-dt2-tex）
      const hostChat = document.createElement('p')
      hostChat.innerHTML = `宿主对话里的 ${katex.renderToString('2^{12}', { output: 'htmlAndMathml' })}`
      document.body.append(hostChat)
      selectContents(hostChat)
      expect(fireCopy(hostChat).prevented).toBe(false)

      // 3. textarea / input / contenteditable
      const area = document.createElement('textarea')
      area.value = '$2^{12}$'
      document.body.append(area)
      expect(fireCopy(area).prevented).toBe(false)

      const input = document.createElement('input')
      input.value = '$2^{12}$'
      document.body.append(input)
      expect(fireCopy(input).prevented).toBe(false)

      const editor = document.createElement('div')
      editor.setAttribute('contenteditable', 'true')
      editor.innerHTML = `草稿 ${dual('2^{12}')}`
      document.body.append(editor)
      selectContents(editor)
      expect(fireCopy(editor).prevented).toBe(false)
    } finally {
      stop()
    }

    // 卸载后不再拦截
    const after = document.createElement('p')
    after.innerHTML = `页 ${dual('2^{12}')}`
    document.body.append(after)
    selectContents(after)
    expect(fireCopy(after).prevented).toBe(false)
  })
})
