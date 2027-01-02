// @vitest-environment jsdom
/** 讲到一半切到别的页面，回来从停下的那个字接着讲：不漏话，不用重新等声音。 */
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { httpApi } from '../../src/client/lecture/api.js'
import { AWAY_MS, comeBack, leave } from '../../src/client/lecture/left.js'
import { LecturePlayer } from '../../src/client/lecture/player.js'
import type { Breakpoint } from '../../src/client/lecture/playing.js'
import { setBoardPrefs } from '../../src/client/lecture/prefs.js'
import { Stage } from '../../src/client/lecture/views/stage.js'
import type { SpeakOptions, Voice } from '../../src/client/lecture/voice.js'
import { setLocale } from '../../src/client/text.js'
import { closeVoiceSettings, openVoiceSettings } from '../../src/client/tts/store.js'
import type { Cursor, Segment } from '../../src/model/lecture/types.js'

const steps = [{ say: '甲一甲一甲一。甲二甲二甲二。甲三。' }, { say: '乙。' }, { say: '丙。' }]
const seg = (seq: number, more: Partial<Segment> = {}): Segment => ({ v: 1, id: `s${seq}`, sessionId: 'a', seq, kind: 'lesson', title: '段', createdAt: '', steps, ...more }) as Segment

describe('播放器记得停在哪个字', () => {
  const setup = (segments: Segment[], cursor?: Cursor) => {
    const said: [string, number][] = []
    let now: SpeakOptions | undefined
    const voice: Voice = { silent: false, speak: (text, options) => { said.push([text, options.from ?? 0]); now = options; return () => { now = undefined } } }
    const player = new LecturePlayer()
    player.load(segments, cursor); player.setVoice(voice)
    const talk = (): void => { now!.onStart(); player.tick(100); now!.onEnd() }
    const mid = (at: number): void => { now!.onStart(); now!.onProgress(at) }
    return { player, said, talk, mid, phase: () => player.getView().phase, quiet: () => now === undefined }
  }
  /** 讲到第二句的第 4 个字走开。 */
  const away = (segments = [seg(1)]) => { const one = setup(segments); one.player.play(); one.talk(); one.mid(4); return one.player.leaving() }

  it('讲到一半走开，回来停在那里不出声；点了从那个字接着讲，后面的话一句不少', () => {
    const left = away()
    expect(left).toMatchObject({ playing: true, at: { key: 's1:0', sentence: 1, from: 4 } })
    const back = setup([seg(1)], { segmentId: 's1', step: 0 })
    back.player.rejoin(left.at!)
    expect([back.phase(), back.quiet(), back.player.getView().caption]).toEqual(['paused', true, '甲二甲二甲二。'])
    back.said.length = 0
    back.player.play()
    expect(back.said).toEqual([['甲二甲二甲二。', 4]])
    back.talk()
    expect(back.said.at(-1)).toEqual(['甲三。', 0])
  })
  it('停在一段的最后一步也一样；离开时那一步还没来得及报上去，也接得上', () => {
    const one = setup([seg(1)], { segmentId: 's1', step: 1 })
    one.player.play(); one.mid(1)
    const { at } = one.player.leaving()
    expect(at).toMatchObject({ key: 's1:2', sentence: 0, from: 1 })
    for (const cursor of [{ segmentId: 's1', step: 2, playing: true }, { segmentId: 's1', step: 1 }]) {
      const back = setup([seg(1)], cursor)
      back.player.rejoin(at!)
      expect([back.phase(), back.player.getView().active]).toEqual(['paused', 2])
    }
  })
  it('自己停下的，记得停在哪，但不算正讲着；举着手还没问的，算停在被打断的地方', () => {
    const one = setup([seg(1)])
    one.player.play(); one.mid(3); one.player.pause()
    expect(one.player.leaving()).toMatchObject({ playing: false, at: { sentence: 0, from: 3 } })
    one.player.play(); one.mid(5); one.player.interrupt()
    expect(one.player.leaving()).toMatchObject({ playing: false, at: { sentence: 0, from: 5 } })
  })
  it('问出去了的、讲完的、自己读的、还没开始的，没有停在半句上', () => {
    const asked = setup([seg(1)])
    asked.player.play(); asked.mid(3); asked.player.interrupt(); asked.player.asked()
    const over = setup([seg(1, { steps: [{ say: '甲。' }] })])
    over.player.play(); over.player.skip()
    const read = setup([seg(1)])
    read.player.setReading(true); read.player.play()
    for (const { player } of [asked, over, read, setup([seg(1)])]) expect(player.leaving()).toEqual({ playing: false, at: undefined })
  })
  it('两段之间正要自己往下讲的，也算正讲着', () => {
    const one = setup([seg(1, { steps: [{ say: '甲。' }] }), seg(2)])
    one.player.play(); one.player.skip()
    expect([one.phase(), one.player.leaving()]).toEqual(['part-end', { playing: true, at: undefined }])
  })
  it('宿主那边已经讲到别处，或者那一步没了，就不管它', () => {
    const { at } = away()
    for (const back of [setup([seg(1)], { segmentId: 's1', step: 2 }), setup([seg(2)], { segmentId: 's2', step: 0 })]) {
      const before = back.player.getView()
      back.player.rejoin(at!)
      expect(back.player.getView()).toBe(before)
    }
  })
  it('回来以后先备的是停下的那句和后面的，不是下一步的', () => {
    const asked: string[][] = []
    const player = new LecturePlayer()
    player.load([seg(1)], { segmentId: 's1', step: 0 })
    player.rejoin(away().at!)
    player.setVoice({ silent: false, speak: () => () => {}, prepare: (texts) => { asked.push([...texts]) } })
    expect(asked).toEqual([['甲二甲二甲二。', '甲三。']])
  })
})

describe('走开的时候记在本机', () => {
  const at: Breakpoint = { key: 's1:0', sentence: 1, from: 4, finished: false, phase: 'paused', experiment: undefined }
  beforeEach(() => { localStorage.clear() })
  afterEach(() => { vi.useRealTimers() })
  it('几分钟内回来才自己接着讲，而且只算一次；停在哪一直记着', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    leave('a', { at, playing: true })
    vi.setSystemTime(Date.now() + AWAY_MS - 1000)
    expect(comeBack('a')).toMatchObject({ playing: true, at: { key: 's1:0', sentence: 1, from: 4 } })
    expect(comeBack('a')).toMatchObject({ playing: false, at: { from: 4 } })
    leave('a', { at, playing: true })
    vi.setSystemTime(Date.now() + AWAY_MS + 1000)
    expect(comeBack('a')).toMatchObject({ playing: false, at: { from: 4 } })
  })
  it('各课各记各的，讲完就不留；存坏了的当没有', () => {
    leave('a', { at, playing: false }); leave('b', { at: { ...at, from: 9 }, playing: false })
    expect([comeBack('a').at?.from, comeBack('b').at?.from]).toEqual([4, 9])
    leave('a', { at: undefined, playing: false })
    expect([comeBack('a').at, comeBack('b').at?.from, comeBack(undefined).at]).toEqual([undefined, 9, undefined])
    for (const bad of ['{', '{"b":3}', '{"b":{"key":"s1:0","sentence":"x","from":1}}', 'null']) { localStorage.setItem('dt2-left-at', bad); expect(comeBack('b').at).toBeUndefined() }
  })
})

describe('在课堂界面上走开再回来', () => {
  let cursor: Cursor | undefined
  let parts: Segment[]
  let asked: string[]
  let played: FakeAudio[]
  let root: Root | undefined
  const settle = (ms = 30): Promise<void> => act(async () => { await new Promise((done) => { setTimeout(done, ms) }) })
  class FakeAudio {
    duration = 10; currentTime = 0; paused = true; ended = false; playbackRate = 1
    onplaying: (() => void) | null = null; onended: (() => void) | null = null; onerror: (() => void) | null = null; onloadedmetadata: (() => void) | null = null
    constructor(readonly src: string) {}
    play(): Promise<void> { this.paused = false; played.push(this); setTimeout(() => { this.onloadedmetadata?.(); this.onplaying?.() }, 0); return Promise.resolve() }
    pause(): void { this.paused = true }
  }
  const enter = async (): Promise<void> => {
    document.body.innerHTML = ''
    const host = document.body.appendChild(document.createElement('div'))
    await act(async () => { root = createRoot(host); root.render(<Stage api={httpApi('a')} />) })
    await settle()
  }
  const exit = (): Promise<void> => act(async () => { root?.unmount(); root = undefined })
  const press = async (name: string): Promise<void> => { await act(async () => { document.querySelector<HTMLElement>(`[data-dt2-wb-act="${name}"]`)!.click() }); await settle() }
  const on = (name: string): boolean => document.querySelector(`[data-dt2-wb-act="${name}"]`) !== null

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
    setLocale('zh'); localStorage.clear(); comeBack('a'); cursor = undefined; parts = [seg(1)]; asked = []; played = []
    Element.prototype.scrollTo = () => {}
    HTMLDialogElement.prototype.showModal ??= function showModal() { /* jsdom 没有 */ }
    HTMLDialogElement.prototype.close ??= function close() { /* jsdom 没有 */ }
    vi.stubGlobal('Audio', FakeAudio)
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined }))
    vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
    vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
      const body = init?.body ? JSON.parse(String(init.body)) as { text?: string; cursor?: Cursor } : {}
      if (String(url).endsWith('/speak')) { asked.push(body.text!); return new Response('x') }
      if (String(url).endsWith('/cursor')) cursor = body.cursor
      return new Response(JSON.stringify({ ok: true, ready: true, view: { lecture: { sessionId: 'a', topic: '极限', locale: 'zh', createdAt: '2027-01-01T00:00:00.000Z', ...(cursor ? { cursor } : {}) }, segments: parts }, tutorRunning: false }), { headers: { 'content-type': 'application/json' } })
    })
    setBoardPrefs({ voice: 'deepseek:stella', sound: true, read: false })
  })
  afterEach(async () => { await exit(); openVoiceSettings(); closeVoiceSettings(); setBoardPrefs({ voice: '' }); vi.unstubAllGlobals(); document.body.innerHTML = '' })
  /** 第一句放到一半就走。 */
  const leaveMidway = async (): Promise<void> => { await enter(); await press('play'); played.at(-1)!.currentTime = 5; await settle(60); await exit(); asked.length = 0; played.length = 0 }

  it('正听着走开，回来自己从那里接着放，备好的句子不再要一遍', async () => {
    await leaveMidway()
    await enter()
    await settle(60)
    expect([on('pause'), cursor?.step, played.length, asked]).toEqual([true, 0, 1, []])
    expect(played[0]!.currentTime).toBeGreaterThan(2)
  })
  it('走开前自己按了暂停的，回来还停着，点了才接着放', async () => {
    await enter(); await press('play'); played.at(-1)!.currentTime = 5; await settle(60); await press('pause'); await exit()
    played.length = 0
    await enter()
    expect([on('play'), on('pause'), played.length]).toEqual([true, false, 0])
    await press('play')
    expect([played.length, cursor?.step]).toEqual([1, 0])
  })
  it('走开以后这节课重讲了，新的一遍等他自己点', async () => {
    await leaveMidway()
    cursor = undefined; parts = [seg(2)]
    await enter()
    expect([on('play'), played.length]).toEqual([true, 0])
  })
  it('走开时进过语音设置，可能改了声音，备好的就不接着用', async () => {
    await leaveMidway()
    openVoiceSettings(); closeVoiceSettings()
    await enter()
    expect([on('pause'), asked[0]]).toEqual([true, '甲一甲一甲一。'])
  })
})
