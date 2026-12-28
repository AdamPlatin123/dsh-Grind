/** 更新的走查：先让新版下载不了，看装不装得回旧版；再放好，真更新一次，看学过的主题还在不在。`DTUTOR_BROKEN` 是让假 npm 源坏掉的那个开关文件。 */
import { rm, writeFile } from 'node:fs/promises'
import { setTimeout as sleep } from 'node:timers/promises'

import { $, check, click, fill, finish, page, shot, toHome, waitFor } from './lib/walk.mjs'

const broken = process.env.DTUTOR_BROKEN
const ask = (path) => page.eval(async (to) => { try { const r = await fetch(`/diagnostic-tutor/study/${to}`); return r.ok ? await r.json() : { status: r.status } } catch { return { status: 0 } } }, path)
const watch = async (label) => {
  const since = Date.now()
  let last = ''
  while (Date.now() - since < 90_000) {
    const now = await ask('update')
    const said = await $('.dt2-about-update h3')
    const home = await $('[data-dt2-root="home"]')
    const line = JSON.stringify([now.phase ?? now.status, now.current, said, home ? '主页在' : '主页不在'])
    if (line !== last) console.log(`  ${label} ${((Date.now() - since) / 1000).toFixed(1)}s ${line}`)
    last = line
    if (now.phase && now.phase !== 'running' && Date.now() - since > 4000) { await sleep(3000); return ask('update') }
    await sleep(400)
  }
  return ask('update')
}
let error
try {
  await toHome()
  await fill('textarea[name="topic"]', '光合作用是怎么回事')
  await sleep(200)
  await click('[data-dt2-action="start-topic"]')
  await waitFor('[data-dt2-batch="basics"]', '开始了', 30_000)
  await click('[data-dt2-action="home"]')
  const before = (await ask('topics')).topics.map(({ sessionId }) => sessionId)
  await waitFor('[data-dt2-action="new-version"]')
  await shot('u1-home')
  await click('[data-dt2-action="new-version"]')
  await sleep(300); await shot('u2-about')
  await writeFile(broken, '')
  await click('[data-dt2-action="update"]')
  await sleep(700); await shot('u3-running')
  const failed = await watch('坏的')
  check('装不上就还是旧版', failed.phase === 'failed' && failed.current === '0.3.3', JSON.stringify(failed))
  await shot('u4-failed')
  await rm(broken, { force: true })
  check('自己回来了，说没更新成', (await $('.dt2-about-update h3')) === '没更新成')
  await click('[data-dt2-action="update"]')
  const good = await watch('好的')
  check('换成新版了', good.current === '0.3.4' && good.latest === null, JSON.stringify(good))
  await shot('u5-done')
  check('自己回来了，说更新好了', (await $('.dt2-about-update h3')) === '已经更新到 0.3.4')
  check('界面也是新版', (await $('.dt2-about h2'))?.includes('0.3.4'), await $('.dt2-about h2'))
  await shot('u6-after')
  const after = (await ask('topics')).topics.map(({ sessionId }) => sessionId)
  check('学过的主题还在', before.length === 1 && after.join() === before.join())
} catch (caught) { error = caught; await shot('u-error').catch(() => {}) }
await finish(error)
