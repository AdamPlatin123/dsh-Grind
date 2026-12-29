/** DeepSeek 语音：只发给它自己的地址，密钥哪里都不留；念过的不重复花钱；接不上时课照常讲。 */
import { mkdtemp, readdir, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { cloudVoice } from '../../src/client/lecture/cloud-voice.js'
import type { Voice } from '../../src/client/lecture/voice.js'
import { apiKey, createVoiceHandler, fixLength, hostKeys, Speech, VOICE_PREFIX } from '../../src/host/lecture/speech.js'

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

describe('用谁的账号', () => {
  /** 宿主：填没填 API Key，登没登录账号。 */
  const host = (key: string | undefined, token: string | undefined) => ({
    get: (name: string) => name === 'credentials' ? { describe: async () => ({ configured: key !== undefined }), resolve: async () => (key === undefined ? undefined : { value: key }) }
      : name === 'deepseekAccount' ? { resolveToken: async () => token } : undefined,
  }) as unknown as Parameters<typeof apiKey>[0]
  it('配音只认 API Key，只登录了账号的不算能用，也不拿令牌去试', async () => {
    const signedIn = apiKey(host(undefined, 'account-token'))
    expect([await signedIn.ready(), await signedIn.key()]).toEqual([false, undefined])
    const send = vi.fn<typeof fetch>(async () => reply(200))
    const dir = await mkdtemp(join(tmpdir(), 'dt2-voice-'))
    await expect(new Speech(signedIn, send, dir, 0).speak('你好', 'stella')).rejects.toMatchObject({ code: 'no-account' })
    expect(send).not.toHaveBeenCalled()
    const filled = apiKey(host(SECRET, 'account-token'))
    expect([await filled.ready(), await filled.key()]).toEqual([true, SECRET])
  })
  it('语音识别照旧：没填 API Key 的，用登录的账号', async () => {
    const signedIn = hostKeys(host(undefined, 'account-token'))
    expect([await signedIn.ready(), await signedIn.key()]).toEqual([true, 'account-token'])
    expect(await hostKeys(host(SECRET, 'account-token')).key()).toBe(SECRET)
    expect(await hostKeys(host(undefined, undefined)).ready()).toBe(false)
  })
})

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
  it('余额不够或合成失败：直接报错并触发 onFail，绝不回退到电脑自带声音', async () => {
    status = 402
    const said: string[] = []
    const backup: Voice = { silent: false, speak: (text, { onEnd }) => { said.push(text); onEnd(); return () => {} } }
    const trouble = vi.fn()
    const voice = cloudVoice('stella', backup, trouble)
    expect(voice.strict).toBe(true)
    const { events, options } = log()
    voice.speak('第一句', options)
    await settle()
    expect(said).toEqual([])
    expect(events).toEqual(['fail'])
    expect(calls).toEqual(['第一句'])
    expect(trouble).toHaveBeenCalledTimes(1)
    expect(trouble).toHaveBeenCalledWith('no-balance', undefined)
  })
  it('服务出错后每次重试都会正常发起请求，且绝不静默回退系统语音', async () => {
    const said: string[] = []
    const backup: Voice = { silent: false, speak: (text, { onEnd }) => { said.push(text); onEnd(); return () => {} } }
    const trouble = vi.fn()
    const voice = cloudVoice('stella', backup, trouble)
    const first = log()
    status = 502; code = 'offline'
    voice.speak('一', first.options)
    await settle()
    expect(first.events).toEqual(['fail'])
    expect(said).toEqual([])
    expect(trouble).toHaveBeenCalledWith('offline', undefined)

    const second = log()
    status = 200
    voice.speak('二', second.options)
    await settle()
    expect(made).toHaveLength(1)
    made[0]!.onended!()
    expect(second.events).toEqual(['start', 'end'])
    expect(said).toEqual([])
  })
  it('等太久直接报 busy 并失败，迟到的音频不会冒出来，也不回退系统语音', async () => {
    vi.useFakeTimers()
    try {
      let arrive = (): void => {}
      vi.stubGlobal('fetch', () => new Promise((resolve) => { arrive = () => { resolve({ ok: true, blob: async () => ({}) }) } }))
      const said: string[] = []
      const backup: Voice = { silent: false, speak: (text) => { said.push(text); return () => {} } }
      const trouble = vi.fn()
      const { events, options } = log()
      cloudVoice('stella', backup, trouble).speak('一句', options)
      vi.advanceTimersByTime(15_001)
      arrive()
      await settle()
      expect(said).toEqual([])
      expect(events).toEqual(['fail'])
      expect(trouble).toHaveBeenCalledWith('busy', undefined)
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
