/**
 * 卷子是扫描的、是手机拍的，从头走到真题上白板。字是真的用这台 Mac 认的，所以只能在 Mac 上走。
 * 先用 `DTUTOR_MOCK_SEES=1 run-m1.sh --mock` 起好宿主，再运行 `DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/scan-walk.mjs`。卷子和照片都是现做的，见 `lib/heat-photo.mjs`。
 */
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { EXAMS, printExams, topicsIn } from './lib/heat-exam.mjs'
import { emptyPhoto, photosOf, scanOf } from './lib/heat-photo.mjs'
import { $, check, click, finish, media, overflow, page, root, shot, signal, size, toHome, waitFor, whole } from './lib/walk.mjs'

const own = [EXAMS[0], EXAMS[1]]
const [typed, wide] = await printExams(join(root, 'papers'), own)
const [scan, photos, table] = await Promise.all([scanOf(wide, join(root, 'scan'), '热学 2023 期末（扫描）.pdf'), photosOf(typed, join(root, 'photo')), emptyPhoto(join(root, 'table'))])

const boxOf = (selector) => page.eval((sel) => { const { left, top, width, height } = document.querySelector(sel).getBoundingClientRect(); return { x: left, y: top, w: width, h: height } }, selector)
const drop = async (files) => { const { x, y, w } = await boxOf('[data-dt2-form="new-topic"]'); for (const type of ['dragEnter', 'dragOver', 'drop']) await page.send('Input.dispatchDragEvent', { type, x: x + w / 2, y: Math.max(y, 0) + 100, data: { items: [], files, dragOperationsMask: 1 } }) }
/** 像学习者在文件窗口里选好那样。 */
const choose = async (selector, files) => {
  const { result } = await page.send('Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(selector)})` })
  await page.send('DOM.setFileInputFiles', { files, objectId: result.objectId })
}
const drawn = (within) => until(() => page.eval((sel) => { const all = [...document.querySelectorAll(`${sel} .dt2-clip-piece`)]; return all.length > 0 && all.every((el) => el.dataset.state === 'ready' && (!el.querySelector('img') || el.querySelector('img').complete)) }, within), `剪下来的题画好了（${within}）`, signal, 40_000)
const skipTo = async (test, label) => { for (let i = 0; i < 24 && !(await test()); i += 1) { if (await $('[data-dt2-wb-act="skip"]')) await click('[data-dt2-wb-act="skip"]'); await sleep(350) } if (!(await test())) throw new Error(`没等到：${label}`) }
const cards = () => page.eval(() => [...document.querySelectorAll('[data-dt2-paper]')].map((el) => ({ state: el.dataset.dt2Paper, name: el.querySelector('b').title || el.querySelector('b').innerText, found: Number(el.querySelector('[data-dt2-snips]')?.dataset.dt2Snips ?? -1), text: el.querySelector('.dt2-paper-head').innerText })))
const dark = async (on) => { await media(on ? 'dark' : 'light'); await page.eval((want) => { if (want) document.body.setAttribute('data-ds-dark-theme', ''); else document.body.removeAttribute('data-ds-dark-theme') }, on); await sleep(400) }
const plain = (text) => text.replace(/<[^>]*>/g, '').replace(/[\s_　．.，,。：:（）()「」“”"'°℃C]/g, '')
/** 两段字有多像：短的那段里，有几成的字按顺序在长的那段里找得到。 */
function alike(want, got) {
  let row = new Uint16Array(got.length + 1)
  for (const char of want) { const next = new Uint16Array(got.length + 1); for (let i = 1; i <= got.length; i += 1) next[i] = char === got[i - 1] ? row[i - 1] + 1 : Math.max(row[i], next[i - 1]); row = next }
  return row[got.length] / want.length
}

let broken
try {
  await toHome()
  await page.eval(() => { const speak = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { u.volume = 0; speak(u) } })
  await page.eval(() => document.querySelector('[data-dt2-form="new-topic"]').scrollIntoView({ block: 'center' }))
  await page.eval(() => { window.told = []; new MutationObserver(() => { for (const el of document.querySelectorAll('.dt2-paper-head > p')) if (told.at(-1) !== el.innerText) told.push(el.innerText) }).observe(document.body, { childList: true, subtree: true, characterData: true }) })
  const from = Date.now()
  await drop([scan, photos[0]])
  await waitFor('[data-dt2-paper="reading"]', '开始读')
  await page.shot(join(root, 'shots', '80-reading.png'))
  await until(async () => (await cards()).filter(({ state }) => state === 'ready').length === 2, '扫描件和照片都认好了', signal, 60_000)
  const took = ((Date.now() - from) / 1000).toFixed(1)
  const told = await page.eval(() => window.told)
  check('认的时候说清楚：里面是图、用这台 Mac 认、不花钱、认了几页', told.some((text) => /有 \d 页是图，正在用这台 Mac 认字，不花钱：认了 \d 页/.test(text)), `${took} 秒：${[...new Set(told)].join(' / ').slice(0, 300)}`)
  await drawn('.dt2-snips')
  await shot('81-two-ready')
  const first = await cards()
  check('扫描的那份：两栏、各大题重新编号，10 道都剪出来', first[0].found === 10, first[0].text)
  check('照片的那份：名字换成卷子上印的标题，先只有第一张上的 9 道', /2022\s*年秋季学期《热学》期末考试试卷/.test(first[1].name) && first[1].found === 9, `${first[1].name}：${first[1].found} 道`)

  // 漏拍的一张补进来
  await choose('[data-dt2-more]', [photos[1]])
  await until(async () => { const now = await cards(); return now[1]?.state === 'ready' && now[1].text.includes('2 张照片') }, '两张都在一份里', signal, 40_000)
  await drawn('[data-dt2-paper]:last-child .dt2-snips')
  check('再加一张：还是一份，12 道题都在', (await cards()).length === 2 && (await cards())[1].found === 12, JSON.stringify((await cards())[1]))
  check('写明字可能认错', (await cards()).every(({ text }) => text.includes('公式和小字可能认错')))
  await page.eval(() => document.querySelector('[data-dt2-paper]').scrollIntoView({ block: 'start' }))
  await shot('82-more')
  await dark(true); await shot('82-dark'); await dark(false)
  await size(560); await sleep(500); await shot('82-narrow'); check('窄屏：主页不横着溢出', (await overflow()).length === 0, JSON.stringify(await overflow())); await size(1360); await sleep(300)

  // 认得对不对：拿编卷子时写的字来比
  const kept = await page.eval(async () => {
    const { books } = await (await fetch('/diagnostic-tutor/book/list')).json()
    return Promise.all(books.map(async (book) => ({ id: book.id, name: book.name, kind: book.kind, pages: await Promise.all(Array.from({ length: book.pages }, async (_, i) => (await (await fetch(`/diagnostic-tutor/book/page?id=${book.id}&no=${i + 1}`)).json()).page.lines.map(({ runs }) => runs.map(([, , text]) => text).join('')).join(''))) })))
  })
  check('换掉的那一份没有留在电脑里', kept.length === 2, kept.map(({ name }) => name).join(' / '))
  for (const [year, kind] of [[2022, 'photos'], [2023, 'pdf']]) {
    const got = plain(kept.find((one) => one.kind === kind).pages.join(''))
    const all = own.find(({ file }) => file.includes(String(year))).papers[0].parts.flatMap(([, list]) => list.map(({ text }) => ({ text, near: alike(plain(text), got) }))).sort((a, b) => a.near - b.near)
    const mean = all.reduce((sum, { near }) => sum + near, 0) / all.length
    // 带公式的那种会差一点，界面上也写明了；别的要认得准
    check(`${year} 年：题里的字认得准，带公式的差一点`, mean > 0.93 && all[0].near > 0.75 && all.filter(({ text }) => !/[×³⁰-⁹]/.test(text)).every(({ near }) => near > 0.9), `平均 ${(mean * 100).toFixed(1)}%；最差 ${(all[0].near * 100).toFixed(0)}%：${plain(all[0].text)}`)
  }

  await drop([table])
  await until(async () => (await cards())[2]?.state === 'failed', '只拍到桌子的那张认不出', signal, 30_000)
  check('没有字的照片：说没认出来，教他怎么拍', (await cards())[2].text.includes('没认出字来'), (await cards())[2].text)
  await page.eval(() => document.querySelector('[data-dt2-paper]:last-child').scrollIntoView({ block: 'end' }))
  await shot('83-nothing')
  await page.eval(() => [...document.querySelectorAll('[data-dt2-paper="failed"] button')].at(-1).click())
  await sleep(300)

  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '摸底第一题')
  for (let i = 0; i < 4 && (await $('[data-dt2-batch="basics"]')); i += 1) { await click('[data-dt2-batch="basics"] [data-dt2-action="you-decide"]'); await sleep(400) }
  await waitFor('[data-dt2-course="piles"]', '题分好了', 40_000)
  await drawn('.dt2-desk')
  const piles = await page.eval(() => [...document.querySelectorAll('[data-dt2-pile]')].map((el) => [el.querySelector('.dt2-pile-name').innerText, Number(el.dataset.times)]))
  const want = Object.entries(own.flatMap(({ papers }) => papers.flatMap(topicsIn)).reduce((sum, topic) => ({ ...sum, [topic]: (sum[topic] ?? 0) + 1 }), {}))
  check('次数和编卷子时写的一样', JSON.stringify([...piles].sort()) === JSON.stringify([...want].sort()), piles.map((one) => one.join('×')).join(' '))
  await click('[data-dt2-pile="t1"] .dt2-pile-open')
  await waitFor('[data-dt2-spread="t1"]', '摊开一摞')
  await drawn('[data-dt2-spread]')
  await sleep(700)
  await page.eval(() => document.querySelector('[data-dt2-spread]').scrollIntoView({ block: 'start' }))
  await shot('84-spread')
  await click('[data-dt2-spread] header .dt2-btn-icon')
  await click('[data-dt2-action="pick-piles"]')
  await waitFor('[data-dt2-action="confirm-plan"]', '课排好了', 40_000)
  await click('[data-dt2-action="confirm-plan"]:not(:disabled)')
  await click('.dt2-lesson[data-state="now"] [data-dt2-open]')
  await waitFor('[data-dt2-wb-act="play"]', '第一段备好了', 30_000)
  await click('[data-dt2-wb-act="play"]')
  await waitFor('[data-dt2-exam][data-dt2-page="ready"] img', '照片上的真题上了白板', 30_000)
  await skipTo(() => page.eval(() => document.querySelectorAll('.dt2-wb-exam .dt2-wb-stroke').length > 0), '导师划了字、圈了第二问')
  await sleep(900)
  const spot = await page.eval(async () => {
    const paper = document.querySelector('.dt2-wb-exam .dt2-wb-page-paper')
    const { page: sheet } = await (await fetch(`/diagnostic-tutor/book/page?id=${paper.dataset.book}&no=${paper.dataset.no}`)).json()
    const line = sheet.lines.find(({ runs }) => runs.map(([, , text]) => text).join('').includes('房间里变凉'))
    const [box, mark] = [paper.getBoundingClientRect(), document.querySelector('.dt2-wb-exam .dt2-wb-hl').getBoundingClientRect()]
    return Math.round(Math.abs(mark.top + mark.height / 2 - (box.top + (line.y + line.h / 2) * box.height)))
  })
  check('荧光笔划在照片上的那几个字上', spot <= 5, `差 ${spot} 像素`)
  await page.eval(() => document.querySelector('.dt2-wb-exam').scrollIntoView({ block: 'center' }))
  await shot('85-photo-on-board')
  check('真题在白板上露全了，右边没被盖住', await whole())
  check('页面没有报错', (await page.eval(() => window.errs.length)) === 0, await page.eval(() => window.errs.join(' ; ')))
} catch (error) { broken = error }
await finish(broken)
