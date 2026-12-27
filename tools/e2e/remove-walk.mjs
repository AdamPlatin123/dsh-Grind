/**
 * 删除主题的走查：真实宿主、真实浏览器、假模型，一分钟左右。先用 `run-m1.sh --mock` 起好宿主，再运行
 *   DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/remove-walk.mjs
 * 看三件事：删之前问一句；删完能撤销，从「最近删除」也能放回来，一样都不少；彻底删掉以后，磁盘上没有它的东西，别的课不动。
 */
import { readdir } from 'node:fs/promises'
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { $, check, click, fill, finish, media, overflow, page, records, root, shot, signal, size, toHome, waitFor } from './lib/walk.mjs'

const ask = (path, body) => page.eval(async (to, data) => (await fetch(`/diagnostic-tutor/${to}`, data ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) } : {})).json(), path, body)
const state = async (id) => (await ask(`course/state?sessionId=${id}`)).view
const files = async (id) => (await readdir(root, { recursive: true })).filter((path) => path.includes('storages') && /dt(course|study|recall|utor)|wblecture/.test(path) && path.split('/').at(-1).startsWith(id))
const open = async (topic) => {
  await waitFor('textarea[name="topic"]')
  await fill('textarea[name="topic"]', topic)
  await sleep(200)
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', `「${topic}」开始了`, 30_000)
  return page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)
}
/** 摸底和排课不是这里要看的，直接从接口答完。 */
const plan = async (sessionId) => {
  let view = await until(async () => { const now = await state(sessionId); return now.asking ? now : null }, '摸底题', signal, 30_000)
  await ask('course/basics', { sessionId, answers: [{ question: '基础', answer: null }, { question: '用处', answer: null }] })
  await ask('course/answers', { sessionId, roundId: view.asking.id, answers: view.asking.questions.map(() => null) })
  await click('[data-dt2-book-choice="2"]') // 不用书，直接讲
  view = await until(async () => { const now = await state(sessionId); return now.phase === 'draft' ? now : null }, '课排好了', signal, 30_000)
  // 导师话还没说完时确认，程序不会提前备课
  await until(async () => !(await ask(`course/state?sessionId=${sessionId}`)).tutorRunning, '导师说完了', signal, 15_000)
  await ask('course/plan/confirm', { sessionId, rev: view.course.plan.rev, today: new Date().toISOString().slice(0, 10) })
}
const listed = () => page.eval(() => [...document.querySelectorAll('.dt2-shelf [data-dt2-topic]')].map((el) => el.dataset.dt2Topic))
const menu = async (id) => {
  await page.eval((one) => document.querySelector(`.dt2-shelf [data-dt2-topic="${one}"]`).parentElement.querySelector('[aria-haspopup="menu"]').click(), id)
  await click('[data-dt2-do="trash"]')
  await waitFor('[data-dt2-remove-ask]')
}

let broken
try {
  await toHome()
  const first = await open('光合作用')
  await click('[data-dt2-action="home"]')
  const second = await open('导数到底在说什么')
  await plan(second)
  await waitFor('.dt2-route', '课程页', 20_000)
  // 下一节的第一段备好了再删，才看得出白板也一起删、一起回来
  await until(async () => (await files(second)).some((path) => path.includes('segments')), '备好第一段', signal, 30_000)
  const before = await state(second)

  const button = '.dt2-route [data-dt2-action="remove"]'
  await waitFor(button)
  await page.eval((sel) => document.querySelector(sel).scrollIntoView({ block: 'center' }), button); await shot('r1-route')
  await click(button)
  await waitFor('.dt2-route [data-dt2-remove-ask]')
  check('课程页：删之前问一句，说清楚删什么、能不能找回来', (await $('.dt2-route [data-dt2-remove-ask]')).includes('30 天内') && (await $('.dt2-route [data-dt2-remove-ask]')).includes('导数到底在说什么'), (await $('.dt2-route [data-dt2-remove-ask]')).replace(/\n+/g, ' '))
  await shot('r2-route-ask')
  await click('[data-dt2-action="remove-no"]')
  check('先留着：什么都没变', Boolean(await $(button)) && (await state(second)).phase === before.phase)
  await click(button)
  await click('[data-dt2-action="remove-yes"]')
  await waitFor('.dt2-removed', '回到主页，底下能撤销')
  check('删完回到主页，不再拿它来接着上', (await $('.dt2-resume-name')) === '光合作用', await $('.dt2-removed'))
  await shot('r3-home-undo')
  await click('[data-dt2-action="undo-remove"]')
  await until(async () => (await listed()).includes(second), '撤销以后又在书架上', signal, 5000)
  check('撤销：课、路线都原样回来', JSON.stringify((await state(second)).course.plan) === JSON.stringify(before.course.plan) && !(await $('.dt2-removed')))

  await menu(second)
  await sleep(300)
  await page.eval(() => document.querySelector('[data-dt2-remove-ask]').scrollIntoView({ block: 'center' })); await shot('r4-shelf-ask')
  const at = await page.eval(() => { const box = document.querySelector('[data-dt2-remove-ask]').getBoundingClientRect(); const top = document.elementFromPoint(box.left + box.width / 2, box.bottom - 12); return { inside: box.left >= 0 && box.right <= innerWidth, clear: Boolean(top?.closest('[data-dt2-remove-ask]')) } })
  check('书架上的问话：露得全，没被别的卡片盖住', at.inside && at.clear, JSON.stringify(at))
  const from = (await records()).length
  await click('[data-dt2-action="remove-yes"]')
  await waitFor('[data-dt2-kind="gone"]')
  await click('[data-dt2-kind="gone"]')
  await waitFor(`[data-dt2-gone="${second}"]`)
  await page.eval(() => document.querySelector('.dt2-shelf').scrollIntoView({ block: 'center' })); await shot('r5-gone')
  check('最近删除：写着还留几天', (await $(`[data-dt2-gone="${second}"]`)).includes('还留 30 天'), (await $(`[data-dt2-gone="${second}"]`)).replace(/\n+/g, ' '))
  check('删掉以后不再叫导师', (await records()).length === from)
  await click(`[data-dt2-gone="${second}"] [data-dt2-action="restore"]`)
  await until(async () => (await listed()).includes(second), '放回来以后又在书架上', signal, 5000)
  check('放回来：磁盘上的东西都还在', (await files(second)).length >= 4, String((await files(second)).length))

  await menu(second)
  await click('[data-dt2-action="remove-yes"]')
  await click('[data-dt2-kind="gone"]')
  await click(`[data-dt2-gone="${second}"] [data-dt2-action="erase"]`)
  await waitFor('[data-dt2-remove-ask="forever"]')
  await media('dark'); await shot('r6-forever-dark')
  await media('light'); await size(700); await sleep(300)
  await page.eval(() => document.querySelector('[data-dt2-remove-ask]').scrollIntoView({ block: 'center' })); await shot('r7-forever-narrow')
  const reach = await page.eval(() => { const box = document.querySelector('[data-dt2-action="remove-yes"]').getBoundingClientRect(); const title = document.querySelector('.dt2-topic-gone > .dt2-topic-title').getBoundingClientRect(); return { yes: document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)?.dataset.dt2Action, left: title.left < document.querySelector('.dt2-topic-gone > small').getBoundingClientRect().left } })
  check('窄窗口：按钮没被别的东西盖住，课名在左边', reach.yes === 'remove-yes' && reach.left, JSON.stringify(reach))
  check('窄窗口不横向滚动', (await overflow()).length === 0, (await overflow()).join())
  await size(1360)
  const kept = (await files(first)).sort().join()
  await click('[data-dt2-remove-ask="forever"] [data-dt2-action="remove-yes"]')
  await until(async () => (await files(second)).length === 0, '磁盘上没有它的东西了', signal, 5000).catch(() => {})
  check('彻底删掉：磁盘上没有它的东西，别的课一个文件都没动', (await files(second)).length === 0 && (await files(first)).sort().join() === kept && kept !== '', (await files(second)).join())
  check('彻底删掉以后，那段对话就是普通对话', (await ask(`study/topic?sessionId=${second}`)).topic === null)
  await shot('r8-after')
  check('页面没有报错', (await page.eval(() => window.errs.length)) === 0, await page.eval(() => window.errs.join(' ; ')))
} catch (error) { broken = error }
await finish(broken)
