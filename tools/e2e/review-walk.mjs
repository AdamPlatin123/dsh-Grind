/**
 * 复习备考从头走到尾：先看看忘了多少（一块一道，只问第一步）、分成三堆自己挪、照着排课、导师带着过、说慢点和快点、来一道、过完看考前那一页。
 * 先用 `run-m1.sh --mock` 起好宿主，再运行 `DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/review-walk.mjs`。
 */
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { $, check, click, fill, finish, media, overflow, page, records, shot, signal, size, toHome, waitFor } from './lib/walk.mjs'

const course = async () => (await page.eval(async () => (await fetch(`/diagnostic-tutor/course/state?sessionId=${document.querySelector('[data-dt2-session]').dataset.dt2Session}`)).json())).view
const calls = async (name) => (await records()).filter(({ action }) => action.name === name).length
const dark = async (on) => { await media(on ? 'dark' : 'light'); await page.eval((want) => { if (want) document.body.setAttribute('data-ds-dark-theme', ''); else document.body.removeAttribute('data-ds-dark-theme') }, on); await sleep(300) }
const narrow = async (name) => { await size(560); await sleep(600); await shot(name); const wide = await overflow(); check(`窄屏不横着溢出：${name}`, wide.length === 0, JSON.stringify(wide)); await size(1360); await sleep(400) }
const heaps = () => page.eval(() => Object.fromEntries([...document.querySelectorAll('[data-dt2-heap]')].map((el) => [el.dataset.dt2Heap, [...el.querySelectorAll('[data-dt2-strip]')].map((one) => one.dataset.dt2Strip)])))
/** 一直往后听，直到 test 成立。 */
const listen = async (test, label, turns = 60) => {
  // 停下来问的那一句，选头一个；别的按钮从最该点的点起
  for (let i = 0; i < turns && !(await test()); i += 1) { await page.eval(() => document.querySelector('.dt2-wb-dock[data-dt2-wb-phase="asking"]') && document.querySelector('.dt2-wb-root .dt2-choice:not(:disabled)')?.click()); for (const act of ['resume', 'skip', 'next-part', 'just-listen']) if (await page.eval((sel) => { const el = document.querySelector(sel); return Boolean(el && !el.disabled && el.getClientRects().length) }, `[data-dt2-wb-act="${act}"]`)) { await click(`[data-dt2-wb-act="${act}"]`); break } await sleep(350) }
  if (!(await test())) throw new Error(`没走到：${label}`)
}
const block = () => page.eval(() => document.querySelector('[data-dt2-block]')?.dataset.dt2Block)
const say = () => page.eval(() => { const speak = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { u.volume = 0; speak(u) } })

let broken
try {
  await toHome(); await say()
  await fill('textarea[name="topic"]', '高数上期末'); await page.eval(() => document.querySelector('input[name="kind"][value="review"]').click())
  await sleep(200); await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '标准题', 40_000)
  for (let i = 0; i < 8 && (await $('[data-dt2-batch="basics"]')); i += 1) { await click('[data-dt2-batch="basics"] [data-dt2-action="you-decide"]'); await sleep(400) }
  await waitFor('[data-dt2-course="gauge"]', '看看忘了多少', 40_000); await sleep(400)
  check('趁他答标准题，题已经出好了；不出别的摸底题', (await calls('course_gauge')) === 1 && (await calls('course_ask')) === 0)
  check('先说清不是考试；最后一项是想不起来了', (await $('.dt2-grill-say')).includes('不是考试，不打分') && (await page.eval(() => [...document.querySelectorAll('.dt2-choice')].at(-1).innerText)).includes('想不起来了'))
  await shot('g1-first'); await dark(true); await shot('g1-dark'); await dark(false); await narrow('g1-narrow')

  const { blocks } = (await course()).course.gauge
  /** 选对的、选错的，还是想不起来。 */
  const reply = async (id, how) => {
    await until(async () => (await block()) === id, `问到 ${id}`, signal, 8000); await sleep(250)
    const { right, options } = blocks.find((one) => one.id === id)
    await page.eval((at) => document.querySelectorAll('.dt2-choice')[at].click(), how === 'lost' ? options.length : how === 'right' ? right : (right + 1) % options.length)
    await sleep(420)
  }
  await reply('b1', 'right'); await reply('b2', 'wrong'); await reply('b3', 'lost')
  await until(async () => (await block()) === 'b6', '跳过靠它的两块', signal, 8000)
  check('不定积分想不起来：靠它的两块不问了，说一声', /「定积分换元.*「旋转体体积/.test(await $('[data-dt2-passed]')), await $('[data-dt2-passed]'))
  await sleep(300); await shot('g2-passed')
  await click('[data-dt2-action="previous"]'); await until(async () => (await block()) === 'b3', '回到上一块', signal, 5000)
  await reply('b3', 'lost'); await reply('b6', 'right'); await reply('b7', 'wrong')
  await waitFor('[data-dt2-course="gauge-result"]', '分好了堆'); await sleep(700)
  check('分成三堆', JSON.stringify(await heaps()) === JSON.stringify({ kept: ['b1', 'b6'], rusty: ['b2', 'b7'], lost: ['b3', 'b4', 'b5'] }), JSON.stringify(await heaps()))
  await shot('g3-heaps')
  await click('[data-dt2-strip="b2"] button'); await sleep(400); await shot('g4-open')
  check('点开：当时选了什么、第一步是什么、为什么', /你选的[\s\S]*第一步[\s\S]*y/.test(await $('[data-dt2-strip="b2"]')))
  await dark(true); await shot('g4-dark'); await dark(false); await narrow('g4-narrow')
  await click('[data-dt2-strip="b5"] button'); await click('[data-dt2-strip="b5"] [data-dt2-move="out"]')
  await until(async () => (await heaps()).out?.length === 1, '挪到不考', signal, 5000)
  check('不考的那块不占时间', (await $('.dt2-gauge-foot')).includes('大约'), await $('.dt2-gauge-foot'))
  await shot('g5-moved')
  await click('[data-dt2-action="settle-gauge"]'); await sleep(250); await shot('g6-planning')

  await waitFor('[data-dt2-action="confirm-plan"]', '课排好了', 40_000)
  const { lessons } = await course()
  check('漏了一块被退回，补全了才排好；不考的没排', (await calls('course_plan')) === 2 && lessons.flatMap((one) => one.blocks).sort().join() === 'b1,b2,b3,b4,b6,b7', lessons.map(({ title, depth, blocks: own }) => `${title}=${depth}:${own}`).join(' / '))
  check('没有测试课，一节只有一种深浅', lessons.every(({ kind, depth }) => kind === 'lesson' && depth))
  await sleep(400); await shot('g7-route'); await narrow('g7-narrow')
  await click('[data-dt2-action="confirm-plan"]:not(:disabled)')
  await click('.dt2-lesson[data-state="now"] [data-dt2-open]')
  await waitFor('[data-dt2-wb-act="play"]', '第一节备好了', 30_000); await click('[data-dt2-wb-act="play"]')
  await waitFor('[data-dt2-wb-quick]', '快慢按钮'); await sleep(900)
  check('讲的时候随时能说快点、慢点、来一道', (await $('[data-dt2-wb-quick]')).replace(/\s+/g, '|') === '这块我会，快点|没跟上，慢点|来一道', await $('[data-dt2-wb-quick]'))
  await listen(() => page.eval(() => Boolean(document.querySelector('.dt2-wb-group .dt2-choice, [data-dt2-wb-ask]'))), '停下来问一句'); await sleep(500); await shot('h1-lesson')
  await dark(true); await shot('h1-dark'); await dark(false); await narrow('h1-narrow')
  await click('[data-dt2-wb-quick-act="slower"]')
  await waitFor('.dt2-wb-group-answer', '拆小了再讲', 30_000); await sleep(900); await shot('h2-slower')
  check('没跟上：导师收到这句话，拆小了再讲', (await $('.dt2-wb-group-answer')).length > 0)
  await until(async () => (await $('[data-dt2-wb-quick]')) !== null, '接着上课', signal, 20_000).catch(() => {})
  await listen(() => page.eval(() => document.querySelector('[data-dt2-wb-quick-act="faster"]')?.disabled === false), '又能说快点')
  await click('[data-dt2-wb-quick-act="faster"]')
  await until(async () => (await course()).lessons[0].pace === 'kept', '这一节改成一带而过', signal, 10_000)
  await until(async () => (await $('[data-dt2-wb-quick]'))?.includes('后面只留一段收尾'), '说一声好', signal, 5000)
  await until(async () => (await calls('whiteboard_teach')) >= 4, '导师写了一段收尾', signal, 20_000)
  await sleep(300); await shot('h3-faster')
  await listen(() => $('[data-dt2-wb-end]').then(Boolean), '这一节过完'); await sleep(800); await shot('h4-end')
  check('讲完就算过完：主按钮接下一节，来一道随他', /这一节过完了[\s\S]*接着过「[\s\S]*来一道自己做/.test(await $('[data-dt2-wb-end]')))
  const [first, second] = (await course()).lessons
  check('第一节算过完了；第二节的开头已经备好', first.done && second.started !== undefined, JSON.stringify({ done: first.done, started: second.started, ready: second.ready }))

  await page.eval(() => [...document.querySelectorAll('[data-dt2-wb-end] button')].find((el) => el.textContent.includes('来一道自己做')).click())
  await waitFor('.dt2-quiz-card .dt2-choice', '出了一道', 30_000); await sleep(400); await shot('h5-one')
  check('只出一道', (await course()).lessons[0].quiz.items.length === 1)
  await click('.dt2-quiz-card .dt2-choice'); await sleep(500)
  if (await $('[data-dt2-action="next-question"]')) await click('[data-dt2-action="next-question"]')
  await waitFor('[data-dt2-quiz-result]', '看对错'); await sleep(400); await shot('h6-one-done')
  await click('[data-dt2-action="route"]'); await sleep(500); await shot('h7-route')
  await click('[data-dt2-lesson="l1"]'); await sleep(300)
  check('课表上写着过完了，还是当时那一堆', /不定积分[\s\S]*忘光了[\s\S]*过完了 · 自己做了 1 道/.test(await $('.dt2-route')), (await $('.dt2-route')).slice(0, 200))
  await click('[data-dt2-lesson="l2"]'); await sleep(300)

  for (let left = lessons.length - 1; left > 0; left -= 1) {
    await until(() => page.eval(() => document.querySelector('.dt2-lesson[data-state="now"] [data-dt2-open]')?.disabled === false), '下一节能打开', signal, 20_000)
    await click('.dt2-lesson[data-state="now"] [data-dt2-open]')
    await waitFor('[data-dt2-wb-act="play"]', '下一节备好了', 30_000); await click('[data-dt2-wb-act="play"]'); await sleep(400)
    await listen(() => $('[data-dt2-wb-end]').then(Boolean), '又过完一节', 90)
    if (left === 1) { await sleep(600); await shot('i1-last-end') }
    if (left > 1) { await click('[data-dt2-action="route"]'); await sleep(400) }
  }
  check('最后一节讲完，主按钮是考前这一页', (await $('[data-dt2-wb-end]')).includes('考前这一页'))
  await click('[data-dt2-wb-end] [data-dt2-wb-act="review"]'); await waitFor('[data-dt2-exam-page]', '考前这一页'); await sleep(600); await shot('i2-page')
  check('考前这一页：六块都有，写着当时弄混了什么', (await page.eval(() => document.querySelectorAll('[data-dt2-exam-page] li').length)) === 6 && (await $('[data-dt2-exam-page]')).includes('当时选成了'))
  await dark(true); await shot('i2-dark'); await dark(false); await narrow('i2-narrow')
  await click('[data-dt2-action="route"]'); await sleep(600); await shot('i3-finished')
  check('照实说：过一遍不等于自己做得出来', /整门过了一遍[\s\S]*自己做得出来还差一步/.test(await $('.dt2-route')))
  check('页面没有报错', (await page.eval(() => window.errs.length)) === 0, await page.eval(() => window.errs.join(' ; ')))
} catch (error) { broken = error }
await finish(broken)
