/** 安卓上讲课时占住声音出口，开头几个字不被吃掉；电脑上照旧。 */
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

interface Player { src: string; loop: boolean; paused: boolean; pause: () => void }
let players: Player[] = []
const blobs: Blob[] = []

beforeEach(() => {
  vi.useFakeTimers(); vi.resetModules(); players = []; blobs.length = 0
  vi.stubGlobal('Audio', class {
    loop = false; paused = true; currentTime = 0; duration = 10; ended = false
    constructor(readonly src: string) { players.push(this) }
    play = async (): Promise<void> => { this.paused = false }
    pause = (): void => { this.paused = true }
  })
  vi.stubGlobal('requestAnimationFrame', () => 0)
  vi.stubGlobal('cancelAnimationFrame', () => {})
  vi.stubGlobal('fetch', async () => ({ ok: true, blob: async () => new Blob([]) }))
  vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => { blobs.push(blob as Blob); return (blob as Blob).type === 'audio/wav' ? 'hush' : 'line' })
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks() })

const on = (userAgent: string, maxTouchPoints: number): void => { vi.stubGlobal('navigator', { userAgent, maxTouchPoints }) }
const say = async (): Promise<void> => {
  const { cloudVoice } = await import('../../src/client/lecture/cloud-voice.js')
  cloudVoice('zh_female_1' as never, { silent: false, speak: () => () => {} }, () => {}).speak('先看左边这条线。', { rate: 1, onStart: () => {}, onProgress: () => {}, onEnd: () => {}, onFail: () => {} })
  await vi.advanceTimersByTimeAsync(5)
}

it.each([['手机', 'Mozilla/5.0 (Linux; Android 14; K)', 5], ['自称电脑的平板', 'Mozilla/5.0 (X11; Linux x86_64)', 10]])('安卓%s：先占住出口再念，停下一会儿才放手', async (_, agent, touch) => {
  on(agent, touch)
  await say()
  expect(players.map(({ src, paused }) => [src, paused])).toEqual([['hush', false], ['line', false]])
  expect(players[0]!.loop).toBe(true)
  // 比 5 秒长，浏览器才不把它当提示音：8000 次一秒、每次两个字节
  expect((blobs[0]!.size - 44) / 16_000).toBeGreaterThan(5)
  const { keepOutlet } = await import('../../src/client/lecture/outlet.js')
  expect(keepOutlet()).toBeUndefined()
  players[1]!.pause()
})

it('没人再用，八秒后放手；再念又占上', async () => {
  on('Mozilla/5.0 (Linux; Android 14; K)', 5)
  const { keepOutlet } = await import('../../src/client/lecture/outlet.js')
  await keepOutlet()
  vi.advanceTimersByTime(7_000)
  expect(players[0]!.paused).toBe(false)
  vi.advanceTimersByTime(1_100)
  expect(players[0]!.paused).toBe(true)
  await keepOutlet()
  expect([players.length, players[0]!.paused]).toEqual([1, false])
})

it.each([['Windows', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 10], ['Mac', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0], ['Linux 电脑', 'Mozilla/5.0 (X11; Linux x86_64)', 0]])('%s 不占', async (_, agent, touch) => {
  on(agent, touch)
  await say()
  expect(players.map(({ src }) => src)).toEqual(['line'])
})
