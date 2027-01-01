/**
 * 读一篇论文，从头走到尾：选「读懂一篇论文」、放一篇进来、看程序认出来的图表公式、答三句（为什么读、熟不熟、多少时间）、照人排的课、图和公式剪上白板讲、圈图里的一块问。
 * 先用 `DTUTOR_MOCK_SEES=1 run-m1.sh --mock` 起好宿主，再运行 `DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/paper-walk.mjs`。论文是现做的，见 `lib/look-paper.mjs`。
 */
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { printBook } from './lib/heat-book.mjs'
import { printPaper, TITLE } from './lib/look-paper.mjs'
import { $, check, click, finish, media, mouse, overflow, page, records, root, shot, signal, size, toHome, waitFor, whole } from './lib/walk.mjs'

const [paper, book] = await Promise.all([printPaper(join(root, 'paper')), printBook(join(root, 'book'))])
const boxOf = (selector) => page.eval((sel) => { const { left, top, width, height } = document.querySelector(sel).getBoundingClientRect(); return { x: left, y: top, w: width, h: height } }, selector)
const drop = async (files) => { const { x, y, w, h } = await boxOf('[data-dt2-form="new-topic"]'); for (const type of ['dragEnter', 'dragOver', 'drop']) await page.send('Input.dispatchDragEvent', { type, x: x + w / 2, y: y + Math.min(h / 2, 200), data: { items: [], files, dragOperationsMask: 1 } }) }
const kind = () => page.eval(() => document.querySelector('.dt2-kind input:checked').value)
const pick = (value) => page.eval((want) => document.querySelector(`.dt2-kind input[value="${want}"]`).click(), value)
const role = () => page.eval(() => document.querySelector('.dt2-seg [aria-pressed="true"]').dataset.dt2Role)
const skipTo = async (test, label) => { for (let i = 0; i < 40 && !(await test()); i += 1) { if (await $('[data-dt2-wb-act="skip"]')) await click('[data-dt2-wb-act="skip"]'); await sleep(350) } if (!(await test())) throw new Error(`没等到：${label}`) }
const count = (selector) => page.eval((sel) => document.querySelectorAll(sel).length, selector)
const dark = async (on) => { await media(on ? 'dark' : 'light'); await page.eval((want) => { if (want) document.body.setAttribute('data-ds-dark-theme', ''); else document.body.removeAttribute('data-ds-dark-theme') }, on); await sleep(400) }
const drawn = (within) => until(() => page.eval((sel) => { const all = [...document.querySelectorAll(`${sel} .dt2-clip-piece`)]; return all.length > 0 && all.every((el) => el.dataset.state === 'ready' && (!el.querySelector('img') || el.querySelector('img').complete)) }, within), '剪下来的都画好了', signal, 40_000)
const top = (selector) => page.eval((sel) => document.querySelector(sel).scrollIntoView({ block: 'center' }), selector)
const off = () => page.eval(() => document.querySelector('[data-dt2-form="new-topic"]').dataset.ready !== 'true')

let broken
try {
  await toHome()
  await page.eval(() => { const speak = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { u.volume = 0; speak(u) } })
  await top('[data-dt2-form="new-topic"]')
  await drop([paper])
  await waitFor('[data-dt2-paper="ready"]', '论文读好了', 60_000)
  await drawn('[data-dt2-pieces]')
  const card = await $('[data-dt2-paper]')
  check('认出是论文，写的是论文自己的名字，不是一串数字', card.includes(TITLE) && await role() === 'article', card.split('\n')[0])
  check('图、表、公式都数对了', card.includes('认出 1 张图、1 张表、1 条公式'), card.split('\n').find((line) => line.includes('认出')))
  check('学法先替他选成读论文，能直接开始', await kind() === 'paper' && !(await off()))
  await shot('81-home-paper')
  await page.eval(() => document.querySelector('[data-dt2-role="book"]').click()); await sleep(300)
  check('说它不是论文：变回勾章节，学法也跟着退回去', !(await $('[data-dt2-pieces]')) && await kind() === 'short', await kind())
  await page.eval(() => document.querySelector('[data-dt2-role="article"]').click()); await sleep(300)
  await dark(true); await shot('81-home-dark'); await dark(false)
  await size(560); await sleep(500); await top('[data-dt2-paper]'); await shot('81-home-narrow'); check('窄屏：主页不横着溢出', (await overflow()).length === 0, JSON.stringify(await overflow())); await size(1360); await sleep(300)
  await click('[data-dt2-action="drop-paper"]'); await sleep(300)

  await pick('paper'); await sleep(300); await top('[data-dt2-form="new-topic"]')
  check('自己选了读论文、还没放进来：不能开始，蓝色按钮是「把论文放进来」', await off() && ((await $('[data-dt2-action="put-papers"].dt2-btn-accent')) ?? '').includes('把论文放进来'))
  await shot('80-pick-paper')
  await drop([book])
  await waitFor('[data-dt2-paper="ready"]', '课本读好了', 60_000); await sleep(400)
  check('放进来的程序没看出是论文：照他说的当论文', await role() === 'article' && !(await off()))
  await page.eval(() => document.querySelector('[data-dt2-role="book"]').click()); await sleep(300)
  check('他说这份不是：不替他改回来，告诉他还差一篇论文', await role() === 'book' && await off() && (await $('.dt2-papers-put small')).includes('哪一份是论文'), await $('.dt2-papers-put small'))
  await drop([paper])
  await until(async () => await count('[data-dt2-paper="ready"]') === 2, '论文和课本都在', signal, 60_000)
  await drawn('[data-dt2-pieces]')
  // 薄的课本先替他全勾上了，点一下就全不勾
  await click('[data-dt2-action="tick-all"]'); await sleep(300)
  await top('[data-dt2-paper]')
  check('论文配着课本：课本不勾也能开始', !(await off()), await $('.dt2-toc-ask'))
  await shot('81-with-book')
  await page.eval(() => document.querySelector('[data-dt2-paper] [data-dt2-action="drop-paper"]').click()); await sleep(300)

  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '第一句', 40_000)
  const asked = []
  for (const want of ['想真正弄懂，每一步都要明白', '听说过几个词，没正经学过', '一小时左右']) {
    asked.push((await $('[data-dt2-batch="basics"]')).split('\n').find((line) => line.includes('？')) ?? '')
    if (asked.length === 1) { await sleep(1500); await shot('82-why') }
    await page.eval((text) => [...document.querySelectorAll('[data-dt2-batch="basics"] button')].find((el) => el.textContent.includes(text)).click(), want)
    await sleep(600)
  }
  check('先问三句：为什么读、熟不熟、多少时间', asked.join() === '读这篇是为了什么？,这个方向你熟吗？,这次有多少时间？', asked.join(' / '))
  for (let i = 0; i < 6 && (await $('[data-dt2-batch="basics"]')); i += 1) { await click('[data-dt2-batch="basics"] [data-dt2-action="you-decide"]'); await sleep(400) }
  await shot('83-after-basics')
  for (let i = 0; i < 60 && !(await $('[data-dt2-action="confirm-plan"]')); i += 1) { if (await $('[data-dt2-batch] [data-dt2-action="you-decide"]')) await click('[data-dt2-batch] [data-dt2-action="you-decide"]'); await sleep(500) }
  await waitFor('[data-dt2-action="confirm-plan"]', '课排好了', 40_000)
  const tools = (await records()).filter(({ action }) => action.kind === 'tool').map(({ action }) => action.name)
  check('先读论文再问；超时的、照小标题起名的路线被退回一次', tools.indexOf('book_read') < tools.indexOf('course_ask') && tools.filter((name) => name === 'course_plan').length === 2, tools.join(' → '))
  const id = await page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)
  const { course } = (await page.eval(async (one) => (await fetch(`/diagnostic-tutor/course/state?sessionId=${one}`)).json(), id)).view
  check('路线在一小时里，写明了哪些不讲；没写题目，用论文的名字', course.plan.lessons.reduce((sum, { minutes }) => sum + minutes, 0) <= 60 && course.topic === TITLE, `${course.topic}　${course.plan.note}`)
  await shot('84-route')
  await click('[data-dt2-action="confirm-plan"]:not(:disabled)')
  await click('.dt2-lesson[data-state="now"] [data-dt2-open]')
  await waitFor('[data-dt2-wb-act="play"]', '第一段备好了', 40_000)
  await click('[data-dt2-wb-act="play"]')
  await skipTo(() => $('.dt2-wb-clip[data-dt2-page="ready"]'), '图剪上了白板')
  await sleep(900)
  check('图在白板上露全了；写着图几、第几页', await whole() && /图 1/.test(await $('.dt2-wb-clip figcaption')), await $('.dt2-wb-clip figcaption'))
  await shot('85-figure')
  await skipTo(async () => await count('.dt2-wb-clip .dt2-wb-hl') > 0, '划了图注里的字')
  await skipTo(async () => await count('.dt2-wb-clip') >= 2, '公式也剪上来了')
  await sleep(1200); await shot('86-formula')
  await skipTo(async () => { for (const on of ['next-part', 'more']) if (await $(`[data-dt2-wb-act="${on}"]`)) await click(`[data-dt2-wb-act="${on}"]`); return await count('.dt2-wb-clip') >= 3 }, '第二段：表也剪上来了')
  await sleep(1200); await shot('87-table')
  await skipTo(async () => await count('.dt2-wb-clip .dt2-wb-stroke') > 0, '圈了表里的一行')
  await sleep(1200); await shot('88-circled')
  check('剪一张没有的图：退回去，改对了才上板', (await records()).filter(({ action }) => action.name === 'whiteboard_teach').length >= 2)
  await dark(true); await shot('88-dark'); await dark(false)
  // 圈图里的一块来问
  await click('[data-dt2-wb-act="circle"]')
  await page.eval(() => document.querySelector('.dt2-wb-clip').scrollIntoView({ block: 'center' })); await sleep(500)
  const view = await boxOf('.dt2-wb-clip .dt2-wb-page-view')
  const [cx, cy, rx, ry] = [view.x + view.w * 0.5, view.y + view.h * 0.36, view.w * 0.16, view.h * 0.16]
  const at = (i) => { const turn = -2 + (i / 28) * Math.PI * 2.02; return [cx + Math.cos(turn) * rx, cy + Math.sin(turn) * ry] }
  await mouse('mousePressed', ...at(0)); for (let i = 1; i <= 28; i += 1) await mouse('mouseMoved', ...at(i)); await mouse('mouseReleased', ...at(28))
  await waitFor('[data-dt2-wb-caught]', '认出圈住了什么'); await sleep(500)
  await shot('89-circle')
  check('圈论文里的图：说得出圈的是图 1 里的哪几个字', /图 1 里的「Key offers」/.test(await $('[data-dt2-wb-caught]')), await $('[data-dt2-wb-caught]'))
  check('没有报错', (await page.eval(() => window.errs)).length === 0, JSON.stringify(await page.eval(() => window.errs)))
} catch (error) { broken = error }
await finish(broken)
