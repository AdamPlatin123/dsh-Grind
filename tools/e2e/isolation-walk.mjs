/**
 * 课和普通对话分开的走查：真实宿主、真实浏览器、假模型。先用 `run-m1.sh --mock` 起好宿主，再运行
 *   DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/isolation-walk.mjs
 * 看五件事：课不出现在 DSH 的左栏里；开课不占用正开着的空白对话；它的名字、草稿都不变；从头到尾宿主的当前对话不动；两边说话不串。
 */
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { pressEnter } from './lib/m1-board.mjs'
import { $, check, click, fill, finish, listed, page, records, seen, shot, signal, toHome, waitFor } from './lib/walk.mjs'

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

const busy = async () => (await ask(`course/state?sessionId=${await page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)}`)).tutorRunning
const say = async (box, text) => {
  await until(() => page.eval((sel) => { const el = document.querySelector(sel); el?.focus(); return Boolean(el) && document.activeElement === el }, box), '输入框', signal, 10_000)
  await page.send('Input.insertText', { text })
  await sleep(300)
  await pressEnter(page)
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
  check('上课时宿主的当前对话没动', (await current()) === plain)
  if (!(await page.eval(() => document.querySelector('[data-dt2-chat-col]')?.getClientRects().length))) await click('[data-dt2-action="toggle-chat"]')
  await until(async () => !(await busy()), '导师先忙完', signal, 15_000)
  let from = (await records()).length
  await say('[data-dt2-chat-col] [contenteditable="true"]', '叶子为什么是绿的')
  await until(async () => (await records()).length > from, '导师收到了', signal, 10_000)
  check('在学习窗口里说话：导师收到，带着课程的规则和工具', (await seen(from)).startsWith('课程工具+课程规则'), await seen(from))
  await sleep(1500)
  check('说完话宿主的当前对话还是没动', (await current()) === plain)
  await shot('i1b-window')
  const chat = await page.eval(() => {
    const col = document.querySelector('[data-dt2-chat-col]')
    const shown = (sel) => [...col.querySelectorAll(sel)].filter((el) => el.getClientRects().length > 0).length
    return { text: col.innerText, extra: ['[data-turn-trigger]', '[data-turn-process]', '[data-slot="conversation.chat.assistant-actions"] button', '[data-slot="conversation.chat.assistant-actions"] ~ button', '[data-composer-stat]'].filter(shown), access: shown('[data-slot="conversation.input.permission"] button'), copy: shown('[data-turn-tail] [data-clock] > button'), model: shown('[data-slot="conversation.input.model"] button') }
  })
  check('学习窗口里只有自己和导师的话，没有 DSH 的用量、点赞、分支', chat.extra.length === 0 && !/tok|用量|收到执行请求/.test(chat.text), chat.extra.join())
  check('还能复制回答、换模型、改访问模式', chat.copy > 0 && chat.access > 0 && chat.model > 0)
  await click('[data-dt2-action="home"]')
  await waitFor('textarea[name="topic"]')
  check('回主页：宿主还是原来的对话', (await current()) === plain && Boolean(await $('textarea[name="topic"]')), await current())
  await shot('i2-home')
  const second = await start('导数到底在说什么')
  check('第二门课又是另一个对话', second !== first && second !== plain, second)
  await click('[data-dt2-action="home"]')
  check('从第二门课回来，也还是原来的对话', (await current()) === plain)
  // 主页的课要过一会儿才列出来，等到了再点
  await until(() => page.eval((name) => { const card = [...document.querySelectorAll('[data-dt2-topic]')].find((el) => el.textContent.includes(name)); card?.click(); return Boolean(card) }, '光合作用'), '主页列出第一门课', signal, 8000).catch(() => {})
  const shown = () => page.eval(() => document.querySelector('[data-dt2-root="course"]')?.dataset.dt2Session)
  await until(async () => (await shown()) === first, '从主页点回第一门课', signal, 8000).catch(() => {})
  await sleep(800)
  check('点回第一门课：以前说的话还在', (await shown()) === first && (await page.eval(() => document.body.innerText)).includes('叶子为什么是绿的'))
  await click('[data-dt2-action="home"]')
  const { open, rows } = await listed()
  check('左栏展开着，列着普通对话，没有这两门课', open && rows.length === 1 && !/光合作用|导数到底/.test(rows.join()), rows.join('|'))
  // 刷新页面，宿主会恢复它记着的对话
  await page.send('Page.reload'); await sleep(4000)
  const text = await until(() => page.eval((sel) => { const el = document.querySelector(sel); return el ? (el.value ?? el.textContent) : null }, box), '宿主的输入框', signal, 20_000).catch(() => null)
  check('普通对话里写了一半的话还在', text === DRAFT, String(text))
  check('普通对话还是空白的，没有课', (await topicOf(plain)) === null && (await current()) === plain)
  await shot('i3-plain-again')
  from = (await records()).length
  await page.eval((sel) => document.querySelector(sel).focus(), box)
  await pressEnter(page)
  await until(async () => (await records()).length > from, '普通对话的请求', signal, 10_000)
  check('在普通对话里说话：一点课的东西都没有', (await seen(from)) === '普通' && (await topicOf(plain)) === null, await seen(from))
} catch (error) { broken = error }
await finish(broken)
