/**
 * 「照实说」的走查：真实宿主、真实浏览器、假模型，一分钟左右。先用 `run-m1.sh --mock` 起好宿主，再运行
 *   DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/gap-walk.mjs
 * 看两件事：有一步怎么都画不出来，就写明少了画面，能请导师重画；整节放完了还有一个知识点没找到在哪讲的，就写明没找到，点「补讲」听完才算讲过。
 */
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { $, check, click, fill, finish, media, overflow, page, shot, signal, size, toHome, waitFor } from './lib/walk.mjs'

const ask = (path, body) => page.eval(async (to, data) => (await fetch(`/diagnostic-tutor/${to}`, data ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) } : {})).json(), path, body)
const step = async (...acts) => { for (const act of acts) if (await $(`[data-dt2-wb-act="${act}"]:not(:disabled)`)) { await click(`[data-dt2-wb-act="${act}"]`); return true } return false }

let broken
try {
  await toHome()
  await fill('textarea[name="topic"]', '总线（漏标）')
  await sleep(200)
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '开始了', 30_000)
  const id = await page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)
  const state = async () => (await ask(`course/state?sessionId=${id}`)).view
  await until(async () => (await state()).asking, '摸底题', signal, 30_000)
  await ask('course/basics', { sessionId: id, answers: [{ question: '基础', answer: null }, { question: '用处', answer: null }] })
  const { asking } = await state()
  await ask('course/answers', { sessionId: id, roundId: asking.id, answers: asking.questions.map(() => null) })
  await click('[data-dt2-book-choice="2"]') // 不用书，直接讲
  await until(async () => (await state()).phase === 'draft', '课排好了', signal, 30_000)
  await until(async () => !(await ask(`course/state?sessionId=${id}`)).tutorRunning, '导师说完了', signal, 15_000)
  await ask('course/plan/confirm', { sessionId: id, rev: (await state()).course.plan.rev, today: new Date().toISOString().slice(0, 10) })
  const lesson = async () => (await state()).lessons.find(({ kind }) => kind === 'lesson')
  const first = await lesson()

  await click(`[data-dt2-open^="${first.id}:"]`)
  await waitFor('[data-dt2-wb-act="play"]', '这一节备好了', 40_000)
  await click('[data-dt2-wb-act="play"]')
  for (let i = 0; i < 12 && !(await $('[data-dt2-wb-lost]')); i += 1) { await sleep(350); await step('skip') }
  check('画不出来的那一步：写明少了画面，不再叫人看不存在的点', Boolean(await $('[data-dt2-wb-lost]')) && !(await page.eval(() => document.querySelector('[data-dt2-root="course"]').innerText.includes('看这个点'))), (await $('[data-dt2-wb-lost]'))?.replace(/\n+/g, ' '))
  await shot('g1-lost')
  await media('dark'); await size(700); await shot('g2-lost-dark'); await size(1360); await media('light')
  await click('[data-dt2-wb-act="redraw"]')
  await until(async () => page.eval(() => document.body.innerText.includes('先发地址，是因为内存得知道找哪一格')), '导师重画了', signal, 30_000)
  for (let i = 0; i < 30 && !(await $('[data-dt2-wb-act="resume"]')); i += 1) { await sleep(350); await step('skip') }
  await step('resume')
  await sleep(500)
  check('重画过以后，不再说少了画面', !(await $('[data-dt2-wb-lost]')))
  for (let i = 0; i < 120 && !(await $('[data-dt2-wb-end]')); i += 1) { await sleep(300); await step('just-listen', 'skip-ask', 'resume', 'next-part', 'skip', 'play') }
  await waitFor('[data-dt2-wb-end]', '这一节讲完')
  const over = await lesson()
  check('整节放完：没标的那个知识点不算听过', over.marks[0].heard && !over.marks[1].heard && over.marks[1].unfound === true, JSON.stringify(over.marks))

  await click('[data-dt2-crumb="route"]')
  await waitFor('[data-dt2-make-up="2"]', '「补讲」按钮')
  await page.eval(() => document.querySelector('[data-dt2-make-up]').scrollIntoView({ block: 'center' }))
  check('知识点旁边写着没找到，图例也有这一种', (await $('.dt2-legend')).includes('没找到对应讲解') && (await $('[data-point="unfound"]')) !== null)
  await shot('g3-unfound')
  await media('dark'); await size(700); await sleep(300); await page.eval(() => document.querySelector('[data-dt2-make-up]').scrollIntoView({ block: 'center' })); await shot('g4-unfound-dark')
  check('窄窗口不横向滚动', (await overflow()).length === 0, (await overflow()).join())
  await size(1360); await media('light')
  await click('[data-dt2-make-up="2"]')
  await until(async () => (await state()).lecture !== undefined && page.eval(() => document.querySelectorAll('.dt2-wb-board').length > 0), '打开白板', signal, 10_000).catch(() => {})
  check('刚点下去还没听，不算讲过', !(await lesson()).marks[1].heard)
  for (let i = 0; i < 100 && !(await lesson()).marks[1].heard; i += 1) { await sleep(300); await step('skip', 'play') }
  const made = await lesson()
  check('补讲听完，才变成讲过了', made.marks[1].heard && !made.marks[1].unfound && Boolean(made.marks[1].part), JSON.stringify(made.marks[1]))
  await shot('g5-made-up')
  check('页面没有报错', (await page.eval(() => window.errs.length)) === 0, await page.eval(() => window.errs.join(' ; ')))
} catch (error) { broken = error }
await finish(broken)
