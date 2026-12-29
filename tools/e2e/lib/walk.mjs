/** 走查共用的一套：连上隔离的宿主、开一个真的浏览器、点一点、画一画、截图、核对假模型收到了什么。 */
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

import { openBrowser, until } from './cdp.mjs'
import { sendChat } from './m1-board.mjs'

export const root = process.env.DTUTOR_E2E_ROOT
if (!root) throw new Error('先设 DTUTOR_E2E_ROOT')
export const mock = `http://127.0.0.1:${process.env.DTUTOR_MOCK_PORT || 18749}`
export const shots = join(root, 'shots')
/** 宿主给新对话用的默认工作区。 */
export const folder = join(root, 'documents/deepseek-harness/default-workspace')
await mkdir(shots, { recursive: true })
const url = /http:\/\/127\.0\.0\.1:\d+\/\?token=\S+/.exec(await readFile(join(root, 'host.log'), 'utf8'))?.[0]
if (!url) throw new Error('宿主还没起好')

const abort = new AbortController()
const timer = setTimeout(() => abort.abort(new Error('走查超过 270 秒')), 270_000)
export const { signal } = abort
export const page = await openBrowser(root, url, signal)
export const failures = []
export const check = (name, ok, detail = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${detail ? `  ${detail}` : ''}`); if (!ok) failures.push(name) }

export const $ = (selector) => page.eval((sel) => { const el = document.querySelector(sel); return el && el.getClientRects().length ? (el.innerText || el.value || ' ') : null }, selector)
export const waitFor = (selector, label = selector, limit = 15_000) => until(() => $(selector), label, signal, limit)
export const click = async (selector) => { await waitFor(selector); await page.eval((sel) => document.querySelector(sel).click(), selector) }
export const fill = (selector, text) => page.eval((sel, value) => {
  const input = document.querySelector(sel)
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value').set.call(input, value)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}, selector, text)
export const shell = () => page.eval(() => { const el = document.querySelector('[data-dt2-root]'); return { root: el?.dataset.dt2Root, shown: el?.dataset.dt2Shown, id: el?.dataset.dt2Session, start: document.querySelector('[data-dt2-action="start-topic"]')?.disabled, alert: [...document.querySelectorAll('[data-dt2-root] [role="alert"]')].map((one) => one.textContent).join('；') || undefined, dialog: document.querySelector('[role="dialog"]')?.innerText.slice(0, 40), told: window.told, drags: window.drags?.slice(0, 6) } })
export const shot = async (name) => { await sleep(350); await page.shot(join(shots, `${name}.png`)) }
export const records = async () => (await (await fetch(`${mock}/__mock/records`)).json()).records
/** 从第 from 条起，学习导师每次请求拿到的东西，合并成一句。 */
export const seen = async (from) => [...new Set((await records()).slice(from).map((r) => [
  r.toolNames.includes('course_plan') && '课程工具', r.hasCourseProtocol && '课程规则', r.hasCourseState && '课程状态',
  r.toolNames.includes('whiteboard_teach') && '讲课工具', r.toolNames.some((n) => n.startsWith('tutor_')) && '诊断工具',
  r.hasLectureProtocol && '讲课规则', r.hasProtocol && '诊断规则', r.hasLectureState && '讲课状态', r.hasTutorState && '诊断状态',
].filter(Boolean).join('+') || '普通'))].join(' | ')
export const sidebar = () => page.eval(() => [...document.querySelectorAll('button,[role="button"]')].find((el) => el.getClientRects().length
  && [el.getAttribute('aria-label'), el.title, el.textContent].some((v) => /^(Learn|学习)$/.test((v || '').trim())))?.click())
export const media = (scheme) => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] })
export const size = (width, height = 860) => page.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
/** 哪些地方横着装不下。白板本来就比窗口宽（两边留着写备注），看的是中间放板书的那张纸。 */
export const overflow = () => page.eval(() => [...document.querySelectorAll('.dt2-home, .dt2-bar, .dt2-cols, .dt2-board-col, .dt2-wb-sheet, .dt2-course')].filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.className))

export const mouse = (type, x, y) => page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 })
/** 在白板上用鼠标围着一样东西画一圈，画得有点歪。返回程序说圈住了什么，和描好的圈离那样东西有多远。 */
export const circleIt = async (selector) => {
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
export const talk = async (text) => {
  if (!(await page.eval(() => document.querySelector('[data-dt2-chat-col]')?.getClientRects().length))) await click('[data-dt2-action="toggle-chat"]')
  await sendChat(page, text, signal)
}

let told = false
/** 等宿主打开，走到主页。 */
export async function toHome() {
  await size(1360)
  await until(() => page.eval(() => Boolean(document.querySelector('[data-conversation-content]'))), '宿主对话页', signal, 40_000)
  // 宿主的「预览版说明」弹窗出现得早晚不定，出现了就关掉
  await page.eval(() => setInterval(() => { const go = [...document.querySelectorAll('[role="dialog"] button')].find((el) => /^(Continue|继续)$/.test(el.textContent.trim())); if (go) { go.click(); window.told = true } }, 150))
  await page.eval(() => { window.errs = []; addEventListener('error', (e) => errs.push(e.message)); addEventListener('unhandledrejection', (e) => errs.push(String(e.reason))) })
  // 全新的 DSH 停在对话页时才建「默认工作区」。没建好就走开，后面点「开始」会说还没有工作区
  if (!told) await until(() => page.eval(() => /默认工作区|Default workspace/i.test(document.body.innerText)), '宿主建好默认工作区', signal, 30_000)
  await until(async () => {
    if (await $('[data-dt2-root="home"]')) return true
    await sidebar()
    return false
  }, '打开主页', signal, 20_000)
  await waitFor('[data-dt2-form="new-topic"]')
  // 机器忙的时候弹窗来得晚，会挡住拖进来的文件：头一次进主页等它来过再动手
  for (let i = 0; i < 40 && !told && !(await page.eval(() => window.told === true)); i += 1) await sleep(200)
  told = true
  await sleep(900)
  // 点了「继续」它还要一会儿才收走，机器忙时更久
  await until(() => page.eval(() => !document.querySelector('[role="dialog"]')), '宿主的弹窗收走了', signal, 20_000)
  await page.eval(() => { window.drags = []; for (const type of ['dragenter', 'dragover', 'drop']) window.addEventListener(type, (e) => window.drags.push(`${type}:${[...e.dataTransfer.types].join('+')}:${e.target.closest?.('[data-dt2-root]')?.dataset.dt2Root ?? e.target.tagName + '.' + String(e.target.className).slice(0, 60)}`), true) })
}
/** 白板上的书页和真题，摆出来的宽度和留给它的一样，右边没有露不全。 */
export const whole = () => page.eval(() => { const all = [...document.querySelectorAll('.dt2-wb-page-view')]; return all.length > 0 && all.every((el) => Math.abs(parseFloat(el.style.width) - el.offsetWidth) < 1.5) })
/** 收尾：报一句结果，关掉浏览器。`error`：半路断了。 */
export async function finish(error) {
  if (error) {
    failures.push(error.message)
    console.log('✗ 中断：', error.message, JSON.stringify(await shell().catch(() => null)))
    await page.shot(join(shots, 'failed.png')).catch(() => {})
  }
  clearTimeout(timer)
  await page.close()
  console.log(failures.length === 0 ? '全部通过' : `没通过 ${failures.length} 项`)
  process.exit(failures.length === 0 ? 0 : 1)
}
/** 宿主左栏里列着的对话。工作区收着的先展开，不然什么都看不见。 */
export const listed = async () => {
  await waitFor('[data-row-key^="workspace:"]')
  await page.eval(() => document.querySelectorAll('[data-row-key^="workspace:"][aria-expanded="false"]').forEach((el) => el.click()))
  await sleep(700)
  return page.eval(() => ({ open: [...document.querySelectorAll('[data-row-key^="workspace:"]')].every((el) => el.getAttribute('aria-expanded') === 'true'), rows: [...document.querySelectorAll('[role="tree"] [role="treeitem"]:not([data-row-key^="workspace:"])')].map((el) => el.textContent.trim()) }))
}
