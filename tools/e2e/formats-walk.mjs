/**
 * 各种格式都放一遍，看真的 DSH 转不转得出来：放映版和带宏的 PPT、OpenDocument、Markdown、txt。
 * 先用 `run-m1.sh --mock` 起好宿主，再运行 `DTUTOR_E2E_ROOT=/tmp/<目录> DOCS=<放文件的文件夹> node tools/e2e/formats-walk.mjs`。
 */
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

import { until } from './lib/cdp.mjs'
import { $, check, click, finish, page, records, shot, signal, toHome, waitFor } from './lib/walk.mjs'

const files = readdirSync(process.env.DOCS).filter((name) => !name.startsWith('.')).map((name) => join(process.env.DOCS, name))
const drag = (type, x, y) => page.send('Input.dispatchDragEvent', { type, x, y, data: { items: [], files, dragOperationsMask: 1 } })
let broken
try {
  await toHome()
  await page.eval(() => document.querySelector('[data-dt2-form="new-topic"]').scrollIntoView({ block: 'center' }))
  const [x, y] = await page.eval(() => { const { left, top, width, height } = document.querySelector('[data-dt2-form="new-topic"]').getBoundingClientRect(); return [left + width / 2, top + height / 2] })
  for (const type of ['dragEnter', 'dragOver', 'drop']) await drag(type, x, y)
  const papers = () => page.eval(() => [...document.querySelectorAll('[data-dt2-paper]')].map((one) => ({ state: one.dataset.dt2Paper, said: one.querySelector('.dt2-paper-head').innerText.replace(/\s+/g, ' ').trim(), toc: [...one.querySelectorAll('.dt2-toc-row')].map((row) => row.innerText.replace(/\s+/g, ' ').trim()) })))
  await until(async () => { const all = await papers(); return all.length === files.length && all.every(({ state }) => state !== 'reading') }, '每一份都有结果', signal, 90_000)
  for (const { state, said, toc } of await papers()) check(`收下：${said}`, state === 'ready', `${state} ${toc.join(' / ')}`)
  await shot('60-formats')
  // 只留 Markdown，照它开一门课：导师读得到原文
  while (await page.eval(() => { const one = [...document.querySelectorAll('[data-dt2-paper]')].find((paper) => !paper.innerText.includes('Vue')); one?.querySelector('[data-dt2-action="drop-paper"]').click(); return one !== undefined })) await new Promise((done) => setTimeout(done, 80))
  await shot('61-markdown')
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '摸底第一题')
  for (let i = 0; i < 6 && (await $('[data-dt2-batch="basics"]')); i += 1) { await click('[data-dt2-batch="basics"] [data-dt2-action="you-decide"]'); await new Promise((done) => setTimeout(done, 400)) }
  await waitFor('[data-dt2-batch="tutor"] .dt2-choice:not(:disabled)', '导师读过资料再出的题', 30_000)
  const tools = (await records()).filter(({ action }) => action.kind === 'tool').map(({ action }) => action.name)
  check('导师翻过这份 Markdown 才出题', tools.includes('book_read'), tools.join(' → '))
} catch (error) { broken = error }
await finish(broken)
