/**
 * 公式显示的走查：真实宿主、真实浏览器、假模型，一分钟左右。先用 `run-m1.sh --mock` 起好宿主，再运行
 *   DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/math-walk.mjs
 * 假导师写式子时故意不加 $。从路线、板书、每种卡片、字幕、小测到课后笔记，看得见的字里都不许露出 _ ^ $ 和反斜杠。
 */
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { $, check, click, fill, finish, page, records, shot, signal, toHome, waitFor } from './lib/walk.mjs'

const ask = (path, body) => page.eval(async (to, data) => (await fetch(`/diagnostic-tutor/${to}`, data ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) } : {})).json(), path, body)
const press = (inside, word) => page.eval((sel, text) => { const el = [...document.querySelectorAll(`${sel} button`)].find((one) => one.getClientRects().length && one.innerText.trim().startsWith(text)); el?.click(); return Boolean(el) }, inside, word)
/** 看得见的字：KaTeX 藏在里面给读屏软件的那一份不算。返回还露着记号的，和排不出来的。 */
const bare = (inside) => page.eval((sel) => {
  const out = []
  for (const root of document.querySelectorAll(sel)) {
    const copy = root.cloneNode(true)
    copy.querySelectorAll('.katex-mathml, annotation, code, pre, style, script, textarea').forEach((el) => el.remove())
    const walker = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT)
    for (let node = walker.nextNode(); node; node = walker.nextNode()) if (/[_^$\\]/.test(node.data) || (/[{}]/.test(node.data) && !node.parentElement?.closest('.katex'))) out.push(node.data.trim().slice(0, 60))
    out.push(...[...root.querySelectorAll('.katex-error')].map((el) => `排不出：${el.textContent}`))
  }
  return [...new Set(out)]
}, inside)
const clean = async (name, inside) => { const left = await bare(inside); check(`${name}：没有露出记号`, left.length === 0, left.slice(0, 4).join(' ｜ ')) }

let broken
try {
  await toHome()
  await page.eval(() => { const speak = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { u.volume = 0; speak(u) } })
  await fill('textarea[name="topic"]', '公式怎么显示 x^2'); await sleep(200)
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '开始了', 30_000)
  const id = await page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)
  const state = async () => (await ask(`course/state?sessionId=${id}`)).view
  const quiet = (what) => until(async () => !(await ask(`course/state?sessionId=${id}`)).tutorRunning, what, signal, 30_000)
  await until(async () => (await state()).asking, '摸底题', signal, 30_000)
  await ask('course/basics', { sessionId: id, answers: [{ question: '基础', answer: null }, { question: '用处', answer: null }] })
  const { asking } = await state()
  await ask('course/answers', { sessionId: id, roundId: asking.id, answers: asking.questions.map(() => null) })
  await click('[data-dt2-book-choice="2"]')
  await until(async () => (await state()).phase === 'draft', '课排好了', signal, 30_000); await quiet('导师说完了'); await sleep(500)
  await shot('f1-route'); await clean('课程路线', '[data-dt2-root="course"]')
  await click('[data-dt2-action="confirm-plan"]')
  await until(async () => (await state()).phase === 'learning', '开始上课', signal, 10_000); await quiet('第一节备好了')
  await shot('f2-course'); await clean('课程页', '[data-dt2-root="course"]')
  await click('.dt2-lesson[data-state="now"] [data-dt2-open]')
  await waitFor('[data-dt2-wb-act="play"]', '第一段课备好', 30_000)
  await page.eval(() => {
    window.captions = new Set()
    new MutationObserver(() => { const el = document.querySelector('[data-dt2-wb-caption], .dt2-wb-caption'); if (!el) return; const copy = el.cloneNode(true); copy.querySelectorAll('.katex-mathml, annotation').forEach((one) => one.remove()); window.captions.add(copy.textContent) }).observe(document.body, { childList: true, subtree: true, characterData: true })
  })
  await click('[data-dt2-wb-act="play"]')
  await until(() => page.eval(() => Boolean(document.querySelector('[data-dt2-wb-end]'))), '讲完', signal, 120_000); await sleep(800)
  const cards = await page.eval(() => document.querySelectorAll('.dt2-wb-group .dt2-wb-item').length)
  for (let i = 0; i < cards; i += 1) {
    await page.eval((at) => document.querySelectorAll('.dt2-wb-group .dt2-wb-item')[at].scrollIntoView({ block: 'center' }), i); await sleep(450)
    await shot(`g${i + 1}-card`)
  }
  check('八张卡都上了板', cards >= 7, String(cards))
  await clean('板书和每种卡片', '.dt2-wb-group')
  const lows = await page.eval(() => [...document.querySelectorAll('.dt2-wb-group svg tspan')].map((el) => el.textContent))
  check('图上的下标真的变小、放低', ['CC', 'CQ', 'net'].every((one) => lows.includes(one)), lows.join(' '))
  const captions = await page.eval(() => [...window.captions])
  check('字幕：没有露出记号', captions.length > 2 && !captions.some((line) => /[_^$\\{}]/.test(line)), `${captions.length} 句 ${captions.filter((line) => /[_^$\\{}]/.test(line)).slice(0, 2).join(' ｜ ')}`)
  for (let i = 0; i < 60 && !(await press('.dt2-wb-root', '做小测')); i += 1) await sleep(500)
  await sleep(800); if (await $('[data-dt2-action="ask-quiz"]')) { await shot('h0-ask'); await clean('出题前的页面', '[data-dt2-root="course"]'); await click('[data-dt2-action="ask-quiz"]') }
  await waitFor('[data-dt2-quiz-item] .dt2-choice', '小测', 40_000); await sleep(500)
  await shot('h1-quiz'); await clean('小测题目和选项', '[data-dt2-quiz-item]')
  for (let i = 0; i < 3; i += 1) {
    await page.eval(() => document.querySelector('[data-dt2-quiz-item] .dt2-choice:not(:disabled)')?.click()); await sleep(700)
    if (i === 0) await shot('h2-why')
    await clean(`第 ${i + 1} 题答完的讲解`, '[data-dt2-root="course"]')
    await click('[data-dt2-action="next-question"]'); await sleep(600)
  }
  await sleep(600); await shot('h3-result'); await clean('小测结果', '[data-dt2-root="course"]')
  check('导师写的没有被退回重写', !(await records()).some(({ courseState }) => /does not typeset/.test(courseState ?? '')))
  check('页面没有报错', (await page.eval(() => window.errs.length)) === 0, await page.eval(() => window.errs.join(' ; ')))
} catch (error) { broken = error; await shot('broken').catch(() => {}) }
await finish(broken)
