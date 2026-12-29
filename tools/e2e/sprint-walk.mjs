/**
 * 速通复习：开头选哪一种、问有几小时、结果只分「这次过」和「先放下」；没学过的人不答题直接看单子；先放下的写在考前那一页最后。
 * 用法同 `review-walk.mjs`。参数 `fresh`：走没学过的那一条。
 */
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { $, check, click, fill, finish, media, overflow, page, records, shot, signal, size, toHome, waitFor } from './lib/walk.mjs'

const fresh = process.argv[2] === 'fresh'
const mark = fresh ? 'n' : 's'
const course = async () => (await page.eval(async () => (await fetch(`/diagnostic-tutor/course/state?sessionId=${document.querySelector('[data-dt2-session]').dataset.dt2Session}`)).json())).view
const calls = async (name) => (await records()).filter(({ action }) => action.name === name).length
const dark = async (on) => { await media(on ? 'dark' : 'light'); await page.eval((want) => { if (want) document.body.setAttribute('data-ds-dark-theme', ''); else document.body.removeAttribute('data-ds-dark-theme') }, on); await sleep(300) }
const narrow = async (name) => { await size(560); await sleep(600); await shot(name); const wide = await overflow(); check(`窄屏不横着溢出：${name}`, wide.length === 0, JSON.stringify(wide)); await size(1360); await sleep(400) }
const rows = () => page.eval(() => Object.fromEntries([...document.querySelectorAll('[data-dt2-row]')].map((el) => [el.dataset.dt2Row, [...el.querySelectorAll('[data-dt2-strip]')].map((one) => one.dataset.dt2Strip).join()])))
const question = () => $('.dt2-grill-q')
const pick = async (word) => {
  const before = await question()
  await page.eval((text) => [...document.querySelectorAll('.dt2-choice')].find((el) => el.innerText.includes(text)).click(), word)
  await until(async () => (await question()) !== before, `选「${word}」以后换下一题`, signal, 20_000); await sleep(250)
}

let broken
try {
  await toHome()
  await page.eval(() => { const speak = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { u.volume = 0; speak(u) } })
  await shot(`${mark}0-home`)
  await fill('textarea[name="topic"]', '高数上期末'); await page.eval(() => document.querySelector('input[name="kind"][value="review"]').click())
  await sleep(200); await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '标准题', 40_000); await sleep(400)
  check('头一句问是哪一种，各说一句差在哪', /这次怎么复习[\s\S]*普通复习[\s\S]*时间够[\s\S]*速通复习[\s\S]*先放下/.test(await $('.dt2-grill')))
  await shot(`${mark}1-which`)
  if (!fresh) { await dark(true); await shot('s1-dark'); await dark(false); await narrow('s1-narrow') }
  await pick('速通复习'); check('后面一共 5 题', (await $('.dt2-grill')).includes('第 2 题，共 5 题')); await pick('明天')
  check('问一共有几小时', (await question()).includes('一共能拿出几小时')); await shot(`${mark}2-hours`)
  await pick('大约 1 小时'); await pick(fresh ? '没学过' : '忘光了'); await pick('及格就行')
  if (!fresh) {
    await waitFor('[data-dt2-course="gauge"]', '看看忘了多少', 40_000)
    const { blocks } = (await course()).course.gauge
    for (const how of ['right', 'wrong', 'lost', 'wrong', 'right']) {
      const id = await page.eval(() => document.querySelector('[data-dt2-block]')?.dataset.dt2Block)
      const { right, options } = blocks.find((one) => one.id === id)
      await page.eval((at) => document.querySelectorAll('.dt2-choice')[at].click(), how === 'lost' ? options.length : how === 'right' ? right : (right + 1) % options.length)
      await until(async () => (await page.eval(() => document.querySelector('[data-dt2-block]')?.dataset.dt2Block)) !== id, '下一块', signal, 8000); await sleep(200)
      if (await $('[data-dt2-course="gauge-result"]')) break
    }
  }
  await waitFor('[data-dt2-course="gauge-result"]', '先过哪几块', 40_000); await sleep(700)
  check(fresh ? '没学过的一道都不问' : '学过的先看看忘了多少', (await course()).course.gauge.blocks.some(({ said }) => said !== undefined) !== fresh)
  check('只分「这次过」和「先放下」，写着几分', /先过这 \d 块[\s\S]*这次过[\s\S]*值 \d+ 分[\s\S]*先放下/.test(await $('.dt2-gauge')), JSON.stringify(await rows()))
  if (fresh) check('不说「忘光了」', !/忘光了|没答/.test(await $('.dt2-gauge')))
  await shot(`${mark}3-list`); await dark(true); await shot(`${mark}3-dark`); await dark(false); await narrow(`${mark}3-narrow`)
  const before = await rows()
  const swap = before.now.split(',').at(-1)
  await click(`[data-dt2-strip="${swap}"] button`); await sleep(400); await shot(`${mark}4-open`)
  await click(`[data-dt2-strip="${swap}"] [data-dt2-move="later"]`)
  await until(async () => (await rows()).later.includes(swap), '先放下', signal, 5000); await sleep(300); await shot(`${mark}5-swapped`)
  const chosen = (await rows()).now
  await click('[data-dt2-action="settle-gauge"]'); await sleep(250); await shot(`${mark}6-planning`)

  await waitFor('[data-dt2-action="confirm-plan"]', '课排好了', 40_000)
  const { lessons } = await course()
  check('照这个先后排的，先放下的没排', lessons.flatMap((one) => one.blocks).join() === chosen && (await calls('course_ask')) === 0, lessons.map(({ title, depth }) => `${title}=${depth}`).join(' / '))
  check('路线上写着是速通', (await $('.dt2-route-kind')).includes('速通复习')); await sleep(400); await shot(`${mark}7-route`)
  if (fresh) {
    await click('[data-dt2-action="confirm-plan"]:not(:disabled)')
    await click('.dt2-lesson[data-state="now"] [data-dt2-open]')
    await waitFor('[data-dt2-wb-act="play"]', '第一节备好了', 30_000); await click('[data-dt2-wb-act="play"]')
    await waitFor('[data-dt2-wb-quick]', '快慢按钮'); await sleep(900); await shot('n8-lesson')
    check('没学过的也有快点、慢点、来一道', (await $('[data-dt2-wb-quick]')).replace(/\s+/g, '|') === '这块我会，快点|没跟上，慢点|来一道')
    for (let i = 0; i < 60 && !(await $('[data-dt2-wb-end]')); i += 1) {
      await page.eval(() => {
        if (document.querySelector('.dt2-wb-dock[data-dt2-wb-phase="asking"]')) document.querySelector('.dt2-wb-root .dt2-choice:not(:disabled)')?.click()
        for (const act of ['resume', 'skip', 'next-part', 'just-listen']) { const el = document.querySelector(`[data-dt2-wb-act="${act}"]`); if (el && !el.disabled && el.getClientRects().length) { el.click(); return } }
      }); await sleep(350)
    }
    check('这一节过完了', Boolean(await $('[data-dt2-wb-end]')))
    await click('[data-dt2-action="route"]'); await sleep(400); await click('[data-dt2-action="notes"]'); await waitFor('[data-dt2-exam-page]', '考前这一页'); await sleep(500); await shot('n9-page')
    const page9 = await page.eval(() => [...document.querySelectorAll('[data-dt2-exam-page] li')].map((el) => el.hasAttribute('data-later')))
    check('考前这一页：过了的在前，先放下的在后，写明没过', page9[0] === false && page9.at(-1) === true && (await $('[data-dt2-exam-page]')).includes('没过，只看第一步'), JSON.stringify(page9))
  }
  check('页面没有报错', (await page.eval(() => window.errs.length)) === 0, await page.eval(() => window.errs.join(' ; ')))
} catch (error) { broken = error }
await finish(broken)
