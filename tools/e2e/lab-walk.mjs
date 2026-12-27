/**
 * 白板上动手实验的走查：真实宿主、真实浏览器、假模型，半分钟左右。先用 `run-m1.sh --mock` 起好宿主，再运行
 *   DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/lab-walk.mjs
 * 走的是一门课里的一节：先核对导师收到了对得上的实验说明，再看画面。梯度下降的小球放在谷底时图上说清为什么不动，点「对比」就有一个会动的；接着讲的那段在当前段另放一份实验；
 * 题面超出原来滑块范围的照原数演；窄窗口里滑块够长、不横向滚动。
 */
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { $, check, click, fill, finish, media, overflow, page, records, shot, signal, size, toHome, waitFor } from './lib/walk.mjs'

/** 最后一个（或指定段里的）实验：画面上的字、两组的条件和时间。 */
const labs = () => page.eval(() => [...document.querySelectorAll('.dt2-lab')].map((el) => ({
  model: el.dataset.model, lesson: el.dataset.lesson, text: el.querySelector('.dt2-lab-stage').textContent, all: el.innerText, height: el.getBoundingClientRect().height,
  part: el.closest('[data-dt2-wb-group], .dt2-wb-group')?.textContent.slice(0, 12), sets: [...el.querySelectorAll('.dt2-lab-stage svg[role]')].map((svg) => svg.getAttribute('aria-label')),
})))
const last = async () => (await labs()).at(-1)
const inLab = (selector) => page.eval((sel) => { const el = [...document.querySelectorAll('.dt2-lab')].at(-1).querySelector(sel); el.scrollIntoView({ block: 'center' }); el.click() }, selector)
const show = () => page.eval(() => [...document.querySelectorAll('.dt2-lab')].at(-1).scrollIntoView({ block: 'center' }))
const skip = async () => { await click('[data-dt2-wb-act="skip"]'); await sleep(350) }

let broken
try {
  await toHome()
  await fill('textarea[name="topic"]', '学习率怎么选')
  await sleep(200)
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '开始了', 30_000)
  const id = await page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)
  const ask = (path, body) => page.eval(async (to, data) => (await fetch(`/diagnostic-tutor/${to}`, data ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) } : {})).json(), path, body)
  const state = async () => (await ask(`course/state?sessionId=${id}`)).view
  const quiet = (what) => until(async () => !(await ask(`course/state?sessionId=${id}`)).tutorRunning, what, signal, 30_000)
  await until(async () => (await state()).asking, '摸底题', signal, 30_000)
  await ask('course/basics', { sessionId: id, answers: [{ question: '基础', answer: null }, { question: '用处', answer: null }] })
  const { asking } = await state()
  await ask('course/answers', { sessionId: id, roundId: asking.id, answers: asking.questions.map(() => null) })
  await click('[data-dt2-book-choice="2"]') // 不用书，直接讲
  await until(async () => (await state()).phase === 'draft', '课排好了', signal, 30_000)
  await quiet('导师说完了')
  await click('[data-dt2-action="confirm-plan"]')
  await until(async () => (await state()).phase === 'learning', '开始上课', signal, 10_000)
  await quiet('第一节备好了')
  const told = async (from) => (await records()).slice(from).map((one) => one.demos ?? '').filter(Boolean).at(-1) ?? ''
  const names = (text) => (text.match(/\n\w+(?= \()/g) ?? []).map((one) => one.trim()).join('、') || '什么都没收到'
  const right = (text) => names(text) === 'descent' && text.includes('start=0 is already the minimum') && text.includes('above 2 it runs away')
  const early = await told(0)
  check('还没点开就提前备课：导师已经收到「梯度下降」的实验说明，写着起点 0 不会动、学习率多大会跑远', right(early), names(early))
  await click('.dt2-lesson[data-state="now"] [data-dt2-open]')
  await waitFor('[data-dt2-wb-act="play"]', '第一段课备好', 30_000)
  const from = (await records()).length
  await click('[data-dt2-wb-act="play"]')
  await waitFor('.dt2-lab', '实验上板')
  await sleep(2500)
  await click('[data-dt2-wb-act="pause"]')
  await show(); await sleep(400)
  const still = await last()
  check('起点放在谷底：图上写明为什么不动', still.model === 'descent' && still.text.includes('起点 0 就在最低点，斜率是 0，不会动'), still.text.slice(-24))
  await shot('01-still')

  await inLab('header button') // 自己试试
  await sleep(500)
  await inLab('.dt2-lab-pair')
  await sleep(4500)
  await show()
  const pair = await last()
  check('点「对比」：另一组从 3 出发，学习率不变', pair.sets.length === 2 && /起点 x 0/.test(pair.sets[0]) && /起点 x 3/.test(pair.sets[1]) && /学习率 0.25/.test(pair.sets[1]), pair.sets.join(' ｜ '))
  await shot('02-compare')
  await inLab('.dt2-lab-pair'); await sleep(300)
  await page.eval(() => { const at = [...document.querySelectorAll('.dt2-lab')].at(-1).querySelector('input[aria-label="学习率"]'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(at, '0.5'); at.dispatchEvent(new Event('input', { bubbles: true })) })
  await sleep(300)
  check('结束对比接着自己试：学习率拖到 0.5，说清每更新一次距离怎么变', /到 0 的距离就乘 0\.5|从空心点出发/.test((await last()).all) && /起点 3/.test((await last()).text), (await last()).text.slice(-24))
  await inLab('header button'); await sleep(300)

  // 第二段接着同一个实验讲：图跟着放到当前这一段
  await click('[data-dt2-wb-act="play"]')
  const before = (await labs()).length
  for (let i = 0; i < 40 && (await labs()).length === before; i += 1) {
    for (const act of ['just-listen', 'skip-ask', 'next-part', 'skip']) if (await $(`[data-dt2-wb-act="${act}"]:not(:disabled)`)) { await click(`[data-dt2-wb-act="${act}"]`); break }
    await sleep(400)
  }
  check('接着备下一段：说明还在', right(await told(from)), names(await told(from)))
  await sleep(3500)
  await click('[data-dt2-wb-act="pause"]')
  await show(); await sleep(400)
  const moved = await last()
  check('下一段接着讲：实验在当前段另放一份，条件换成从 3 出发、学习率 1.5', (await labs()).length === before + 1 && /学习率 1\.5/.test(moved.sets[0]) && /起点 x 3/.test(moved.sets[0]) && !moved.text.includes('不会动'), moved.sets[0])
  await shot('03-next-part')
  await click('[data-dt2-wb-act="play"]'); await sleep(200)
  await skip(); await sleep(2500)
  for (let i = 0; i < 6 && (await last()).model !== 'lens'; i += 1) await skip().catch(() => undefined)
  await sleep(900)
  await click('[data-dt2-wb-act="pause"]').catch(() => undefined)
  const glass = await last()
  check('题面的数超出原来的滑块，照原数演', glass.model === 'lens' && /8/.test(glass.sets[0]) && /60/.test(glass.sets[0]), glass.sets[0])
  await show(); await inLab('header button'); await sleep(500); await show()
  await shot('04-lens')

  await size(420); await sleep(600); await show(); await sleep(300)
  const slim = await page.eval(() => { const el = [...document.querySelectorAll('.dt2-lab')].at(-1); const ruler = [...el.querySelectorAll('.dt2-lab-ruler input')].find((one) => one.getClientRects().length); return { ruler: Math.round(ruler.getBoundingClientRect().width), lab: Math.round(el.getBoundingClientRect().width) } })
  check('窄窗口：滑块独占一行，够手指拖；不横向滚动', slim.ruler > slim.lab * 0.5 && (await overflow()).length === 0, `滑块 ${slim.ruler}，实验 ${slim.lab} ${(await overflow()).join()}`)
  await shot('05-slim')
  await media('dark'); await sleep(300); await shot('06-slim-dark')
  await media('light'); await size(1360)
  check('页面没有报错', (await page.eval(() => window.errs.length)) === 0, await page.eval(() => window.errs.join(' ; ')))
} catch (error) { broken = error }
await finish(broken)
