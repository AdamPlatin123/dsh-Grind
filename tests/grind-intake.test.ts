// @vitest-environment jsdom
/** `/grind` 的浏览器一侧：只把科目和要求预填到学习主页，点开始前不发开课请求。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { resetTrayForTests } from '../src/client/book/tray.js'
import { listenGrindIntake } from '../src/client/study/intake.js'
import { bindStudyHost, editDraft, getStudy, learnFrom, prefillStudyIntake, resetStudyForTests, startTopic, type StudyHost } from '../src/client/study/state.js'
import { setLocale } from '../src/client/text.js'

let calls: string[]
let posts: { path: string; body: Record<string, unknown> }[]
let intakeReply: { topic: string; brief: string } | null

beforeEach(() => {
  calls = []
  posts = []
  intakeReply = null
  setLocale('zh')
  resetStudyForTests()
  resetTrayForTests()
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const path = new URL(url, 'http://localhost').pathname.replace('/diagnostic-tutor/', '')
    calls.push(path)
    let body: unknown = { ok: true }
    if (init?.method === 'POST') {
      const parsed = JSON.parse(String(init.body)) as Record<string, unknown>
      posts.push({ path, body: parsed })
      if (path === 'study/intake') body = { ok: true, intake: intakeReply }
      if (path === 'course/start') body = { ok: true, view: null }
    } else if (path === 'study/topics') {
      body = { ok: true, topics: [] }
    } else if (path === 'study/topic') {
      body = { ok: true, topic: null }
    }
    return { ok: true, status: 200, json: async () => body }
  })
})

const cleanups: (() => void)[] = []
afterEach(() => { while (cleanups.length) cleanups.pop()!(); vi.unstubAllGlobals() })

function host(over: Partial<StudyHost> = {}) {
  const it = {
    currentSession: vi.fn((): string | undefined => 'ordinary'),
    isBlank: vi.fn(() => false),
    canOpen: vi.fn(() => true),
    openSession: vi.fn<(sessionId: string) => void>(),
    ready: vi.fn(async () => {}),
    newSession: vi.fn(async () => 'fresh'),
    showPanel: vi.fn<() => void>(),
    ...over as object,
  }
  cleanups.push(bindStudyHost(it))
  return it
}

describe('预填学习主页', () => {
  it('只填 topic 和 brief 并切到学习页，不建对话、不发开课请求；点开始后才带 brief', async () => {
    const it = host()
    prefillStudyIntake('植物学', '植物学，我零基础，想这周每天学半小时')
    expect(getStudy()).toMatchObject({
      place: 'home',
      draft: { kind: 'short', chosen: false, topic: '植物学', brief: '植物学，我零基础，想这周每天学半小时' },
    })
    expect(it.showPanel).toHaveBeenCalledTimes(1)
    expect(it.newSession).not.toHaveBeenCalled()
    expect(it.openSession).not.toHaveBeenCalled()
    expect(posts).toEqual([])
    expect(calls).not.toContain('course/start')
    expect(calls).not.toContain('study/room')

    await startTopic()
    expect(posts).toEqual([{ path: 'course/start', body: { sessionId: 'fresh', textbooks: true, kind: 'short', topic: '植物学', brief: '植物学，我零基础，想这周每天学半小时', locale: 'zh' } }])
    expect(it.newSession).toHaveBeenCalledTimes(1)
  })

  it('从别处带材料或点现成主题时不残留旧的 brief', () => {
    host()
    editDraft({ brief: '上次的要求' })
    learnFrom({ kind: 'chat', name: '一段回答', text: '回答正文' }, '新主题')
    expect(getStudy().draft.brief).toBe('')
    expect(getStudy().draft.topic).toBe('新主题')
  })
})

describe('接收宿主命令回执', () => {
  it('只在 /grind 成功时领取意图并预填；失败和其他命令不请求', async () => {
    const it = host()
    let listener: ((sessionId: string, name: string, result: { kind: 'success' | 'error' }) => void) | undefined
    const ctx = { on: (event: string, fn: typeof listener): (() => void) => { expect(event).toBe('command/executed'); listener = fn; return () => {} } }
    listenGrindIntake(ctx as never)
    expect(listener).toBeDefined()

    listener!('ordinary', 'model', { kind: 'success' })
    listener!('ordinary', 'grind', { kind: 'error' })
    expect(calls).toEqual([])
    expect(getStudy().draft.topic).toBe('')

    intakeReply = { topic: '植物学', brief: '植物学，我零基础' }
    listener!('ordinary', 'grind', { kind: 'success' })
    await vi.waitFor(() => expect(getStudy().draft).toMatchObject({ topic: '植物学', brief: '植物学，我零基础' }))
    expect(calls.filter((path) => path === 'study/intake')).toHaveLength(1)
    expect(posts).toEqual([{ path: 'study/intake', body: { sessionId: 'ordinary' } }])
    expect(it.showPanel).toHaveBeenCalledTimes(1)
    expect(it.newSession).not.toHaveBeenCalled()
    expect(calls).not.toContain('course/start')
  })

  it('宿主说没有待领取的意图时什么也不改', async () => {
    const it = host()
    let listener: ((sessionId: string, name: string, result: { kind: 'success' | 'error' }) => void) | undefined
    listenGrindIntake({ on: (_event: string, fn: typeof listener) => { listener = fn; return () => {} } } as never)
    intakeReply = null
    listener!('ordinary', 'grind', { kind: 'success' })
    await vi.waitFor(() => expect(calls).toContain('study/intake'))
    expect(getStudy().draft).toMatchObject({ topic: '', brief: '' })
    expect(it.showPanel).not.toHaveBeenCalled()
    expect(it.newSession).not.toHaveBeenCalled()
  })
})
