/** DeepSeek 语音：只发给它自己的地址，密钥哪里都不留；念过的不重复花钱；接不上时课照常讲。 */
import { mkdtemp, readdir, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { cloudVoice } from '../../src/client/lecture/cloud-voice.js'
import { LecturePlayer } from '../../src/client/lecture/player.js'
import type { Voice } from '../../src/client/lecture/voice.js'
import { createVoiceHandler, fixLength, Speech, VOICE_PREFIX } from '../../src/host/lecture/speech.js'

/** 长度写着占位数字的 WAV，和一边合成一边返回时一样。 */
function wav(samples = 200): Buffer {
  const file = Buffer.alloc(44 + samples)
  file.write('RIFF', 0); file.writeUInt32LE(0xffffffff, 4); file.write('WAVEfmt ', 8); file.writeUInt32LE(16, 16); file.write('data', 36); file.writeUInt32LE(0xffffffff, 40)
  return file
}
const SECRET = 'test-key-not-real'
const reply = (status: number, body: Buffer = wav()) => new Response(new Uint8Array(body), { status })
async function speech(send: typeof fetch, key: string | null = SECRET) {
  const dir = await mkdtemp(join(tmpdir(), 'dt2-voice-'))
  return { dir, it: new Speech({ ready: async () => key !== null, key: async () => key ?? undefined }, send, dir, 0) }
}

describe('宿主端合成', () => {
  it('发给 DeepSeek，长度改成真的；同一句不合成第二遍', async () => {
    const send = vi.fn<typeof fetch>(async () => reply(200))
    const { it: voice, dir } = await speech(send)
    const [a, b] = await Promise.all([voice.speak('你好', 'stella'), voice.speak('你好', 'stella')])
    expect(a.readUInt32LE(40)).toBe(200)
    expect(a.readUInt32LE(4)).toBe(a.length - 8)
    expect(b).toEqual(a)
    await voice.speak('你好', 'stella')
    expect(send).toHaveBeenCalledTimes(1)
    const [url, init] = send.mock.calls[0]!
    expect(url).toBe('https://api.deepseek.com/v1/tools/tts')
    expect(JSON.parse(String(init!.body))).toEqual({ text: '你好', voice_id: 'stella', format: 'wav' })
    await voice.speak('你好', 'tide')
    expect(send).toHaveBeenCalledTimes(2)
    // 存下来的只有声音，文件名和内容里都没有密钥和原文
    for (const name of await readdir(dir)) { expect(name).toMatch(/^[0-9a-f]{40}\.wav$/); expect((await readFile(join(dir, name))).includes(SECRET)).toBe(false) }
  })
  it('说清楚是哪一种接不上，不把密钥带出来；失败的不留着', async () => {
    for (const [status, code] of [[401, 'no-account'], [402, 'no-balance'], [429, 'busy'], [500, 'failed']] as const) {
      const { it: voice } = await speech(async () => reply(status))
      await expect(voice.speak('你好', 'stella')).rejects.toMatchObject({ code })
    }
    await expect((await speech(async () => reply(200), null)).it.speak('你好', 'stella')).rejects.toMatchObject({ code: 'no-account' })
    const leaky = await speech(async () => { throw new Error(`Bearer ${SECRET}`) })
    await expect(leaky.it.speak('你好', 'stella')).rejects.not.toThrow(SECRET)
    // 只留下一份记录：什么时候、什么代号、几个字
    expect(await readdir(leaky.dir)).toEqual(['trouble.log'])
    const notes = await readFile(join(leaky.dir, 'trouble.log'), 'utf8')
    expect(notes).not.toMatch(/Bearer|test-key|你好/)
    expect(notes.trim().split('\n').map((line) => (JSON.parse(line) as { why: string }).why)).toEqual(['network', 'network'])
    expect(() => fixLength(Buffer.from('not audio at all, just words that are long enough'))).toThrow()
  })
  it('断了一下的，自己再要一次；没余额的、等太久的、回到一半断掉的不再要', async () => {
    const dropped = Object.assign(new TypeError('fetch failed'), { cause: { code: 'ECONNRESET' } })
    for (const first of [async () => { throw dropped }, async () => reply(502)] as (typeof fetch)[]) {
      const send = vi.fn<typeof fetch>(async () => reply(200)).mockImplementationOnce(first)
      const { it: voice, dir } = await speech(send)
      expect((await voice.speak('你好', 'stella')).length).toBeGreaterThan(44)
      expect(send).toHaveBeenCalledTimes(2)
      expect(await readFile(join(dir, 'trouble.log'), 'utf8')).toMatch(/ECONNRESET|http-502/)
    }
    const cut = new Response(new ReadableStream({ start: (it) => { it.error(new Error('cut')) } }), { status: 200 })
    for (const [first, code] of [[async () => reply(402), 'no-balance'], [async () => { throw new DOMException('slow', 'TimeoutError') }, 'busy'], [async () => cut, 'failed']] as [typeof fetch, string][]) {
      const send = vi.fn<typeof fetch>(first)
      await expect((await speech(send)).it.speak('你好', 'stella')).rejects.toMatchObject({ code })
      expect(send).toHaveBeenCalledTimes(1)
    }
    await expect((await speech(async () => { throw dropped })).it.speak('你好', 'stella')).rejects.toMatchObject({ code: 'offline' })
  })
  it('没登录的不给用；音色和字数不对的退回去', async () => {
    const send = vi.fn<typeof fetch>(async () => reply(200))
    const handler = createVoiceHandler((await speech(send)).it)
    const call = async (path: string, body: unknown, peer: unknown) => {
      const res = { statusCode: 200, headers: {} as Record<string, string>, body: undefined as unknown, setHeader(name: string, value: string) { this.headers[name] = value }, end(value: unknown) { this.body = value } }
      const req = Object.assign((async function* () { yield Buffer.from(JSON.stringify(body)) })(), { method: body === undefined ? 'GET' : 'POST', url: VOICE_PREFIX + path })
      await handler(req as never, res as never, peer)
      return res
    }
    expect((await call('/speak', { text: '你好', voice: 'stella' }, undefined)).statusCode).toBe(401)
    expect((await call('/speak', { text: '你好', voice: '../../x' }, {})).statusCode).toBe(400)
    expect((await call('/speak', { text: 'x'.repeat(1001), voice: 'stella' }, {})).statusCode).toBe(400)
    expect(send).not.toHaveBeenCalled()
    expect((await call('/speak', { text: '你好', voice: 'stella' }, {})).headers['content-type']).toBe('audio/wav')
    expect(JSON.parse(String((await call('/state', undefined, {})).body))).toEqual({ ok: true, ready: true })
  })
})

describe('界面这边', () => {
  let made: FakeAudio[]
  class FakeAudio { playbackRate = 1; duration = 2; currentTime = 0; onplaying?: () => void; onended?: () => void; onerror?: () => void; pause = vi.fn(); constructor(readonly src: string) { made.push(this) } async play() { this.onplaying?.() } }
  const log = () => { const events: string[] = []; return { events, options: { rate: 1.5, onStart: () => events.push('start'), onProgress: () => {}, onEnd: () => events.push('end'), onFail: () => events.push('fail') } } }
  const settle = async (): Promise<void> => { for (let i = 0; i < 12; i += 1) await Promise.resolve() }
  let calls: string[]
  let status: number
  let code: string
  beforeEach(() => {
    made = []; calls = []; status = 200; code = 'no-balance'
    vi.stubGlobal('Audio', FakeAudio)
    vi.stubGlobal('requestAnimationFrame', () => 0); vi.stubGlobal('cancelAnimationFrame', () => {})
    vi.stubGlobal('fetch', async (_: string, init: RequestInit) => { calls.push((JSON.parse(String(init.body)) as { text: string }).text); return { ok: status === 200, blob: async () => ({}), json: async () => ({ error: { code } }) } })
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:${calls.length}`)
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  })
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

  it('提前备好的那句直接放，不再要一遍', async () => {
    const voice = cloudVoice('stella', undefined, () => {})
    voice.prepare!(['第二句'])
    await settle()
    const { events, options } = log()
    voice.speak('第二句', options)
    await settle()
    made[0]!.onended!()
    expect(calls).toEqual(['第二句'])
    expect(made[0]!.playbackRate).toBe(1.5)
    expect(events).toEqual(['start', 'end'])
  })
  it('余额不够：说一次，换电脑自带的声音接着讲，后面不再去要', async () => {
    status = 402
    const said: string[] = []
    const backup: Voice = { silent: false, speak: (text, { onEnd }) => { said.push(text); onEnd(); return () => {} } }
    const trouble = vi.fn()
    const voice = cloudVoice('stella', backup, trouble)
    const { events, options } = log()
    voice.speak('第一句', options)
    await settle()
    voice.speak('第二句', options)
    await settle()
    expect(said).toEqual(['第一句', '第二句'])
    expect(events).toEqual(['end', 'end'])
    expect(calls).toEqual(['第一句'])
    expect(trouble).toHaveBeenCalledTimes(1)
    expect(trouble).toHaveBeenCalledWith('no-balance')
  })
  it.each(['no-account', 'no-balance'])('提前备课就遇到 %s：不再发新请求，已经备好的仍能放', async (problem) => {
    const said: string[] = []
    const backup: Voice = { silent: false, speak: (text, { onEnd }) => { said.push(text); onEnd(); return () => {} } }
    const trouble = vi.fn()
    const voice = cloudVoice('stella', backup, trouble)
    const { events, options } = log()
    voice.prepare!(['第一句'])
    await settle()
    status = 502
    code = problem
    voice.prepare!(['第二句'])
    await settle()
    voice.prepare!(['第三句'])
    voice.speak('第一句', options)
    await settle()
    made[0]!.onended!()
    expect(trouble).not.toHaveBeenCalled()
    voice.speak('第二句', options)
    await settle()
    voice.speak('第三句', options)
    await settle()
    expect(calls).toEqual(['第一句', '第二句'])
    expect(said).toEqual(['第二句', '第三句'])
    expect(events).toEqual(['start', 'end', 'end', 'end'])
    expect(trouble.mock.calls).toEqual([[problem]])
  })
  it('预取时余额不足且没有本机声音，切到无声后按暂停，字幕也停下', async () => {
    vi.useFakeTimers()
    const player = new LecturePlayer()
    try {
      vi.stubGlobal('fetch', async (_: string, init: RequestInit) =>
        (JSON.parse(String(init.body)) as { text: string }).text === '第二句。'
          ? Response.json({ error: { code: 'no-balance' } }, { status: 502 })
          : reply(200))
      player.setVoice(cloudVoice('stella', undefined, () => {}))
      player.load([{ v: 1, id: 's1', sessionId: 's', seq: 1, kind: 'lesson', title: '示范', createdAt: '', steps: [{ say: '第一句。第二句。第三句。' }] }])
      player.play()
      await settle()
      made[0]!.onended!()
      await settle()
      expect(player.getView()).toMatchObject({ silent: true, caption: '第二句。' })
      player.pause()
      vi.advanceTimersByTime(5000)
      expect(player.getView()).toMatchObject({ phase: 'paused', caption: '第二句。' })
    } finally { player.dispose(); vi.useRealTimers() }
  })
  it('预取后没有本机声音，立刻停下就不再报播放失败', async () => {
    const voice = cloudVoice('stella', undefined, () => {})
    const { events, options } = log()
    status = 502
    voice.prepare!(['第一句'])
    await settle()
    const stop = voice.speak('第一句', options)
    stop()
    await settle()
    expect(events).toEqual([])
    expect(calls).toEqual(['第一句'])
  })
  it('重新打开声音创建新实例，登录恢复后可以再用云配音', async () => {
    const voice = cloudVoice('stella', undefined, () => {})
    status = 502; code = 'no-account'
    voice.prepare!(['第一句'])
    await settle()
    status = 200
    const again = cloudVoice('stella', undefined, () => {})
    again.speak('第一句', log().options)
    await settle()
    expect(calls).toEqual(['第一句', '第一句'])
    expect(made).toHaveLength(1)
  })
  it('预取时暂时断网，轮到这一句时仍能重新合成', async () => {
    const trouble = vi.fn()
    const voice = cloudVoice('stella', undefined, trouble)
    status = 502; code = 'offline'
    voice.prepare!(['下一句'])
    await settle()
    status = 200
    voice.speak('下一句', log().options)
    await settle()
    expect(calls).toEqual(['下一句', '下一句'])
    expect(made).toHaveLength(1)
    expect(trouble).not.toHaveBeenCalled()
  })
  it('断了一句：只有那句换成电脑的声音，下一句还是 DeepSeek；连着断才歇一会儿，提示只说一次', async () => {
    vi.useFakeTimers()
    try {
      const said: string[] = []
      const backup: Voice = { silent: false, speak: (text, { onEnd }) => { said.push(text); onEnd(); return () => {} } }
      const trouble = vi.fn()
      const voice = cloudVoice('stella', backup, trouble)
      const { options } = log()
      const say = async (text: string): Promise<void> => { voice.speak(text, options); await settle() }
      status = 502; code = 'offline'
      await say('一')
      status = 200
      await say('二')
      expect(said).toEqual(['一'])
      expect(made).toHaveLength(1)
      status = 502
      for (const text of ['三', '四', '五']) await say(text)
      // 第五句没有再去要：连着断了两句，先歇着
      expect(calls).toEqual(['一', '二', '三', '四'])
      expect(said).toEqual(['一', '三', '四', '五'])
      expect(trouble.mock.calls).toEqual([['offline'], ['offline']])
      status = 200
      vi.advanceTimersByTime(15_001)
      await say('六')
      expect(made).toHaveLength(2)
    } finally { vi.useRealTimers() }
  })
  it('等太久先换了电脑的声音，DeepSeek 的来晚了也不叠上去', async () => {
    vi.useFakeTimers()
    try {
      let arrive = (): void => {}
      vi.stubGlobal('fetch', () => new Promise((resolve) => { arrive = () => { resolve({ ok: true, blob: async () => ({}) }) } }))
      const said: string[] = []
      const backup: Voice = { silent: false, speak: (text) => { said.push(text); return () => {} } }
      cloudVoice('stella', backup, () => {}).speak('一句', log().options)
      vi.advanceTimersByTime(12_001)
      arrive()
      await settle()
      expect(said).toEqual(['一句'])
      expect(made).toHaveLength(0)
    } finally { vi.useRealTimers() }
  })
  it('停下以后，迟到的声音不会冒出来', async () => {
    const { events, options } = log()
    cloudVoice('stella', undefined, () => {}).speak('一句', options)()
    await settle()
    expect(made).toHaveLength(0)
    expect(events).toEqual([])
  })
})
