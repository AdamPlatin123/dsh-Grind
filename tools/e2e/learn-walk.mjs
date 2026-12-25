/**
 * 主页、一门课从头到尾、以前的两种模式的走查：真实宿主、真实浏览器、假模型。先用 `run-m1.sh --mock` 起好宿主，再运行
 *   DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/learn-walk.mjs
 * 分成三段，互不相干，可以各配一个宿主同时跑：`learn-walk.mjs course`（主页、试听、一门课、小抄）、`learn-walk.mjs old`（以前的两种模式、普通对话）
 * 和 `learn-walk.mjs dsh`（从 DSH 的回答、文件过来学）。别的宿主另设 DTUTOR_E2E_PORT、DTUTOR_MOCK_PORT，并用 DTUTOR_E2E_SKIP_BUILD=1 免得两边同时重新打包。
 * 每一步都核对界面，也核对假模型那边实际收到了哪套工具和规则。截图在 <目录>/shots。
 */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

import { openBrowser, until } from './lib/cdp.mjs'
import { pressEnter, sendChat, startOldMode } from './lib/m1-board.mjs'

const root = process.env.DTUTOR_E2E_ROOT
const half = process.argv[2]
if (half && !['course', 'old', 'dsh'].includes(half)) throw new Error('只认 course、old 和 dsh，不写就都走')
if (!root) throw new Error('先设 DTUTOR_E2E_ROOT')
const mock = `http://127.0.0.1:${process.env.DTUTOR_MOCK_PORT || 18749}`
const shots = join(root, 'shots')
/** 宿主给新对话用的默认工作区。 */
const folder = join(root, 'documents/deepseek-harness/default-workspace')
await mkdir(shots, { recursive: true })
const url = /http:\/\/127\.0\.0\.1:\d+\/\?token=\S+/.exec(await readFile(join(root, 'host.log'), 'utf8'))?.[0]
if (!url) throw new Error('宿主还没起好')

const abort = new AbortController()
const timer = setTimeout(() => abort.abort(new Error('走查超过 270 秒')), 270_000)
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
  r.toolNames.includes('course_plan') && '课程工具', r.hasCourseProtocol && '课程规则', r.hasCourseState && '课程状态',
  r.toolNames.includes('whiteboard_teach') && '讲课工具', r.toolNames.some((n) => n.startsWith('tutor_')) && '诊断工具',
  r.hasLectureProtocol && '讲课规则', r.hasProtocol && '诊断规则', r.hasLectureState && '讲课状态', r.hasTutorState && '诊断状态',
].filter(Boolean).join('+') || '普通'))].join(' | ')
const sidebar = () => page.eval(() => [...document.querySelectorAll('button,[role="button"]')].find((el) => el.getClientRects().length
  && [el.getAttribute('aria-label'), el.title, el.textContent].some((v) => /^(Learn|学习)$/.test((v || '').trim())))?.click())
const media = (scheme) => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] })
const size = (width, height = 860) => page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
const overflow = () => page.eval(() => [...document.querySelectorAll('.dt2-home, .dt2-bar, .dt2-cols, .dt2-board-col, .dt2-wb-board, .dt2-course')].filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.className))

const mouse = (type, x, y) => page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 })
/** 在白板上用鼠标围着一样东西画一圈，画得有点歪。返回程序说圈住了什么，和描好的圈离那样东西有多远。 */
const circleIt = async (selector) => {
  await click('[data-dt2-wb-act="circle"]')
  await page.eval((sel) => document.querySelector(sel).scrollIntoView({ block: 'center' }), selector)
  await sleep(500)
  const box = () => page.eval((sel) => { const { left, top, width, height } = document.querySelector(sel).getBoundingClientRect(); return { x: left + width / 2, y: top + height / 2, w: width, h: height } }, selector)
  const { x, y, w, h } = await box()
  const at = (i) => { const turn = -2 + (i / 24) * Math.PI * 2.02; const far = 1.14 + 0.05 * Math.sin(i * 1.3); return [x + Math.cos(turn) * (w / 2 + 4) * far, y + Math.sin(turn) * (h / 2 + 4) * far] }
  await mouse('mousePressed', ...at(0))
  for (let i = 1; i <= 24; i += 1) await mouse('mouseMoved', ...at(i))
  await mouse('mouseReleased', ...at(24))
  await waitFor('[data-dt2-wb-caught]', '认出圈住了什么')
  await sleep(500)
  const now = await box()
  return page.eval((want) => {
    const { left, top, width, height } = document.querySelector('[data-dt2-wb-ring="new"] path').getBoundingClientRect()
    return { words: document.querySelector('[data-dt2-wb-caught]').textContent, off: Math.round(Math.hypot(left + width / 2 - want.x, top + height / 2 - want.y)) }
  }, now)
}

/** 在右边的对话里说一句；对话收着就先打开。 */
const talk = async (text) => {
  if (!(await page.eval(() => document.querySelector('[data-dt2-chat-col]')?.getClientRects().length))) await click('[data-dt2-action="toggle-chat"]')
  await sendChat(page, text, signal)
}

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
  if (!half || half === 'course') {
  check('第一次来：一个输入框，三个现成的主题', !(await $('[data-dt2-action="resume"]')) && !(await $('.dt2-shelf')) && await page.eval(() => document.querySelectorAll('.dt2-idea').length) === 3)
  const now = new Date()
  check('主页开头：今天的日期、一句话、鲸鱼娘、格子图', (await $('[data-dt2-root="home"] h1')).includes(`${now.getMonth() + 1}月${now.getDate()}日`) && Boolean(await $('.dt2-bubble blockquote')) && Boolean(await $('.dt2-today img')) && Boolean(await $('.dt2-heat-grid')), await $('.dt2-bubble blockquote'))
  await shot('01-home-empty')

  // 试听课：不新建对话、不叫导师，从头走到尾
  await page.eval(() => { const speak = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { u.volume = 0; speak(u) } })
  const before = { asked: (await records()).length, hash: await page.eval(() => location.href) }
  await click('[data-dt2-action="sample"]')
  await waitFor('[data-dt2-root="sample"] .dt2-wb-caption', '试听课开讲')
  // 第一张图先自己画：选「我先试试」，用鼠标从起点拖一条直线到头，再看真的
  for (let i = 0; i < 6 && !(await $('[data-dt2-wb-turn]')); i += 1) { await sleep(400); if (await $('[data-dt2-wb-act="skip"]')) await click('[data-dt2-wb-act="skip"]') }
  await sleep(500)
  check('先猜再讲：两个选择摆着，真的那条线还没露出来', Boolean(await $('[data-dt2-wb-act="try-first"]')) && Boolean(await $('[data-dt2-wb-act="just-listen"]')) && await page.eval(() => !document.querySelector('.dt2-wb-curve')?.getAttribute('d')))
  await shot('01a-guess-choose')
  await click('[data-dt2-wb-act="try-first"]')
  await sleep(300)
  const pad = await page.eval(() => { const [area, dot] = ['.dt2-wb-draw rect', '.dt2-wb-mine-dot'].map((sel) => document.querySelector(sel).getBoundingClientRect()); return { x: dot.left + dot.width / 2, y: dot.top + dot.height / 2, right: area.right - 14, bottom: area.bottom - 40 } })
  await mouse('mousePressed', pad.x, pad.y)
  for (let i = 1; i <= 12; i += 1) await mouse('mouseMoved', pad.x + ((pad.right - pad.x) * i) / 12, pad.y + ((pad.bottom - pad.y) * i) / 12)
  await mouse('mouseReleased', pad.right, pad.bottom)
  await sleep(300)
  await shot('01a-guess-drawn')
  await click('[data-dt2-wb-act="reveal"]')
  await until(() => page.eval(() => document.querySelector('.dt2-wb-turn-note')?.textContent), '画完以后那句话', signal, 10_000)
  await sleep(400)
  const verdict = await page.eval(() => ({ said: document.querySelector('.dt2-wb-turn-note').textContent, mine: document.querySelectorAll('.dt2-wb-mine').length, real: Boolean(document.querySelector('.dt2-wb-curve').getAttribute('d')) }))
  check('先猜再讲：真的叠上来，自己那条还在，说清楚差在哪', verdict.said.includes('先快后慢') && verdict.mine === 1 && verdict.real, verdict.said)
  await shot('01a-guess-real')
  for (let i = 0; i < 10 && !(await $('[data-dt2-wb-act="interrupt"][data-hint]')); i += 1) { await sleep(500); await click('[data-dt2-wb-act="skip"]') }
  await sleep(600)
  check('试听课：讲到举手时，按钮亮起来', await page.eval(() => Boolean(document.querySelector('[data-dt2-wb-act="interrupt"][data-hint]'))))
  await shot('01b-sample-hand')
  const tried = await circleIt('.dt2-wb-note .dt2-wb-bold + .dt2-wb-bold')
  await shot('01b-sample-circled')
  await click('[data-dt2-wb-way="这是什么意思？"]')
  await waitFor('.dt2-wb-group-answer', '试听课的回答')
  check('试听课：圈住几个字就能问，圈正好描在那几个字上', tried.words.includes('100') && tried.off < 8, JSON.stringify(tried))
  for (let i = 0; i < 8 && !(await $('[data-dt2-wb-act="resume"]')); i += 1) { await sleep(400); if (await $('[data-dt2-wb-act="skip"]')) await click('[data-dt2-wb-act="skip"]') }
  await click('[data-dt2-wb-act="resume"]')
  for (let i = 0; i < 8 && !(await $('[data-dt2-wb-ask="open"]')); i += 1) { await sleep(400); if (await $('[data-dt2-wb-act="skip"]')) await click('[data-dt2-wb-act="skip"]') }
  await page.eval(() => document.querySelectorAll('[data-dt2-wb-ask="open"] button')[1].click())
  for (let i = 0; i < 20 && !(await $('[data-dt2-wb-end="sample"]')); i += 1) { await sleep(500); for (const act of ['just-listen', 'next-part', 'skip']) if (await $(`[data-dt2-wb-act="${act}"]`)) { await click(`[data-dt2-wb-act="${act}"]`); break } }
  await sleep(1200)
  await shot('01c-sample-end')
  await click('[data-dt2-wb-act="sample-done"]')
  await waitFor('[data-dt2-root="home"]')
  check('试听课：能提问、能答题、能讲完，没有叫过模型', (await records()).length === before.asked && (await page.eval(() => location.href)) === before.hash)

  // 一门课：选学法 → 摸底 → 排课 → 自己改 → 上课 → 小测 → 回看
  const open = async (path) => (await page.eval(async (p) => (await fetch(`/diagnostic-tutor/${p}`)).json(), path))
  const step = async (...acts) => { for (const act of acts) if (await $(`[data-dt2-wb-act="${act}"]:not(:disabled)`)) { await click(`[data-dt2-wb-act="${act}"]`); return true } return false }
  const listen = async () => {
    await waitFor('[data-dt2-wb-act="play"]', '这一节备好了', 30_000)
    await click('[data-dt2-wb-act="play"]')
    for (let i = 0; i < 80 && !(await $('[data-dt2-wb-end]')); i += 1) { await sleep(250); await step('just-listen', 'skip-ask', 'next-part', 'skip') }
    await waitFor('[data-dt2-wb-end]', '这一节讲完')
  }
  const takeQuiz = async () => {
    for (let i = 0; i < 12 && !(await $('[data-dt2-quiz-result]')); i += 1) {
      await waitFor('[data-dt2-quiz-item] .dt2-choice:not(:disabled), [data-dt2-action="next-question"], [data-dt2-quiz-result]', '小测的题', 30_000)
      if (await $('[data-dt2-action="next-question"]')) { await click('[data-dt2-action="next-question"]'); continue }
      if (await $('[data-dt2-quiz-result]')) break
      await click('[data-dt2-quiz-item] .dt2-choice:not(:disabled)')
      await waitFor('.dt2-verdict', '当场看对错')
    }
    await waitFor('[data-dt2-quiz-result]', '小测结果')
  }
  let from = (await records()).length
  await fill('textarea[name="topic"]', '明天考高数：导数')
  await page.eval(() => document.querySelector('input[name="kind"][value="review"]').click())
  await shot('02-home-topic')
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '摸底第一题')
  await shot('03-grill')
  await page.eval(() => document.querySelectorAll('.dt2-choice')[1].click())
  await until(() => page.eval(() => document.querySelector('[data-dt2-question]')?.dataset.dt2Question === '1'), '第二题', signal, 5000)
  await fill('.dt2-grill-card textarea', '听过课，但一做题就错')
  await page.eval(() => document.querySelector('.dt2-grill-card textarea').focus())
  await pressEnter(page)
  for (let i = 0; i < 4 && (await $('[data-dt2-batch="basics"]')); i += 1) { await click('[data-dt2-batch="basics"] [data-dt2-action="you-decide"]'); await sleep(400) }
  await waitFor('[data-dt2-batch="tutor"]', '导师按主题出的题', 30_000)
  check('摸底：导师只拿到课程和讲课这一套', !(await seen(from)).includes('诊断'), await seen(from))
  await page.eval(() => [...document.querySelectorAll('.dt2-choice')].slice(0, 2).forEach((el) => el.click()))
  await sleep(200)
  await shot('04-grill-tutor')
  await click('[data-dt2-action="picked"]')
  await waitFor('[data-dt2-batch="tutor"] .dt2-choice:not(:disabled)')
  await click('[data-dt2-batch="tutor"] .dt2-choice')
  await waitFor('[data-dt2-action="confirm-plan"]', '课排好了', 30_000)
  await sleep(900)
  const course = (await shell()).id ?? await page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)
  const state = async () => (await open(`course/state?sessionId=${course}`)).view
  check('排课：是草稿，等学习者点头', (await state()).phase === 'draft')
  const told = (await state()).course.basics.map(({ answer }) => answer)
  check('摸底：选的、自己写的、交给导师的都记下来了', told[1] === '听过课，但一做题就错' && told[2] === null, told.join(' / '))
  await shot('05-plan')

  await click('[data-dt2-action="edit-plan"]')
  await click('[data-dt2-action="add-lesson"]')
  await page.eval(() => { const rows = document.querySelectorAll('[data-dt2-edit]'); rows[rows.length - 1].querySelector('input').dataset.new = '' })
  await fill('[data-new]', '再练十道')
  await shot('06-plan-edit')
  await click('[data-dt2-action="save-plan"]')
  await until(async () => (await state()).lessons.length === 4, '自己改的存下来', signal, 5000)
  check('路线：自己能加一节', (await state()).lessons.at(-1).title === '再练十道')
  await waitFor('[data-dt2-action="confirm-plan"]')
  await fill('.dt2-route .dt2-answer-text', '第 2 天没空')
  await page.eval(() => document.querySelector('.dt2-route .dt2-answer-text').focus())
  await pressEnter(page)
  await until(async () => (await state()).course.plan.by === 'tutor' && (await state()).course.plan.rev === 3, '导师按要求改', signal, 20_000)
  const after = (await state()).lessons
  check('路线：说一句，导师也能改；自己加的那节还在', after.length === 4 && after.every(({ day }) => day !== 2) && after.at(-1).title === '再练十道', after.map(({ title, day }) => `${title} 第 ${day} 天`).join('，'))
  await sleep(1500)
  await click('[data-dt2-action="confirm-plan"]')
  await waitFor('[data-dt2-open^="l"]', '可以上课了')
  await shot('07-route')

  await click('.dt2-lesson[data-state="now"] [data-dt2-open]')
  await waitFor('[data-dt2-wb-act="play"]', '第一节备好', 30_000)
  await shot('08-lesson-ready')
  check('上课：对话默认收着，地方都给白板', !(await page.eval(() => document.querySelector('[data-dt2-chat-col]')?.getClientRects().length)))
  await click('[data-dt2-wb-act="play"]'); await sleep(900)
  for (let i = 0; i < 4; i += 1) { await step('skip'); await sleep(250) }
  await step('pause')
  await shot('09-lesson')
  const type = () => page.eval(() => { const at = getComputedStyle(document.querySelector('.dt2-wb-sheet')); return { size: at.fontSize, family: at.fontFamily } })
  const was = await type()
  check('白板：默认是 CMU Serif，字比以前小', was.size === '16px' && was.family.startsWith('dt2-cmu') && await page.eval(() => document.fonts.check('16px dt2-cmu')), JSON.stringify(was))
  await click('[data-dt2-wb-act="tune"]')
  await click('[data-dt2-size="small"]')
  await page.eval(() => { const pick = document.querySelector('[data-dt2-font]'); pick.value = 'system'; pick.dispatchEvent(new Event('change', { bubbles: true })) })
  await sleep(300)
  await shot('10-lesson-font')
  const small = await type()
  check('白板：字体和大小自己能换', small.size === '14px' && !small.family.startsWith('dt2-cmu'), JSON.stringify(small))
  await click('[data-dt2-size="medium"]')
  await page.eval(() => { const pick = document.querySelector('[data-dt2-font]'); pick.value = 'cmu'; pick.dispatchEvent(new Event('change', { bubbles: true })) })
  await click('[data-dt2-wb-act="tune"]')

  await click('[data-dt2-wb-act="interrupt"]')
  await fill('[data-dt2-wb-question] textarea', '为什么要先发地址？')
  await page.eval(() => document.querySelector('[data-dt2-wb-question] textarea').focus())
  await pressEnter(page)
  await waitFor('.dt2-wb-group-answer', '课上提问的回答', 20_000)
  check('上课：能打断提问', true)
  await step('skip'); await sleep(300); await step('skip'); await sleep(300); await step('resume')
  // 圈一下就问：圈住图上的一个方框
  await step('pause'); await sleep(300)
  const spot = await circleIt('[data-spot="ncpu"]')
  await shot('10d-circled')
  await click('[data-dt2-wb-way="这是什么意思？"]')
  await waitFor('[data-dt2-wb-act="look-back"]', '圈着问的回答', 20_000)
  await sleep(900)
  await shot('10e-circle-answer')
  const answered = await page.eval(async () => (await (await fetch(`/diagnostic-tutor/lecture/state?sessionId=${encodeURIComponent(document.querySelector('[data-dt2-wb-session]').dataset.dt2WbSession)}`)).json()).view)
  check('圈一下就问：圈住一个方框，导师的回答记着圈的是它，板上留着圈和小问号', spot.words.includes('CPU') && spot.off < 8 && answered.segments.at(-1).circled?.words === spot.words && !answered.lecture.asked && Boolean(await $('[data-dt2-wb-act="ring-answer"]')), JSON.stringify({ ...spot, told: answered.segments.at(-1).circled }))
  await click('[data-dt2-wb-act="look-back"]'); await sleep(900)
  await shot('10f-look-back')
  await step('skip'); await sleep(300); await step('skip'); await sleep(300); await step('resume')
  // 觉得讲错了：点一下就问出去，导师划掉错的、写上对的
  await step('pause'); await sleep(300)
  await click('[data-dt2-wb-act="interrupt"]')
  await waitFor('[data-dt2-wb-way]', '现成的几句话')
  await sleep(300)
  await shot('10b-raise-hand')
  await size(700)
  await shot('10b-raise-hand-slim')
  await size(1360)
  await click('[data-dt2-wb-way="doubt"]')
  await waitFor('[data-fix]', '导师的更正', 20_000)
  await step('skip'); await sleep(300); await step('skip'); await sleep(1200)
  await shot('10c-correction')
  const crossed = await page.eval(() => ({ words: document.querySelectorAll('.dt2-wb-note .dt2-wb-stroke').length, whole: document.querySelectorAll('[data-crossed]').length, tag: document.querySelector('[data-fix] .dt2-wb-tag')?.textContent }))
  check('上课：说讲错了，错的划掉、写上对的', crossed.words >= 1 && crossed.whole === 1 && crossed.tag === '导师的更正', JSON.stringify(crossed))
  await step('skip'); await sleep(300); await step('resume')
  await listen().catch(async () => { for (let i = 0; i < 80 && !(await $('[data-dt2-wb-end]')); i += 1) { await sleep(250); await step('just-listen', 'resume', 'skip-ask', 'next-part', 'skip', 'play') } })
  await waitFor('[data-dt2-wb-end]', '第一节讲完')
  await until(async () => (await state()).lessons[0].quiz, '小测已经出好', signal, 30_000)
  const guesses = await page.eval(async () => Object.assign({}, ...(await (await fetch(`/diagnostic-tutor/lecture/state?sessionId=${encodeURIComponent(document.querySelector('[data-dt2-wb-session]').dataset.dt2WbSession)}`)).json()).view.segments.map((s) => s.guesses ?? {})))
  check('先猜再讲：课上选了「直接听」，记下来了，不会再问', JSON.stringify(guesses) === '{"loss":null}', JSON.stringify(guesses))
  const beam = async () => page.eval(() => [...document.querySelectorAll('.dt2-wb-live-note')].at(-1)?.textContent ?? '')
  const inside = await beam()
  await click('[data-dt2-wb-swap]')
  check('活模型：光从水里出不去；反过来照，就照进水里了', inside.includes('全都反射') && (await beam()).includes('拐成 40.5°'), `${inside} → ${await beam()}`)
  check('讲完：还没测，不算上完', (await state()).lessons[0].taught && !(await state()).lessons[0].done)
  const big = await page.eval(() => [...document.querySelectorAll('.dt2-wb-math math')].map((el) => parseFloat(getComputedStyle(el).fontSize)).filter((px) => px > 21))
  check('白板：公式没有被宿主的样式放大', big.length === 0 && Boolean(await $('.dt2-wb-math math')), big.join())
  // 存成文件：真的从宿主拿回来一份，看里面有什么、没有什么
  await click('[data-dt2-wb-act="share"]')
  await waitFor('[data-dt2-share="made"]', '文件做好了')
  const file = await page.eval(async () => {
    const reply = await fetch('/diagnostic-tutor/share/lesson', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: document.querySelector('[data-dt2-wb-session]').dataset.dt2WbSession }) })
    const text = await reply.text()
    const doc = new DOMParser().parseFromString(text, 'text/html')
    return { status: reply.status, kb: Math.round(text.length / 1024), parts: JSON.parse(doc.getElementById('lesson').textContent).parts.length, fixes: JSON.parse(doc.getElementById('lesson').textContent).parts.flatMap((part) => part.fixes ?? []).length, asked: text.includes('我打断一下') || text.includes('我在白板上圈住') || doc.getElementById('lesson').textContent.includes('circled'), key: text.includes(location.pathname.split('/').at(-1) || '\0') }
  })
  check('存成文件：课和更正都在，学生打断时说的话不在', file.status === 200 && file.parts >= 2 && file.fixes === 1 && !file.asked, JSON.stringify(file))
  await shot('11-lesson-end')
  await size(700); await sleep(400)
  await shot('11a-lesson-end-slim')
  await size(1360); await sleep(400)
  // 白板记得哪里没懂：两次提问都在清单里，说讲错了的那次和「直接听」的图不在
  const inSight = await page.eval(() => { const [card, pane] = ['.dt2-wb-pauses', '[data-dt2-wb-board]'].map((one) => document.querySelector(one).getBoundingClientRect()); return card.top >= pane.top && card.top < pane.bottom - 120 })
  check('讲完：中途翻回去看过，下课的清单也自己到眼前', inSight)
  const paused = () => page.eval(() => [...document.querySelectorAll('[data-dt2-wb-pause]')].map((el) => ({ kind: el.dataset.kind, text: el.innerText.replace(/\s+/g, ' ') })))
  const stops = await paused()
  check('停下来的地方：圈着问的和举手问的都在，更正和直接听的不算', stops.length === 2 && stops.some(({ kind, text }) => kind === 'circle' && text.includes('CPU')) && stops.some(({ kind, text }) => kind === 'ask' && text.includes('为什么要先发地址')), JSON.stringify(stops))
  await click('[data-dt2-wb-pause][data-kind="circle"]')
  await sleep(700)
  const flashed = await page.eval(() => { const box = document.querySelector('.dt2-wb-rings [data-flash]')?.getBoundingClientRect(); const pane = document.querySelector('[data-dt2-wb-board]').getBoundingClientRect(); return box ? { top: Math.round(box.top - pane.top), bottom: Math.round(pane.bottom - box.bottom) } : null })
  await shot('11b-look-at')
  check('停下来的地方：点一处，白板翻回去，那个圈闪一下', flashed !== null && flashed.top >= 0 && flashed.bottom >= 0, JSON.stringify(flashed))
  await click('.dt2-wb-follow'); await sleep(900)
  // 换你来讲：板书收起来，面前只留图和数据，指着图讲两句；导师标出哪里不对，再讲一遍讲清楚
  // 开口讲：假麦克风放一段录好的话（先一句，停三秒，再一句），真的在本机变成字
  const aloud = async () => {
    await click('[data-dt2-wb-act="retell-again"]'); await waitFor('[data-dt2-wb-tell="tell"]'); await sleep(500)
    if (!(await $('[data-dt2-wb-choose]'))) await click('[data-dt2-wb-act="talk-back"]')
    while (await page.eval(() => { const el = document.querySelector('.dt2-wb-told .dt2-btn-icon'); el?.click(); return el !== null })) await sleep(120)
    const spot = async (part) => { const at = await page.eval((share) => { const path = document.querySelector('.dt2-wb-curve[data-curve]:not(.dt2-wb-curve-more)'); const m = path.getScreenCTM(); const { x, y } = path.getPointAtLength(path.getTotalLength() * share); return { x: m.a * x + m.e, y: m.d * y + m.f } }, part); await mouse('mousePressed', at.x, at.y); await sleep(40); await mouse('mouseReleased', at.x, at.y) }
    const where = await page.eval(() => document.querySelector('[data-dt2-wb-choose]')?.dataset.dt2WbChoose)
    await shot('12a-choose')
    await spot(0.2); await sleep(500)
    await click('[data-dt2-wb-act="talk-open"]')
    await waitFor('[data-dt2-wb-talk="on"][data-speaking]', '听到有人在说话', 15_000)
    await sleep(1500); await shot('12b-speaking')
    const level = await page.eval(() => Number(getComputedStyle(document.querySelector('.dt2-wb-mic')).getPropertyValue('--level')))
    await waitFor('.dt2-wb-told[data-dt2-wb-told="1"]', '第一句变成字', 40_000)
    await spot(0.5)
    await waitFor('.dt2-wb-told[data-dt2-wb-told="2"]', '第二句变成字', 40_000)
    // 换了一处以后，正说着的那半句也归它：等两句都说完、都变成字
    for (let n = 0; n < 40 && !(await $('.dt2-wb-told'))?.includes('停下来'); n += 1) await sleep(500)
    await sleep(400)
    await shot('12c-written')
    const words = await page.eval(() => [...document.querySelectorAll('.dt2-wb-told li button:first-child')].map((el) => el.textContent))
    const tags = await page.eval(() => [...document.querySelectorAll('.dt2-wb-ring-tag')].map((el) => el.textContent))
    check('开口讲：两句话真的在本机变成字，各自指着自己那一处', where === 'local' && words.length === 2 && /低处走/.test(words.join('')) && /步子/.test(words.join('')) && /停下来/.test(words[1]) && tags.join() === '1,2', JSON.stringify({ where, level, words, tags }))
    await click('[data-dt2-wb-act="tell-finish"]')
    await waitFor('[data-dt2-wb-tell="heard"]', '导师听完标好', 30_000); await sleep(900)
    await shot('12d-heard')
    const live = await page.eval(() => navigator.mediaDevices.enumerateDevices().then(() => document.querySelector('.dt2-wb-mic')))
    check('开口讲：讲完交给导师，话筒收起来', live === null && (await $('.dt2-wb-tell .dt2-wb-caption')).includes('听明白了'), await $('.dt2-wb-tell .dt2-wb-caption'))
  }
  const insert = async (words) => { await page.eval(() => { const el = document.querySelector('[name="tell"]'); el.focus(); el.select() }); await page.send('Input.insertText', { text: words }); await pressEnter(page); await sleep(250) }
  await click('[data-dt2-wb-act="retell"]')
  await waitFor('[data-dt2-wb-tell="tell"]', '换学习者来讲'); await sleep(700)
  const laid = () => page.eval(() => { const pane = document.querySelector('[data-dt2-wb-board]').getBoundingClientRect(); const dock = document.querySelector('.dt2-wb-tell').getBoundingClientRect(); const cards = [...document.querySelectorAll('.dt2-wb-card')].map((el) => el.getBoundingClientRect()); return { pictures: cards.length, seen: cards.filter(({ top, bottom }) => top >= pane.top && bottom <= dock.top + 4).length, wide: cards.every(({ left, right }) => left >= pane.left && right <= pane.right), facts: [...document.querySelectorAll('.dt2-wb-fact')].map((el) => el.textContent), notes: document.querySelectorAll('.dt2-wb-note').length } })
  const table = await laid()
  await shot('11d-desk')
  check('换你来讲：板书收起来，面前摆着几张图和数据，结尾卡让开', table.pictures >= 1 && table.pictures <= 4 && table.wide && table.notes === 0 && !(await $('[data-dt2-wb-end]')), JSON.stringify(table))
  await click('[data-dt2-wb-act="peek"]'); await sleep(300)
  const whole = await page.eval(() => document.querySelectorAll('.dt2-wb-note').length)
  await click('[data-dt2-wb-act="peek"]'); await sleep(500)
  check('换你来讲：忘了能翻看整块白板，再收起来', whole > 0 && (await laid()).notes === 0, `${whole} 张便签`)
  // 能开口讲的地方先挑打字；没登录的说清楚差什么
  if (await $('[data-dt2-wb-choose]')) { await click('[data-dt2-wb-act="talk-type"]'); await sleep(300) }
  else check('换你来讲：没有能把话变成字的，说清楚差什么，照样能打字', (await $('.dt2-wb-lack-note'))?.includes('先打字'), await $('.dt2-wb-lack-note'))
  await page.eval(() => document.querySelector('.dt2-wb-curve[data-curve]:not(.dt2-wb-curve-more)').closest('[data-at]').scrollIntoView({ block: 'center' })); await sleep(500)
  const low = await page.eval(() => { const path = document.querySelector('.dt2-wb-curve[data-curve]:not(.dt2-wb-curve-more)'); const m = path.getScreenCTM(); const long = path.getTotalLength(); const dots = Array.from({ length: 201 }, (_, i) => path.getPointAtLength((long * i) / 200)).map(({ x, y }) => ({ x: m.a * x + m.e, y: m.d * y + m.f })); return dots.reduce((a, b) => (b.y > a.y ? b : a)) })
  await mouse('mousePressed', low.x, low.y); await sleep(40); await mouse('mouseReleased', low.x, low.y)
  await waitFor('[data-dt2-wb-caught]', '认出指着哪一段'); await sleep(400)
  const pointed = await $('[data-dt2-wb-caught]')
  await insert('一直往低处走，坡越陡步子越大，最后停在最高点'); await insert('这叫梯度下降')
  await shot('11e-tell')
  await click('[data-dt2-wb-act="tell-finish"]')
  await waitFor('[data-dt2-wb-tell="heard"]', '导师听完标好', 30_000); await sleep(1200)
  await shot('11f-heard')
  const marked = await page.eval(() => ({ pieces: [...document.querySelectorAll('.dt2-wb-tell .dt2-wb-piece[data-heard]')].map((el) => `${el.dataset.heard}:${el.textContent}`), note: document.querySelector('[data-dt2-wb-note]')?.textContent, rings: document.querySelectorAll('[data-dt2-wb-ring="wrong"] path').length }))
  check('换你来讲：对的和不对的分开标，圈住图上那一处写着其实是怎样', /横轴从/.test(pointed) && marked.pieces.join('|') === 'right:一直往低处走，坡越陡步子越大，|wrong:最后停在最高点|right:这叫梯度下降' && marked.note?.includes('最低点') && marked.rings >= 2, JSON.stringify({ pointed, ...marked }))
  await click('[data-dt2-wb-act="gap-hear"]'); await sleep(400)
  check('换你来讲：回去听这里，说的是当时讲的话', (await $('.dt2-wb-tell .dt2-wb-caption')).includes('它先往下走，到最低点以后又往上翻'), await $('.dt2-wb-tell .dt2-wb-caption'))
  const gaps = (await state()).lessons[0].pauses.map(({ kind }) => kind)
  check('换你来讲：没讲清的、漏掉的进了「停下来的地方」', gaps.includes('told') && gaps.includes('left') && gaps.length === 4, gaps.join())
  await click('[data-dt2-wb-act="retell-again"]'); await waitFor('[data-dt2-wb-tell="tell"]'); await sleep(400)
  await shot('11g-tell-again')
  const there = await page.eval(() => { const [curve, pane, dock] = ['.dt2-wb-curve[data-curve]:not(.dt2-wb-curve-more)', '[data-dt2-wb-board]', '.dt2-wb-tell'].map((one) => document.querySelector(one).getBoundingClientRect()); return curve.top >= pane.top && curve.bottom <= dock.top })
  const todo = await $('.dt2-wb-todo')
  await click('[data-dt2-wb-act="tell-change"]'); await sleep(200)
  await insert('一直往低处走，坡越缓步子越小，最后停在最低点')
  await page.eval(() => document.querySelectorAll('[data-dt2-wb-act="tell-change"]')[1].click()); await sleep(200)
  await insert('就像闭着眼睛下山，一步步试')
  await click('[data-dt2-wb-act="tell-finish"]')
  await waitFor('.dt2-wb-less', '第二遍讲清了', 30_000); await sleep(600)
  await shot('11h-clear')
  check('换你来讲：再讲一遍，提醒不用难词；讲清了，那两处从清单上去掉', todo.includes('不用「梯度下降」这个词') && !todo.includes('最低点') && there && (await $('.dt2-wb-less')).includes('这一遍都讲清了') && (await state()).lessons[0].pauses.length === 2, await $('.dt2-wb-less'))
  if (process.env.DTUTOR_E2E_MIC) await aloud()
  await click('[data-dt2-wb-act="retell-close"]'); await waitFor('[data-dt2-wb-end]', '回到结尾卡'); await sleep(900)
  await click('[data-dt2-wb-act="check-pauses"]')
  await waitFor('[data-dt2-course="check"] [data-dt2-quiz-item]', '只考这几处的题', 30_000)
  await shot('11c-check')
  await click('[data-dt2-quiz-item] .dt2-choice')
  await waitFor('.dt2-verdict')
  await click('[data-dt2-action="next-question"]')
  await page.eval(() => [...document.querySelectorAll('[data-dt2-quiz-item] .dt2-choice')].find((el) => el.innerText.includes('先说清'))?.click())
  await waitFor('.dt2-verdict')
  await click('[data-dt2-action="next-question"]')
  await waitFor('[data-dt2-check-result]', '按处说的结果')
  await sleep(500)
  await shot('11d-check-result')
  const tested = (await state()).lessons[0]
  check('只考这几处：一处一题，和这一节的小测分开，考完不算上完', tested.check?.done && tested.check.items.length === 2 && tested.pauses.every(({ result }) => result) && tested.quiz.answered === 0 && !tested.done, JSON.stringify({ check: tested.check?.correct, pauses: tested.pauses.map(({ result }) => result), quiz: tested.quiz?.answered }))
  await click('[data-dt2-action="to-quiz"]')
  await waitFor('[data-dt2-quiz-item]')
  await click('[data-dt2-quiz-item] .dt2-choice')
  await waitFor('.dt2-verdict')
  await shot('12-quiz')
  await takeQuiz()
  await shot('13-quiz-result')
  const sizes = await page.eval(() => [...document.querySelectorAll('[data-dt2-quiz-result] .dt2-math math')].map((el) => parseFloat(getComputedStyle(el).fontSize) / parseFloat(getComputedStyle(el.closest('p')).fontSize)))
  check('小测：公式排得出来，跟旁边的字一样大', sizes.length > 0 && sizes.every((times) => times < 1.1) && !(await $('[data-dt2-quiz-result]')).includes('$f'), sizes.join())
  check('小测做完：这一节上完了，下一节接上', (await state()).lessons[0].done && (await state()).next === (await state()).lessons[1].id, await $('[data-dt2-quiz-result] h2'))
  await click('[data-dt2-action="route"]')
  await waitFor('.dt2-stop[data-state="done"]')
  await shot('14-route-done')
  // 小抄：听过的都收着，存进工作区是真的写了文件，再存一次不覆盖
  await click('[data-dt2-action="notes"]')
  await waitFor('.dt2-slip', '小抄')
  await click('[data-dt2-action="cover-notes"]')
  await sleep(300)
  await shot('14b-notes-covered')
  const hidden = await page.eval(() => document.querySelectorAll('.dt2-cloze[aria-expanded="false"]').length)
  check('小抄：能挡住重点', hidden > 0, `${hidden} 处`)
  check('小抄：停下来的两处也在', (await page.eval(() => document.querySelectorAll('[data-dt2-slip-pause]').length)) === 2)
  await click('[data-dt2-action="cover-notes"]')
  // 新对话默认是「仅可查看」：不替学习者放开，说清楚去哪里改
  await click('[data-dt2-action="save-notes"]')
  await until(async () => ((await $('.dt2-notes-tools [role="status"]')) ?? '').includes('仅可查看'), '说清楚为什么没存', signal, 8000)
  check('小抄：对话是「仅可查看」时不写文件', (await readdir(folder)).length === 0, await $('.dt2-notes-tools [role="status"]'))
  await shot('14c-notes-locked')
  await click('[data-dt2-action="toggle-chat"]')
  const pick = (source) => until(() => page.eval((text) => { const el = [...document.querySelectorAll('button,[role="menuitem"],[role="menuitemradio"],[role="option"]')].find((one) => one.getClientRects().length && new RegExp(text).test(one.getAttribute('aria-label') || one.innerText || '')); el?.click(); return Boolean(el) }, source), source, signal, 8000)
  await pick('^访问模式')
  await pick('^\\s*工作区内修改')
  await sleep(600)
  await click('[data-dt2-action="toggle-chat"]')
  const kept = async () => { await click('[data-dt2-action="save-notes"]'); return until(async () => /[：:]\s*(.+\.md)/.exec((await $('.dt2-notes-tools [role="status"]')) ?? '')?.[1], '存好了', signal, 8000) }
  const one = await kept()
  await page.eval(() => { document.querySelector('.dt2-notes-tools [role="status"]').textContent = '' })
  const two = await until(async () => { const path = await kept(); return path !== one && path }, '再存一份', signal, 8000)
  const text = await readFile(join(folder, one), 'utf8')
  check('小抄：存进工作区的文件夹，再存不覆盖', text.startsWith('# 明天考高数：导数') && text.includes('**停下来的地方**') && text.includes('为什么要先发地址') && /\*\*我自己是这么讲的\*\*\n\n- .?一直往低处走/.test(text) && (await readFile(join(folder, two), 'utf8')) === text, `${one} / ${two}`)
  const plan = (await page.eval(async () => (await fetch('/diagnostic-tutor/study/recall')).json()))
  check('回顾：刚做完的小测当天不问，排在后面几天', plan.cards.length === 0 && plan.coming.length > 0, plan.coming.map(({ date, count }) => `${date} ${count} 题`).join('，'))
  await shot('14d-notes')
  await click('[data-dt2-action="route"]')
  await waitFor('.dt2-stop[data-state="done"]')
  from = (await records()).length
  await page.eval(() => document.querySelector('.dt2-stop[data-state="done"]').click())
  await sleep(300)
  await click('.dt2-lesson[data-state="done"] [data-dt2-open$=":board"]')
  await waitFor('[data-dt2-wb-board]', '回看')
  check('回看：上过的随时能看，不再叫导师', (await records()).length === from && Boolean(await $('.dt2-wb-title')))
  await click('[data-dt2-wb-act="replay"]')
  await sleep(500)
  check('回看：能从头再听一遍', !(await $('[data-dt2-wb-end]')))
  await click('[data-dt2-action="route"]')
  await click('[data-dt2-action="home"]')
  await waitFor('[data-dt2-action="resume"]')
  check('主页：接着上次，写着上完几节', (await $('.dt2-resume')).includes('上完 1/4 节'), (await $('.dt2-resume')).replace(/\n+/g, ' '))
  check('格子图：今天亮了', Number(await page.eval(() => document.querySelector('.dt2-heat [data-today]').dataset.level)) > 0, await $('.dt2-heat-foot'))
  await shot('15-home-course')
  const trail = () => page.eval(() => [...document.querySelectorAll('.dt2-crumb, .dt2-bar-title')].map((el) => el.textContent).join(' › '))
  await click('.dt2-resume-open')
  await waitFor('.dt2-route')
  check('主页点课程名：先到课程页，不直接掉进某一节', !(await $('[data-dt2-wb-root]')) && (await trail()) === '主页 › 明天考高数：导数', await trail())
  await shot('15b-course-page')
  await click('[data-dt2-action="home"]')
  await click('[data-dt2-action="resume"]')
  await waitFor('[data-dt2-wb-act="play"]', '接着上的那一节备好课', 20_000)
  check('主页点「接着上」：直接进该上的那一节，顶栏写着三层', (await trail()).startsWith('主页 › 明天考高数：导数 › 第 2 节'), await trail())
  await shot('15c-lesson')

  // 单独打开对话，再回来
  if (!(await page.eval(() => document.querySelector('[data-dt2-chat-col]')?.getClientRects().length))) await click('[data-dt2-action="toggle-chat"]')
  await click('[data-dt2-action="return-chat"]')
  await waitFor('[data-dt2-action="return-board"]', '宿主对话页上的返回按钮')
  await shot('16-chat-alone')
  await click('[data-dt2-action="return-board"]')
  await waitFor('[data-dt2-wb-act="play"], [data-dt2-wb-board]', '回到刚才那一节')
  check('单独打开对话：左上角能回到白板，还是这门课', await page.eval((id) => document.querySelector('[data-dt2-root="course"]')?.dataset.dt2Session === id, course))
  await media('dark'); await shot('17-course-dark')
  await size(700); await sleep(500)
  check('窄窗口：课程不横向滚动', (await overflow()).length === 0, (await overflow()).join())
  await shot('18-course-narrow')
  await size(1360); await media('light')
  await click('[data-dt2-action="home"]').catch(async () => { await click('[data-dt2-action="route"]'); await click('[data-dt2-action="home"]') })
  await waitFor('textarea[name="topic"]')

  }

  if (!half || half === 'old') {
  // 以前开的「教学」「复习考试」主题还能接着学
  let from = (await records()).length
  await fill('textarea[name="topic"]', 'CPU 怎么从内存里取数')
  await startOldMode(page, 'teach', { background: '会一点 Python' })
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-root="embedded"][data-dt2-shown="teach"]', '进入教学')
  await waitFor('[data-dt2-wb-act="play"]', '第一段课备好', 20_000)
  const first = await shell()
  check('教学：导师只拿到讲课这一套', (await seen(from)) === '讲课工具+讲课规则+讲课状态', await seen(from))
  await shot('20-teach-ready')
  await click('[data-dt2-wb-act="play"]')
  await sleep(1200)
  for (let i = 0; i < 4; i += 1) { await click('[data-dt2-wb-act="skip"]'); await sleep(250) }
  await click('[data-dt2-wb-act="pause"]')
  const heard = await $('.dt2-wb-count')
  await shot('21-teach-paused')

  await click('[data-dt2-mode="review"]')
  await waitFor('[data-dt2-form="intake"]', '复习考试的开始表单')
  if (await $('[data-dt2-form="intake"] [aria-expanded="false"]')) await click('[data-dt2-form="intake"] [aria-expanded="false"]')
  check('换到复习考试：主题和背景已经填好', (await page.eval(() => [...document.querySelectorAll('[data-dt2-form="intake"] input')].slice(0, 2).map((el) => el.value).join('/'))) === 'CPU 怎么从内存里取数/会一点 Python')
  await shot('22-review-form')
  from = (await records()).length
  await click('[data-dt2-action="start"]')
  await waitFor('[data-dt2-board="embedded"] [data-dt2-pending]', '第一道题', 30_000)
  await sleep(600)
  check('复习考试：导师只拿到诊断这一套', (await seen(from)) === '诊断工具+诊断规则+诊断状态', await seen(from))
  check('还是同一个对话', (await shell()).id === first.id)
  await shot('23-review-question')
  await talk('不知道')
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
  await talk('谢谢')
  await sleep(1800)
  const answered = await page.eval(async (id) => (await (await fetch(`/diagnostic-tutor/api/goal?sessionId=${id}`)).json()).view.probes.filter((p) => p.answer).length, first.id)
  check('教学里在对话说话，不会被当成答题', answered === 1, `答了 ${answered} 题`)
  await shot('24-teach-answer')

  await click('[data-dt2-action="home"]')
  await waitFor('[data-dt2-action="resume"]')
  check('主页：能接着上次学', (await $('.dt2-resume-name')) === 'CPU 怎么从内存里取数', await $('.dt2-resume-at'))
  await fill('textarea[name="topic"]', 'HTTP 缓存')
  await startOldMode(page, 'review')
  await shot('25-home-resume')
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
  await shot('26-board-answered')
  await sleep(1500)
  await click('[data-dt2-action="home"]')
  await waitFor('.dt2-shelf')
  await until(async () => (await $('.dt2-resume-name')) === 'HTTP 缓存', '主页更新', signal, 5000)
  check('主页：旧主题在「以前学过的」里', (await $('.dt2-shelf')).includes('CPU 怎么从内存里取数'))
  await shot('27-home-list')
  await media('dark'); await shot('28-home-dark')
  await size(700); await shot('29-home-narrow')
  check('主页不横向滚动', (await overflow()).length === 0, (await overflow()).join())
  await size(1360)
  await click(`.dt2-shelf [data-dt2-topic="${first.id}"]`)
  await until(async () => (await shell()).id === first.id, '打开旧主题', signal, 10_000)
  await waitFor('[data-dt2-wb-board]')
  check('点旧主题：回到它的对话和模式', (await shell()).shown === 'teach')
  await shot('30-teach-dark')
  await size(700); await sleep(500)
  check('窄窗口：一次只看一边，不横向滚动', Boolean(await $('[data-dt2-action="show-chat"]')) && (await overflow()).length === 0, (await overflow()).join())
  await shot('31-teach-narrow')
  await size(1360); await media('light'); await sleep(500)

  const chatShown = () => page.eval(() => Boolean(document.querySelector('[data-dt2-chat-col]').getClientRects().length))
  const folded = await chatShown()
  await click('[data-dt2-action="toggle-chat"]')
  await sleep(300)
  check('对话收得起来，也打得开', (await chatShown()) !== folded)
  await shot('32-teach-chat-open')
  if (!(await chatShown())) await click('[data-dt2-action="toggle-chat"]')

  // 第三个主题：讲完以后点「考考我」，不用再填一遍就开始出题
  await click('[data-dt2-action="home"]')
  await waitFor('textarea[name="topic"]')
  await fill('textarea[name="topic"]', '光合作用')
  await startOldMode(page, 'teach')
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-shown="teach"] [data-dt2-wb-act="play"]', '第三个主题备好课', 30_000)
  const third = await shell()
  await click('[data-dt2-wb-act="play"]')
  for (let i = 0; i < 60 && !(await $('[data-dt2-wb-end]')); i += 1) {
    await sleep(300)
    for (const act of ['just-listen', 'skip-ask', 'next-part', 'skip']) if (await $(`[data-dt2-wb-act="${act}"]:not(:disabled)`)) { await click(`[data-dt2-wb-act="${act}"]`); break }
  }
  await sleep(800)
  await shot('33-teach-end')
  await click('[data-dt2-wb-act="review"]')
  await waitFor('[data-dt2-board="embedded"] [data-dt2-pending]', '考考我：直接出题', 30_000)
  const goal = await page.eval(async (id) => (await (await fetch(`/diagnostic-tutor/api/goal?sessionId=${id}`)).json()).view.goal, third.id)
  check('考考我：一点就出题，不用再填主题', (await shell()).id === third.id && goal.text === '光合作用', goal.text)
  await shot('34-review-after-lesson')

  if (!(await $('[data-dt2-action="return-chat"]'))) await click('[data-dt2-action="toggle-chat"]')
  await click('[data-dt2-action="return-chat"]')
  await sleep(500)
  await page.eval(() => [...document.querySelectorAll('button,[role="button"]')].find((el) => el.getClientRects().length && /^(New session|New chat|新建对话|新对话|新会话|新建会话)/.test((el.getAttribute('aria-label') || el.innerText || '').trim()))?.click())
  await until(() => page.eval(() => Boolean(document.querySelector('[data-content-phase="hero"] [contenteditable="true"]'))), '普通新对话', signal, 10_000)
  from = (await records()).length
  await page.eval(() => document.querySelector('[data-content-phase="hero"] [contenteditable="true"]').focus())
  await page.send('Input.insertText', { text: '你好' })
  await pressEnter(page)
  await until(async () => (await records()).length > from, '普通对话的请求', signal, 10_000)
  check('普通对话：哪一套都没有，也没有返回按钮', (await seen(from)) === '普通' && !(await $('[data-dt2-action="return-board"]')), await seen(from))
  await sidebar()
  await waitFor('[data-dt2-root="home"]')
  check('在普通对话里打开学习：先到主页', true)
  }
  if (!half || half === 'dsh') {
  // 从 DSH 自己的界面过来学：先在普通对话里问一句
  const plain = () => until(() => page.eval(() => {
    if (document.querySelector('[data-content-phase="hero"] [contenteditable="true"]')?.getClientRects().length) return true
    const fresh = [...document.querySelectorAll('button,[role="button"]')].find((el) => el.getClientRects().length && /^(New session|New chat|新建对话|新对话|新会话|新建会话)/.test((el.getAttribute('aria-label') || el.innerText || '').trim()))
    fresh?.click()
    return false
  }), '普通新对话', signal, 15_000)
  await mkdir(folder, { recursive: true })
  await writeFile(join(folder, '第三章 导数.md'), '# 导数\n\n割线越靠越近，就成了切线。\n')
  await plain()
  await page.eval(() => document.querySelector('[data-content-phase="hero"] [contenteditable="true"]').focus())
  await page.send('Input.insertText', { text: '为什么天空是蓝的？' })
  await pressEnter(page)
  await waitFor('[data-dt2-action="learn-reply"]', '回答下面的「拿去学」', 20_000)
  await sleep(500)
  await shot('40-learn-reply')
  const place = await page.eval(() => {
    const el = document.querySelector('[data-dt2-action="learn-reply"]')
    const near = [...el.closest('[class]').parentElement.closest('[class]').querySelectorAll('button')].filter((one) => one !== el && one.getClientRects().length)
    return { mine: el.getBoundingClientRect().height, top: el.getBoundingClientRect().top, others: near.map((one) => [one.getBoundingClientRect().height, one.getBoundingClientRect().top]) }
  })
  check('拿去学：跟旁边的图标一样高、在一条线上', place.others.length > 0 && place.others.every(([height, top]) => Math.abs(height - place.mine) <= 2 && Math.abs(top - place.top) <= 2), JSON.stringify(place))
  let from = (await records()).length
  await click('[data-dt2-action="learn-reply"]')
  await waitFor('[data-dt2-material="chat"]', '主页上带着这段回答')
  check('拿去学：题目是刚才问的那句，还没开始', (await $('textarea[name="topic"]')) === '为什么天空是蓝的？' && (await records()).length === from, await $('[data-dt2-material]'))
  await shot('41-learn-home')
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '摸底第一题')
  const course = await page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)
  const told = async (id) => (await page.eval(async (one) => (await fetch(`/diagnostic-tutor/course/state?sessionId=${one}`)).json(), id)).view.course.source
  check('拿去学：开的是新的课，记着材料是一段回答', (await told(course))?.kind === 'chat', JSON.stringify(await told(course)))
  await until(async () => (await records()).length > from, '导师收到第一句话', signal, 15_000)
  check('拿去学：导师用的是课程这一套', !(await seen(from)).includes('诊断'), await seen(from))
  await click('[data-dt2-action="toggle-chat"]')
  await sleep(600)
  await page.eval(() => [...document.querySelectorAll('[data-dt2-chat-col] button')].find((el) => el.innerText.includes('收到执行请求'))?.click())
  await sleep(500)
  check('拿去学：那段回答原样引用在对话里', ((await $('[data-dt2-chat-col]')) ?? '').includes('Ordinary session mock reply'))
  check('学习对话里，回答下面不再放「拿去学」', !(await $('[data-dt2-chat-col] [data-dt2-action="learn-reply"]')))
  check('左栏里，这个对话用题目当名字', await page.eval(() => [...document.querySelectorAll('nav *, aside *, [class*="sidebar" i] *')].some((el) => !el.children.length && el.textContent.trim() === '为什么天空是蓝的？' && el.getClientRects().length && el.getBoundingClientRect().x < 280)))
  await shot('42-learn-course')

  // 右侧栏里打开一个文件
  await click('[data-dt2-action="home"]')
  await plain()
  const press = (pattern) => page.eval((source) => { const el = [...document.querySelectorAll('button,[role="button"],[role="treeitem"],[role="menuitem"],[role="tab"],a')].find((one) => one.getClientRects().length && new RegExp(source, 'i').test((one.getAttribute('aria-label') || one.innerText || '').trim())); el?.click(); return Boolean(el) }, pattern)
  if (!(await press('^(Expand|Open|Show|展开|打开).*(sidebar|侧边栏|右侧|面板|panel)'))) console.log('· 没找到右侧栏的展开按钮')
  await sleep(900)
  await shot('43-right-sidebar')
  await until(async () => { if (await $('[data-dt2-action="learn-file"]')) return true; await press('^第三章 导数') || await press('^(Files|文件|Workspace files|工作区文件)'); await sleep(500); return false }, '文件预览上的「学这份」', signal, 20_000)
  await shot('44-learn-file')
  await click('[data-dt2-action="learn-file"]')
  await waitFor('[data-dt2-material="file"]', '主页上带着这个文件')
  check('学这份：题目是文件名', (await $('textarea[name="topic"]')) === '第三章 导数', await $('[data-dt2-material]'))
  from = (await records()).length
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '摸底第一题')
  const next = await page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)
  check('学这份：课里记着是哪个文件', (await told(next))?.path?.endsWith('/default-workspace/第三章 导数.md') === true, (await told(next))?.path?.split('/').slice(-2).join('/'))
  await shot('45-learn-file-course')
  }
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
