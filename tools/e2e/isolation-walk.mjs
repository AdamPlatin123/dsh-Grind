/**
 * 课和普通对话分开的走查：真实宿主、真实浏览器、假模型。先用 `run-m1.sh --mock` 起好宿主，再运行
 *   DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/isolation-walk.mjs
 * 看五件事：课不出现在 DSH 的左栏里；开课不占用正开着的空白对话；它的名字、草稿都不变；回主页就换回它；两门课各用各的对话。
 */
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { $, check, click, fill, finish, listed, page, shot, signal, toHome, waitFor } from './lib/walk.mjs'

const DRAFT = '这是我自己写了一半的话'
const ask = (path) => page.eval(async (to) => (await fetch(`/diagnostic-tutor/${to}`)).json(), path)
/** 宿主记着的当前对话。 */
const current = () => page.eval(() => /"sessionId":"([^"]+)"/.exec(localStorage.getItem('dsh.sessions.current') ?? '')?.[1])
const topicOf = async (id) => (await ask(`study/topic?sessionId=${id}`)).topic
const start = async (topic) => {
  await waitFor('textarea[name="topic"]')
  await fill('textarea[name="topic"]', topic)
  await sleep(200)
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', `「${topic}」开始了`, 30_000)
  return page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)
}

let broken
try {
  const box = '[data-conversation-content] [contenteditable="true"]'
  // 先在 DSH 自己的空白对话里写半句话
  await until(() => page.eval(() => { const go = [...document.querySelectorAll('[role="dialog"] button')].find((el) => /^(Continue|继续)$/.test(el.textContent.trim())); go?.click(); return Boolean(go) }), '预览版说明', signal, 8000).catch(() => {})
  await sleep(600)
  await until(() => page.eval((sel) => { const el = [...document.querySelectorAll(sel)].find((one) => one.getClientRects().length); el?.focus(); return Boolean(el) && document.activeElement === el }, box), '宿主的输入框', signal, 15_000)
  await page.send('Input.insertText', { text: DRAFT })
  await sleep(800)
  const plain = await current()
  check('先有一个正开着的空白对话', Boolean(plain) && (await topicOf(plain)) === null, plain)
  await shot('i1-draft')
  await toHome()
  const first = await start('光合作用')
  check('开课用的是新对话，不是正开着的那个', first !== plain && (await topicOf(plain)) === null, `${plain} → ${first}`)
  check('上课时宿主停在课的对话上，右边的对话才对得上', (await current()) === first)
  await click('[data-dt2-action="home"]')
  await until(async () => (await current()) === plain, '换回原来的对话', signal, 5000).catch(() => {})
  check('回主页：宿主换回原来的对话，屏幕上还是主页', (await current()) === plain && Boolean(await $('textarea[name="topic"]')), await current())
  await shot('i2-home')
  const second = await start('导数到底在说什么')
  check('第二门课又是另一个对话', second !== first && second !== plain, second)
  await click('[data-dt2-action="home"]')
  await until(async () => (await current()) === plain, '又换回来', signal, 5000).catch(() => {})
  check('从第二门课回来，也还是原来的对话', (await current()) === plain)
  await page.eval((name) => [...document.querySelectorAll('[data-dt2-topic]')].find((el) => el.textContent.includes(name))?.click(), '光合作用')
  await until(async () => (await current()) === first, '从主页点回第一门课', signal, 8000).catch(() => {})
  check('从主页还能点回第一门课', (await current()) === first, await current())
  await click('[data-dt2-action="home"]')
  await until(async () => (await current()) === plain, '换回来', signal, 5000)
  const { open, rows } = await listed()
  check('左栏展开着，列着普通对话，没有这两门课', open && rows.length === 1 && !/光合作用|导数到底/.test(rows.join()), rows.join('|'))
  // 刷新页面，宿主会恢复它记着的对话
  await page.send('Page.reload'); await sleep(4000)
  const text = await until(() => page.eval((sel) => { const el = document.querySelector(sel); return el ? (el.value ?? el.textContent) : null }, box), '宿主的输入框', signal, 20_000).catch(() => null)
  check('普通对话里写了一半的话还在', text === DRAFT, String(text))
  check('普通对话还是空白的，没有课', (await topicOf(plain)) === null && (await current()) === plain)
  await shot('i3-plain-again')
} catch (error) { broken = error }
await finish(broken)
