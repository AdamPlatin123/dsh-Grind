/**
 * 卷子是扫描的、是手机拍的，从头走到真题上白板。字由假模型「看图」抄出来，它不说字在哪；字的位置是插件真的在图上量的。
 * 先用 `DTUTOR_MOCK_SEES=1 run-m1.sh --mock` 起好宿主，再运行 `DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/scan-walk.mjs`。卷子和照片都是现做的，见 `lib/heat-photo.mjs`，只能在 Mac 上做。
 * 起宿主和走的时候都加上 `DTUTOR_E2E_NO_EYES=1`，就当自己是 Windows：没有系统自带的认字，照片由界面自己拉正。这一次的第二张还故意多抄出一大堆，看对不上时怎么办。
 */
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { EXAMS, printExams, topicsIn } from './lib/heat-exam.mjs'
import { emptyPhoto, photosOf, scanOf } from './lib/heat-photo.mjs'
import { $, check, click, finish, media, mock, overflow, page, records, root, shot, signal, size, toHome, waitFor, whole } from './lib/walk.mjs'

import { readPdf } from '../../lib/host/book/read.js'

const mac = !process.env.DTUTOR_E2E_NO_EYES
const own = [EXAMS[0], EXAMS[1]]
const [typed, wide] = await printExams(join(root, 'papers'), own)
const [scan, photos, table] = await Promise.all([scanOf(wide, join(root, 'scan'), '热学 2023 期末（扫描）.pdf'), photosOf(typed, join(root, 'photo'), mac ? undefined : ['jpg', 'JPG']), emptyPhoto(join(root, 'table'))])

/** 印着的字，交给假模型。故意抄错几个字，再漏掉一行。 */
const linesIn = async (file) => (await readPdf(await readFile(file))).pages.map(({ lines, w, h }) => lines.map(({ y, h: high, runs }) => ({ y: y + high / 2, x: runs[0][0], text: runs.map(([, , text]) => text).join('') })).map((line) => ({ ...line, w, h })))
const [typedLines, wideLines] = [await linesIn(typed), await linesIn(wide)]
const copied = (pages) => pages.map((lines) => lines.map(({ text }) => text).filter((text) => !text.includes('选择题每题只有一个答案')).map((text) => text.replace('镀了', '渡了').replace('铁栏杆', '铁拦杆')))
const extra = Array.from({ length: 30 }, (_, i) => `第 ${i + 1} 处图里什么都没有，模型自己编了一句话在这里`)
const tell = (body) => fetch(`${mock}/__mock/pages`, { method: 'POST', body: JSON.stringify(body) })
const pages = { '扫描': copied(wideLines).map((lines) => ({ lines })), ...Object.fromEntries(['照片', '2022'].map((name) => [name, copied(typedLines).map((lines, i) => ({ lines: !mac && i === 1 ? [...lines, ...extra] : lines, turn: 90 }))])) }
await tell({ pages })
/** 到现在一共请模型看了哪几页。 */
const looked = async () => (await records()).flatMap(({ action }) => (action.read ? [action.read] : []))

const boxOf = (selector) => page.eval((sel) => { const { left, top, width, height } = document.querySelector(sel).getBoundingClientRect(); return { x: left, y: top, w: width, h: height } }, selector)
const drop = async (files) => { const { x, y, w } = await boxOf('[data-dt2-form="new-topic"]'); await until(() => page.eval((px, py) => Boolean(document.elementFromPoint(px, py)?.closest('[data-dt2-form]')), x + w / 2, Math.max(y, 0) + 100), '宿主的弹窗让开了', signal, 15_000); for (const type of ['dragEnter', 'dragOver', 'dragOver', 'drop']) { await page.send('Input.dispatchDragEvent', { type, x: x + w / 2, y: Math.max(y, 0) + 100, data: { items: [], files, dragOperationsMask: 1 } }); await sleep(150) } }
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

let broken
try {
  await toHome()
  await page.eval(() => { const speak = speechSynthesis.speak.bind(speechSynthesis); speechSynthesis.speak = (u) => { u.volume = 0; speak(u) } })
  await page.eval(() => document.querySelector('[data-dt2-form="new-topic"]').scrollIntoView({ block: 'center' }))
  await page.eval(() => { window.told = []; new MutationObserver(() => { for (const el of document.querySelectorAll('[data-dt2-scan] > p')) if (told.at(-1) !== el.innerText) told.push(el.innerText) }).observe(document.body, { childList: true, subtree: true, characterData: true }) })
  if (!mac) {
    const heic = join(root, 'photo', 'IMG_9.HEIC')
    await writeFile(heic, Buffer.from('\0\0\0\x18ftypheic\0\0\0\0mif1heic', 'latin1'))
    await drop([heic])
    await until(async () => (await cards())[0]?.state === 'failed', 'HEIC 打不开', signal, 30_000)
    check('不是 Mac，又是 HEIC：说存成 JPG 再放', (await cards())[0].text.includes('先存成 JPG'), (await cards())[0].text)
    await click('[data-dt2-paper="failed"] [data-dt2-action="drop-paper"]')
  }
  await drop([scan, photos[0]])
  await until(async () => (await cards()).filter(({ state }) => state === 'unread').length === 2, '扫描件和照片都收好了', signal, 60_000)
  await waitFor('[data-dt2-scan-by]', '能请谁认')
  const asks = await page.eval(() => [...document.querySelectorAll('[data-dt2-scan-ask]')].map((el) => el.innerText))
  check('没点头之前：写明几页、请谁、用谁的额度，一页都没发出去', asks[0].includes(`${wideLines.length} 页都是图`) && asks[1].includes('1 张照片收好了') && asks.every((text) => text.includes('请 Mock Tutor 认这') && text.includes('用的是你自己的额度')) && (await looked()).length === 0, asks.join(' / ').replaceAll('\n', ' '))
  check('Mac 自带的认字是备用的，这时不摆出来', !(await $('[data-dt2-scan-by="mac"]')))
  check('这一屏只有一个蓝按钮', (await page.eval(() => [...document.querySelectorAll('.dt2-home .dt2-btn-accent')].filter((el) => el.getClientRects().length && !el.disabled).length)) === 1)
  await page.eval(() => document.querySelector('[data-dt2-paper]').scrollIntoView({ block: 'start' }))
  await shot('80-ask')
  await dark(true); await shot('80-dark'); await dark(false)
  await size(560); await sleep(500); await shot('80-narrow'); check('窄屏：点头的地方不横着溢出', (await overflow()).length === 0, JSON.stringify(await overflow())); await size(1360); await sleep(300)

  // 额度用完了
  await tell({ pages, fail: { after: 0, status: 402, message: 'Insufficient Balance' } })
  await click('[data-dt2-paper]:first-child [data-dt2-scan-by]')
  await until(async () => ((await $('[data-dt2-paper]:first-child [role="alert"]')) ?? '').includes('额度用完'), '说额度用完了', signal, 40_000)
  check('额度用完：停下说清楚；是 Mac 就摆出备用的，不是就没有', Boolean(await $('[data-dt2-scan-by="mac"]')) === mac, await $('[data-dt2-paper]:first-child [role="alert"]'))
  await shot('81-no-balance')
  await tell({ pages })

  await click('[data-dt2-paper]:first-child [data-dt2-scan-by]')
  await waitFor('[data-dt2-scan]', '开始认')
  await sleep(700)
  await page.shot(join(root, 'shots', '82-scanning.png'))
  await until(async () => (await cards())[0].state === 'ready', '扫描件认好了', signal, 60_000)
  await click('[data-dt2-paper]:last-child [data-dt2-scan-by]')
  await until(async () => (await cards()).filter(({ state }) => state === 'ready').length === 2, '照片也认好了', signal, 60_000)
  const told = [...new Set(await page.eval(() => window.told))]
  check('认的时候写着谁在认、认好了几页', told.some((text) => /Mock Tutor 正在看图认字：\d [页张]，认好了 \d [页张]/.test(text)), told.join(' / ').slice(0, 200))
  await drawn('.dt2-snips')
  await shot('83-two-ready')
  const first = await cards()
  check('扫描的那份：两栏、各大题重新编号，10 道都剪出来', first[0].found === 10, first[0].text)
  check('照片的那份：名字换成卷子上印的标题，先只有第一张上的 9 道', /2022\s*年秋季学期《热学》期末考试试卷/.test(first[1].name) && first[1].found === 9, `${first[1].name}：${first[1].found} 道`)
  check('图是横着存的：转正了再认', (await looked()).filter((text) => /照片/.test(text)).length === (mac ? 1 : 2), (await looked()).join(' '))

  // 漏拍的一张补进来
  const before = (await looked()).length
  await choose('[data-dt2-more]', [photos[1]])
  await until(async () => { const now = await cards(); return now[1]?.state === 'ready' && now[1].text.includes('2 张照片') }, '两张都在一份里', signal, 40_000)
  check('补的那张还没认，也要他点了才认', (await looked()).length === before && (await $('[data-dt2-paper]:last-child [data-dt2-scan-ask]')).includes('还有 1 张没认'), await $('[data-dt2-paper]:last-child [data-dt2-scan-ask]'))
  await shot('84-one-more')
  await click('[data-dt2-paper]:last-child [data-dt2-scan-by]')
  await until(async () => (await cards())[1].found > 9 && !(await $('[data-dt2-scan-ask]')), '补的那张认好了', signal, 40_000)
  check('认过的那张没有再认一遍', (await looked()).slice(before).every((text) => text.startsWith('Page 2 ')), (await looked()).slice(before).join(' '))
  await drawn('[data-dt2-paper]:last-child .dt2-snips')
  check('再加一张：还是一份，12 道题都在', (await cards()).length === 2 && (await cards())[1].found === 12, JSON.stringify((await cards())[1]))
  check('写明字可能认错', (await cards()).every(({ text }) => text.includes('公式和小字可能认错')))
  await page.eval(() => document.querySelector('[data-dt2-paper]').scrollIntoView({ block: 'start' }))
  await shot('85-more')
  await dark(true); await shot('85-dark'); await dark(false)
  await size(560); await sleep(500); await shot('85-narrow'); check('窄屏：主页不横着溢出', (await overflow()).length === 0, JSON.stringify(await overflow())); await size(1360); await sleep(300)

  // 字的位置量得准不准：拿卷子原来的 PDF 里写着的位置来比
  const kept = await page.eval(async () => {
    const { books } = await (await fetch('/diagnostic-tutor/book/list')).json()
    return Promise.all(books.map(async (book) => ({ id: book.id, name: book.name, kind: book.kind, pages: await Promise.all(Array.from({ length: book.pages }, async (_, i) => (await (await fetch(`/diagnostic-tutor/book/page?id=${book.id}&no=${i + 1}`)).json()).page.lines.map(({ y, h, runs, loose }) => ({ y: y + h / 2, x: runs[0][0], loose: loose === true, text: runs.map(([, , text]) => text).join('') })))) })))
  })
  check('换掉的那一份没有留在电脑里', kept.length === 2, kept.map(({ name }) => name).join(' / '))
  for (const [kind, truth, near] of [['pdf', wideLines, 0.012], ['photos', typedLines, 0.05]]) {
    const all = kept.find((one) => one.kind === kind).pages.flatMap((lines, no) => lines.flatMap((line) => { const want = truth[no].find(({ text }) => plain(text) === plain(line.text) && plain(text).length > 3); return want ? [{ text: line.text, loose: line.loose, off: Math.abs(line.y - want.y) }] : [] }))
    const known = all.filter(({ loose }) => !loose)
    const worst = known.reduce((far, one) => (one.off > far.off ? one : far), { off: 0, text: '' })
    const told = `${all.length} 行里 ${known.length} 行知道在哪；最远的差页高的 ${(worst.off * 100).toFixed(1)}%：${worst.text.slice(0, 16)}`
    check(kind === 'pdf' ? '扫描件：每行字的位置都对得上' : '照片：说得出位置的都对得上', worst.off < near && known.length > all.length * 0.9 - (kind === 'photos' && !mac ? typedLines[1].length : 0), told)
  }

  await drop([table])
  await until(async () => (await cards())[2]?.state === 'unread', '只拍到桌子的那张收好了', signal, 30_000)
  await tell({ pages: { ...pages, '照片': [] } })
  await click('[data-dt2-paper]:last-child [data-dt2-scan-by]')
  await until(async () => (await cards())[2]?.state === 'failed', '只拍到桌子的那张认不出', signal, 30_000)
  check('没有字的照片：说没认出来，教他怎么拍', (await cards())[2].text.includes('没认出字来'), (await cards())[2].text)
  await page.eval(() => document.querySelector('[data-dt2-paper]:last-child').scrollIntoView({ block: 'end' }))
  await shot('86-nothing')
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
  await page.eval(() => document.querySelector('.dt2-desk').scrollIntoView({ block: 'center' }))
  await shot('87-piles')
  await click('[data-dt2-pile="t1"] .dt2-pile-open')
  await waitFor('[data-dt2-spread="t1"]', '摊开一摞')
  await drawn('[data-dt2-spread]')
  await sleep(700)
  await page.eval(() => document.querySelector('[data-dt2-spread]').scrollIntoView({ block: 'start' }))
  await shot('87-spread')
  await click('[data-dt2-spread] header .dt2-btn-icon')
  await click('[data-dt2-action="pick-piles"]')
  await waitFor('[data-dt2-action="confirm-plan"]', '课排好了', 40_000)
  await click('[data-dt2-action="confirm-plan"]:not(:disabled)')
  await click('.dt2-lesson[data-state="now"] [data-dt2-open]')
  await waitFor('[data-dt2-wb-act="play"]', '第一段备好了', 30_000)
  await click('[data-dt2-wb-act="play"]')
  await waitFor('[data-dt2-exam][data-dt2-page="ready"] img', '照片上的真题上了白板', 30_000)
  const adrift = kept.find((one) => one.kind === 'photos').pages[1].every(({ loose }) => loose)
  if (adrift) {
    await skipTo(() => page.eval(() => document.querySelectorAll('.dt2-wb-exam .dt2-wb-page-said q').length === 2), '导师要划的两句')
    await sleep(900)
    check('不知道字印在哪：整张照片摆上去，要划的话写在上面，不乱划', (await page.eval(() => document.querySelectorAll('.dt2-wb-exam .dt2-wb-stroke').length)) === 0, await $('.dt2-wb-exam .dt2-wb-page-said'))
  } else {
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
  }
  await page.eval(() => document.querySelector('.dt2-wb-exam').scrollIntoView({ block: 'center' }))
  await shot('88-photo-on-board')
  check('真题在白板上露全了，右边没被盖住', await whole())
  check('页面没有报错', (await page.eval(() => window.errs.length)) === 0, await page.eval(() => window.errs.join(' ; ')))
} catch (error) { broken = error }
await finish(broken)
