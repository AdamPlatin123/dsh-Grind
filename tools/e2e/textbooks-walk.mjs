/** 在隔离宿主里选书、补书、勾章节，再让假导师按勾选排课。 */
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { makeBook } from './lib/large-book.mjs'
import { printBook } from './lib/heat-book.mjs'
import { $, check, click, fill, finish, media, overflow, page, records, root, shot, size, toHome, waitFor } from './lib/walk.mjs'

// 设 DTUTOR_MOCK_REOPEN=1 启动 --mock，先用 DTUTOR_BOOK_STEP=before，宿主重开后用 after。
const step = process.env.DTUTOR_BOOK_STEP
const file = step === 'after' ? join(root, 'linear', '线代小课本.pdf') : await printBook(join(root, 'linear'), '线代小课本', [
  ['第一章 坐标', [['1.1 横坐标', '从原点向右走 2 格。'], ['1.2 纵坐标', '再向上走 1 格。']]],
  ['第二章 方程组', [['2.1 消元法', '已知 x + y = 5 和 x − y = 1，相加得到 2x = 6。回代可得 y = 2。'], ['2.2 解和交点', '两条直线平行且不重合时，没有公共点。重合时，有无穷多个公共点。']]],
  ['第三章 矩阵', [['3.1 系数矩阵', '按未知数的顺序排好系数。'], ['3.2 增广矩阵', '再加上常数列。']]],
])
async function home() {
  await click('[data-dt2-action="home"]')
  await waitFor('[data-dt2-form="new-topic"]')
}
async function start(topic, auto = false) {
  await fill('textarea[name="topic"]', topic)
  await page.eval(() => document.querySelector('input[name="kind"][value="long"]').click())
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]')
  for (let i = 0; i < 5; i++) {
    await click('[data-dt2-batch="basics"] [data-dt2-action="you-decide"]:not(:disabled)')
    await sleep(300)
  }
  await click('[data-dt2-batch="tutor"] [data-dt2-action="you-decide"]')
  await sleep(350)
  await click('[data-dt2-batch="tutor"] [data-dt2-action="you-decide"]:not(:disabled)')
  await waitFor(auto ? '.dt2-biblio[data-first]' : '[data-dt2-book-choice="1"]:not(:disabled)', '准备选教材', 30000)
  await sleep(750)
}
async function drop(pdf) {
  await page.eval(() => document.querySelector('.dt2-book-drop').scrollIntoView({ block: 'center' }))
  const at = await page.eval(() => { const box = document.querySelector('.dt2-book-drop').getBoundingClientRect(); return { x: box.x + 42, y: box.y + 20 } })
  for (const type of ['dragEnter','dragOver','drop']) await page.send('Input.dispatchDragEvent', { type, ...at, data: { items: [], files: [pdf], dragOperationsMask: 1 } })
  await waitFor('[data-dt2-paper="ready"]', '读目录', 30000)
}
async function drag() {
  await drop(file)
  await click('[data-dt2-action="tick-all"]')
  await page.eval(() => [...document.querySelectorAll('.dt2-toc-row')].find((el) => el.innerText.includes('第二章')).click())
  await page.eval(() => document.querySelector('[data-dt2-action="use-books"]').scrollIntoView({ block: 'center' }))
}
let broken
try {
  await toHome()
  if (process.env.DTUTOR_E2E_LANG === 'en') {
    await start('First-year linear algebra')
    check('英文教材题', (await $('[data-dt2-book-choice="1"]'))?.includes('Find me a book'))
    await click('[data-dt2-book-choice="1"]')
    await waitFor('[data-dt2-title="ila"][data-first]')
    check('英文课程首选英文书', (await $('.dt2-biblio[data-first]'))?.includes('Interactive Linear Algebra'))
    await shot('books-en')
    await size(390)
    await shot('books-en-narrow')
    check('英文窄屏不横溢', !(await overflow()).length)
    await finish()
  }
  if (step !== 'after') {
    await start('大一线性代数')
    await shot('books-question')
    await page.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'b', code: 'KeyB' })
    await waitFor('[data-dt2-title="ntnu-linear"]')
    check('首选和官网', await page.eval(() => document.querySelector('.dt2-biblio[data-first] a')?.href === 'https://math.ntnu.edu.tw/~li/lin.html'))
    await shot('books-linear')
    if (process.env.DTUTOR_TEST_LINKS) {
      await click('.dt2-biblio[data-first] a')
      await sleep(1000)
      const { targetInfos } = await page.send('Target.getTargets')
      check('另开作者的下载页', targetInfos.some(({ url }) => url === 'https://math.ntnu.edu.tw/~li/lin.html'))
    }
    await size(390)
    await media('dark')
    await shot('books-narrow')
    check('390 px 不横溢', !(await overflow()).length, JSON.stringify(await overflow()))
    await size(1360)
    await click('.dt2-biblio summary')
    await shot('books-dark')
    await media('light')
    await click('.dt2-biblio summary')
    await drag()
    await shot('books-chapters')
    await home()
    if (step === 'before') {
      await sleep(700)
      await writeFile(join(root, 'reopen'), '')
      await finish()
    }
  }
  await click('[data-dt2-action="resume"]')
  await waitFor('[data-dt2-action="use-books"]:not(:disabled)')
  check('重新打开保留推荐和章节', !!(await $('[data-dt2-title="ntnu-linear"]')) && (await $('.dt2-paper-head'))?.includes('选了 4 页'))
  await click('[data-dt2-action="use-books"]:not(:disabled)')
  await waitFor('[data-dt2-action="confirm-plan"]', '按书排课', 30000)
  const calls = await records()
  const tools = calls.map(({ action }) => action.name).filter(Boolean).join(',')
  check('先读再排', tools.includes('book_read,course_plan'), tools)
  console.log('课程工具中有 web_search', calls.some(({ toolNames }) => toolNames.includes('course_plan') && toolNames.includes('web_search')))
  check('照勾的页排课', (await $('.dt2-lesson-book'))?.includes('线代小课本》第 5–6 页'))
  await waitFor('[data-dt2-action="confirm-plan"]:not(:disabled)')
  await shot('books-route')
  await home()
  await start('高中力学，我没有教材', true)
  check('自己说没有教材，不重问。高中力学首选高中物理', !!(await $('[data-dt2-title="wu-physics-1"][data-first]')))
  await shot('books-physics')
  await click('[data-dt2-action="skip-books"]')
  await waitFor('[data-dt2-action="confirm-plan"]', '不用书也能排课', 30000)
  check('不用书可以排课', !(await $('.dt2-lesson-book')))
  await home()
  await start('我想自学机器学习')
  await click('[data-dt2-book-choice="1"]')
  await waitFor('[data-dt2-title="iris-ml"][data-first]')
  check('机器学习先推荐中文图解，也有配代码的基础篇', !!(await $('[data-dt2-title="d2l-basics"]')))
  await shot('books-ml')
  await home()
  await start('拓扑学，虚构学校的测试同学')
  await click('[data-dt2-book-choice="1"]')
  await waitFor('[data-dt2-action="find-online"]:not(:disabled)')
  await shot('books-before-search')
  await click('[data-dt2-action="find-online"]')
  await waitFor('[data-dt2-search]:not([data-dt2-search="pending"])', '搜索完成', 27000)
  const searches = (await records()).filter(({ action }) => action.kind === 'search')
  const result = await page.eval(() => document.querySelector('[data-dt2-search]').dataset.dt2Search)
  console.log('搜索结果', result)
  if (process.env.DTUTOR_MOCK_SEARCH) {
    check('1 次搜索，没带原问题或姓名', searches.length === 1 && searches[0].query === 'Mathematics topology undergraduate 中文 教材' && !searches[0].original, JSON.stringify(searches))
    check('没有采信搜索摘要或内网地址', result === 'empty' && !await $('.dt2-biblio'))
  } else check('未配置搜索时不外发', result === 'unavailable' && !searches.length)
  await shot('books-empty')
  await click('[data-dt2-action="skip-books"]')
  await waitFor('[data-dt2-action="confirm-plan"]', '没找到也排课', 30000)
  await home()
  await start('我有自己的线性代数教材')
  await click('[data-dt2-book-choice="0"]')
  await waitFor('.dt2-book-drop')
  check('有书直接放，没有推荐卡', !(await $('.dt2-biblio')))
  await drag()
  await click('[data-dt2-action="use-books"]:not(:disabled)')
  await waitFor('[data-dt2-action="confirm-plan"]', '自己的书也能排课', 30000)
  check('直接放书也按选的页排', (await $('.dt2-lesson-book'))?.includes('线代小课本》第 5–6 页'))
  await home()
  await start('方程组练习')
  await click('[data-dt2-book-choice="0"]')
  await waitFor('.dt2-book-drop')
  const many = join(root, 'equations.pdf')
  await makeBook(many, 9 * 1024 ** 2, 260)
  await drop(many)
  await waitFor('[data-dt2-progress="reading"]')
  await click('[data-dt2-action="index-book"]')
  await waitFor('[data-dt2-progress="paused"]')
  await click('[data-dt2-action="by-page"]')
  await waitFor('.dt2-toc-pages input')
  await click('[data-dt2-action="by-page"]')
  await waitFor('.dt2-toc-row')
  await page.eval(() => [...document.querySelectorAll('.dt2-toc-row')].find((el) => el.innerText.includes('Equations')).click())
  await click('[data-dt2-action="index-picks"]')
  await waitFor('[data-dt2-progress="reading"]')
  await page.eval(() => document.querySelector('.dt2-toc').scrollIntoView({ block: 'center' }))
  await sleep(950)
  await shot('books-progress')
  await waitFor('[data-dt2-progress="selected"]', '挑着读完', 30000)
  check('选第 2 章，直接读到第 260 页', (await $('[data-dt2-progress="selected"]'))?.includes('260'))
  await shot('books-selected')
  await click('[data-dt2-action="skip-books"]')
  await waitFor('[data-dt2-action="confirm-plan"]', '中途跳过', 30000)
} catch (error) { broken = error } finally { await finish(broken) }
