/**
 * 照网上的一门课学：指南里的课、花钱前的提醒、搜、贴网址、读不出来再问一次、照着排课。
 * 宿主要带着 DTUTOR_E2E_PRELOAD=tools/e2e/lib/fake-web.mjs 起，DeepSeek 和课程网站都是假的。
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

import { $, check, click, fill, finish, media, overflow, page, records, root, shot, size, toHome, waitFor } from './lib/walk.mjs'

const calls = async () => (await readFile(join(root, 'deepseek-calls.jsonl'), 'utf8').catch(() => '')).trim().split('\n').filter(Boolean).map((line) => JSON.parse(line))
const home = async () => { await click('[data-dt2-action="home"]'); await waitFor('[data-dt2-form="new-topic"]') }
const show = (selector) => page.eval((sel) => document.querySelector(sel)?.scrollIntoView({ block: 'center' }), selector)
const drop = async () => { while (await $('[data-dt2-action="drop-paper"]')) { await click('[data-dt2-action="drop-paper"]'); await sleep(80) } }
const basics = async () => {
  await waitFor('[data-dt2-batch="basics"]')
  for (let i = 0; i < 5; i++) { await click('[data-dt2-batch="basics"] [data-dt2-action="you-decide"]:not(:disabled)'); await sleep(300) }
  await click('[data-dt2-batch="tutor"] [data-dt2-action="you-decide"]')
  await sleep(350)
  await click('[data-dt2-batch="tutor"] [data-dt2-action="you-decide"]:not(:disabled)')
}
let broken
try {
  await toHome()
  await fill('textarea[name="topic"]', '操作系统')
  await page.eval(() => document.querySelector('input[name="kind"][value="long"]').click())
  await click('[data-dt2-action="web-open"]')
  await waitFor('.dt2-web-item', '指南里的课')
  check('先替他填上课题，指南里列得出课', (await $('.dt2-web-panel section'))?.includes('Operating System Engineering'))
  check('价钱、从哪扣、发什么都写着', /0\.005 元.*DeepSeek 余额.*操作系统 课程 大纲 讲义/s.test(await $('[data-dt2-cost]') ?? ''), await $('[data-dt2-cost]') ?? '没有')
  check('还没点，一次都没搜', (await calls()).length === 0)
  await show('.dt2-web-panel'); await shot('web-home')
  await size(390); await sleep(400); await show('.dt2-web-paid'); await shot('web-narrow')
  check('390 px 不横溢', !(await overflow()).length, JSON.stringify(await overflow()))
  await media('dark'); await shot('web-narrow-dark'); await size(1360); await sleep(400); await show('.dt2-web-panel'); await shot('web-dark'); await media('light')

  await click('[data-dt2-action="web-search"]')
  await waitFor('.dt2-web-panel section[aria-live] .dt2-web-item', '搜到的')
  const [first] = await calls()
  check('点了才搜一次，带着登录，只发那一句', (await calls()).length === 1 && first.signed && first.body.query === '操作系统 课程 大纲 讲义' && !('ori_question' in first.body), JSON.stringify(first?.body))
  await show('.dt2-web-panel section[aria-live]'); await shot('web-found')
  await page.eval(() => document.querySelector('.dt2-web-panel section[aria-live] [data-dt2-action="take-web"]').click())
  await waitFor('[data-dt2-paper="ready"]', '读课程网站', 30000)
  check('读了首页、日程和实验，没有另外收钱', (await $('[data-dt2-source]'))?.includes('读了 3 个网页') && (await calls()).length === 1, await $('[data-dt2-source]') ?? '')
  await show('.dt2-paper'); await shot('web-ready')
  await drop()

  await click('[data-dt2-action="web-open"]')
  await fill('[data-dt2-input="web"]', '操作系统')
  await click('[data-dt2-action="web-search"]:not(:disabled)').catch(() => undefined)
  await waitFor('.dt2-web-panel section[aria-live] .dt2-web-item:nth-child(2)', '第二条')
  await page.eval(() => document.querySelector('.dt2-web-panel section[aria-live] .dt2-web-item:nth-child(2) [data-dt2-action="take-web"]').click())
  await waitFor('[data-dt2-source="deepseek"]', '用带回来的正文')
  check('要登录的网站，用搜索带回来的正文；再搜同一句不再收', (await calls()).length === 1)
  await drop()

  await click('[data-dt2-action="web-open"]')
  await fill('[data-dt2-input="web"]', 'thin.example.edu')
  await waitFor('[data-dt2-action="web-read"]')
  await shot('web-link')
  await click('[data-dt2-action="web-read"]')
  await waitFor('[data-dt2-action="web-paid"]', '读不出来')
  check('读不出来先说原因、再问要不要花钱', (await $('.dt2-paper-head'))?.includes('几乎没有字') && (await $('[data-dt2-action="web-paid"]'))?.includes('0.005 元') && (await calls()).length === 1)
  await show('.dt2-paper'); await shot('web-thin')
  await click('[data-dt2-action="web-paid"]')
  await waitFor('[data-dt2-source="deepseek"]', '花钱读到了')
  check('点了才请 DeepSeek 读', (await calls()).length === 2 && (await calls())[1].path === '/v1/tools/fetch')
  await drop()

  await click('[data-dt2-action="start-topic"]')
  await basics()
  await waitFor('[data-dt2-book-choice="3"]:not(:disabled)', '要不要照着书学', 30000)
  await sleep(600); await shot('web-choice')
  await click('[data-dt2-book-choice="3"]')
  await waitFor('.dt2-web-item', '一上来就摊开')
  await sleep(500); await shot('web-desk')
  await click('[data-dt2-action="take-web"]')
  await waitFor('[data-dt2-paper="ready"]', '读指南里的课', 30000)
  check('名字是指南里的课名', (await $('.dt2-paper-head'))?.includes('6.S081'), await $('.dt2-paper-head') ?? '')
  await show('.dt2-paper'); await shot('web-desk-ready')
  await click('[data-dt2-action="use-books"]:not(:disabled)')
  await waitFor('[data-dt2-action="confirm-plan"]', '照网课排课', 30000)
  check('路线上写着照哪门课的第几段', /照着.*6\.S081.*第 .* 段/s.test(await $('.dt2-lesson-book') ?? ''), await $('.dt2-lesson-book') ?? '没有')
  const tools = (await records()).map(({ action }) => action.name).filter(Boolean).join(',')
  check('先读网页再排', tools.includes('book_read,course_plan'), tools)
  await show('.dt2-lesson-book'); await shot('web-route')
  await home()
  check('全程只收过两次钱', (await calls()).length === 2)
} catch (error) { broken = error } finally { await finish(broken) }
