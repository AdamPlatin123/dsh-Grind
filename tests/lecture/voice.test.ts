import { afterEach, describe, expect, it, vi } from 'vitest'

import { systemVoice } from '../../src/client/lecture/voice.js'

class Utterance { voice: unknown; lang = ''; rate = 1; onstart?: () => void; onboundary?: (e: { charIndex: number }) => void; onend?: () => void; onerror?: () => void; constructor(readonly text: string) {} }
function install(voices: { name: string; lang: string; localService: boolean; default: boolean }[]) {
  const spoken: Utterance[] = []
  vi.stubGlobal('SpeechSynthesisUtterance', Utterance)
  vi.stubGlobal('speechSynthesis', { getVoices: () => voices, addEventListener: () => {}, cancel: vi.fn(), speak: (u: Utterance) => spoken.push(u) })
  return spoken
}
const local = { name: 'Tingting', lang: 'zh-CN', localService: true, default: false }
const log = () => { const events: string[] = []; return { events, options: { rate: 1, onStart: () => events.push('start'), onProgress: (i: number) => events.push(`at${i}`), onEnd: () => events.push('end'), onFail: () => events.push('fail') } } }
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

describe('系统语音', () => {
  it('会联网合成的语音不用', async () => {
    vi.useFakeTimers()
    install([{ ...local, name: 'Google 普通话', localService: false }])
    const wait = systemVoice('zh')
    await vi.advanceTimersByTimeAsync(1600)
    expect(await wait).toBeUndefined()
  })
  it('列表晚一点才加载出来，也等得到', async () => {
    vi.useFakeTimers()
    const voices: (typeof local)[] = []
    install(voices)
    const wait = systemVoice('zh')
    await vi.advanceTimersByTimeAsync(700)
    voices.push(local)
    await vi.advanceTimersByTimeAsync(200)
    expect(await wait).toBeDefined()
  })
  it('正常朗读', async () => {
    const spoken = install([local])
    const { events, options } = log()
    ;(await systemVoice('zh'))!.speak('你好', options)
    spoken[0]!.onstart!(); spoken[0]!.onboundary!({ charIndex: 1 }); spoken[0]!.onend!()
    expect(events).toEqual(['start', 'at1', 'end'])
  })
  it('没开口就报说完，或者一直没动静，都算失败', async () => {
    vi.useFakeTimers()
    const spoken = install([local])
    const voice = (await systemVoice('zh'))!
    const a = log(); voice.speak('你好', a.options); spoken[0]!.onend!()
    expect(a.events).toEqual(['fail'])
    const b = log(); voice.speak('你好', b.options); vi.advanceTimersByTime(2600)
    expect(b.events).toEqual(['fail'])
  })
  it('停掉以后不再有回调', async () => {
    const spoken = install([local])
    const { events, options } = log()
    const stop = (await systemVoice('zh'))!.speak('你好', options)
    stop(); spoken[0]!.onstart!(); spoken[0]!.onend!()
    expect(events).toEqual([])
  })
})
