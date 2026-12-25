/** 耳朵：一段段按先后变成字；没转成的留着、能再试；停下来等最后一段；不要了就真的不要了。 */
import { afterEach, describe, expect, it, vi } from 'vitest'

import { EarError } from '../../src/client/lecture/hear/ear.js'
import type { EarHooks } from '../../src/client/lecture/hear/ear.js'
import { hostEars, micEar } from '../../src/client/lecture/hear/host-ear.js'
import { openMic } from '../../src/client/lecture/hear/mic.js'
import type { Clip } from '../../src/client/lecture/hear/mic.js'

afterEach(() => { vi.unstubAllGlobals() })
const clip = (tag: number): Clip => ({ blocks: [], rate: 48_000, tag })
const soon = (): Promise<void> => new Promise((done) => { setTimeout(done, 0) })

function setup(turn: (clip: Clip) => Promise<string>) {
  let give!: (clip: Clip) => void
  const log: string[] = []
  const hooks: EarHooks = { onLevel: () => undefined, onText: (text, tag) => log.push(`${tag}:${text}`), onPending: (count) => log.push(`left ${count}`), onTrouble: (trouble) => log.push(`! ${trouble}`) }
  const ended: string[] = []
  const listen = (async (_tag: number, { onClip }: { onClip: (clip: Clip) => void }) => { give = onClip; return { mark() {}, stop: () => ended.push('stop'), drop: () => ended.push('drop') } }) as unknown as typeof openMic
  return { log, ended, give: (tag: number) => give(clip(tag)), open: () => micEar('local', turn, listen).open(0, hooks) }
}

describe('一段段变成字', () => {
  it('先说的先出来，后一段转得再快也排队', async () => {
    const waits: ((text: string) => void)[] = []
    const it = setup(() => new Promise((done) => waits.push(done)))
    await it.open()
    it.give(1); it.give(2)
    await soon()
    expect(waits).toHaveLength(1)
    waits[0]!('一'); await soon(); waits[1]!('二'); await soon()
    expect(it.log).toEqual(['left 1', 'left 2', '1:一', 'left 1', '2:二', 'left 0'])
  })
  it('哪一段没转成：停在那里，声音留着，再试就接着来', async () => {
    let fail = true
    const it = setup(async ({ tag }) => { if (fail) throw new EarError('busy'); return `第${tag}段` })
    const hearing = await it.open()
    it.give(1); await soon(); it.give(2); await soon()
    expect(it.log).toEqual(['left 1', '! busy', 'left 2'])
    await hearing.stop()
    fail = false
    hearing.retry(); await soon()
    expect(it.log.slice(3)).toEqual(['1:第1段', 'left 1', '2:第2段', 'left 0'])
  })
  it('停下来：先放开麦克风，等最后一段变成字才算完', async () => {
    let finish!: (text: string) => void
    const it = setup(() => new Promise((done) => { finish = done }))
    const hearing = await it.open()
    it.give(1); await soon()
    let over = false
    const stopped = hearing.stop().then(() => { over = true })
    await soon()
    expect(it.ended).toEqual(['stop'])
    expect(over).toBe(false)
    finish('好了'); await stopped
    expect(it.log).toContain('1:好了')
  })
  it('不要了：正在转的也作废', async () => {
    let finish!: (text: string) => void
    const it = setup(() => new Promise((done) => { finish = done }))
    const hearing = await it.open()
    it.give(1); await soon()
    hearing.drop(); finish('晚了'); await soon()
    expect(it.ended).toEqual(['drop'])
    expect(it.log).toEqual(['left 1'])
  })
})

describe('开始之前', () => {
  it('不让用麦克风、没有麦克风，说得出是哪一种；问的是只要声音', async () => {
    const ask = vi.fn(async () => { throw new DOMException('', 'NotAllowedError') })
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: ask } }); vi.stubGlobal('AudioContext', class {})
    const hooks = { onLevel() {}, onClip() {}, onLost() {} }
    await expect(openMic(0, hooks)).rejects.toMatchObject({ trouble: 'denied' })
    expect(ask).toHaveBeenCalledWith({ audio: expect.objectContaining({ channelCount: 1 }) })
    ask.mockImplementation(async () => { throw new DOMException('', 'NotFoundError') })
    await expect(openMic(0, hooks)).rejects.toMatchObject({ trouble: 'no-mic' })
  })
  it('没有麦克风的地方不去问宿主；问到了照宿主说的先后', async () => {
    const get = vi.fn(async () => Response.json({ ok: true, ways: ['local', 'cloud'] }))
    vi.stubGlobal('fetch', get); vi.stubGlobal('navigator', {})
    expect(await hostEars('zh')).toEqual({ ears: [], lack: 'no-mic' })
    expect(get).not.toHaveBeenCalled()
    vi.stubGlobal('navigator', { mediaDevices: { getUserMedia: () => undefined } }); vi.stubGlobal('AudioContext', class {})
    expect((await hostEars('zh')).ears.map(({ kind }) => kind)).toEqual(['local', 'cloud'])
    get.mockImplementation(async () => Response.json({ ok: true, ways: [], lack: 'no-account' }))
    expect(await hostEars('zh')).toEqual({ ears: [], lack: 'no-account' })
    get.mockImplementation(async () => { throw new Error('offline') })
    expect(await hostEars('zh')).toEqual({ ears: [], lack: 'unknown' })
  })
})
