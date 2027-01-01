/**
 * 带着往年卷子来备考，从头走到尾：三份一起拖进主页、程序剪题、导师分考点、学习者自己挑和换、照着挑的排课、真题上白板、照着真题出小测。
 * 先用 `DTUTOR_MOCK_SEES=1 run-m1.sh --mock` 起好宿主，再运行 `DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/exam-walk.mjs`。卷子是现做的，见 `lib/heat-exam.mjs`。
 */
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { printBook } from './lib/heat-book.mjs'
import { EXAMS, printExams, topicsIn } from './lib/heat-exam.mjs'
import { $, check, circleIt, click, finish, media, mouse, overflow, page, records, root, shot, signal, size, toHome, waitFor, whole } from './lib/walk.mjs'

const [book, ...exams] = await Promise.all([printBook(join(root, 'book')), printExams(join(root, 'papers'))]).then(([one, more]) => [one, ...more])
const drag = (type, x, y, files) => page.send('Input.dispatchDragEvent', { type, x, y, data: { items: [], files, dragOperationsMask: 1 } })
const boxOf = (selector) => page.eval((sel) => { const { left, top, width, height } = document.querySelector(sel).getBoundingClientRect(); return { x: left, y: top, w: width, h: height } }, selector)
const drop = async (files) => { const { x, y, w, h } = await boxOf('[data-dt2-form="new-topic"]'); for (const type of ['dragEnter', 'dragOver', 'drop']) await drag(type, x + w / 2, y + Math.min(h / 2, 200), files) }
const skipTo = async (test, label) => { for (let i = 0; i < 24 && !(await test()); i += 1) { if (await $('[data-dt2-wb-act="skip"]')) await click('[data-dt2-wb-act="skip"]'); await sleep(350) } if (!(await test())) throw new Error(`没等到：${label}`) }
const dark = async (on) => { await media(on ? 'dark' : 'light'); await page.eval((want) => { if (want) document.body.setAttribute('data-ds-dark-theme', ''); else document.body.removeAttribute('data-ds-dark-theme') }, on); await sleep(400) }
const piles = () => page.eval(() => [...document.querySelectorAll('[data-dt2-pile]')].map((el) => ({ id: el.dataset.dt2Pile, name: el.querySelector('.dt2-pile-name').innerText, times: Number(el.dataset.times), on: el.dataset.on === 'true', high: Math.round(el.querySelector('.dt2-heap').getBoundingClientRect().height), foot: Math.round(el.querySelector('.dt2-pile-open').getBoundingClientRect().bottom) })))
/** 剪下来的图都画好了。 */
const drawn = (within) => until(() => page.eval((sel) => { const all = [...document.querySelectorAll(`${sel} .dt2-clip-piece`)]; return all.length > 0 && all.every((el) => el.dataset.state === 'ready' && (!el.querySelector('img') || el.querySelector('img').complete)) }, within), `剪下来的题画好了（${within}）`, signal, 40_000)
/** 印了多少题、每个考点几题：拿编卷子时写的来对，不拿程序自己数的对自己。 */
const printed = EXAMS.flatMap(({ papers }) => papers)
const want = Object.entries(printed.flatMap(topicsIn).reduce((sum, topic) => ({ ...sum, [topic]: (sum[topic] ?? 0) + 1 }), {})).sort(([, a], [, b]) => b - a)

let broken
try {
  await toHome()
  await page.eval(() => { const speak = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { u.volume = 0; speak(u) } })
  await page.eval(() => document.querySelector('[data-dt2-form="new-topic"]').scrollIntoView({ block: 'center' }))
  await drop([...exams, book])
  await until(() => page.eval(() => document.querySelectorAll('[data-dt2-paper="ready"]').length === 4), '四份都读好了', signal, 60_000)
  await drawn('.dt2-snips')
  const cards = await page.eval(() => [...document.querySelectorAll('[data-dt2-paper]')].map((el) => ({ name: el.querySelector('b').title, role: el.querySelector('.dt2-seg [aria-pressed="true"]')?.dataset.dt2Role, found: Number(el.querySelector('[data-dt2-snips]')?.dataset.dt2Snips ?? -1), text: el.querySelector('.dt2-snips p')?.innerText ?? '' })))
  check('三份认成往年卷子，课本还是教材', cards.map(({ role }) => role).join() === 'exam,exam,exam,book', cards.map(({ name, role }) => `${name}=${role}`).join(' / '))
  check('印了几道就剪出几道', EXAMS.every(({ papers }, i) => cards[i].found === papers.flatMap(topicsIn).length) && cards[2].text.includes('2 张卷子'), cards.map(({ text }) => text).join(' / '))
  check('学法先替他选成复习备考，他能改', await page.eval(() => document.querySelector('.dt2-kind input:checked').value) === 'review')
  await page.eval(() => document.querySelector('[data-dt2-paper]').scrollIntoView({ block: 'start' }))
  await shot('70-home-exams')
  await page.eval(() => [...document.querySelectorAll('[data-dt2-role="book"]')][0].click())
  await sleep(300)
  check('猜错了学习者一点就改：变成勾章节', await page.eval(() => !document.querySelector('[data-dt2-paper]').querySelector('.dt2-snips')))
  await page.eval(() => [...document.querySelectorAll('[data-dt2-role="exam"]')][0].click())
  await page.eval(() => document.querySelector('[data-dt2-paper]:last-child [data-dt2-action="tick-all"]').click())
  await sleep(300)
  check('带了卷子，课本一章不勾也能开始', (await page.eval(() => document.querySelector('[data-dt2-form="new-topic"]').dataset.ready)) === 'true' && (await $('[data-dt2-paper]:last-child')).includes('整本都带上'))
  await size(560); await sleep(500); await shot('70-home-narrow'); check('窄屏：主页不横着溢出', (await overflow()).length === 0, JSON.stringify(await overflow())); await size(1360); await sleep(300)
  await page.eval(() => document.querySelector('[data-dt2-paper]:last-child').scrollIntoView({ block: 'end' }))
  await shot('70-home-book')

  await click('[data-dt2-action="start-topic"]')
  // 宿主刚起来，头一个对话开得慢
  await waitFor('[data-dt2-batch="basics"]', '摸底第一题', 40_000)
  const id = await page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)
  const course = async () => (await page.eval(async (one) => (await fetch(`/diagnostic-tutor/course/state?sessionId=${one}`)).json(), id)).view.course
  const own = await course()
  check('四张卷子各编各的号，题目用课本和卷子的名字', own.exam.papers.map(({ key, questions }) => `${key}${questions.length}`).join() === 'a12,b10,c6,d6' && own.topic === '《热学小课本》和 4 张往年卷子', `${own.topic} ${own.exam.papers.map(({ key, name, questions }) => `${key}=${name}(${questions.length})`).join(' ')}`)
  for (let i = 0; i < 6 && (await $('[data-dt2-batch="basics"]')); i += 1) { await click('[data-dt2-batch="basics"] [data-dt2-action="you-decide"]'); await sleep(400) }
  await waitFor('[data-dt2-course="piles"]', '题分好了', 40_000)
  await drawn('.dt2-desk')
  const asked = (await records()).filter(({ action }) => action.kind === 'tool').map(({ action }) => action.name)
  check('导师翻完三份才分；漏了两题被退回，补全了才算', asked.filter((name) => name === 'book_read').length >= 3 && asked.filter((name) => name === 'course_topics').length === 2 && !asked.includes('course_ask'), asked.join(' → '))
  const first = await piles()
  check('次数和编卷子时写的一样，考得多的在前', JSON.stringify(first.map(({ name, times }) => [name, times]).sort()) === JSON.stringify([...want].sort()) && first.every(({ times }, i) => i === 0 || times <= first[i - 1].times), first.map(({ name, times }) => `${name}×${times}`).join(' '))
  check('考得多的那一摞更高，同一排站在一条线上', first.every(({ high, times }, i) => i === 0 || times === first[i - 1].times || high < first[i - 1].high) && new Set(first.slice(0, 5).map(({ foot }) => foot)).size === 1, first.map(({ high, foot }) => `${high}/${foot}`).join(' '))
  check('写明次数是数出来的，不说下次考什么', (await $('.dt2-piles .dt2-route-foot')).includes('下次考什么，没人知道'))
  await shot('71-piles')

  await click('[data-dt2-pile="t1"] .dt2-pile-open')
  await waitFor('[data-dt2-spread="t1"]', '摊开一摞')
  await drawn('[data-dt2-spread]')
  await sleep(700)
  const clips = await page.eval(() => [...document.querySelectorAll('[data-dt2-spread] [data-dt2-clip]')].map((el) => ({ id: el.dataset.dt2Clip, name: el.querySelector('b').innerText, high: Math.round(el.querySelector('.dt2-clip').getBoundingClientRect().height) })))
  check('摊开看得到每一道，写着是哪张卷子第几题', clips.length === first[0].times && clips.some(({ name }) => name === '2022 年第 10 题') && clips.some(({ name }) => /^2023 年第.大题第 \d 题$/.test(name)), clips.map(({ name }) => name).join('、'))
  check('题里的图一起剪下来：带图的那道比只有字的高出一截', clips.find(({ name }) => name === '2022 年第 10 题').high > 150, clips.map(({ name, high }) => `${name}=${high}`).join(' '))
  await page.eval(() => document.querySelector('[data-dt2-spread]').scrollIntoView({ block: 'start' }))
  await shot('72-spread')

  // 放错了，换一摞
  const last = clips.at(-1).id
  await page.eval((one) => { const el = document.querySelector(`[data-dt2-clip="${one}"] select`); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, el.options[1].value); el.dispatchEvent(new Event('change', { bubbles: true })) }, last)
  await until(async () => (await piles()).find(({ id: one }) => one === 't1').times === first[0].times - 1, '换走一道，这一摞少一次', signal, 8000)
  const after = await piles()
  check('换一摞：这边少一次，那边多一次', after.reduce((sum, { times }) => sum + times, 0) === first.reduce((sum, { times }) => sum + times, 0), after.map(({ name, times }) => `${name}×${times}`).join(' '))
  await click('[data-dt2-spread] header .dt2-btn-icon')
  await page.eval((one) => document.querySelector(`[data-dt2-pile="${one}"] input`).click(), after.at(-1).id)
  await sleep(400)
  check('自己挑：点掉一摞，按钮上的数跟着变', (await $('[data-dt2-action="pick-piles"]')).includes(`${after.length - 1} 摞`), await $('[data-dt2-action="pick-piles"]'))
  await page.eval(() => { document.querySelector('.dt2-course').scrollTop = 0 })
  await shot('73-picked')
  await dark(true); await shot('73-dark'); await dark(false)
  await size(560); await sleep(600); await drawn('.dt2-desk'); await shot('73-narrow'); check('窄屏：考点页不横着溢出', (await overflow()).length === 0, JSON.stringify(await overflow())); await size(1360); await sleep(400)
  await click('[data-dt2-action="pick-piles"]')

  // 挑好了，每个考点问一道第一步，看看还记得多少；没挑的那一摞不问
  await waitFor('[data-dt2-course="gauge"]', '看看忘了多少', 40_000)
  check('只问挑了的考点', (await $('.dt2-grill-top')).includes(`共 ${after.length - 1} 块`), await $('.dt2-grill-top'))
  await shot('73-gauge')
  await page.eval(() => [...document.querySelectorAll('.dt2-choice')].at(-1).click())
  await until(async () => (await $('[data-dt2-action="previous"]')) !== null, '下一个考点', signal, 8000); await sleep(300)
  await click('[data-dt2-action="skip-gauge"]')
  await waitFor('[data-dt2-course="gauge-result"]', '分好了堆')
  check('想不起来的是忘光了，没答的按有点忘', await page.eval(() => [...document.querySelectorAll('[data-dt2-heap]')].map((el) => el.dataset.count).join()) === `0,${after.length - 2},1`)
  await click('[data-dt2-action="settle-gauge"]')

  await waitFor('[data-dt2-action="confirm-plan"]', '课排好了', 40_000)
  const plans = (await records()).filter(({ action }) => action.name === 'course_plan').length
  const route = await course()
  check('少排一个考点被退回；挑了的都有课，没挑的没有', plans === 2 && route.plan.lessons.flatMap(({ exam }) => exam).sort().join() === [...route.exam.picked].sort().join() && route.exam.picked.length === after.length - 1, `${plans} 次 ${route.plan.lessons.map(({ exam }) => exam).join(' ')}`)
  check('路线上写着这个考点考过几次', /这 4 张卷子里考过 \d+ 次/.test(await $('[data-dt2-asked]')), await $('[data-dt2-asked]'))
  await shot('74-route')
  await click('[data-dt2-asked] [data-dt2-topic]')
  await waitFor('[data-dt2-spread]', '从路线回到那一摞')
  check('从路线点考点：直接摊开那一摞；没改就没有改路线的按钮', !(await $('[data-dt2-action="pick-piles"]')) && (await $('.dt2-bar-title')) === '考点', await $('.dt2-bar-title'))
  await shot('75-back-to-pile')
  await click('[data-dt2-action="route"]')
  await click('[data-dt2-action="confirm-plan"]:not(:disabled)')
  await click('.dt2-lesson[data-state="now"] [data-dt2-open]')
  await waitFor('[data-dt2-wb-act="play"]', '第一段备好了', 30_000)
  await click('[data-dt2-wb-act="play"]')
  await waitFor('[data-dt2-exam][data-dt2-page="ready"] img', '真题上了白板', 30_000)
  check('真题在白板上露全了，右边没被盖住', await whole())
  check('写着是哪张卷子第几题', (await $('.dt2-wb-exam figcaption')).includes('2022 年第 10 题'), await $('.dt2-wb-exam figcaption'))
  await skipTo(() => page.eval(() => document.querySelectorAll('.dt2-wb-exam .dt2-wb-hl').length > 0), '导师划了题里的字')
  await sleep(700)
  await shot('76-exam-on-board')
  const off = await page.eval(async () => {
    const paper = document.querySelector('.dt2-wb-exam .dt2-wb-page-paper')
    const { page: sheet } = await (await fetch(`/diagnostic-tutor/book/page?id=${paper.dataset.book}&no=${paper.dataset.no}`)).json()
    const line = sheet.lines.find(({ runs }) => runs.map(([, , text]) => text).join('').includes('房间里变凉'))
    const [box, mark] = [paper.getBoundingClientRect(), document.querySelector('.dt2-wb-exam .dt2-wb-hl').getBoundingClientRect()]
    return Math.round(Math.abs(mark.top + mark.height / 2 - (box.top + (line.y + line.h / 2) * box.height)))
  })
  check('荧光笔划在那几个字上', off <= 4, `差 ${off} 像素`)
  check('圈的字题里没有：退回去，照抄对了才上板', (await records()).filter(({ action }) => action.name === 'whiteboard_teach' && action.args.lesson === 'l1').length === 2)
  await skipTo(() => page.eval(() => document.querySelectorAll('.dt2-wb-exam .dt2-wb-stroke').length > 0), '导师圈了第二问')
  await sleep(900)
  // 圈题里的图
  await click('[data-dt2-wb-act="circle"]')
  await page.eval(() => document.querySelector('.dt2-wb-exam').scrollIntoView({ block: 'center' }))
  await sleep(500)
  const view = await boxOf('.dt2-wb-exam .dt2-wb-page-view')
  const [cx, cy, rx, ry] = [view.x + view.w * 0.5, view.y + view.h * 0.68, view.w * 0.32, view.h * 0.26]
  const at = (i) => { const turn = -2 + (i / 28) * Math.PI * 2.02; return [cx + Math.cos(turn) * rx, cy + Math.sin(turn) * ry] }
  await mouse('mousePressed', ...at(0)); for (let i = 1; i <= 28; i += 1) await mouse('mouseMoved', ...at(i)); await mouse('mouseReleased', ...at(28))
  await waitFor('[data-dt2-wb-caught]', '认出圈住了什么')
  await sleep(500)
  await shot('77-circle-figure')
  check('学习者圈题里的图：认得出圈的是一块图', /这道题里，下面的那一块/.test(await $('[data-dt2-wb-caught]')), await $('[data-dt2-wb-caught]'))
  await page.eval(() => [...document.querySelectorAll('button')].find((el) => el.textContent.trim() === '不问了')?.click())
  await waitFor('[data-dt2-wb-act="circle"]', '收起了笔')
  const caught = await circleIt('.dt2-wb-exam .dt2-wb-hl')
  check('圈题里的几个字：认得出，圈描在字上', caught.words.includes('变凉') && caught.off < 14, JSON.stringify(caught))
  await click('[data-dt2-wb-way="这是什么意思？"]')
  await waitFor('.dt2-wb-group-answer', '导师的回答', 30_000)
  const state = (await records()).findLast(({ action, circled }) => action.name === 'whiteboard_teach' && circled)?.circled ?? ''
  check('导师收到的是哪道题上的哪句话', /question a10 of the past papers/.test(state), state.slice(0, 260))
  await skipTo(() => page.eval(() => document.querySelectorAll('.dt2-wb-exam .dt2-wb-stroke').length > 1), '回答时又在题上划了线')
  await dark(true); await shot('78-dark'); await dark(false)
  await size(620); await sleep(700); await shot('78-narrow'); check('窄屏：真题不横着溢出', (await overflow()).length === 0, JSON.stringify(await overflow())); await size(1360); await sleep(400)

  const shared = await page.eval(async () => {
    const reply = await fetch('/diagnostic-tutor/share/lesson', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: document.querySelector('[data-dt2-wb-session]').dataset.dt2WbSession }) })
    const text = JSON.stringify(JSON.parse(new DOMParser().parseFromString(await reply.text(), 'text/html').getElementById('lesson').textContent))
    return { status: reply.status, picture: /image\/png;base64/.test(text), text: text.includes('为什么曲线前面陡') || text.includes('随时间的变化如图'), named: text.includes('2022 年第 10 题') }
  })
  check('存成网页：写着是哪道题，卷子的图和原文都不带', shared.status === 200 && !shared.picture && !shared.text && shared.named, JSON.stringify(shared))

  // 讲完做小测：答完才说照着哪一题出的
  await skipTo(() => $('[data-dt2-wb-act="review"], [data-dt2-wb-act="to-quiz"]').then(Boolean), '这一节讲完').catch(() => {})
  await click('[data-dt2-mode="quiz"]')
  // 带着过的课不催着做题，点了才出
  await click('[data-dt2-action="ask-quiz"]')
  await waitFor('.dt2-quiz-card .dt2-choice', '小测', 40_000)
  check('答之前不说照着哪一题出的', !(await $('[data-dt2-like]')))
  await click('.dt2-quiz-card .dt2-choice')
  await waitFor('[data-dt2-like]', '答完说明照着哪一题')
  await click('[data-dt2-action="see-original"]')
  await drawn('[data-dt2-like]')
  await sleep(400)
  check('点开就看到原题', (await $('[data-dt2-like]')).includes('2022 年第 1 题'), await $('[data-dt2-like]'))
  await shot('79-quiz-like')
  check('页面没有报错', (await page.eval(() => window.errs.length)) === 0, await page.eval(() => window.errs.join(' ; ')))
} catch (error) { broken = error }
await finish(broken)
