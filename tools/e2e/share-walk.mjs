/**
 * 把排好的课发给别人，走两台隔离的宿主。文件放在 `DTUTOR_SHARE_DIR` 里交接，两台各用自己的 `DTUTOR_E2E_ROOT`：
 *   甲：`share-walk.mjs give`，照着书排一门课，存成文件；
 *   乙：`share-walk.mjs take`，放进来，还没点头就关掉；重开宿主以后 `share-walk.mjs again`，课还在，补上书，开始上。
 * 乙要用 `DTUTOR_MOCK_REOPEN=1` 起，中间 `touch <隔离目录>/reopen`。两台都要 `DTUTOR_MOCK_SEES=1`。
 */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { printBook } from './lib/heat-book.mjs'
import { $, check, click, finish, media, overflow, page, records, root, shot, signal, size, toHome, waitFor } from './lib/walk.mjs'

const box = process.env.DTUTOR_SHARE_DIR
if (!box) throw new Error('先设 DTUTOR_SHARE_DIR')
const part = process.argv[2]
/** 像在文件窗口里选好那样。 */
const choose = async (selector, files) => {
  const { result } = await page.send('Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(selector)})` })
  await page.send('DOM.setFileInputFiles', { files, objectId: result.objectId })
}
const idHere = () => page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)
const viewOf = async (id) => (await page.eval(async (one) => (await fetch(`/diagnostic-tutor/course/state?sessionId=${one}`)).json(), id)).view
const bare = ({ kind, title, en, ask, goal, points, minutes, day, unit, pages }) => ({ kind, title, en, ask, goal, points, minutes, day, unit, pages: pages && [pages.from, pages.to] })
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const dark = async (on) => { await media(on ? 'dark' : 'light'); await page.eval((want) => { if (want) document.body.setAttribute('data-ds-dark-theme', ''); else document.body.removeAttribute('data-ds-dark-theme') }, on) }
const text = (selector) => page.eval((sel) => document.querySelector(sel)?.innerText.replace(/\s+/g, ' ') ?? '', selector)

async function give() {
  const book = await printBook(join(root, 'book'))
  await toHome()
  await choose('[data-dt2-form="new-topic"] input[type="file"]', [book])
  await waitFor('[data-dt2-paper="ready"]', '书读好了', 40_000)
  await click('[data-dt2-form="new-topic"][data-ready="true"] [data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '摸底第一题', 30_000)
  const id = await idHere()
  for (let i = 0; i < 8 && (await $('[data-dt2-batch="basics"]')); i += 1) { await click('[data-dt2-batch="basics"] [data-dt2-action="you-decide"]'); await sleep(400) }
  await waitFor('[data-dt2-batch="tutor"] .dt2-choice:not(:disabled)', '导师出的题', 30_000)
  await click('[data-dt2-batch="tutor"] .dt2-choice')
  if (await $('[data-dt2-action="picked"]')) await click('[data-dt2-action="picked"]')
  await waitFor('[data-dt2-action="confirm-plan"]:not(:disabled)', '课排好了', 40_000)
  check('还是草稿就能发给别人', Boolean(await $('[data-dt2-action="give-course"]')))
  await click('[data-dt2-action="give-course"]')
  await waitFor('.dt2-give .dt2-menu', '点开分享')
  const said = await text('.dt2-give .dt2-menu')
  check('存之前一句话说清带什么、不带什么', said.includes('书名') && said.includes('不带你的回答'), said)
  await shot('s1-give')
  await dark(true); await size(480); await sleep(400); await shot('s1-give-dark-narrow')
  check('窄屏不横着溢出', (await overflow()).length === 0, JSON.stringify(await overflow()))
  await dark(false); await size(1360); await sleep(300)
  await mkdir(box, { recursive: true })
  await page.send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: box })
  await click('[data-dt2-action="save-course"]')
  await waitFor('.dt2-give [role="status"]', '存好了')
  const name = await until(async () => (await readdir(box)).find((one) => one.endsWith('.json')), '文件落到了下载的地方', signal, 15_000)
  const raw = await readFile(join(box, name), 'utf8')
  const view = await viewOf(id)
  await shot('s1-saved')
  check('文件名写着课名和 DSH-Grind', name.includes(view.course.topic.replace(/[\\/:*?"<>|]/g, ' ').slice(0, 5)) && name.includes('DSH-Grind'), name)
  check('文件里没有对话编号、本机路径、书里的正文、答过的题', !raw.includes(id) && !raw.includes(root) && !raw.includes('刚倒出来的咖啡') && !/basics|rounds|answers/.test(raw), `${raw.length} 个字`)
  await sleep(500)
  const rows = await page.eval(() => { document.querySelectorAll('[data-row-key^="workspace:"][aria-expanded="false"]').forEach((el) => el.click()); return new Promise((done) => setTimeout(() => done([...document.querySelectorAll('[data-row-key]')].map((el) => el.dataset.rowKey)), 700)) })
  check('这门课没有漏进 DSH 的左栏', rows.length > 0 && rows.every((key) => !key.includes(id)), JSON.stringify([id, rows]))
  await writeFile(join(box, 'gave.txt'), JSON.stringify({ name, topic: view.course.topic, lessons: view.lessons.map(bare) }))
}

const gave = async () => JSON.parse(await readFile(join(box, 'gave.txt'), 'utf8'))

async function take() {
  const { name, topic, lessons } = await gave()
  await toHome()
  await page.eval(() => document.querySelector('[data-dt2-form="new-topic"]').scrollIntoView({ block: 'center' }))
  await shot('s2-home')
  const wrong = join(root, 'tmp', '别的.json')
  await writeFile(wrong, '{"hello":1}')
  await choose('[data-dt2-file="course"]', [wrong])
  await waitFor('.dt2-home-new [role="alert"]', '说不是课')
  check('放错文件：说清楚要哪一个', (await text('.dt2-home-new [role="alert"]')).includes('不是 DSH-Grind 的课程文件'), await text('.dt2-home-new [role="alert"]'))
  await shot('s2-wrong')
  await choose('[data-dt2-file="course"]', [join(box, name)])
  await waitFor('[data-dt2-course="draft"]', '到了课程页', 30_000)
  const id = await idHere()
  const view = await viewOf(id)
  check('一样的课：题目、每节的标题要点时长天数都一样', view.course.topic === topic && same(view.lessons.map(bare), lessons.map(({ pages: _, ...one }) => one)), `${view.lessons.length} 节`)
  check('进度从头算，没叫导师', view.phase === 'draft' && !view.course.basics && (await records()).length === 0, `模型被叫了 ${(await records()).length} 次`)
  await waitFor('[data-dt2-received="books"]', '说缺哪本书')
  check('说清缺哪本书，没有也能开始', (await text('[data-dt2-received="books"]')).includes('热学小课本') && Boolean(await $('[data-dt2-action="confirm-plan"]:not(:disabled)')), await text('[data-dt2-received="books"]'))
  await shot('s3-received')
  await click('[data-dt2-level]:nth-of-type(2)')
  await until(async () => (await viewOf(id)).course.basics?.length === 1, '底子记下了', signal, 10_000)
  await dark(true); await sleep(400); await shot('s3-received-dark'); await size(480); await sleep(400); await shot('s3-received-narrow')
  check('窄屏不横着溢出', (await overflow()).length === 0, JSON.stringify(await overflow()))
  await dark(false); await size(1360)
  await sleep(500)
  const rows = await page.eval(() => { document.querySelectorAll('[data-row-key^="workspace:"][aria-expanded="false"]').forEach((el) => el.click()); return new Promise((done) => setTimeout(() => done([...document.querySelectorAll('[data-row-key]')].map((el) => el.dataset.rowKey)), 700)) })
  check('这门课没有漏进 DSH 的左栏', rows.length > 0 && rows.every((key) => !key.includes(id)), JSON.stringify([id, rows]))
  await writeFile(join(box, 'took.txt'), JSON.stringify({ id, basics: (await viewOf(id)).course.basics }))
}

async function again() {
  const [{ topic, lessons }, { id, basics }] = [await gave(), JSON.parse(await readFile(join(box, 'took.txt'), 'utf8'))]
  await toHome()
  await sleep(800)
  await shot('s4-home-again')
  const there = await page.eval((one) => Boolean(document.querySelector(`[data-dt2-latest="${one}"], [data-dt2-topic="${one}"]`)), id)
  check('没点头就关掉，重开以后课还在主页', there, topic)
  await page.eval((one) => (document.querySelector(`[data-dt2-topic="${one}"]`) ?? document.querySelector(`[data-dt2-latest="${one}"] [data-dt2-action="resume"]`)).click(), id)
  await waitFor('[data-dt2-course="draft"]', '接着看那门课', 30_000)
  check('选过的底子还在', same((await viewOf(id)).course.basics, basics) && await page.eval(() => document.querySelectorAll('[data-dt2-level][aria-pressed="true"]').length) === 1)
  // 自己重新打印的一本，不是同一个文件，靠目录认
  const [book, other] = [await printBook(join(root, 'book'), '我的热学课本'), await printBook(join(root, 'book'), '另一本', [['一 别的', [['1 什么也不是', '没有关系。'], ['2 也不是', '没有关系。']]], ['二 还是别的', [['3 真的不是', '没有关系。'], ['4 不是', '没有关系。']]]])]
  await choose('[data-dt2-file="received"]', [other])
  await waitFor('[data-dt2-unused="other"]', '说对不上', 40_000)
  check('放错了书：说对不上，没用', (await viewOf(id)).course.books === undefined, await text('[data-dt2-unused="other"]'))
  await shot('s5-other-book')
  await choose('[data-dt2-file="received"]', [book])
  await until(async () => (await viewOf(id)).course.fromOther.lacks.length === 0, '认出是同一本', signal, 40_000)
  await until(async () => !(await $('[data-dt2-received="books"]')), '缺书那块收走了', signal, 5000)
  check('放进自己的那本：每节照着第几页都接上了', same((await viewOf(id)).lessons.map(bare), lessons), await $('.dt2-lesson-book'))
  await shot('s6-placed')
  await click('[data-dt2-action="confirm-plan"]:not(:disabled)')
  await until(async () => (await viewOf(id)).phase === 'learning', '开始了', signal, 10_000)
  await click('.dt2-lesson[data-state="now"] [data-dt2-open]')
  await waitFor('[data-dt2-wb-act="play"]', '第 1 节备好了', 40_000)
  await page.eval(() => { const speak = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { u.volume = 0; speak(u) } })
  await click('[data-dt2-wb-act="play"]')
  await waitFor('[data-dt2-page="ready"] img', '自己那本书的书页上了白板', 40_000)
  await sleep(600)
  await shot('s7-first-lesson')
  check('第 1 节讲起来了，用的是自己那本书', true)
  check('页面没有报错', (await page.eval(() => window.errs)).length === 0, JSON.stringify(await page.eval(() => window.errs)))
}

let broken
try { await { give, take, again }[part]() } catch (error) { broken = error }
await finish(broken)
