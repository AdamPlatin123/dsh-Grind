/**
 * 「想多学就加」的走查：真实宿主、真实浏览器、假模型，一分钟左右。先用 `run-m1.sh --mock` 起好宿主，再运行
 *   DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/more-walk.mjs
 * 路线最后加一个单元，再把第一个单元学细一点：只多出新的几节，原来的一个字不变，存得下来，课照样上得了。
 */
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { $, check, click, fill, finish, media, overflow, page, shot, signal, size, toHome, waitFor } from './lib/walk.mjs'

const ask = (path, body) => page.eval(async (to, data) => (await fetch(`/diagnostic-tutor/${to}`, data ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) } : {})).json(), path, body)
const plain = ({ id, kind, title, en, ask: question, goal, points, minutes, unit }) => JSON.stringify({ id, kind, title, en, question, goal, points, minutes, unit })
/** 原来的课都还在，一个字没变。 */
const same = (before, after) => before.every((one) => { const now = after.find(({ id }) => id === one.id); return now && plain(now) === plain(one) })
/** 眼前看得见几个「新加的」。 */
const seen = () => page.eval(() => [...document.querySelectorAll('.dt2-new, .dt2-stop-dot > em[data-new]')].filter((el) => { const { top, bottom } = el.getBoundingClientRect(); return top >= 0 && bottom <= innerHeight }).length)
const HERE = '.dt2-more:not(.dt2-more-end)'

let broken
try {
  await toHome()
  await fill('textarea[name="topic"]', '极限和导数')
  await sleep(200)
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '开始了', 30_000)
  const id = await page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)
  const state = async () => (await ask(`course/state?sessionId=${id}`)).view
  const lessons = async () => (await state()).lessons
  const quiet = (what) => until(async () => !(await ask(`course/state?sessionId=${id}`)).tutorRunning, what, signal, 30_000)
  await until(async () => (await state()).asking, '摸底题', signal, 30_000)
  await ask('course/basics', { sessionId: id, answers: [{ question: '基础', answer: null }, { question: '用处', answer: null }] })
  const { asking } = await state()
  await ask('course/answers', { sessionId: id, roundId: asking.id, answers: asking.questions.map(() => null) })
  await click('[data-dt2-book-choice="2"]') // 不用书，直接讲
  await until(async () => (await state()).phase === 'draft', '课排好了', signal, 30_000)
  await quiet('导师说完了')

  // 草稿上就能加：在最后加一个单元
  const draft = await lessons()
  await waitFor('.dt2-more-end [data-dt2-more-way]:not(:disabled)', '「还想多学」')
  await click('.dt2-more-end [data-dt2-more-way]')
  await until(async () => (await lessons()).length === draft.length + 2, '加上了', signal, 20_000)
  const wider = await lessons()
  check('最后多了一个单元，原来的一个字没变，还是草稿', same(draft, wider) && wider.at(-1).unit.startsWith('积分入门') && (await state()).phase === 'draft', wider.map(({ title }) => title).join(' / '))
  await waitFor('.dt2-new, .dt2-stop-dot > em[data-new]', '标出新加的')
  await sleep(1200)
  check('新加的两节标出来了，也翻到了眼前', (await seen()) === 2, String(await seen()))
  await shot('m1-new-unit')
  await quiet('导师说完了')
  await click('[data-dt2-action="confirm-plan"]')
  await until(async () => (await state()).phase === 'learning', '开始上课', signal, 10_000)
  await quiet('第一节备好了')

  // 把第一个单元学细一点，自己说要什么
  await waitFor('[data-dt2-more]', '「学细一点」')
  await click('[data-dt2-more]')
  await waitFor(`${HERE} textarea`, '问想怎么学细')
  await media('dark'); await size(700); await sleep(300)
  await page.eval(() => document.querySelector('.dt2-more').scrollIntoView({ block: 'center' }))
  await shot('m2-ask-dark')
  check('窄窗口不横向滚动', (await overflow()).length === 0, (await overflow()).join())
  await size(1360); await media('light')
  await fill(`${HERE} textarea`, '多举几个例子。')
  await sleep(200)
  await click(`${HERE} button[type="submit"]`)
  await until(async () => (await lessons()).length === wider.length + 2, '拆细了', signal, 20_000)
  const finer = await lessons()
  const at = finer.findIndex((one) => !wider.some((old) => old.id === one.id))
  check('新的两节在这个单元里、在它的测试前面，别的一个字没变', same(wider, finer) && finer[at].unit === finer[0].unit && finer[at + 1].unit === finer[0].unit && finer[at + 2].kind === 'test', finer.map(({ title, day }) => `${title}@${day}`).join(' / '))
  check('后面的日子往后挪，先后没乱', finer.every(({ day }, i) => i === 0 || day >= finer[i - 1].day) && finer.at(-1).day > wider.at(-1).day)
  await until(async () => !(await $(HERE)), '问的那块收起来了', signal, 5000)
  await sleep(1200)
  check('翻到新的那两节', (await seen()) === 2, String(await seen()))
  await shot('m3-finer')

  await quiet('导师说完了')
  await click('[data-dt2-crumb="home"]').catch(() => {})
  await ask('course/lesson', { sessionId: id, lessonId: finer[0].id })
  await quiet('第一节备好了')
  check('加完课，第一节照样上得了；加的课存着', (await lessons())[0].started && (await lessons()).length === finer.length)
  check('页面没有报错', (await page.eval(() => window.errs.length)) === 0, await page.eval(() => window.errs.join(' ; ')))
} catch (error) { broken = error }
await finish(broken)
