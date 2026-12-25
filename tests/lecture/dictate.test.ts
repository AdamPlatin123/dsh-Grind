/** 说的话变成字：走哪条路说在前面，选了本机的绝不发到网上；账号不外传，坏的声音不收。 */
import { Readable } from 'node:stream'
import { describe, expect, it, vi } from 'vitest'

import { createHearHandler, Dictation, HEAR_PREFIX, isSpeechWav, MAX_AUDIO } from '../../src/host/lecture/dictate.js'
import type { SpeechToText } from '../../src/host/lecture/dictate.js'
import { encodeWav } from '../../src/client/lecture/hear/mic.js'

const KEY = 'sk-only-for-this-test'
const keys = (ready: boolean) => ({ ready: async () => ready, key: async () => (ready ? KEY : undefined) })
const wav = Buffer.from(encodeWav(new Float32Array(16_000).fill(0.1)))
type Phase = 'ready' | 'standby' | 'unprepared' | 'unavailable'
function service(phases: { local?: Phase; cloud?: Phase }, chosen?: 'local' | 'cloud', fail?: string): { readonly it: SpeechToText; readonly used: [string, string][] } {
  const used: [string, string][] = []
  const all = [
    ...(phases.cloud ? [{ id: 'deepseek-asr', location: 'cloud' as const, languages: ['auto'], preparation: { phase: phases.cloud } }] : []),
    ...(phases.local ? [{ id: 'sensevoice-local', location: 'host-local' as const, languages: ['auto', 'zh', 'en'], preparation: { phase: phases.local } }] : []),
  ]
  return {
    used,
    it: {
      snapshot: () => ({ providers: all, selection: { mode: chosen ? 'explicit' : 'auto', providerId: chosen === 'local' ? 'sensevoice-local' : 'deepseek-asr' } }),
      resolve: ({ providerId, language }) => { used.push([providerId, language]); return {} },
      transcribe: async () => { if (fail) throw Object.assign(new Error('no'), { code: fail }); return { text: ' 一开始凉得快。 ' } },
    },
  }
}
const ways = async (own: SpeechToText | undefined, account: boolean) => new Dictation(keys(account), () => own).ways()

describe('能走哪条路', () => {
  it('本机的不花钱、不上传，排前面；宿主里点名要云端的，云端排前面', async () => {
    expect(await ways(service({ local: 'ready', cloud: 'ready' }).it, true)).toEqual({ ways: ['local', 'cloud'] })
    expect(await ways(service({ local: 'ready', cloud: 'ready' }, 'cloud').it, true)).toEqual({ ways: ['cloud', 'local'] })
    expect(await ways(service({ local: 'standby', cloud: 'unavailable' }).it, false)).toEqual({ ways: ['local'] })
  })
  it('没开宿主的语音输入：有账号就用 DeepSeek，没有就说差什么', async () => {
    expect(await ways(undefined, true)).toEqual({ ways: ['cloud'] })
    expect(await ways(undefined, false)).toEqual({ ways: [], lack: 'no-account' })
    expect(await ways(service({ local: 'unprepared' }).it, true)).toEqual({ ways: ['cloud'] })
  })
  it('学习者点名要本机转：没准备好也不改成发到网上', async () => {
    expect(await ways(service({ local: 'unprepared', cloud: 'ready' }, 'local').it, true)).toEqual({ ways: [], lack: 'unprepared' })
    expect(await ways(service({ local: 'ready', cloud: 'ready' }, 'local').it, true)).toEqual({ ways: ['local'] })
  })
  it('宿主的服务出了错，当它不在', async () => {
    const broken = { snapshot: () => { throw new Error('x') } } as unknown as SpeechToText
    expect(await ways(broken, false)).toEqual({ ways: [], lack: 'no-account' })
  })
})

describe('转一段', () => {
  it('本机转：不碰网络，语言说得出就带上', async () => {
    const send = vi.fn()
    const { it: own, used } = service({ local: 'ready', cloud: 'ready' })
    const dictation = new Dictation(keys(true), () => own, send)
    expect(await dictation.text(wav, 'local', 'zh')).toBe('一开始凉得快。')
    expect(await dictation.text(wav, 'cloud', 'zh')).toBe('一开始凉得快。')
    expect(used).toEqual([['sensevoice-local', 'zh'], ['deepseek-asr', 'auto']])
    expect(send).not.toHaveBeenCalled()
  })
  it('说好在本机转、本机忽然没了：报错，不改走网上', async () => {
    const send = vi.fn()
    await expect(new Dictation(keys(true), () => undefined, send).text(wav, 'local', 'zh')).rejects.toMatchObject({ code: 'failed' })
    expect(send).not.toHaveBeenCalled()
  })
  it('直接用 DeepSeek：只发到它自己的地址，原样发出这一段', async () => {
    const send = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ request_id: 'r', text: ' 越来越慢 ', duration_ms: 1000 }))
    expect(await new Dictation(keys(true), () => undefined, send as never).text(wav, 'cloud', 'zh')).toBe('越来越慢')
    const [url, init] = send.mock.calls[0]!
    expect(url).toBe('https://api.deepseek.com/v1/tools/asr')
    expect(init).toMatchObject({ method: 'POST', redirect: 'error', headers: { authorization: `Bearer ${KEY}` } })
    expect(Buffer.from(await ((init.body as FormData).get('file') as Blob).arrayBuffer()).equals(wav)).toBe(true)
  })
  it.each([[401, 'no-account'], [402, 'no-balance'], [429, 'busy'], [503, 'busy'], [400, 'bad-audio'], [500, 'failed']])('DeepSeek 回 %i 说成 %s', async (status, code) => {
    await expect(new Dictation(keys(true), () => undefined, (async () => new Response('', { status })) as never).text(wav, 'cloud', 'zh')).rejects.toMatchObject({ code })
  })
  it.each([['quota-exceeded', 'no-balance'], ['sign-in-required', 'no-account'], ['timeout', 'busy'], ['oops', 'failed']])('宿主说 %s 就是 %s', async (from, code) => {
    await expect(new Dictation(keys(true), () => service({ cloud: 'ready' }, undefined, from).it).text(wav, 'cloud', 'zh')).rejects.toMatchObject({ code })
  })
  it('网断了：错误里不带账号', async () => {
    const error = await new Dictation(keys(true), () => undefined, (async () => { throw new Error(`Bearer ${KEY}`) }) as never).text(wav, 'cloud', 'zh').catch((one: Error) => one)
    expect(String((error as Error).message)).toBe('failed')
  })
  it('只收 16 千赫单声道的 WAV，两分钟以内', () => {
    expect(isSpeechWav(wav)).toBe(true)
    expect(isSpeechWav(Buffer.from('hello'))).toBe(false)
    expect(isSpeechWav(wav.subarray(0, 100))).toBe(false)
    const stereo = Buffer.from(wav); stereo.writeUInt16LE(2, 22)
    expect(isSpeechWav(stereo)).toBe(false)
    expect(isSpeechWav(Buffer.alloc(MAX_AUDIO + 2))).toBe(false)
  })
})

describe('接口', () => {
  const call = async (method: string, path: string, body?: Buffer, peer: unknown = {}) => {
    const out = { statusCode: 200, text: '', setHeader() {}, end(text: string) { this.text = text } }
    await createHearHandler(new Dictation(keys(true), () => service({ local: 'ready' }).it))(Object.assign(Readable.from(body ? [body.subarray(0, 50), body.subarray(50)] : []), { method, url: HEAR_PREFIX + path }) as never, out as never, peer ?? undefined)
    return { status: out.statusCode, body: JSON.parse(out.text) as Record<string, unknown> }
  }
  it('没登录的不理；说清楚走哪条路才收声音', async () => {
    expect((await call('GET', '/state', undefined, null)).status).toBe(401)
    expect((await call('GET', '/state')).body).toEqual({ ok: true, ways: ['local', 'cloud'] })
    expect(await call('POST', '/text?way=local&lang=zh', wav)).toEqual({ status: 200, body: { ok: true, text: '一开始凉得快。' } })
    expect((await call('POST', '/text', wav)).status).toBe(400)
    expect((await call('POST', '/text?way=local', Buffer.alloc(MAX_AUDIO + 1))).status).toBe(400)
    expect((await call('POST', '/text?way=local', Buffer.from('x'))).body).toEqual({ ok: false, error: { code: 'bad-audio' } })
    expect((await call('GET', '/nope')).status).toBe(404)
  })
})
