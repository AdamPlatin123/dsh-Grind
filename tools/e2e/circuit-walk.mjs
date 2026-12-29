/**
 * 电路课的走查：真实宿主、真实浏览器、假模型，一分钟左右。先用 `run-m1.sh --mock` 起好宿主，再运行
 *   DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/circuit-walk.mjs
 * 看四件事：板上画出题目那张图、断开开关后换成新图；自己改了接线再举手，导师拿到改过的那张；小测的题真的带图，答前不漏答案，答后沿图讲；做完在课程页和笔记里图还在。
 */
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { $, check, click, fill, finish, media, overflow, page, records, shot, signal, size, toHome, waitFor } from './lib/walk.mjs'

const ask = (path, body) => page.eval(async (to, data) => (await fetch(`/diagnostic-tutor/${to}`, data ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) } : {})).json(), path, body)
const step = async (...acts) => { for (const act of acts) if (await $(`[data-dt2-wb-act="${act}"]:not(:disabled)`)) { await click(`[data-dt2-wb-act="${act}"]`); return true } return false }
const press = (inside, word) => page.eval((sel, text) => { const el = [...document.querySelectorAll(`${sel} button`)].find((one) => one.getClientRects().length && one.innerText.trim().startsWith(text)); el?.scrollIntoView({ block: 'center' }); el?.click(); return Boolean(el) }, inside, word)
const dark = async (on) => { await media(on ? 'dark' : 'light'); await page.eval((want) => { if (want) document.body.setAttribute('data-ds-dark-theme', ''); else document.body.removeAttribute('data-ds-dark-theme') }, on); await sleep(300) }
const both = async (name) => { await shot(name); await dark(true); await shot(`${name}-dark`); await dark(false); await size(420); await sleep(500); await shot(`${name}-narrow`); const wide = await overflow(); await size(1360); await sleep(300); check(`窄屏不横着溢出：${name}`, wide.length === 0, JSON.stringify(wide)) }

let broken
try {
  await toHome()
  await page.eval(() => { const speak = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { u.volume = 0; speak(u) } })
  await fill('textarea[name="topic"]', '断开支路以后电流怎么变'); await sleep(200)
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
  await until(async () => (await state()).phase === 'draft', '课排好了', signal, 30_000); await quiet('导师说完了')
  await click('[data-dt2-action="confirm-plan"]')
  await until(async () => (await state()).phase === 'learning', '开始上课', signal, 10_000); await quiet('第一节备好了')
  check('备课时导师拿到了画电路的说明', (await records()).some(({ courseState }) => courseState?.includes('schematic {id')))
  await click('.dt2-lesson[data-state="now"] [data-dt2-open]')
  await waitFor('[data-dt2-wb-act="play"]', '第一段课备好', 30_000); await click('[data-dt2-wb-act="play"]')
  await waitFor('.dt2-wb-root .dt2-dc', '电路图上板', 20_000); await sleep(1500)
  await step('pause'); await sleep(300)
  const drawn = () => page.eval(() => [...document.querySelectorAll('.dt2-wb-root .dt2-dc')].map((el) => el.textContent).join(' '))
  const text = await drawn()
  check('板上画的就是题里那张：6 V、2 Ω、3 Ω、6 Ω 都标着', [/E[^。]*6 V/, /R1[^。]*2 Ω/, /R2[^。]*3 Ω/, /R3[^。]*6 Ω/].every((one) => one.test(text)), text.slice(0, 80))
  await both('c1-board')

  check('板上的图能自己动手', await press('.dt2-wb-root .dt2-dc', '自己试试')); await sleep(500)
  // 点中开关，断开它
  await page.eval(() => { const pad = document.querySelector('.dt2-dc-pad'); const part = pad.querySelector('[data-part="S"]'); part?.dispatchEvent(new MouseEvent('click', { bubbles: true })) }); await sleep(500)
  const own = () => page.eval(() => document.querySelector('.dt2-dc-pad')?.dataset.own ?? null)
  check('自己断开了开关，图上记着改过', /"id":"S"[^}]*"closed":false/.test(await own() ?? ''), String(await own()).slice(0, 120))
  await shot('c2-own')
  await click('[data-dt2-wb-act="interrupt"]'); await waitFor('[data-dt2-wb-question]', '举手面板')
  await fill('[data-dt2-wb-question] textarea, [data-dt2-wb-question] input', '我断开以后这里为什么变大了？'); await sleep(200)
  await page.eval(() => [...document.querySelectorAll('[data-dt2-wb-question] button')].find((el) => /^(发送|问|送出)/.test((el.innerText || el.title || el.ariaLabel || '').trim()))?.click())
  await until(async () => (await records()).some(({ rewired }) => rewired), '导师收到改过的图', signal, 15_000)
  const { rewired } = (await records()).find((one) => one.rewired)
  check('举手时，导师拿到的是我改过的那张：开关断开，R3 是 0.75 A', /0\.75/.test(rewired) && /"closed":false/.test(rewired), rewired.slice(0, 260))

  for (let i = 0; i < 80 && !(await $('[data-dt2-wb-end], .dt2-wb-end')) && !(await page.eval(() => [...document.querySelectorAll('.dt2-wb-root button')].some((el) => el.innerText.trim() === '做小测'))); i += 1) { await sleep(400); await page.eval(() => document.querySelector('.dt2-wb-dock[data-dt2-wb-phase="asking"]') && document.querySelector('.dt2-wb-root .dt2-choice:not(:disabled)')?.click()); await step('resume', 'just-listen', 'skip-ask', 'next-part', 'skip', 'play') }
  await shot('c3-after')
  check('讲完了，能直接去做小测', await press('.dt2-wb-root', '做小测'))
  await waitFor('[data-dt2-quiz-item] .dt2-dc[data-dc-mode="question"]', '小测第一题带着图', 40_000); await sleep(500)
  const figure = () => page.eval(() => document.querySelector('.dt2-dc[data-dc-mode="question"]')?.textContent ?? '')
  check('答题前：图上没有读数，也没有讲解', !/0\.5\s*A|1\.5\s*A|3\s*V/.test(await figure()) && !(await $('[data-dc-mode="explain"]')), (await figure()).slice(0, 100))
  await both('c4-question')
  await page.eval(() => [...document.querySelectorAll('.dt2-choice')].find((el) => el.innerText.includes('1.5 A')).click())
  await waitFor('[data-dc-mode="explain"]', '答完沿着图讲', 10_000); await sleep(600)
  check('答错以后：标出选的和对的，沿图一步步讲', /1\.5 A/.test(await $('.dt2-cq-answer[data-mark="wrong"]')) && /0\.5 A/.test(await $('.dt2-cq-answer[data-mark="right"]')) && Boolean(await $('[data-dc-step]')))
  await both('c5-explain')
  await click('[data-dt2-action="next-question"]'); await waitFor('.dt2-dc[data-dc-mode="question"]', '第二题也带图', 8000)
  await page.eval(() => [...document.querySelectorAll('.dt2-choice')].find((el) => el.innerText.includes('0.75 A')).click()); await sleep(500)
  await click('[data-dt2-action="next-question"]'); await sleep(500)
  check('不用图的题没有硬塞一张', !(await $('.dt2-dc[data-dc-mode="question"]')))
  await page.eval(() => [...document.querySelectorAll('.dt2-choice')].find((el) => el.innerText.includes('两端的电压')).click()); await sleep(500)
  await click('[data-dt2-action="next-question"]'); await sleep(900)
  check('看结果时，题图还在', (await page.eval(() => document.querySelectorAll('.dt2-dc').length)) >= 1)
  await shot('c6-result')
  const notes = await ask(`course/notes?sessionId=${id}`)
  check('存成文件的笔记里，题图写成人话', /题图里有：直流电源 E 6 V/.test(notes.markdown) && !/wires |source A1/.test(notes.markdown), notes.markdown.slice(notes.markdown.indexOf('题图里有'), notes.markdown.indexOf('题图里有') + 90))
  check('页面没有报错', (await page.eval(() => window.errs.length)) === 0, await page.eval(() => window.errs.join(' ; ')))
} catch (error) { broken = error; await shot('broken').catch(() => {}) }
await finish(broken)
