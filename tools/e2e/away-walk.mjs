/**
 * 正听着课切到 DSH 别的页面再回来的走查：真实宿主、真实浏览器、假模型、假的 GPT-SoVITS，两分钟左右。先用 `run-m1.sh --mock` 起好宿主，再运行
 *   DTUTOR_E2E_ROOT=/tmp/<目录> node tools/e2e/away-walk.mjs
 * 看三件事：回来自己从停下的那个字接着讲，不用重新加载模型、不重新念；自己按了暂停的，回来还停着；刷新页面（和重开 DSH 一样）以后，停在原来那一句。
 */
import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

import { until } from './lib/cdp.mjs'
import { $, check, click, fill, finish, page, root, shot, sidebar, signal, toHome, waitFor } from './lib/walk.mjs'

const PORT = Number(process.env.DTUTOR_SOVITS_PORT || 18790)
const LOG = join(root, 'sovits.log')
const ask = (path, body) => page.eval(async (to, data) => (await fetch(`/diagnostic-tutor/${to}`, data ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) } : {})).json(), path, body)
const said = async () => (await readFile(LOG, 'utf8').catch(() => '')).split('\n').filter(Boolean).map((line) => JSON.parse(line))
/** 真的按一下鼠标：没人动过手的页面，浏览器不让出声。 */
const tap = async (selector) => {
  await waitFor(selector)
  const { x, y } = await page.eval((sel) => { const { left, top, width, height } = document.querySelector(sel).getBoundingClientRect(); return { x: left + width / 2, y: top + height / 2 } }, selector)
  for (const type of ['mousePressed', 'mouseReleased']) await page.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mousePressed' ? 1 : 0, clickCount: 1 })
}
/** 记下每一次真的响起来：几点、从第几秒放起、这一句多长。 */
const listen = () => page.eval(() => {
  window.heard = []; window.sounding = undefined
  const own = HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play = function play() { this.addEventListener('playing', () => { window.sounding = this; window.heard.push({ t: Date.now(), from: this.currentTime, long: this.duration }) }, { once: true }); return own.call(this) }
})
const heard = () => page.eval(() => window.heard)
const caption = () => $('.dt2-wb-caption')
const on = (act) => page.eval((name) => Boolean(document.querySelector(`[data-dt2-wb-act="${name}"]`)?.getClientRects().length), act)
const other = async () => {
  await page.eval(() => [...document.querySelectorAll('button,[role="button"],a')].find((el) => el.getClientRects().length && /^(插件|Plugins)$/.test((el.innerText || el.getAttribute('aria-label') || '').trim()))?.click())
  await until(() => page.eval(() => !document.querySelector('.dt2-wb-stage')), '切到了插件页', signal, 8000)
}
/** 回到「学习」，数一数多久才有声音。`nudge`：等几秒还不响，就自己点播放。 */
const back = async (nudge) => {
  const before = (await heard()).length
  const from = Date.now()
  await sidebar()
  await waitFor('.dt2-wb-caption', '回到课堂', 15_000)
  let clicked = false
  const first = await until(async () => {
    const all = await heard()
    if (all.length > before) return all[before]
    if (!clicked && nudge && Date.now() - from > nudge && await on('play')) { clicked = true; await tap('[data-dt2-wb-act="play"]') }
    return undefined
  }, '又有声音了', signal, 40_000)
  return { ms: first.t - from, clicked, from: first.from, line: await caption() }
}

let broken
try {
  await toHome()
  const ref = (await page.eval(async () => {
    const wav = new DataView(new ArrayBuffer(44 + 32_000)); const word = (at, text) => [...text].forEach((c, i) => wav.setUint8(at + i, c.charCodeAt(0)))
    word(0, 'RIFF'); wav.setUint32(4, 32_036, true); word(8, 'WAVEfmt '); wav.setUint32(16, 16, true); wav.setUint16(20, 1, true); wav.setUint16(22, 1, true); wav.setUint32(24, 16_000, true); wav.setUint32(28, 32_000, true); wav.setUint16(32, 2, true); wav.setUint16(34, 16, true); word(36, 'data'); wav.setUint32(40, 32_000, true)
    return (await fetch('/diagnostic-tutor/voice/gptsovits/audio', { method: 'POST', body: wav.buffer })).json()
  })).refAudio
  const fake = new URL('./lib/fake-sovits.mjs', import.meta.url).pathname
  // 上一遍走查留下的先停掉，从头数
  await ask('voice/gptsovits/control', { action: 'stop' })
  await writeFile(LOG, '')
  const config = await ask('voice/config/gptsovits', { enabled: true, mode: 'local', baseUrl: `http://127.0.0.1:${PORT}`, installDir: join(root, 'tmp'), command: `"${process.execPath}" "${fake}" ${PORT} 8 3 "${LOG}"` })
  const made = await ask('voice/gptsovits/voice', { name: '假的', refAudio: ref, promptText: '你好', promptLang: 'zh', textLang: 'auto' })
  if (!config.ok || !made.ok) throw new Error(`声音没设好：${JSON.stringify([config.error, made.error])}`)
  await page.eval((voice) => localStorage.setItem('dsh-diagnostic-tutor:board', JSON.stringify({ voice })), `gptsovits:${made.voice.id}`)
  await page.send('Page.reload')
  await sleep(1500)
  await toHome()
  await listen()

  await fill('textarea[name="topic"]', '数理统计：抽样分布（先举手）')
  await sleep(200)
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '开始了', 30_000)
  const id = await page.eval(() => document.querySelector('[data-dt2-root="course"]').dataset.dt2Session)
  await until(async () => (await ask(`course/state?sessionId=${id}`)).view.asking, '摸底题', signal, 30_000)
  await ask('course/basics', { sessionId: id, answers: [{ question: '你现在的基础是？', answer: '大三，学过概率论' }, { question: '用处', answer: null }] })
  await waitFor('[data-dt2-batch="tutor"]', '导师的题', 20_000)
  await until(() => page.eval(() => { const el = [...document.querySelectorAll('.dt2-choice')].find((one) => one.innerText.includes('看懂调查报告')); el?.click(); return Boolean(el) }), '选项', signal, 10_000)
  await sleep(400)
  if (await $('[data-dt2-action="picked"]')) await click('[data-dt2-action="picked"]')
  if (await until(() => $('[data-dt2-book-choice="2"]'), '书', signal, 6000).catch(() => null)) await click('[data-dt2-book-choice="2"]')
  await waitFor('[data-dt2-course="draft"]', '课排好了', 30_000)
  await until(async () => !(await ask(`course/state?sessionId=${id}`)).tutorRunning, '导师说完了', signal, 15_000)
  await click('[data-dt2-action="confirm-plan"]')
  await click('[data-dt2-open^="l1:"]')
  await waitFor('[data-dt2-wb-act="play"]', '这一节备好了', 30_000)

  let from = Date.now()
  await tap('[data-dt2-wb-act="play"]')
  await until(async () => (await heard()).length > 0, '开始讲了', signal, 40_000)
  console.log(`  第一次开讲等了 ${(((await heard())[0].t - from) / 1000).toFixed(1)} 秒`)
  await sleep(2500)
  const line = await caption()
  const stopped = await page.eval(() => window.sounding.currentTime)
  await shot('away-1-before')
  await other()
  check('走开就停声', await page.eval(() => window.sounding.paused))
  await shot('away-2-other')
  await sleep(5000)
  const spoken = (await said()).filter(({ what }) => what === 'say')
  let now = await back(4000)
  console.log(`  走开时：「${line}」第 ${stopped.toFixed(1)} 秒；回来：${(now.ms / 1000).toFixed(1)} 秒后有声音，${now.clicked ? '要自己点播放' : '自己接着讲'}，「${now.line}」从第 ${now.from.toFixed(1)} 秒放`)
  await shot('away-3-back')
  check('回来自己接着讲，不用点', !now.clicked)
  check('两秒内就有声音', now.ms < 2000, `${(now.ms / 1000).toFixed(1)} 秒`)
  check('还是停下的那一句，从停下的地方放', now.line === line && Math.abs(now.from - stopped) < 1.5, `${stopped.toFixed(1)} → ${now.from.toFixed(1)}`)
  const after = (await said()).filter(({ what }) => what === 'say')
  check('模型只启动过一次，没有哪一句念两遍', (await said()).filter(({ what }) => what === 'boot').length === 1 && new Set(after.map(({ text }) => text)).size === after.length, `${spoken.length} → ${after.length} 句`)

  await sleep(1500)
  await click('[data-dt2-wb-act="pause"]')
  const held = await caption()
  await other()
  await sleep(800)
  const count = (await heard()).length
  await sidebar()
  await waitFor('.dt2-wb-caption', '回到课堂', 15_000)
  await sleep(2500)
  check('自己按了暂停的，回来还停着', (await heard()).length === count && await on('play') && (await caption()) === held, await caption())

  await page.send('Page.reload')
  await sleep(1500)
  await until(() => page.eval(() => Boolean(document.querySelector('[data-conversation-content], [data-dt2-root]'))), '刷新好了', signal, 30_000)
  await listen()
  for (let i = 0; i < 20 && !(await $('[data-dt2-root]')); i += 1) { await sidebar(); await sleep(400) }
  if (!(await $('.dt2-wb-caption'))) console.log('  刷新后停在', await page.eval(() => document.querySelector('[data-dt2-root]')?.dataset.dt2Root))
  for (let i = 0; i < 20 && !(await $('.dt2-wb-caption')); i += 1) { await page.eval(() => (document.querySelector('[data-dt2-open^="l1:"]') ?? document.querySelector('[data-dt2-action="resume"]'))?.click()); await sleep(600) }
  await sleep(2500)
  check('刷新以后停在原来那一句，不忽然出声', (await heard()).length === 0 && (await caption()) === held, `${held} → ${await caption()}`)
  await shot('away-4-reload')
  check('页面没报错', (await page.eval(() => window.errs ?? [])).length === 0, String(await page.eval(() => window.errs ?? [])))
} catch (error) { broken = error }
await finish(broken)
