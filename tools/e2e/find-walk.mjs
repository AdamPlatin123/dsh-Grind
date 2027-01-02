/**
 * 备考时找考纲和往年卷：看清价钱、点了才搜、勾几份放进来、往年卷剪出题、照着考纲和卷子开课。
 * 宿主要带着 DTUTOR_E2E_PRELOAD=tools/e2e/lib/fake-web.mjs 起，DeepSeek、模型和学校网站都是假的，卷子是现做的。
 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { printExams } from './lib/heat-exam.mjs'
import { $, check, click, fill, finish, media, overflow, page, records, root, shot, signal, size, toHome, waitFor } from './lib/walk.mjs'

const calls = async () => (await readFile(join(root, 'deepseek-calls.jsonl'), 'utf8').catch(() => '')).trim().split('\n').filter(Boolean).map((line) => JSON.parse(line))
const show = (selector, block = 'center') => page.eval((sel, at) => document.querySelector(sel)?.scrollIntoView({ block: at }), selector, block)
const kind = (name) => page.eval((value) => document.querySelector(`input[name="kind"][value="${value}"]`).click(), name)
const PANEL = '[data-dt2-find-panel]'
let broken
try {
  await printExams(join(root, 'papers'))
  await toHome()
  const before = (await calls()).length
  check('别的学法里没有这个按钮', await page.eval(() => document.querySelector('[data-dt2-action="find-open"]')) === null)
  await show('[data-dt2-form="new-topic"]'); await shot('find-home-short')
  await kind('review')
  await waitFor('[data-dt2-action="find-open"]')
  await sleep(300); await shot('find-home-review')
  await click('[data-dt2-action="find-open"]')
  await waitFor(PANEL); await sleep(600)
  check('没写是什么考试，没有搜的按钮', await $('[data-dt2-action="find-search"]') === null)
  await shot('find-empty')
  await fill('[data-dt2-input="find"]', '某大学 热学')
  await waitFor('[data-dt2-action="find-search"]')
  check('价钱、从哪扣、搜哪两句都写着，一次都没搜', /0\.01 元.*DeepSeek 余额.*热学 考试大纲.*热学 期末考试 往年试卷/s.test(await $('[data-dt2-cost]') ?? '') && (await calls()).length === before, await $('[data-dt2-cost]') ?? '')
  await show(PANEL); await shot('find-asked')

  // 搜到一半把面板收起来，回来照样看得到，也不再搜一次
  await click('[data-dt2-action="find-search"]')
  await sleep(200); await click('[data-dt2-action="find-open"]'); await sleep(2500); await click('[data-dt2-action="find-open"]')
  await waitFor('[data-dt2-found="exam"] .dt2-web-item', '搜到的', 30_000)
  // 十分钟内在同一个 DSH 上再走一遍，用的是上次搜到的，一次都不搜
  const spent = (await calls()).length - before
  check('搜了两次，只发那两句', spent === 2 || (spent === 0 && before > 0), JSON.stringify((await calls()).slice(before).map(({ body }) => body.query)))
  const all = await $(PANEL)
  check('要付费的文库、不相干的都没列；网页上的卷子只给链接', !/wenku|经验/.test(all) && /剪不成题/.test(all) && (await page.eval(() => document.querySelectorAll('[data-dt2-find]').length)) === 3)
  await show(PANEL, 'start'); await shot('find-found')
  await size(390); await sleep(500); await show('[data-dt2-found="exam"]'); await shot('find-narrow')
  check('390 px 不横溢', !(await overflow()).length, JSON.stringify(await overflow()))
  await media('dark'); await shot('find-narrow-dark'); await size(1360); await sleep(400); await show(PANEL); await shot('find-dark'); await media('light')

  await page.eval(() => document.querySelectorAll('[data-dt2-find]').forEach((el) => el.click()))
  await sleep(200); await show('[data-dt2-action="find-add"]'); await shot('find-ticked')
  await click('[data-dt2-action="find-add"]')
  await until(() => page.eval(() => document.querySelectorAll('[data-dt2-paper="ready"]').length === 2 && document.querySelectorAll('[data-dt2-paper="failed"]').length === 1), '两份读好、一份没下成', signal, 40_000)
  await until(() => page.eval(() => [...document.querySelectorAll('.dt2-snips .dt2-clip-piece')].some((el) => el.dataset.state === 'ready')), '剪出题了', signal, 40_000)
  const cards = await page.eval(() => [...document.querySelectorAll('[data-dt2-paper]')].map((el) => el.innerText.replace(/\s+/g, ' ')))
  check('考纲只读了那一页，往年卷剪出 12 道题', /读了 1 个网页/.test(cards[0]) && /12 道/.test(cards[1]), cards.join(' | '))
  check('没下成的说要自己下，给了链接', /先下载/.test(cards[2]) && /打开网站/.test(cards[2]))
  check('写的那句成了主题', await page.eval(() => document.querySelector('textarea[name="topic"]').value) === '某大学 热学')
  await show('.dt2-papers', 'start'); await sleep(300); await shot('find-cards')
  await size(390); await sleep(500); await show('.dt2-papers', 'start'); await shot('find-cards-narrow'); await size(1360); await sleep(400)
  await click('[data-dt2-action="find-open"]'); await waitFor('[data-dt2-found="exam"]')
  check('再打开，搜到的还在，放好的写着放好了，没再搜', /放好了/.test(await $(PANEL)) && (await calls()).length === before + spent)
  await page.eval(() => document.querySelector('[data-dt2-paper="failed"] [data-dt2-action="drop-paper"]').click())

  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '摸底第一题', 40_000)
  const id = await page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)
  const course = await page.eval(async (one) => (await (await fetch(`/diagnostic-tutor/course/state?sessionId=${one}`)).json()).view.course, id)
  check('开课时考纲是资料，往年卷是卷子，题都编了号', course.kind === 'review' && course.books.length === 1 && course.books[0].kind === 'web' && course.exam.papers.length === 1 && course.exam.papers[0].questions.length === 12, JSON.stringify({ kind: course.kind, books: course.books?.map(({ name }) => name), papers: course.exam?.papers.map(({ key, name, questions }) => `${key}${questions.length} ${name}`) }))
  for (let i = 0; i < 6 && (await $('[data-dt2-batch="basics"]')); i += 1) { await click('[data-dt2-batch="basics"] [data-dt2-action="you-decide"]'); await sleep(400) }
  await waitFor('[data-dt2-course="piles"]', '题按考点分好了', 40_000)
  await sleep(600); await shot('find-piles')
  const read = (await records()).filter(({ action }) => action.name === 'book_read').map(({ action }) => action.args.book)
  check('导师翻得到往年卷', read.includes(course.exam.papers[0].book), read.join(','))
  await click('[data-dt2-action="pick-piles"]:not(:disabled)')
  await waitFor('[data-dt2-course="gauge"]', '看看忘了多少', 40_000)
  await page.eval(() => [...document.querySelectorAll('.dt2-choice')].at(-1).click())
  await until(async () => (await $('[data-dt2-action="previous"]')) !== null, '下一个考点', signal, 8000); await sleep(300)
  await click('[data-dt2-action="skip-gauge"]')
  await waitFor('[data-dt2-course="gauge-result"]', '分好了堆')
  await click('[data-dt2-action="settle-gauge"]')
  await waitFor('[data-dt2-action="confirm-plan"]', '课排好了', 40_000)
  check('路线上写着这张卷子里考过几次', /考过 \d+ 次/.test(await $('[data-dt2-asked]') ?? ''), await $('[data-dt2-asked]') ?? '没有')
  await shot('find-route')
} catch (error) { broken = error } finally { await finish(broken) }
