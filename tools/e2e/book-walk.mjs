/**
 * 带着自己的课本来上课，从头走到尾：拖进主页、勾一章、照着书排课、书页摆上白板、导师圈书、学习者圈书来问、存成网页时不带书。
 * 先用 `DTUTOR_MOCK_SEES=1 run-m1.sh --mock` 起好宿主，再运行 `DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/book-walk.mjs`。书是现做的，见 `lib/heat-book.mjs`。
 */
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { printBook } from './lib/heat-book.mjs'
import { $, check, circleIt, click, finish, media, mouse, overflow, page, records, root, shot, signal, size, toHome, waitFor, whole } from './lib/walk.mjs'

const file = await printBook(join(root, 'book'))
const drag = (type, x, y) => page.send('Input.dispatchDragEvent', { type, x, y, data: { items: [], files: [file], dragOperationsMask: 1 } })
const boxOf = (selector) => page.eval((sel) => { const { left, top, width, height } = document.querySelector(sel).getBoundingClientRect(); return { x: left, y: top, w: width, h: height } }, selector)
/** 书现在滑到了哪。 */
const slid = () => page.eval(() => Math.round(-new DOMMatrix(getComputedStyle(document.querySelector('.dt2-wb-page-paper')).transform).m42))
const skipTo = async (test, label) => { for (let i = 0; i < 24 && !(await test()); i += 1) { if (await $('[data-dt2-wb-act="skip"]')) await click('[data-dt2-wb-act="skip"]'); await sleep(350) } if (!(await test())) throw new Error(`没等到：${label}`) }

let broken
try {
  await toHome()
  await page.eval(() => { const speak = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { u.volume = 0; speak(u) } })
  await page.eval(() => document.querySelector('[data-dt2-form="new-topic"]').scrollIntoView({ block: 'center' }))
  await shot('50-home-put')
  const form = await boxOf('[data-dt2-form="new-topic"]')
  const [x, y] = [form.x + form.w / 2, form.y + form.h / 2]
  await drag('dragEnter', x, y)
  await drag('dragOver', x, y)
  await waitFor('.dt2-drop', '拖进来时的提示')
  await shot('51-dropping')
  await drag('drop', x, y)
  await waitFor('[data-dt2-paper="ready"]', '书读好了', 30_000)
  await until(() => page.eval(() => document.querySelector('.dt2-paper-front img')?.complete), '封面画好了', signal, 30_000)
  const toc = await page.eval(() => [...document.querySelectorAll('.dt2-toc-row')].map((row) => row.innerText.replace(/\s+/g, ' ').trim()))
  check('书放进来：认得出目录，页码照印的写', toc.length === 9 && toc.some((row) => row === '第二章 冷却 第 5–8 页') && !(await $('.dt2-drop')), toc.join(' / '))
  check('一共几页、薄的整本先勾上', (await $('.dt2-paper-head')).includes('14 页') && (await $('.dt2-paper-head')).includes('选了 12 页'), (await $('.dt2-paper-head')).replace(/\s+/g, ' '))
  await shot('52-paper-ready')
  await click('[data-dt2-action="tick-all"]')
  await sleep(300)
  check('一章都没勾：先不能开始', await page.eval(() => document.querySelector('[data-dt2-form="new-topic"]').dataset.ready !== 'true'))
  await page.eval(() => [...document.querySelectorAll('.dt2-toc-row')].find((row) => row.innerText.includes('第二章')).click())
  await sleep(500)
  check('只勾第二章：下面两节一起勾上，一共 4 页', (await $('.dt2-paper-head')).includes('选了 4 页') && await page.eval(() => document.querySelectorAll('.dt2-toc-row[data-ticked="all"]').length) === 3, (await $('.dt2-paper-head')).replace(/\s+/g, ' '))
  await shot('53-paper-ticked')
  await size(560); await sleep(500); await shot('53-paper-narrow'); check('窄屏：放资料那一块不横着溢出', (await overflow()).length === 0, JSON.stringify(await overflow())); await size(1360); await sleep(300)

  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '摸底第一题')
  const id = await page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)
  const course = async () => (await page.eval(async (one) => (await fetch(`/diagnostic-tutor/course/state?sessionId=${one}`)).json(), id)).view.course
  const own = await course()
  check('没写题目：用书名和那一章当题目，只带勾了的页', own.topic === '《热学小课本》 第二章 冷却' && JSON.stringify(own.books[0].picks) === '[[7,10]]', JSON.stringify([own.topic, own.books?.[0]?.picks]))
  for (let i = 0; i < 6 && (await $('[data-dt2-batch="basics"]')); i += 1) { await click('[data-dt2-batch="basics"] [data-dt2-action="you-decide"]'); await sleep(400) }
  await waitFor('[data-dt2-batch="tutor"] .dt2-choice:not(:disabled)', '导师读过书再出的题', 30_000)
  await click('[data-dt2-batch="tutor"] .dt2-choice')
  if (await $('[data-dt2-action="picked"]')) await click('[data-dt2-action="picked"]')
  await waitFor('[data-dt2-action="confirm-plan"]', '课排好了', 30_000)
  const asked = (await records()).filter(({ action }) => action.kind === 'tool').map(({ action }) => action.name)
  check('导师先读书再出题，读了书才排课', asked.join().includes('book_read,course_ask') && asked.join().includes('book_read,course_plan'), asked.join(' → '))
  check('排课忘了写是哪几页：退回去，重写了一次', asked.filter((name) => name === 'course_plan').length === 2 && (await course()).plan.lessons.every(({ pages }) => pages), JSON.stringify((await course()).plan.lessons.map(({ pages }) => pages)))
  check('路线上写着照着第几页，用印的页码', (await $('.dt2-lesson-book'))?.includes('照着《热学小课本》第 5–6 页') === true, await $('.dt2-lesson-book'))
  await shot('54-route-pages')
  await click('[data-dt2-action="confirm-plan"]:not(:disabled)')
  await click('.dt2-lesson[data-state="now"] [data-dt2-open]')
  await waitFor('[data-dt2-wb-act="play"]', '第一段备好了', 30_000)
  await click('[data-dt2-wb-act="play"]')
  await waitFor('[data-dt2-page]', '书页上了白板', 30_000)
  await waitFor('[data-dt2-page="ready"] img', '这一页的图', 30_000)
  const said = (await records()).at(-1)
  const taught = (await records()).filter(({ action }) => action.name === 'whiteboard_teach')
  check('圈的字书上没有：退回去，照抄对了才上板', taught.length === 2, `讲课交了 ${taught.length} 次`)
  check('导师看得到那一页的图', (await records()).some(({ pictures }) => pictures > 0), `最后一次带着 ${said.pictures} 张图`)
  await skipTo(() => page.eval(() => document.querySelectorAll('.dt2-wb-page .dt2-wb-hl').length > 0), '导师划了书上的字')
  await sleep(700)
  check('书页在白板上露全了，右边没被盖住', await whole())
  check('书页写着哪本书第几页', (await $('.dt2-wb-page figcaption')).includes('《热学小课本》第 5 页'), await $('.dt2-wb-page figcaption'))
  await shot('55-page-marked')
  // 划的地方正好盖着那几个字：跟程序记下的字的位置对一对
  const off = await page.eval(async () => {
    const paper = document.querySelector('.dt2-wb-page-paper')
    const { page: sheet } = await (await fetch(`/diagnostic-tutor/book/page?id=${paper.dataset.book}&no=${paper.dataset.no}`)).json()
    const line = sheet.lines.find(({ runs }) => runs.map(([, , text]) => text).join('').startsWith('刚倒出来的咖啡'))
    const [own, mark] = [paper.getBoundingClientRect(), document.querySelector('.dt2-wb-page .dt2-wb-hl').getBoundingClientRect()]
    return Math.round(Math.abs(mark.top + mark.height / 2 - (own.top + (line.y + line.h / 2) * own.height)))
  })
  check('荧光笔划在那一行上', off <= 4, `差 ${off} 像素`)
  await skipTo(() => page.eval(() => document.querySelectorAll('.dt2-wb-page .dt2-wb-stroke').length >= 2), '导师在图下面划了线')
  await sleep(900)
  const far = await slid()
  const under = await page.eval(() => {
    const [view, line] = [document.querySelector('.dt2-wb-page-view').getBoundingClientRect(), [...document.querySelectorAll('.dt2-wb-page .dt2-wb-stroke')].at(-1).getBoundingClientRect()]
    return Math.round(view.bottom - line.bottom)
  })
  check('讲到下面的图，书自己滑过去，图的标题露出来了', far > 0 && under > 8, `滑了 ${far} 像素，标题离底边 ${under} 像素`)
  await shot('56-page-slid')

  // 圈书上的一句话来问
  await click('[data-dt2-wb-act="circle"]')
  await sleep(300)
  const line = await page.eval(() => { const paper = document.querySelector('.dt2-wb-page-paper').getBoundingClientRect(); const view = document.querySelector('.dt2-wb-page-view').getBoundingClientRect(); return { paper: { x: paper.left, y: paper.top, w: paper.width, h: paper.height }, view: { x: view.left, y: view.top, w: view.width, h: view.height } } })
  // 图在标题上面：绕着它画一圈
  const loop = async (cx, cy, rx, ry) => { const at = (i) => { const turn = -2 + (i / 28) * Math.PI * 2.02; return [cx + Math.cos(turn) * rx, cy + Math.sin(turn) * ry] }; await mouse('mousePressed', ...at(0)); for (let i = 1; i <= 28; i += 1) await mouse('mouseMoved', ...at(i)); await mouse('mouseReleased', ...at(28)); await sleep(700) }
  const mid = Math.min(line.view.y + line.view.h - 30, Math.max(line.view.y + 30, line.paper.y + line.paper.h * 0.47))
  await loop(line.paper.x + line.paper.w * 0.5, mid, line.paper.w * 0.36, Math.min(line.paper.h * 0.12, mid - line.view.y - 12))
  check('圈书上的图：认得出是哪张图，不当成几个字', ((await $('[data-dt2-wb-caught]')) ?? '') === '书上的「图 2-1 一杯咖啡的温度」', await $('[data-dt2-wb-caught]'))
  await shot('57-circle-figure')
  // 笔拿在手里时，板上的按钮都不响应，所以先说「不问了」再点开整页
  await page.eval(() => [...document.querySelectorAll('.dt2-wb-dock button, .dt2-wb-ring-ask button, button')].find((el) => el.textContent.trim() === '不问了')?.click())
  await waitFor('[data-dt2-wb-act="circle"]', '收起了笔')
  await click('[data-dt2-wb-act="whole-page"]')
  await sleep(700)
  check('看整页：一页都摊开', await page.eval(() => { const [view, paper] = ['.dt2-wb-page-view', '.dt2-wb-page-paper'].map((sel) => document.querySelector(sel).getBoundingClientRect()); return Math.abs(view.height - paper.height) < 2 }))
  await page.eval(() => document.querySelector('.dt2-wb-page').scrollIntoView({ block: 'start' }))
  await shot('58-whole-page')
  const caught = await circleIt('.dt2-wb-page .dt2-wb-hl')
  check('圈书上的几个字：认得出是哪几个字，圈描在字上', caught.words.includes('凉得最快') && caught.off < 14, JSON.stringify(caught))
  await shot('59-circle-words')
  await click('[data-dt2-wb-way="这是什么意思？"]')
  await waitFor('.dt2-wb-group-answer', '导师的回答', 30_000)
  const state = (await records()).filter(({ action }) => action.name === 'whiteboard_teach').at(-1).circled ?? ''
  check('导师收到的是书上那句话，和它在书的第几张', /sheet 7 of/.test(state) && state.includes('凉得最快'), state.slice(0, 300))
  await skipTo(() => page.eval(() => document.querySelectorAll('.dt2-wb-page .dt2-wb-stroke').length >= 3), '回答时又在书上划了线')
  await sleep(600)
  await shot('60-answer')
  await media('dark'); await page.eval(() => document.body.setAttribute('data-ds-dark-theme', '')); await sleep(400); await shot('61-dark'); await media('light'); await page.eval(() => document.body.removeAttribute('data-ds-dark-theme'))
  await size(620); await sleep(700); await shot('62-narrow'); check('窄屏：书页不横着溢出', (await overflow()).length === 0, JSON.stringify(await overflow())); await size(1360); await sleep(400)

  // 存成网页：书不跟着走
  const shared = await page.eval(async () => {
    const reply = await fetch('/diagnostic-tutor/share/lesson', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: document.querySelector('[data-dt2-wb-session]').dataset.dt2WbSession }) })
    const html = await reply.text()
    const data = JSON.parse(new DOMParser().parseFromString(html, 'text/html').getElementById('lesson').textContent)
    return { status: reply.status, picture: /image\/png;base64/.test(JSON.stringify(data)), text: JSON.stringify(data).includes('这一段是说明用的文字') || JSON.stringify(data).includes('室温 20 ℃'), page: JSON.stringify(data).includes('《热学小课本》第 5 页') }
  })
  check('存成网页：写着是哪本书第几页，书页的图和原文都不带', shared.status === 200 && !shared.picture && !shared.text && shared.page, JSON.stringify(shared))
  // 存给自己的那一份：书是自己的，页要带上
  const saved = await page.eval(async () => (await fetch('/diagnostic-tutor/share/notes', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key: document.querySelector('[data-dt2-wb-session]').dataset.dt2WbSession, look: { width: Math.round(document.querySelector('.dt2-wb-sheet').getBoundingClientRect().width), font: 'dt2-cmu', size: 'medium' } }) })).text())
  await writeFile(join(root, 'shots', 'book-notes.html'), saved)
  const sheets = Object.values(JSON.parse(/id="lesson">(.*?)<\/script>/s.exec(saved)?.[1] ?? '{}').sheets ?? {})
  check('存给自己的笔记：书页的图带上了', sheets.length > 0 && sheets.every(({ src }) => src?.startsWith('data:image/png')), `${sheets.length} 页，${Math.round(saved.length / 1024)} KB`)

  await click('[data-dt2-action="route"]')
  await click('[data-dt2-action="home"]')
  await waitFor('[data-dt2-kept]', '以前放过的资料')
  check('以前放过的列在下面；有课在用，删不掉', (await $('[data-dt2-kept]')).includes('热学小课本') && await page.eval(() => document.querySelector('.dt2-kept > button:last-child').disabled))
  await click('[data-dt2-kept]')
  await waitFor('[data-dt2-paper="ready"]', '点一下就再用一次')
  await page.eval(() => document.querySelector('[data-dt2-form="new-topic"]').scrollIntoView({ block: 'center' }))
  await shot('63-kept')
  // 另外给的 Word、PPT：走 DSH 自己的转换工具
  for (const extra of (process.env.DTUTOR_E2E_PAPERS ?? '').split(':').filter(Boolean)) {
    const name = extra.split('/').at(-1)
    const { root: { nodeId } } = await page.send('DOM.getDocument')
    const { nodeId: input } = await page.send('DOM.querySelector', { nodeId, selector: 'input[data-dt2-file]' })
    await page.send('DOM.setFileInputFiles', { nodeId: input, files: [extra] })
    const card = () => page.eval((title) => { const el = [...document.querySelectorAll('[data-dt2-paper]')].find((one) => one.querySelector('b')?.title === title); return el ? { state: el.dataset.dt2Paper, text: el.innerText.replace(/\s+/g, ' '), drawn: Boolean(el.querySelector('.dt2-paper-front img')?.complete) } : null }, name)
    await until(async () => { const now = await card(); return now?.state === 'failed' || now?.drawn }, `读「${name}」`, signal, 60_000)
    check(`「${name}」：读得出来，封面也画得出来`, (await card()).state === 'ready', (await card()).text.slice(0, 160))
  }
  if (process.env.DTUTOR_E2E_PAPERS) { await page.eval(() => document.querySelector('[data-dt2-paper]:last-of-type').scrollIntoView({ block: 'center' })); await shot('64-word-slides') }
  check('页面没有报错', (await page.eval(() => window.errs.length)) === 0, await page.eval(() => window.errs.join(' ; ')))
} catch (error) { broken = error }
await finish(broken)
