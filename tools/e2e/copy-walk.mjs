/**
 * 复制公式的走查：真实宿主、真实浏览器、真实剪贴板。先用 `run-m1.sh --mock` 起好宿主，再运行
 *   DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/copy-walk.mjs
 * 开一节带公式的课，在白板的行内公式、块级公式、表格上用真实 Cmd+C 做选区复制，核对：
 * 完整公式还原成 $...$ / $$...$$、只选一半不重复不拆行、普通文字和输入框不拦截。
 */
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { check, click, fill, finish, page, signal, toHome, waitFor } from './lib/walk.mjs'

const ask = (path, body) => page.eval(async (to, data) => (await fetch(`/diagnostic-tutor/${to}`, data ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) } : {})).json(), path, body)
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// —— 建一节带公式的课（同 math-walk 的路子）——
await toHome()
await page.eval(() => { const speak = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { u.volume = 0; speak(u) } })
await fill('textarea[name="topic"]', '公式怎么显示 x^2'); await sleep(200)
await click('[data-dt2-action="start-topic"]')
await waitFor('[data-dt2-batch="basics"]', '开始了', 30_000)
const id = await page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)
const state = async () => (await ask(`course/state?sessionId=${id}`)).view
const quiet = (what) => until(async () => !(await ask(`course/state?sessionId=${id}`)).tutorRunning, what, signal, 30_000)
await until(async () => (await state()).asking, '摸底题', signal, 30_000)
await ask('course/basics', { sessionId: id, answers: [{ question: '基础', answer: null }, { question: '用处', answer: null }] })
const { asking } = await state()
await ask('course/answers', { sessionId: id, roundId: asking.id, answers: asking.questions.map(() => null) })
await click('[data-dt2-book-choice="2"]')
await until(async () => (await state()).phase === 'draft', '课排好了', signal, 30_000); await quiet('导师说完了'); await sleep(500)
await click('[data-dt2-action="confirm-plan"]')
await until(async () => (await state()).phase === 'learning', '开始上课', signal, 10_000); await quiet('第一节备好了')
await click('.dt2-lesson[data-state="now"] [data-dt2-open]')
await waitFor('[data-dt2-wb-act="play"]', '第一段课备好', 30_000)
await click('[data-dt2-wb-act="play"]')
await until(() => page.eval(() => Boolean(document.querySelector('[data-dt2-wb-end]'))), '讲完', signal, 120_000); await sleep(800)

// —— 剪贴板：headless 里授权读真剪贴板；再装一个 copy 事件记录器兜底 ——
let granted = true
try { await page.send('Browser.grantPermissions', { permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'] }) } catch { granted = false }
await page.eval(() => {
  window.clip = []
  document.addEventListener('copy', (e) => { window.clip.push({ prevented: e.defaultPrevented, text: e.clipboardData.getData('text/plain'), html: e.clipboardData.getData('text/html') }) })
})

/** 用真实 Cmd+C 触发复制，返回剪贴板里的内容、是否被我们的处理器接管、触发方式。 */
const copyNow = async () => {
  const n = await page.eval(() => window.clip.length)
  for (const type of ['keyDown', 'keyUp']) await page.send('Input.dispatchKeyEvent', { type, modifiers: 4, key: 'c', code: 'KeyC', windowsVirtualKeyCode: 67, nativeVirtualKeyCode: 67, macCharCode: 99 })
  await sleep(180)
  let fired = await page.eval((at) => ({ mode: 'cmd+c', rec: window.clip[at] ?? null }), n)
  if (!fired.rec) {
    fired = await page.eval(async (at) => {
      const ok = document.execCommand('copy')
      await new Promise((r) => setTimeout(r, 80))
      return { mode: ok ? 'execCommand' : 'execCommand(没生效)', rec: window.clip[at] ?? null }
    }, n)
  }
  if (!fired.rec) {
    fired = await page.eval((at) => {
      const data = new DataTransfer()
      const where = document.activeElement && document.activeElement !== document.body ? document.activeElement : document.querySelector('[data-dt2-root="course"]')
      where.dispatchEvent(new ClipboardEvent('copy', { clipboardData: data, bubbles: true, cancelable: true }))
      return { mode: '合成事件', rec: window.clip[at] ?? null }
    }, n)
  }
  const live = granted ? await page.eval(async () => {
    const grab = async () => { try { const items = await navigator.clipboard.read(); const out = { text: '', html: '' }; for (const one of items) { if (one.types.includes('text/plain')) out.text = await (await one.getType('text/plain')).text(); if (one.types.includes('text/html')) out.html = await (await one.getType('text/html')).text() } return out } catch { return null } }
    const first = await grab()
    if (first == null || !first.text) { try { const text = await navigator.clipboard.readText(); if (text) return first ? { ...first, text } : { text, html: '' } } catch {} }
    return first
  }) : null
  const rec = fired.rec
  return { mode: fired.mode, prevented: rec?.prevented ?? false, text: live?.text || rec?.text || '', html: rec?.html || live?.html || '', liveText: live?.text ?? null }
}

// —— 选区工具：都在页面里挑元素、摆 Range ——
/** 选含 atLeast 个公式、不换行的最内层一行（第 which 短的），返回每条公式的还原目标和可见字。行是 .dt2-wb-line / .dt2-wb-why / .dt2-ink-line，「单行」得把 KaTeX 的 vlist 换行压平后再看。 */
const selLineWith = (atLeast, which = 0) => page.eval((n, k) => {
  const flatOf = (root) => {
    const copy = root.cloneNode(true)
    copy.querySelectorAll('.katex').forEach((el) => el.replaceWith(document.createTextNode(el.querySelector('.katex-html')?.textContent ?? '')))
    copy.querySelectorAll('.katex-mathml, annotation, [aria-hidden="true"]').forEach((el) => el.remove())
    return copy.textContent ?? ''
  }
  const cands = [...document.querySelectorAll('.dt2-wb-line, .dt2-wb-why, .dt2-ink-line')]
    .filter((el) => el.getClientRects().length && el.querySelectorAll('[data-dt2-tex]').length >= n && !flatOf(el).includes('\n'))
    .sort((a, b) => flatOf(a).length - flatOf(b).length)
  const el = cands[k] ?? cands[cands.length + k] ?? null
  if (!el) return { empty: true, lines: document.querySelectorAll('.dt2-wb-line').length, visTex: [...document.querySelectorAll('[data-dt2-tex]')].filter((one) => one.getClientRects().length).length }
  const r = document.createRange(); r.selectNodeContents(el)
  const g = window.getSelection(); g.removeAllRanges(); g.addRange(r)
  return { texCount: el.querySelectorAll('[data-dt2-tex]').length, texes: [...el.querySelectorAll('[data-dt2-tex]')].map((one) => ({ src: (one.querySelector('annotation')?.textContent ?? '').trim().replace(/\\displaystyle\s*/g, ''), raw: (one.querySelector('annotation')?.textContent ?? '').trim(), vis: one.querySelector('.katex-html')?.textContent ?? '', block: one.getAttribute('data-dt2-tex') === 'block' })) }
}, atLeast, which)

/** 选块级公式所在的最小行。 */
const selBlock = () => page.eval(() => {
  const el = [...document.querySelectorAll('[data-dt2-tex="block"]')].find((one) => one.getClientRects().length)
  if (!el) return null
  const holder = el.closest('.dt2-wb-line, p, li, figcaption') ?? el.parentElement
  const r = document.createRange(); r.selectNodeContents(holder)
  const g = window.getSelection(); g.removeAllRanges(); g.addRange(r)
  return { src: (el.querySelector('annotation')?.textContent ?? '').trim().replace(/\\displaystyle\s*/g, ''), raw: (el.querySelector('annotation')?.textContent ?? '').trim() }
})

/** 只选一条公式里间的一段（起点落在公式内部文字节点的开头，终点收在公式内部），返回应当得到的字。 */
const selMidTex = () => page.eval(() => {
  const el = [...document.querySelectorAll('[data-dt2-tex]')]
    .filter((one) => one.getClientRects().length)
    .map((one) => ({ one, nodes: (() => { const list = []; const w = document.createTreeWalker(one.querySelector('.katex-html'), NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) if (n.data.trim()) list.push(n); return list })() }))
    .filter((pair) => pair.nodes.length >= 2)
    .sort((a, b) => b.one.querySelector('.katex-html').textContent.length - a.one.querySelector('.katex-html').textContent.length)[0]
  if (!el) return null
  const nodes = el.nodes
  const r = document.createRange(); r.setStart(nodes[1], 0); r.setEnd(nodes[nodes.length - 1], nodes[nodes.length - 1].data.length)
  const g = window.getSelection(); g.removeAllRanges(); g.addRange(r)
  return { expected: nodes.slice(1).map((n) => n.data).join(''), vis: el.one.querySelector('.katex-html')?.textContent ?? '' }
})

/** 选一张看得到的表格。 */
const selTable = () => page.eval(() => {
  const t = [...document.querySelectorAll('[data-dt2-root="course"] table')].find((el) => el.getClientRects().length)
  if (!t) return null
  const r = document.createRange(); r.selectNodeContents(t)
  const g = window.getSelection(); g.removeAllRanges(); g.addRange(r)
  return { rows: t.rows.length, cells: t.querySelectorAll('td, th').length }
})

/** 选一段不含公式的纯文字。 */
const selPlain = () => page.eval(() => {
  const el = [...document.querySelectorAll('.dt2-wb-group p, .dt2-wb-group li, .dt2-wb-group figcaption, .dt2-wb-group h2, .dt2-wb-group h3')].find((one) => one.getClientRects().length && !one.querySelector('[data-dt2-tex], .katex') && one.textContent.trim().length > 8)
  if (!el) return null
  const r = document.createRange(); r.selectNodeContents(el)
  const g = window.getSelection(); g.removeAllRanges(); g.addRange(r)
  return { expect: el.innerText.replace(/\s+/g, ' ').trim() }
})

// —— 开测 ——
const survey = await page.eval(() => {
  const board = document.querySelector('.dt2-wb-group') ?? document.querySelector('[data-dt2-root="course"]')
  const tex = [...board.querySelectorAll('[data-dt2-tex]')].filter((el) => el.getClientRects().length)
  const katex = [...board.querySelectorAll('.katex')]
  return {
    tex: tex.length, block: tex.filter((el) => el.getAttribute('data-dt2-tex') === 'block').length,
    katexAll: katex.length, katexMarked: katex.filter((el) => el.closest('[data-dt2-tex]')).length,
    tables: [...board.querySelectorAll('table')].filter((el) => el.getClientRects().length).length,
    clozes: [...board.querySelectorAll('[data-dt2-cloze]')].filter((el) => el.getClientRects().length).length,
  }
})
console.log('板书概况：', JSON.stringify(survey), '剪贴板授权：', granted)
check('板书里有公式，且每一条都带 data-dt2-tex 标记', survey.tex > 0 && survey.katexAll > 0 && survey.katexAll === survey.katexMarked, `公式 ${survey.tex} 条，KaTeX ${survey.katexAll}/${survey.katexMarked}`)

// 1. 整行含行内公式
const line = await selLineWith(1)
if (line && !line.empty) {
  const got = await copyNow()
  const missing = line.texes.filter((t) => !got.text.includes(t.block ? `$$${t.src}$$` : `$${t.src}$`))
  const dup = line.texes.filter((t) => t.vis.length >= 3 && got.text.split(t.vis).length - 1 >= 2)
  const split = line.texes.filter((t) => { for (let i = 1; i < t.vis.length; i += 1) if (new RegExp(`${escape(t.vis.slice(0, i))}\\s*\\n\\s*${escape(t.vis.slice(i))}`).test(got.text)) return true; return false })
  const stale = line.texes.filter((t) => t.raw !== t.src && got.text.includes(t.raw))
  const same = got.prevented && got.liveText != null && got.liveText !== '' ? got.liveText === got.text : true
  check('整行复制：公式还原成 $...$，只出现一次，不拆行，不残留 \\displaystyle，系统剪贴板一致', !missing.length && !dup.length && !split.length && !stale.length && same, JSON.stringify({ missing, dup, split, stale, mode: got.mode, same, got: got.text.slice(0, 160) }))
} else check('整行复制：板上找不到可复制的公式行', false, JSON.stringify(line ?? null))

// 2. 一行里有两个公式
const two = await selLineWith(2)
if (two && !two.empty) {
  const got = await copyNow()
  const missing = two.texes.filter((t) => !got.text.includes(t.block ? `$$${t.src}$$` : `$${t.src}$`))
  const split = two.texes.filter((t) => { for (let i = 1; i < t.vis.length; i += 1) if (new RegExp(`${escape(t.vis.slice(0, i))}\\s*\\n\\s*${escape(t.vis.slice(i))}`).test(got.text)) return true; return false })
  check('一行两个公式：都还原、都不拆行', two.texes.length >= 2 && !missing.length && !split.length && !/\n/.test(got.text), JSON.stringify({ count: two.texes.length, missing, split, mode: got.mode, got: got.text.slice(0, 160) }))
} else console.log(`－ 这节课没有一行两个公式的句子，跳过（单测已覆盖） ${two && two.empty ? JSON.stringify(two) : ''}`)

// 3. 只选一条公式中间一段
const mid = await selMidTex()
if (mid) {
  const got = await copyNow()
  check('只选公式中间一段：不重复、不拆行，得到的字就是选中的字', got.prevented && got.text === mid.expected && !/\n/.test(got.text), JSON.stringify({ expect: mid.expected, got: got.text, prevented: got.prevented, mode: got.mode }))
} else console.log('－ 没有可做局部选区的公式，跳过')

// 4. 块级公式
const block = await selBlock()
if (block) {
  const got = await copyNow()
  check('块级公式：还原成 $$...$$，去掉 \\displaystyle，不拆行', got.text.includes(`$$${block.src}$$`) && !got.text.includes('\\displaystyle'), JSON.stringify({ mode: got.mode, got: got.text.slice(0, 160) }))
} else console.log('－ 这节课没有块级公式，跳过（单测已覆盖）')

// 5. 表格
const table = await selTable()
if (table) {
  const got = await copyNow()
  check('表格：按 Tab 分列、每行一行，html 保留表格结构', got.prevented && got.text.includes('\t') && got.text.split('\n').length >= table.rows && /<(tbody|tr|td|th)[\s>]/i.test(got.html), JSON.stringify({ rows: table.rows, cells: table.cells, mode: got.mode, prevented: got.prevented, got: got.text.slice(0, 160), html: got.html.slice(0, 80) }))
} else console.log('－ 这节课没有表格卡，跳过（单测已覆盖）')

// 6. 未翻开的填空不漏答案，翻开后正常复制
const cloze = await page.eval(() => {
  const el = [...document.querySelectorAll('[data-dt2-cloze]')].find((one) => one.getClientRects().length)
  if (!el) return null
  const hidden = [...el.querySelectorAll('[aria-hidden="true"]')].map((n) => n.textContent.trim()).filter(Boolean)
  const ann = (el.querySelector('[data-dt2-tex] annotation')?.textContent ?? '').trim()
  const holder = el.closest('p, li, .dt2-wb-line') ?? el.parentElement
  const r = document.createRange(); r.selectNodeContents(holder ?? el)
  const g = window.getSelection(); g.removeAllRanges(); g.addRange(r)
  return { open: el.getAttribute('aria-expanded') === 'true', hidden, ann }
})
if (cloze && !cloze.open) {
  const got = await copyNow()
  const leak = got.text.includes(cloze.ann) || got.html.includes(cloze.ann) || cloze.hidden.some((h) => got.text.includes(h) || got.html.includes(h))
  check('未翻开的填空：文字和富文本都不漏答案', !leak, JSON.stringify({ ann: cloze.ann, hidden: cloze.hidden, got: got.text.slice(0, 120) }))
} else console.log('－ 这节课没有未翻开的填空，跳过（单测已覆盖）')

// 7. 纯文字不拦截
const plain = await selPlain()
if (plain) {
  const got = await copyNow()
  check('纯文字选区：走浏览器默认复制，一字不差', !got.prevented && got.text.replace(/\s+/g, ' ').trim() === plain.expect, JSON.stringify({ expect: plain.expect.slice(0, 80), got: got.text.slice(0, 80), prevented: got.prevented, mode: got.mode }))
} else console.log('－ 没找到不含公式的纯文字行，跳过')

// 8. 输入框不拦截
await page.eval(() => document.querySelector('[data-dt2-action="toggle-chat"]')?.click()); await sleep(400)
const input = await page.eval(() => {
  const el = [...document.querySelectorAll('textarea, input[type="text"]')].find((one) => one.getClientRects().length)
  if (!el) return null
  el.focus()
  const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, '输入框里的 2^12 不该被改写')
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.select()
  return true
})
if (input) {
  const got = await copyNow()
  // 输入框触发的 copy 事件里 clipboardData 是空的（Chromium 在事件后才写默认内容），能读到系统剪贴板就核对，读不到就只验证「没被拦截」
  check('输入框里复制：走浏览器默认，不被改写', !got.prevented && (got.liveText == null || got.liveText === '' || got.liveText === '输入框里的 2^12 不该被改写'), JSON.stringify({ got: got.text.slice(0, 80), live: got.liveText, prevented: got.prevented, mode: got.mode }))
} else console.log('－ 页面上没有可见输入框，跳过（单测已覆盖）')

check('页面没有报错', (await page.eval(() => window.errs.length)) === 0, await page.eval(() => window.errs.join(' ; ')))
await finish()
