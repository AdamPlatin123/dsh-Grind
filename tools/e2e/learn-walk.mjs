/**
 * 主页和两种模式的走查：真实宿主、真实浏览器、假模型。先用 `run-m1.sh --mock` 起好宿主，再运行
 *   DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/learn-walk.mjs
 * 每一步都核对界面，也核对假模型那边实际收到了哪套工具和规则。截图在 <目录>/shots。
 */
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

import { openBrowser, until } from './lib/cdp.mjs'
import { pressEnter, sendChat } from './lib/m1-board.mjs'

const root = process.env.DTUTOR_E2E_ROOT
if (!root) throw new Error('先设 DTUTOR_E2E_ROOT')
const mock = `http://127.0.0.1:${process.env.DTUTOR_MOCK_PORT || 18749}`
const shots = join(root, 'shots')
await mkdir(shots, { recursive: true })
const url = /http:\/\/127\.0\.0\.1:\d+\/\?token=\S+/.exec(await readFile(join(root, 'host.log'), 'utf8'))?.[0]
if (!url) throw new Error('宿主还没起好')

const abort = new AbortController()
const timer = setTimeout(() => abort.abort(new Error('走查超过 100 秒')), 100_000)
const { signal } = abort
const page = await openBrowser(root, url, signal)
const failures = []
const check = (name, ok, detail = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${detail ? `  ${detail}` : ''}`); if (!ok) failures.push(name) }

const $ = (selector) => page.eval((sel) => { const el = document.querySelector(sel); return el && el.getClientRects().length ? (el.innerText || el.value || ' ') : null }, selector)
const waitFor = (selector, label = selector, limit = 15_000) => until(() => $(selector), label, signal, limit)
const click = async (selector) => { await waitFor(selector); await page.eval((sel) => document.querySelector(sel).click(), selector) }
const fill = (selector, text) => page.eval((sel, value) => {
  const input = document.querySelector(sel)
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value').set.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}, selector, text)
const shell = () => page.eval(() => { const el = document.querySelector('[data-dt2-root]'); return { root: el?.dataset.dt2Root, shown: el?.dataset.dt2Shown, id: el?.dataset.dt2Session } })
const shot = async (name) => { await sleep(350); await page.shot(join(shots, `${name}.png`)) }
const records = async () => (await (await fetch(`${mock}/__mock/records`)).json()).records
/** 从第 from 条起，学习导师每次请求拿到的东西，合并成一句。 */
const seen = async (from) => [...new Set((await records()).slice(from).map((r) => [
  r.toolNames.includes('whiteboard_teach') && '讲课工具', r.toolNames.some((n) => n.startsWith('tutor_')) && '诊断工具',
  r.hasLectureProtocol && '讲课规则', r.hasProtocol && '诊断规则', r.hasLectureState && '讲课状态', r.hasTutorState && '诊断状态',
].filter(Boolean).join('+') || '普通'))].join(' | ')
const sidebar = () => page.eval(() => [...document.querySelectorAll('button,[role="button"]')].find((el) => el.getClientRects().length
  && [el.getAttribute('aria-label'), el.title, el.textContent].some((v) => /^(Learn|学习)$/.test((v || '').trim())))?.click())
const media = (scheme) => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] })
const size = (width, height = 860) => page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
const overflow = () => page.eval(() => [...document.querySelectorAll('.dt2-home, .dt2-bar, .dt2-cols, .dt2-board-col, .dt2-wb-board')].filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.className))

try {
  await size(1360)
  await until(() => page.eval(() => Boolean(document.querySelector('[data-conversation-content]'))), '宿主对话页', signal, 40_000)
  // 宿主的「预览版说明」弹窗出现得早晚不定，出现了就关掉
  await page.eval(() => setInterval(() => [...document.querySelectorAll('[role="dialog"] button')].find((el) => /^(Continue|继续)$/.test(el.textContent.trim()))?.click(), 150))
  await page.eval(() => { window.errs = []; addEventListener('error', (e) => errs.push(e.message)); addEventListener('unhandledrejection', (e) => errs.push(String(e.reason))) })
  await until(async () => {
    if (await $('[data-dt2-root="home"]')) return true
    await sidebar()
    return false
  }, '打开主页', signal, 20_000)
  await waitFor('[data-dt2-form="new-topic"]')
  await sleep(900)
  check('第一次来：一个输入框，三个现成的主题', !(await $('[data-dt2-action="resume"]')) && !(await $('.dt2-shelf')) && await page.eval(() => document.querySelectorAll('.dt2-idea').length) === 3)
  check('第一次来：只有「试听一下」是蓝的', (await page.eval(() => [...document.querySelectorAll('[data-dt2-root="home"] .dt2-btn-accent')].map((el) => el.dataset.dt2Action).join())) === 'sample')
  await shot('01-home-empty')

  // 试听课：不新建对话、不叫导师，从头走到尾
  await page.eval(() => { const speak = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { u.volume = 0; speak(u) } })
  const before = { asked: (await records()).length, hash: await page.eval(() => location.href) }
  await click('[data-dt2-action="sample"]')
  await waitFor('[data-dt2-root="sample"] .dt2-wb-caption', '试听课开讲')
  for (let i = 0; i < 4; i += 1) { await sleep(500); await click('[data-dt2-wb-act="skip"]') }
  await sleep(1200)
  check('试听课：讲到举手时，按钮亮起来', await page.eval(() => Boolean(document.querySelector('[data-dt2-wb-act="interrupt"][data-hint]'))))
  await shot('01b-sample-hand')
  await click('[data-dt2-wb-act="interrupt"]')
  await fill('[data-dt2-wb-question] textarea', '为什么刚学完忘得最快？')
  await page.eval(() => document.querySelector('[data-dt2-wb-question] textarea').focus())
  await pressEnter(page)
  await waitFor('.dt2-wb-group-answer', '试听课的回答')
  for (let i = 0; i < 8 && !(await $('[data-dt2-wb-act="resume"]')); i += 1) { await sleep(400); if (await $('[data-dt2-wb-act="skip"]')) await click('[data-dt2-wb-act="skip"]') }
  await click('[data-dt2-wb-act="resume"]')
  for (let i = 0; i < 8 && !(await $('[data-dt2-wb-ask="open"]')); i += 1) { await sleep(400); if (await $('[data-dt2-wb-act="skip"]')) await click('[data-dt2-wb-act="skip"]') }
  await page.eval(() => document.querySelectorAll('[data-dt2-wb-ask="open"] button')[1].click())
  for (let i = 0; i < 20 && !(await $('[data-dt2-wb-end="sample"]')); i += 1) { await sleep(500); for (const act of ['next-part', 'skip']) if (await $(`[data-dt2-wb-act="${act}"]`)) { await click(`[data-dt2-wb-act="${act}"]`); break } }
  await sleep(1200)
  await shot('01c-sample-end')
  await click('[data-dt2-wb-act="sample-done"]')
  await waitFor('[data-dt2-root="home"]')
  check('试听课：能举手、能答题、能讲完，没有叫过模型', (await records()).length === before.asked && (await page.eval(() => location.href)) === before.hash)

  let from = (await records()).length
  await fill('textarea[name="topic"]', 'CPU 怎么从内存里取数')
  await sleep(400)
  check('写了主题：出现三个基础可以点', await page.eval(() => document.querySelectorAll('.dt2-levels .dt2-chip').length) === 3)
  await click('[data-dt2-form="new-topic"] [aria-expanded="false"]')
  await waitFor('input[name="background"]')
  await fill('input[name="background"]', '会一点 Python')
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-root="embedded"][data-dt2-shown="teach"]', '进入教学')
  await waitFor('[data-dt2-wb-act="play"]', '第一段课备好', 20_000)
  const first = await shell()
  check('教学：导师只拿到讲课这一套', (await seen(from)) === '讲课工具+讲课规则+讲课状态', await seen(from))
  await shot('02-teach-ready')
  await click('[data-dt2-wb-act="play"]')
  await sleep(1200)
  for (let i = 0; i < 4; i += 1) { await click('[data-dt2-wb-act="skip"]'); await sleep(250) }
  await click('[data-dt2-wb-act="pause"]')
  const heard = await $('.dt2-wb-count')
  await shot('03-teach-paused')

  await click('[data-dt2-mode="review"]')
  await waitFor('[data-dt2-form="intake"]', '复习考试的开始表单')
  if (await $('[data-dt2-form="intake"] [aria-expanded="false"]')) await click('[data-dt2-form="intake"] [aria-expanded="false"]')
  check('换到复习考试：主题和背景已经填好', (await page.eval(() => [...document.querySelectorAll('[data-dt2-form="intake"] input')].slice(0, 2).map((el) => el.value).join('/'))) === 'CPU 怎么从内存里取数/会一点 Python')
  await shot('04-review-form')
  from = (await records()).length
  await click('[data-dt2-action="start"]')
  await waitFor('[data-dt2-board="embedded"] [data-dt2-pending]', '第一道题', 30_000)
  await sleep(600)
  check('复习考试：导师只拿到诊断这一套', (await seen(from)) === '诊断工具+诊断规则+诊断状态', await seen(from))
  check('还是同一个对话', (await shell()).id === first.id)
  await shot('05-review-question')
  await sendChat(page, '不知道', signal)
  await until(async () => (await page.eval(async (id) => (await (await fetch(`/diagnostic-tutor/api/goal?sessionId=${id}`)).json()).view.probes.filter((p) => p.answer).length, first.id)) === 1, '回答记下来', signal, 15_000)
  await sleep(1500)

  from = (await records()).length
  await click('[data-dt2-mode="teach"]')
  await waitFor('[data-dt2-wb-act="play"]', '回到白板')
  check('切回教学：停在刚才那一步', (await $('.dt2-wb-count')) === heard, `${heard}`)
  await click('[data-dt2-wb-act="interrupt"]')
  await waitFor('[data-dt2-wb-question] textarea')
  await fill('[data-dt2-wb-question] textarea', '为什么要先发地址？')
  await page.eval(() => document.querySelector('[data-dt2-wb-question] textarea').focus())
  await pressEnter(page)
  await waitFor('.dt2-wb-group-answer', '白板上的回答', 20_000)
  check('教学里打断提问：又只剩讲课这一套', (await seen(from)) === '讲课工具+讲课规则+讲课状态', await seen(from))
  await sendChat(page, '谢谢', signal)
  await sleep(1800)
  const answered = await page.eval(async (id) => (await (await fetch(`/diagnostic-tutor/api/goal?sessionId=${id}`)).json()).view.probes.filter((p) => p.answer).length, first.id)
  check('教学里在对话说话，不会被当成答题', answered === 1, `答了 ${answered} 题`)
  await shot('06-teach-answer')

  await click('[data-dt2-action="home"]')
  await waitFor('[data-dt2-action="resume"]')
  check('主页：能接着上次学', (await $('.dt2-resume-title')) === 'CPU 怎么从内存里取数', await $('.dt2-resume-at'))
  await fill('textarea[name="topic"]', 'HTTP 缓存')
  await page.eval(() => document.querySelector('input[name="mode"][value="review"]').click())
  await shot('07-home-resume')
  from = (await records()).length
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-board="embedded"] [data-dt2-pending]', '第二个主题开始', 30_000)
  const second = await shell()
  check('新主题用新的对话', second.id !== first.id && second.shown === 'review', `${await seen(from)}`)
  // 直接在白板上答，不用去对话里打字
  if (await $('[data-dt2-board-option]')) await click('[data-dt2-board-option="0"]')
  else { await fill('[data-dt2-pending] textarea', '会先看有没有存过'); await click('[data-dt2-pending] button[type="submit"]') }
  await until(async () => (await page.eval(async (id) => (await (await fetch(`/diagnostic-tutor/api/goal?sessionId=${id}`)).json()).view.probes.filter((p) => p.answer?.via === 'card').length, second.id)) === 1, '白板上的回答记下来', signal, 15_000)
  check('复习考试：在白板上就能答题', true)
  await shot('07b-board-answered')
  await sleep(1500)
  await click('[data-dt2-action="home"]')
  await waitFor('.dt2-shelf')
  await until(async () => (await $('.dt2-resume-title')) === 'HTTP 缓存', '主页更新', signal, 5000)
  check('主页：旧主题在「以前学过的」里', (await $('.dt2-shelf')).includes('CPU 怎么从内存里取数'))
  await shot('08-home-list')
  await media('dark'); await shot('09-home-dark')
  await size(700); await shot('10-home-narrow')
  check('主页不横向滚动', (await overflow()).length === 0, (await overflow()).join())
  await size(1360)
  await click(`[data-dt2-topic="${first.id}"]`)
  await until(async () => (await shell()).id === first.id, '打开旧主题', signal, 10_000)
  await waitFor('[data-dt2-wb-board]')
  check('点旧主题：回到它的对话和模式', (await shell()).shown === 'teach')
  await shot('11-teach-dark')
  await size(700); await sleep(500)
  check('窄窗口：一次只看一边，不横向滚动', Boolean(await $('[data-dt2-action="show-chat"]')) && (await overflow()).length === 0, (await overflow()).join())
  await shot('12-teach-narrow')
  await size(1360); await media('light')

  await click('[data-dt2-action="toggle-chat"]')
  await sleep(300)
  check('对话收得起来', !(await page.eval(() => document.querySelector('[data-dt2-chat-col]').getClientRects().length)))
  await shot('13-teach-chat-closed')
  await click('[data-dt2-action="toggle-chat"]')

  // 第三个主题：讲完以后点「考考我」，不用再填一遍就开始出题
  await click('[data-dt2-action="home"]')
  await waitFor('textarea[name="topic"]')
  await fill('textarea[name="topic"]', '光合作用')
  await page.eval(() => document.querySelector('input[name="mode"][value="teach"]').click())
  await sleep(300)
  await page.eval(() => document.querySelectorAll('.dt2-levels .dt2-chip')[1].click())
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-shown="teach"] [data-dt2-wb-act="play"]', '第三个主题备好课', 30_000)
  const third = await shell()
  await click('[data-dt2-wb-act="play"]')
  for (let i = 0; i < 60 && !(await $('[data-dt2-wb-end]')); i += 1) {
    await sleep(300)
    for (const act of ['skip-ask', 'next-part', 'skip']) if (await $(`[data-dt2-wb-act="${act}"]:not(:disabled)`)) { await click(`[data-dt2-wb-act="${act}"]`); break }
  }
  await sleep(800)
  await shot('14-teach-end')
  await click('[data-dt2-wb-act="review"]')
  await waitFor('[data-dt2-board="embedded"] [data-dt2-pending]', '考考我：直接出题', 30_000)
  const goal = await page.eval(async (id) => (await (await fetch(`/diagnostic-tutor/api/goal?sessionId=${id}`)).json()).view.goal, third.id)
  check('考考我：一点就出题，不用再填主题', (await shell()).id === third.id && goal.text === '光合作用', goal.text)
  await shot('15-review-after-lesson')

  await click('[data-dt2-action="return-chat"]')
  await sleep(500)
  await page.eval(() => [...document.querySelectorAll('button,[role="button"]')].find((el) => el.getClientRects().length && /^(New session|New chat|新建对话|新对话|新会话|新建会话)/.test((el.getAttribute('aria-label') || el.innerText || '').trim()))?.click())
  await until(() => page.eval(() => Boolean(document.querySelector('[data-content-phase="hero"] [contenteditable="true"]'))), '普通新对话', signal, 10_000)
  from = (await records()).length
  await page.eval(() => document.querySelector('[data-content-phase="hero"] [contenteditable="true"]').focus())
  await page.send('Input.insertText', { text: '你好' })
  await pressEnter(page)
  await until(async () => (await records()).length > from, '普通对话的请求', signal, 10_000)
  check('普通对话：两套都没有', (await seen(from)) === '普通', await seen(from))
  await sidebar()
  await waitFor('[data-dt2-root="home"]')
  check('在普通对话里打开学习：先到主页', true)
  check('页面没有报错', (await page.eval(() => window.errs.length)) === 0, await page.eval(() => window.errs.join(' ; ')))
} catch (error) {
  failures.push(error.message)
  console.log('✗ 中断：', error.message, JSON.stringify(await shell().catch(() => null)))
  await page.shot(join(shots, 'failed.png')).catch(() => {})
} finally {
  clearTimeout(timer)
  await page.close()
}
console.log(failures.length === 0 ? '全部通过' : `没通过 ${failures.length} 项`)
process.exit(failures.length === 0 ? 0 : 1)
