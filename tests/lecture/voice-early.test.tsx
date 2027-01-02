// @vitest-environment jsdom
/** 一进课堂就把声音备着：GPT-SoVITS 在后台启动，不挡画面；自己电脑上现算的服务认得出来。 */
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { LecturePlayer } from '../../src/client/lecture/player.js'
import { useStageVoice } from '../../src/client/lecture/views/stage-voice.js'
import type { StageVoice } from '../../src/client/lecture/views/stage-voice.js'
import { setLocale } from '../../src/client/text.js'
import { computedHere, getTtsState, resetTtsStateForTests } from '../../src/client/tts/store.js'
import type { Segment } from '../../src/model/lecture/types.js'

const part = { v: 1, id: 's1', sessionId: 'a', seq: 1, kind: 'lesson', title: '段', createdAt: '', steps: [{ say: '第一句。' }, { say: '第二句。' }] } as unknown as Segment
let root: Root
let box: HTMLElement
let asked: string[]
let started: ((ok: boolean) => void)[]
let up: boolean
let stage: StageVoice
const settle = (ms = 0): Promise<void> => act(async () => { await new Promise((done) => setTimeout(done, ms)) })

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  setLocale('zh'); resetTtsStateForTests()
  asked = []; started = []; up = false
  vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:x', revokeObjectURL: () => undefined }))
  vi.stubGlobal('fetch', async (input: string, init?: RequestInit) => {
    const path = String(input).replace(/^.*\/voice/, '').replace(/\?.*$/, '')
    asked.push(path === '/speak' ? `speak ${(JSON.parse(String(init?.body)) as { text: string }).text}` : path)
    if (path === '/gptsovits/ready') return new Response(JSON.stringify({ ok: true, ready: up }))
    if (path !== '/gptsovits/prepare') return new Response(path === '/speak' ? 'x' : JSON.stringify({ ok: true }))
    const ok = await new Promise<boolean>((done) => { started.push(done) })
    up = ok
    return new Response(JSON.stringify(ok ? { ok: true } : { ok: false, error: { code: 'failed', message: 'boom' } }), { status: ok ? 200 : 502 })
  })
  box = document.body.appendChild(document.createElement('div'))
  root = createRoot(box)
})
afterEach(async () => { await act(async () => root.unmount()); box.remove(); resetTtsStateForTests(); vi.unstubAllGlobals() })

function delayVoices(): () => void {
  let ready = false
  vi.stubGlobal('SpeechSynthesisUtterance', class {})
  vi.stubGlobal('speechSynthesis', {
    getVoices: () => ready ? [{ localService: true, lang: 'zh-CN', name: '本地' }] : [],
    addEventListener: vi.fn(), removeEventListener: vi.fn(),
  })
  return () => { ready = true }
}

function Room({ player, sound = true, early = true, choice = 'gptsovits:gs-1' }: { readonly player: LecturePlayer; readonly sound?: boolean; readonly early?: boolean; readonly choice?: string }) {
  stage = useStageVoice({ player, want: 'zh', choice, sound, shared: false, early, failed: { current: () => undefined } })
  return <>{stage.note}</>
}
const enter = async (props: { sound?: boolean; early?: boolean } = {}): Promise<LecturePlayer> => {
  const player = new LecturePlayer()
  player.load([part])
  await act(async () => { root.render(<Room player={player} {...props} />) })
  await settle()
  return player
}

describe('GPT-SoVITS 一进课堂就在后台启动', () => {
  it('不挡画面；起来了就备开头几句，这时点播放不用再等', async () => {
    await enter()
    expect([asked, getTtsState().blockingMessage]).toEqual([['/gptsovits/prepare'], null])
    started[0]!(true)
    await settle(350)
    expect(asked.slice(1)).toEqual(['speak 第一句。', 'speak 第二句。'])
    await act(async () => { await stage.apply(true) })
    expect([started.length, getTtsState().blockingMessage]).toEqual([1, null])
  })
  it('后台没起来先不说；真要开口时再试，还不行才说', async () => {
    await enter()
    started[0]!(false)
    await settle()
    expect([box.textContent, getTtsState().blockingMessage]).toEqual(['', null])
    let done = false
    await act(async () => { void stage.apply(true).then(() => { done = true }); await new Promise((next) => setTimeout(next, 0)) })
    expect(started).toHaveLength(2)
    expect(getTtsState().blockingMessage).toContain('正在启动 GPT-SoVITS')
    started[1]!(false)
    await settle(1700)
    expect(done).toBe(true)
    expect(box.textContent).not.toBe('')
  })
  it.each(['成功', '失败'])('点了播放又静音，迟到的启动结果（%s）不能把旧声音或提示交回去', async (result) => {
    const player = await enter({ early: false })
    let pending!: Promise<void>
    await act(async () => { pending = stage.apply(true); await new Promise((done) => setTimeout(done, 0)) })
    expect(started).toHaveLength(1)
    await act(async () => { root.render(<Room player={player} sound={false} />) })
    expect(player.getView().silent).toBe(true)
    await act(async () => { started[0]!(result === '成功'); await pending })
    await settle(350)
    expect(box.textContent).toBe('')
    expect([player.getView().silent, asked.filter((item) => item.startsWith('speak '))]).toEqual([true, []])
    player.dispose()
  })
  it('等电脑的声音列表时就静音，不再为上次的声音启动服务、预取句子', async () => {
    const ready = delayVoices()
    const player = await enter()
    expect(asked).toEqual([])
    await act(async () => { root.render(<Room player={player} sound={false} />) })
    ready()
    await settle(150)
    started[0]?.(true)
    await settle(350)
    expect([player.getView().silent, asked]).toEqual([true, []])
    player.dispose()
  })
  it('切换音色时即使新声音迟迟未就绪，旧队列也应立即停止', async () => {
    const player = await enter()
    started[0]!(true)
    await settle()
    const ready = delayVoices()
    await act(async () => { root.render(<Room player={player} choice="gptsovits:gs-2" early={false} />) })
    await settle(350)
    ready()
    await settle(150)
    expect(asked).toEqual(['/gptsovits/prepare'])
    await act(async () => { await stage.apply(true) })
    await settle(350)
    expect(asked).toEqual(['/gptsovits/prepare', '/gptsovits/ready', 'speak 第一句。', 'speak 第二句。'])
    player.dispose()
  })
  it('静音、自己读、听完了回来翻的，都不启动；还没起来就走了，也不再备', async () => {
    await enter({ sound: false }); await enter({ early: false })
    expect(asked).toEqual([])
    await enter()
    await act(async () => root.unmount())
    started[0]!(true)
    await settle(350)
    expect(asked).toEqual(['/gptsovits/prepare'])
    root = createRoot(box)
  })
})

it('在自己电脑上现算的才多备几句：转手问别家的、地址在外面的、自己填的都不算', async () => {
  const one = (id: string, kind: string | undefined, baseUrl: string) => ({ id, kind, baseUrl, name: id, hasKey: false, model: '', responseFormat: 'mp3', voices: [] })
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ ok: true, openai: [
    one('kokoro', 'kokoro', 'http://127.0.0.1:8880/v1'), one('lan', 'cosyvoice', 'http://192.168.1.9:50000'), one('edge', 'edge', 'http://127.0.0.1:5050/v1'),
    one('phone', 'android', 'http://192.168.1.2:1221'), one('rented', 'kokoro', 'https://gpu.example.com/v1'), one('old', undefined, 'http://127.0.0.1:3000/v1'), one('own', 'own', 'http://127.0.0.1:9000'),
  ] })))
  const here = await Promise.all(['openai:kokoro:a', 'openai:lan:a', 'openai:edge:a', 'openai:phone:a', 'openai:rented:a', 'openai:old:a', 'openai:own:a', 'openai:none:a', 'deepseek:stella', 'gptsovits:gs-1'].map(computedHere))
  expect(here).toEqual([true, true, false, false, false, false, false, false, false, false])
})
