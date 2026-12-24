/** 两种模式：装上整个插件，从接口开课、出题、切换，看导师实际拿到哪套规则和工具。 */
import { mkdtemp, rm } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { Context } from '@deepseek-ai/cordis'
import AgentRegistry, { type Agent } from '@deepseek-ai/dsh-agent'
import Storage from '@deepseek-ai/dsh-storage'
import * as storageDomain from '@deepseek-ai/dsh-storage-domain'
import * as storageJson from '@deepseek-ai/dsh-storage-json'
import SystemPrompt, { renderContextSnapshot, renderPrompt } from '@deepseek-ai/dsh-system-prompt'
import Tools from '@deepseek-ai/dsh-tools'
import { NativeToolRegistry, ToolStep } from '@deepseek-ai/dsh-tools/pipeline'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { STUDY_PREFIX } from '../src/host/http-study.js'
import { API_PREFIX, type WebServerLike } from '../src/host/http.js'
import * as plugin from '../src/host/index.js'
import { API_PREFIX as LECTURE_PREFIX } from '../src/host/lecture/http.js'
import type { StudyTopic } from '../src/model/study.js'

const dirs: string[] = []
const contexts: Context[] = []
afterEach(async () => {
  while (contexts.length) await contexts.pop()!.fiber.dispose()
  while (dirs.length) await rm(dirs.pop()!, { recursive: true, force: true })
})

type Route = Parameters<WebServerLike['register']>[0]
interface Reply { readonly status: number; readonly body: { ok: boolean; topic: StudyTopic | null; topics: StudyTopic[] } & Record<string, unknown> }

async function boot(options: { dir?: string; broken?: string } = {}) {
  const root = options.dir ?? await mkdtemp(join(tmpdir(), 'dtstudy-'))
  if (!options.dir) dirs.push(root)
  const ctx = new Context()
  contexts.push(ctx)
  await ctx.plugin(Storage)
  await ctx.plugin(storageJson, { root })
  await ctx.plugin(storageDomain, { backend: 'json' })
  if (options.broken) {
    const open = ctx.storageDomain.open.bind(ctx.storageDomain)
    vi.spyOn(ctx.storageDomain, 'open').mockImplementation(((domain: { name: string }) =>
      domain.name === options.broken ? Promise.reject(new Error('disk is broken')) : open(domain as never)) as never)
  }
  ctx.provide('sessionProjections', { register: vi.fn() })
  await ctx.plugin(SystemPrompt, {})
  await ctx.plugin(AgentRegistry)
  await ctx.plugin(Tools, {})
  ctx.tools.setRoot(new NativeToolRegistry())
  const routes: Route[] = []
  ctx.provide('webServer', { register: (route: Route) => { routes.push(route); return () => {} } })
  await ctx.plugin(plugin)

  const agent = async (id: string) => {
    const it = { id, status: 'idle', session: { id }, followup: vi.fn(), steer: vi.fn() }
    await ctx.agents.register(it as unknown as Agent)
    return it
  }
  const call = async (path: string, body?: unknown): Promise<Reply> => {
    const route = routes.find((entry) => path.startsWith(entry.path))
    if (!route) throw new Error(`nothing serves ${path}`)
    const req = Object.assign(Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))]), { method: body === undefined ? 'GET' : 'POST', url: path, headers: {} })
    const res = { statusCode: 200, text: '', setHeader() {}, end(text: string) { this.text = text } }
    await route.handler(req as unknown as IncomingMessage, res as unknown as ServerResponse, {})
    return { status: res.statusCode, body: JSON.parse(res.text) as Reply['body'] }
  }
  /** 导师下一步实际会看到的东西。 */
  const sees = async (target: { id: string }) => {
    const it = target as unknown as Agent
    const prompt = await ctx.systemPrompt.assemble({ agent: it, scope: it, toolStep: ToolStep.capture(ctx.tools, it) })
    const text = renderPrompt(prompt) + renderContextSnapshot(prompt)
    return {
      tools: [...new Set(prompt.tools.map((tool) => tool.name.split('_')[0]))],
      protocols: ['WHITEBOARD LECTURE PROTOCOL', 'DIAGNOSTIC TUTOR PROTOCOL'].filter((title) => text.includes(title)),
      states: ['[Whiteboard Lecture State]', '[Diagnostic Tutor State]'].filter((title) => text.includes(title)),
    }
  }
  const event = (id: string, type: string, data: unknown = {}): void => { ctx.emit('session/event', { id } as never, { type, data, seq: 1 } as never) }
  return { root, ctx, routes, agent, call, sees, event }
}
const NOTHING = { tools: [], protocols: [], states: [] }
const TEACH = { tools: ['whiteboard'], protocols: ['WHITEBOARD LECTURE PROTOCOL'], states: ['[Whiteboard Lecture State]'] }
const REVIEW = { tools: ['tutor'], protocols: ['DIAGNOSTIC TUTOR PROTOCOL'], states: ['[Diagnostic Tutor State]'] }
const lecture = (sessionId: string, topic = '总线') => [`${LECTURE_PREFIX}/start`, { sessionId, topic, locale: 'zh' }] as const
const goal = (sessionId: string, text = '总线') => [`${API_PREFIX}/start`, { sessionId, goal: text, background: '会一点 Python' }] as const

describe('学习模式', () => {
  it('普通对话什么都看不到；开课只给讲课规则，开诊断只给诊断规则', async () => {
    const { agent, call, sees } = await boot()
    const [plain, a, b] = [await agent('plain'), await agent('a'), await agent('b')]
    await call(...lecture('a'))
    await call(...goal('b'))
    expect(await sees(plain)).toEqual(NOTHING)
    expect(await sees(a)).toEqual(TEACH)
    expect(await sees(b)).toEqual(REVIEW)
  })

  it('同一个主题两边都开过，来回切换时始终只有一套', async () => {
    const { ctx, agent, call, sees } = await boot()
    const a = await agent('a')
    const blocked = () => ctx.tools.checkGuards({ callId: 'c', rootCallId: 'c', token: Symbol('c'), name: 'ask_user_question', arguments: {}, signal: new AbortController().signal, agent: a } as never)
    await call(...lecture('a'))
    expect(blocked()).toBeUndefined()
    await call(...goal('a'))
    expect(await sees(a)).toEqual(REVIEW)
    expect(blocked()?.reason).toMatch(/tutor_ask/)
    const back = await call(`${STUDY_PREFIX}/open`, { sessionId: 'a', mode: 'teach' })
    expect(back.body.topic).toMatchObject({ mode: 'teach', title: '总线', teach: { ready: false }, review: { phase: 'intake', answered: 0 } })
    expect(await sees(a)).toEqual(TEACH)
    expect(blocked()).toBeUndefined()
  })

  it('导师正忙时切换：这一轮照旧做完，下一轮才换规则', async () => {
    const { agent, call, sees, event } = await boot()
    const a = await agent('a')
    await call(...lecture('a'))
    a.status = 'running'
    await call(...goal('a'))
    expect((await call(`${STUDY_PREFIX}/topic?sessionId=a`)).body.topic?.mode).toBe('review')
    expect(await sees(a)).toEqual(TEACH)
    expect(a.followup).toHaveBeenCalledOnce()
    event('a', 'turn/end', { reason: { kind: 'completed' } })
    expect(await sees(a)).toEqual(REVIEW)
    // 诊断这一轮还没完，又回去听课并打断提问：不能插进诊断那一轮里
    a.steer.mockClear()
    a.followup.mockClear()
    await call(`${STUDY_PREFIX}/open`, { sessionId: 'a', mode: 'teach' })
    await call(`${LECTURE_PREFIX}/question`, { sessionId: 'a', text: '为什么？' })
    expect(await sees(a)).toEqual(REVIEW)
    expect(a.steer).not.toHaveBeenCalled()
    expect(a.followup).toHaveBeenCalledOnce()
    event('a', 'turn/end', { reason: { kind: 'completed' } })
    expect(await sees(a)).toEqual(TEACH)
    // 正在讲课时打断，照旧马上插进去
    await call(`${LECTURE_PREFIX}/question`, { sessionId: 'a', text: '再说一遍？' })
    expect(a.steer).toHaveBeenCalledOnce()
  })

  it('忙的时候切过去又切回来，等于没切', async () => {
    const { agent, call, sees, event } = await boot()
    const a = await agent('a')
    await call(...goal('a'))
    await call(...lecture('a'))
    a.status = 'running'
    await call(`${STUDY_PREFIX}/open`, { sessionId: 'a', mode: 'review' })
    await call(`${STUDY_PREFIX}/open`, { sessionId: 'a', mode: 'teach' })
    expect(await sees(a)).toEqual(TEACH)
    event('a', 'turn/end', { reason: { kind: 'completed' } })
    expect(await sees(a)).toEqual(TEACH)
  })

  it('没开过的那一边打不开，也不会改掉现在的模式', async () => {
    const { agent, call, sees } = await boot()
    const a = await agent('a')
    expect((await call(`${STUDY_PREFIX}/open`, { sessionId: 'a' })).status).toBe(404)
    expect((await call(`${STUDY_PREFIX}/topic?sessionId=a`)).body.topic).toBeNull()
    await call(...lecture('a'))
    expect((await call(`${STUDY_PREFIX}/open`, { sessionId: 'a', mode: 'review' })).status).toBe(404)
    expect((await call(`${STUDY_PREFIX}/open`, { sessionId: '../etc' })).status).toBe(400)
    expect((await call(`${STUDY_PREFIX}/open`, { sessionId: 'a', mode: 'exam' })).status).toBe(400)
    expect((await call(`${STUDY_PREFIX}/nope`)).status).toBe(404)
    expect(await sees(a)).toEqual(TEACH)
  })

  it('没登录的请求一律拒绝', async () => {
    const { routes } = await boot()
    expect(routes.map(({ path, auth }) => [path, auth])).toEqual([[STUDY_PREFIX, 'required'], [API_PREFIX, 'required'], [LECTURE_PREFIX, 'required']])
    for (const route of routes) {
      const res = { statusCode: 200, setHeader() {}, end() {} }
      await route.handler({ method: 'GET', url: `${route.path}/topics`, headers: {} } as unknown as IncomingMessage, res as unknown as ServerResponse, undefined)
      expect(res.statusCode).toBe(401)
    }
  })

  it('主页列表：最近学的在前，重启后还在', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    try {
      const first = await boot()
      for (const id of ['a', 'b']) await first.agent(id)
      vi.setSystemTime('2026-12-20T10:00:00Z')
      await first.call(...lecture('a', '内存'))
      vi.setSystemTime('2026-12-21T10:00:00Z')
      await first.call(...goal('b', 'HTTP 缓存'))
      const titles = async (host: typeof first) => (await host.call(`${STUDY_PREFIX}/topics`)).body.topics.map(({ title, mode }) => `${title} ${mode}`)
      expect(await titles(first)).toEqual(['HTTP 缓存 review', '内存 teach'])
      vi.setSystemTime('2026-12-22T10:00:00Z')
      await first.call(`${STUDY_PREFIX}/open`, { sessionId: 'a' })
      expect(await titles(first)).toEqual(['内存 teach', 'HTTP 缓存 review'])
      await contexts.pop()!.fiber.dispose()
      expect(await titles(await boot({ dir: first.root }))).toEqual(['内存 teach', 'HTTP 缓存 review'])
    } finally {
      vi.useRealTimers()
    }
  })

  it('讲课记录打不开时，诊断照常能用', async () => {
    const { agent, call, sees, routes } = await boot({ broken: 'wblecture' })
    const a = await agent('a')
    expect((await call(...goal('a'))).status).toBe(200)
    expect(await sees(a)).toEqual(REVIEW)
    expect(routes.some(({ path }) => path === LECTURE_PREFIX)).toBe(false)
    expect((await call(`${STUDY_PREFIX}/topics`)).body.topics).toHaveLength(1)
  })
})
