import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Context } from '@deepseek-ai/cordis'
import AgentRegistry, { type Agent } from '@deepseek-ai/dsh-agent'
import Storage from '@deepseek-ai/dsh-storage'
import * as storageDomain from '@deepseek-ai/dsh-storage-domain'
import * as storageJson from '@deepseek-ai/dsh-storage-json'
import SystemPrompt, { renderContextSnapshot, renderPrompt } from '@deepseek-ai/dsh-system-prompt'
import Tools, { type ToolExecution, type ToolRunContext } from '@deepseek-ai/dsh-tools'
import { NativeToolRegistry, ToolStep } from '@deepseek-ai/dsh-tools/pipeline'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { attachAnswerCapture, extractLearnerText } from '../src/host/capture.js'
import { API_PREFIX, createHttpHandler, registerHttp, type WebServerLike } from '../src/host/http.js'
import * as diagnosticTutor from '../src/host/index.js'
import { openDtutorStore } from '../src/host/store.js'
import { guarded } from '../src/host/trust-fence.js'
import { registerTutorPrompt } from '../src/host/tutor/prompt.js'
import { TUTOR_PROTOCOL, TUTOR_PROTOCOL_MARKER } from '../src/host/tutor/protocol.js'
import { createTutorRegistry } from '../src/host/tutor/tools.js'

const cleanupDirs: string[] = []
const activeContexts: Context[] = []

afterEach(async () => {
  while (activeContexts.length > 0) await activeContexts.pop()!.fiber.dispose()
  while (cleanupDirs.length > 0) await rm(cleanupDirs.pop()!, { recursive: true, force: true })
})

async function bootHarness() {
  const dir = await mkdtemp(join(tmpdir(), 'dtutor-pc-'))
  cleanupDirs.push(dir)
  const ctx = new Context()
  activeContexts.push(ctx)
  await ctx.plugin(Storage)
  await ctx.plugin(storageJson, { root: dir })
  await ctx.plugin(storageDomain, { backend: 'json' })
  ctx.provide('sessionProjections', { register: vi.fn() })
  await ctx.plugin(SystemPrompt, {})
  const store = await openDtutorStore(ctx.storageDomain)
  ctx.effect(() => () => store.close())
  return { ctx, store }
}

const peer = {}

async function invokeHttp(
  handler: Parameters<WebServerLike['register']>[0]['handler'],
  options: { method?: string; path: string; body?: unknown; headers?: Record<string, string>; peer?: unknown },
): Promise<{ status: number; json: Record<string, unknown> }> {
  const payload = options.body === undefined ? '' : JSON.stringify(options.body)
  const req = Readable.from(payload ? [Buffer.from(payload)] : []) as unknown as IncomingMessage
  req.method = options.method ?? 'GET'
  req.url = `${API_PREFIX}${options.path}`
  req.headers = options.headers ?? {}

  let status = 200
  let rawBody = ''
  const res = {
    get statusCode() { return status },
    set statusCode(code: number) { status = code },
    setHeader: () => {},
    end: (chunk?: string | Buffer) => { rawBody += chunk ? String(chunk) : '' },
  } as unknown as ServerResponse

  await handler(req, res, options.peer)
  return { status, json: JSON.parse(rawBody) as Record<string, unknown> }
}

describe('systemPrompt gating and dynamic context', () => {
  it('injects protocol and state ONLY for linked learning sessions and handles literal braces safely', async () => {
    const { ctx, store } = await bootHarness()
    ctx.effect(() => registerTutorPrompt(ctx.systemPrompt, store))

    await store.createGoalForSession({
      sessionId: 'sess-learning',
      text: 'Understand {{template}} syntax in Vue',
      locale: 'en',
    })

    // Ordinary unlinked session gets neither protocol nor tutor state
    const ordinary = await ctx.systemPrompt.assemble({ agent: { id: 'sess-ordinary' } as never })
    expect(renderPrompt(ordinary)).not.toContain(TUTOR_PROTOCOL_MARKER)
    expect(renderContextSnapshot(ordinary)).not.toContain('[Diagnostic Tutor State]')

    // Learning session gets both protocol and dynamic state without throwing on {{template}}
    const learning = await ctx.systemPrompt.assemble({ agent: { id: 'sess-learning' } as never })
    expect(renderPrompt(learning)).toContain(TUTOR_PROTOCOL_MARKER)
    const snapshot = renderContextSnapshot(learning)
    expect(snapshot).toContain('[Diagnostic Tutor State]')
    expect(snapshot).toContain('{{template}}')
  })

  it('offers tools before /start wakes the tutor and omits them from ordinary model steps', async () => {
    const { ctx, store } = await bootHarness()
    await store.close()
    const register = vi.fn<WebServerLike['register']>(() => () => {})
    ctx.provide('webServer', { register })
    await ctx.plugin(AgentRegistry)
    await ctx.plugin(Tools, {})
    ctx.tools.setRoot(new NativeToolRegistry())
    await ctx.plugin(diagnosticTutor)

    const followup = vi.fn(() => ToolStep.capture(ctx.tools, learner))
    const learner = { id: 'learner', session: { id: 'learner' }, followup } as unknown as Agent
    const ordinary = { id: 'ordinary', session: { id: 'ordinary' } } as Agent
    await ctx.agents.register(learner)
    await ctx.agents.register(ordinary)
    const schemas = async (toolStep: ToolStep) => {
      const { agent } = toolStep
      const prompt = await ctx.systemPrompt.assemble({ agent, scope: agent, toolStep })
      return prompt.tools.map(tool => tool.name).sort()
    }
    expect(await schemas(ToolStep.capture(ctx.tools, learner))).toEqual([])
    const [route] = register.mock.calls[0]!
    const started = await invokeHttp(route.handler, {
      method: 'POST', path: '/start', peer, body: { sessionId: learner.id, goal: 'HTTP' },
    })
    expect(started).toMatchObject({ status: 200, json: { prompted: true } })
    expect(followup).toHaveBeenCalledOnce()
    expect(await schemas(followup.mock.results[0]!.value)).toEqual([
      'tutor_ask', 'tutor_intake', 'tutor_judge', 'tutor_map', 'tutor_state',
    ])
    expect(await schemas(ToolStep.capture(ctx.tools, ordinary))).toEqual([])
  })

  it('denies the host question tool only for a session with a linked learning goal', async () => {
    const { ctx, store } = await bootHarness()
    await store.createGoalForSession({ sessionId: 'sess-learning', text: 'HTTP caching', locale: 'en' })
    await store.close()
    await ctx.plugin(Tools, {})
    await diagnosticTutor.apply(ctx)
    const call: ToolExecution = {
      callId: 'call-1' as never,
      rootCallId: 'call-1' as never,
      token: Symbol('call') as never,
      name: 'ask_user_question',
      arguments: {},
      signal: new AbortController().signal,
    }
    const linked = { ...call, agent: { id: 'sess-learning' } as never }
    expect(ctx.tools.checkGuards(linked)?.reason).toMatch(/ordinary chat.*tutor_ask/)
    expect(ctx.tools.checkGuards({ ...linked, name: 'tutor_ask' })).toBeUndefined()
    expect(ctx.tools.checkGuards({ ...call, agent: { id: 'sess-ordinary' } as never })).toBeUndefined()
    expect(ctx.tools.checkGuards(call)).toBeUndefined()
  })

  it('includes judging standards, one-question-at-a-time, and end-of-diagnosis summary rules in protocol.ts', () => {
    expect(TUTOR_PROTOCOL).toContain(TUTOR_PROTOCOL_MARKER)
    expect(TUTOR_PROTOCOL).toMatch(/one question at a time/i)
    for (const verdict of ['`solid`', '`partial`', '`gap`', '`misconception`', '`skipped`']) {
      expect(TUTOR_PROTOCOL).toContain(verdict)
    }
    expect(TUTOR_PROTOCOL).toContain('ready-for-blueprint')
    expect(TUTOR_PROTOCOL).toMatch(/nextFocus.*follow-up-misconception.*re-test.*Otherwise do not test it again/)
    expect(TUTOR_PROTOCOL).toMatch(/summarize/i)
    expect(TUTOR_PROTOCOL).toMatch(/never.*percentage/i)
    expect(TUTOR_PROTOCOL.split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(1200)
  })
})

describe('learner messages at inbox, pre-step and turn boundaries', () => {
  it('extracts text blocks only, preserving their order', () => {
    expect(extractLearnerText([{ type: 'text', text: ' one ' }, { type: 'image' }, { type: 'text', text: 'two' }])).toBe('one\ntwo')
    expect(extractLearnerText(null)).toBe('')
  })

  async function bootCapture() {
    const { ctx, store } = await bootHarness()
    ctx.effect(() => attachAnswerCapture(ctx, store))
    ctx.effect(() => registerTutorPrompt(ctx.systemPrompt, store))
    const id = 'sess-cap'
    const message = (id: string, text: string, kind = 'user') => ({ id, source: { kind }, content: [{ type: 'text', text }] })
    const enqueue = (msgs: ReturnType<typeof message>[], sessionId = id) => {
      ctx.emit('session/event', { id: sessionId } as never, {
        type: 'agent/inbox/spliced', data: { target: 'next-turn', start: 0, inserted: msgs },
      } as never)
    }
    const step = (messages: ReturnType<typeof message>[], reject = false) => {
      return ctx.waterfall('agent/pre-step', { agent: { id }, messages } as never, async () =>
        reject ? { kind: 'reject' } : { kind: 'enter', messages: messages as never })
    }
    const view = await store.createGoalForSession({ sessionId: id, text: 'TCP', locale: 'en' })
    await store.applyMapOps(view.goal.id, 0, [{ op: 'add', id: 'syn-ack', label: 'Three-way handshake' }])
    const ask = () => store.createProbe(view.goal.id, id, {
      conceptIds: ['syn-ack'], kind: 'explain', question: 'What are the 3 packets?', intent: 'Check basics',
    })
    return { ctx, store, id, view, message, enqueue, step, ask }
  }

  it('records only entered learner messages matched to the same probe at enqueue and write time', async () => {
    const { ctx, store, id, view, message, enqueue, step, ask } = await bootCapture()
    const early = message('m-early', 'Sent while tutor is still preparing Q1')
    enqueue([early])
    const { probe } = await ask()
    const other = message('m-other', 'Another session')
    const plugin = message('m-plugin', 'plugin followup', 'diagnostic-tutor')
    const snapshot = message('m-context', 'system reminder', 'runtime-context')
    const rejected = message('m-reject', 'This step is rejected')
    enqueue([other], 'sess-other')
    enqueue([plugin, snapshot, rejected])
    expect(await step([rejected], true)).toEqual({ kind: 'reject' })
    await step([early, other, rejected, plugin, snapshot, message('m-restored', 'Old queue')])
    expect(store.goalView(view.goal.id)?.pendingProbe?.id).toBe(probe.id)

    const reply = message('m-user', 'SYN, SYN-ACK, ACK')
    const late = message('m-late', 'Also sent during Q1')
    enqueue([reply, late])
    expect(await step([reply])).toMatchObject({ kind: 'enter', messages: [reply] })
    expect(store.goalView(view.goal.id)?.unjudgedProbe?.answer).toMatchObject({
      text: 'SYN, SYN-ACK, ACK', via: 'chat', messageId: 'm-user',
    })
    const assembled = await ctx.systemPrompt.assemble({ agent: { id } as never })
    expect(renderContextSnapshot(assembled)).toContain(`Answered probe awaiting tutor_judge: ${probe.id}`)
    const judged = await store.judgeProbe(view.goal.id, {
      probeId: probe.id, verdict: 'partial', reason: 'Named packets but did not explain them',
    })
    expect(judged.storedVerdict).toBe('partial')
    // An unasked second concept keeps the diagnosis open for Q2.
    await store.applyMapOps(view.goal.id, 1, [{ op: 'add', id: 'window', label: 'TCP window' }])
    const second = await ask()
    await step([late])
    expect(store.goalView(view.goal.id)?.pendingProbe?.id).toBe(second.probe.id)
  })

  it.each(['before', 'after'])('ignores chat queued %s ending diagnosis when pre-step runs after the end', async (timing) => {
    const { ctx, store, id, message, enqueue, step, ask } = await bootCapture()
    const { probe } = await ask()
    const reply = message('m-summary', '帮我总结一下')
    if (timing === 'before') enqueue([reply])
    const ended = await store.endDiagnosisByLearner(probe.goalId)
    expect(ended).toMatchObject({ diagnosisCompleteReason: 'learner-ended', pendingProbe: null })
    if (timing === 'after') enqueue([reply])
    await step([reply])

    const [unanswered] = store.listProbes(probe.goalId)
    expect(unanswered?.id).toBe(probe.id)
    expect(unanswered?.answer).toBeUndefined()
    const summary = renderContextSnapshot(await ctx.systemPrompt.assemble({ agent: { id } as never }))
    expect(summary).not.toMatch(/Pending unanswered probe|awaiting tutor_judge|Call tutor_judge/)
    expect(summary).toContain('Next: Diagnosis is complete (learner-ended)')
  })

  it('still judges an answer captured before the learner ended diagnosis', async () => {
    const { ctx, store, id, message, enqueue, step, ask } = await bootCapture()
    const { probe } = await ask()
    const reply = message('m-user', 'SYN, SYN-ACK, ACK')
    enqueue([reply])
    await step([reply])
    const ended = await store.endDiagnosisByLearner(probe.goalId)
    expect(ended.unjudgedProbe?.id).toBe(probe.id)
    const summary = renderContextSnapshot(await ctx.systemPrompt.assemble({ agent: { id } as never }))
    expect(summary).toContain(`Answered probe awaiting tutor_judge: ${probe.id}`)
    const { view } = await store.judgeProbe(probe.goalId, {
      probeId: probe.id, verdict: 'solid', reason: 'Names the three handshake packets in order',
    })
    expect(view).toMatchObject({ phase: 'ready-for-blueprint', unjudgedProbe: null })
    expect(view.concepts[0]?.evidence[0]?.answer.text).toBe('SYN, SYN-ACK, ACK')
  })

  it.each([4000, 4001])('marks only truncated chat answers in storage and evidence (%i characters)', async (length) => {
    const { store, message, enqueue, step, ask } = await bootCapture()
    const { probe } = await ask()
    const text = '答'.repeat(length - 1) + '完'
    const reply = message('m-long', text)
    enqueue([reply])
    await step([reply])
    const answer = store.listProbes(probe.goalId)[0]?.answer
    expect(answer?.text).toBe(text.slice(0, 4000))
    expect(answer?.truncated).toBe(length > 4000 ? true : undefined)
    const { view } = await store.judgeProbe(probe.goalId, {
      probeId: probe.id, verdict: 'gap', reason: 'Missing the handshake packets',
    })
    expect(view.concepts[0]?.evidence[0]?.answer).toEqual(answer)
  })

  it('tracks tutorSilent during diagnosing, exposes it in GoalView/HTTP/context, resets on any tutor_* call, and ignores non-learning/non-diagnosing sessions', async () => {
    const { ctx, store } = await bootHarness()
    ctx.effect(() => attachAnswerCapture(ctx, store))
    ctx.effect(() => registerTutorPrompt(ctx.systemPrompt, store))

    const registry = createTutorRegistry(ctx, store)
    const agent = { id: 'sess-silent' } as Agent
    const handler = createHttpHandler({
      store,
      prompt: () => ({ prompted: true }),
    })

    const sendLearnerMsg = (sessionId: string, id: string, text: string): void => {
      ctx.emit('session/event', { id: sessionId } as never, {
        type: 'user/message',
        data: { id, source: { kind: 'user' }, content: [{ type: 'text', text }] },
      } as never)
    }

    const endTurn = (sessionId: string, kind = 'completed') => {
      ctx.emit('session/event', { id: sessionId } as never, {
        type: 'turn/end', data: { reason: { kind } },
      } as never)
    }
    const learnerTurn = (sessionId: string, id: string, text: string) => {
      sendLearnerMsg(sessionId, id, text)
      endTurn(sessionId)
    }
    const toolCall = (name: string) => {
      ctx.emit('session/event', { id: 'sess-silent' } as never, { type: 'tool/call', data: { name } } as never)
    }
    // 1. Non-learning session is not counted
    for (let i = 1; i <= 4; i += 1) learnerTurn('sess-ordinary', `ord-${i}`, `hi ${i}`)
    expect(store.getTutorSilentCount('sess-ordinary')).toBe(0)

    // 2. Learning session in intake phase is not counted
    const initial = await store.createGoalForSession({ sessionId: 'sess-silent', text: 'HTTP', locale: 'en' })
    await ctx.serial('agent/created', { agent, source: 'startup' })
    const tools = registry.getAll(agent)
    const stateTool = tools.find((t) => t.name === 'tutor_state')!
    for (let i = 1; i <= 3; i += 1) learnerTurn('sess-silent', `in-${i}`, `intake ${i}`)
    expect(store.getTutorSilentCount('sess-silent')).toBe(0)
    expect(store.goalViewForSession('sess-silent')?.tutorSilent).toBeUndefined()

    // Enter diagnosing phase (no pending probe — messages still count even if not captured as answers)
    await store.applyMapOps(initial.goal.id, 0, [{ op: 'add', id: 'headers', label: 'Headers' }])
    expect(store.goalViewForSession('sess-silent')?.phase).toBe('diagnosing')

    for (const kind of ['aborted', 'error', 'blocked']) {
      sendLearnerMsg('sess-silent', kind, 'incomplete')
      endTurn('sess-silent', kind)
      endTurn('sess-silent') // A later end without a learner message cannot count it.
    }
    expect(store.getTutorSilentCount('sess-silent')).toBe(0)
    sendLearnerMsg('sess-silent', 'd-1', 'hello 1')
    sendLearnerMsg('sess-silent', 'd-1b', 'another message in the same turn')
    toolCall('other_tool')
    endTurn('sess-silent', 'max-tokens')
    expect(store.getTutorSilentCount('sess-silent')).toBe(1)
    sendLearnerMsg('sess-silent', 'd-2', 'hello 2')
    expect(store.goalViewForSession('sess-silent')?.tutorSilent).toBeUndefined()

    endTurn('sess-silent')
    // The third learner turn must finish before any surface shows the notice.
    sendLearnerMsg('sess-silent', 'd-3', 'hello 3')
    expect(store.goalViewForSession('sess-silent')?.tutorSilent).toBeUndefined()
    endTurn('sess-silent')
    expect(store.goalViewForSession('sess-silent')?.tutorSilent).toBe(true)

    const httpBefore = await invokeHttp(handler, { peer, path: '/goal?sessionId=sess-silent' })
    expect(httpBefore.status).toBe(200)
    expect((httpBefore.json.view as { tutorSilent?: boolean }).tutorSilent).toBe(true)

    const assembled = await ctx.systemPrompt.assemble({ agent: { id: 'sess-silent' } as never })
    expect(renderContextSnapshot(assembled)).toContain(
      '3 learner turns ended without any tutor_* tool call; resume the protocol: call tutor_state, then judge or ask.',
    )

    // Any tutor_* tool call resets the counter (even a failing one, or a successful one)
    const exec: ToolRunContext = {
      callId: 'c1' as never,
      rootCallId: 'c1' as never,
      token: Symbol('t') as never,
      name: 'tutor_state',
      arguments: {},
      agent,
      signal: new AbortController().signal,
      deferContext: () => {},
      concludeTurn: () => {},
    }
    sendLearnerMsg('sess-silent', 'd-tool', 'please continue')
    toolCall('tutor_state')
    await stateTool.execute({}, exec)
    endTurn('sess-silent')
    expect(store.getTutorSilentCount('sess-silent')).toBe(0)
    expect(store.goalViewForSession('sess-silent')?.tutorSilent).toBeUndefined()

    const httpAfter = await invokeHttp(handler, { peer, path: '/goal?sessionId=sess-silent' })
    expect((httpAfter.json.view as { tutorSilent?: boolean }).tutorSilent).toBeUndefined()

    // Failed tutor_* call also resets the silence counter
    for (let i = 4; i <= 6; i += 1) learnerTurn('sess-silent', `d-${i}`, `hello ${i}`)
    expect(store.goalViewForSession('sess-silent')?.tutorSilent).toBe(true)
    const mapTool = tools.find((t) => t.name === 'tutor_map')!
    toolCall('tutor_map')
    await expect(mapTool.execute({ expectedRev: 99, ops: [] }, exec)).rejects.toThrow()
    expect(store.getTutorSilentCount('sess-silent')).toBe(0)
    expect(store.goalViewForSession('sess-silent')?.tutorSilent).toBeUndefined()

    // Non-diagnosing phase (ready-for-blueprint) does not count
    await store.endDiagnosisByLearner(initial.goal.id)
    for (let i = 7; i <= 9; i += 1) learnerTurn('sess-silent', `end-${i}`, `after ${i}`)
    expect(store.getTutorSilentCount('sess-silent')).toBe(0)
    expect(store.goalViewForSession('sess-silent')?.tutorSilent).toBeUndefined()
  })
})

describe('http.ts routes and host admission', () => {
  it.each(['GET', 'POST'])('returns 401 without calling the %s handler when the Peer is missing', async (method) => {
    const handler = vi.fn()
    const response = await invokeHttp(guarded(handler), {
      method,
      path: method === 'GET' ? '/goal' : '/start',
      headers: { host: '127.0.0.1:18732', origin: 'http://127.0.0.1:18732', 'sec-fetch-site': 'same-origin' },
    })
    expect(response).toEqual({ status: 401, json: { ok: false, error: { code: 'unauthorized' } } })
    expect(handler).not.toHaveBeenCalled()
  })

  it('rejects a late option click without waking the tutor after the learner ends diagnosis', async () => {
    const { store } = await bootHarness()
    const prompt = vi.fn(() => ({ prompted: true }))
    const handler = createHttpHandler({ store, prompt })
    const sessionId = 'sess-late'
    const { goal } = await store.createGoalForSession({ sessionId, text: 'HTTP', locale: 'en' })
    await store.applyMapOps(goal.id, 0, [{ op: 'add', id: 'etag', label: 'ETag' }])
    const { probe } = await store.createProbe(goal.id, sessionId, {
      conceptIds: ['etag'], kind: 'choice', question: 'Which header validates an ETag?',
      options: ['If-None-Match', 'Accept'], intent: 'Check header name',
    })
    await store.endDiagnosisByLearner(goal.id)
    const response = await invokeHttp(handler, {
      method: 'POST', path: '/probes/answer', peer,
      body: { sessionId, probeId: probe.id, option: 0 },
    })
    expect(response).toMatchObject({ status: 400, json: { error: { code: 'phase-error' } } })
    expect(store.listProbes(goal.id)[0]?.answer).toBeUndefined()
    expect(prompt).not.toHaveBeenCalled()
  })

  it('exposes recorded form self-reports in the tutor context and starts diagnosis without asking again', async () => {
    const { ctx, store } = await bootHarness()
    ctx.effect(() => registerTutorPrompt(ctx.systemPrompt, store))
    const prompt = vi.fn(() => ({ prompted: true }))
    const handler = createHttpHandler({ store, prompt })
    const goal = '理解浏览器缓存'
    const background = `写过简单的 REST API。${'旧项目背景。'.repeat(40)}`
    const started = await invokeHttp(handler, {
      method: 'POST', path: '/start', peer,
      body: { sessionId: 'sess-form', goal, background, locale: 'en' },
    })
    expect(started.status).toBe(200)
    expect(started.json.view).toMatchObject({ missingIntake: ['purpose', 'targetLevel', 'timeBudget'] })
    expect(prompt).toHaveBeenCalledWith('sess-form', expect.stringContaining(`${goal}". My background is already recorded.`))

    const assembly = await ctx.systemPrompt.assemble({ agent: { id: 'sess-form' } as never })
    const context = renderContextSnapshot(assembly)
    expect(context).toContain(`learner self-report): "${goal}"`)
    expect(context).toContain(`Self-reports are not mastery evidence. Recorded intake: background: "${background.slice(0, 200)}…"`)
    expect(context).toContain('Next: Background is already recorded. Build the initial map with tutor_map')
  })

  it('requires host admission and accepts desktop POST and GET requests with a Peer', async () => {
    const { store } = await bootHarness()
    const prompt = vi.fn(() => ({ prompted: true }))
    const register = vi.fn<WebServerLike['register']>(() => () => {})
    registerHttp({ register }, { store, prompt })
    const [route] = register.mock.calls[0]!
    expect(route).toMatchObject({ kind: 'prefix', path: API_PREFIX, auth: 'required' })

    const headers = { host: '127.0.0.1:18732', origin: 'dsh://app' }
    const started = await invokeHttp(route.handler, {
      method: 'POST', path: '/start', headers, peer,
      body: { sessionId: 'desktop', goal: 'TCP' },
    })
    expect(started.status).toBe(200)
    expect(prompt).toHaveBeenCalledTimes(1)
    const read = await invokeHttp(route.handler, { path: '/goal?sessionId=desktop', headers, peer })
    expect(read).toMatchObject({ status: 200, json: { ok: true, view: { goal: { text: 'TCP' } } } })
  })

  it('handles /start, /goal, /probes/answer and /diagnosis/end for admitted requests', async () => {
    const { store } = await bootHarness()
    const prompted: Array<{ sessionId: string | undefined; text: string }> = []
    const handler = createHttpHandler({
      store,
      prompt: (sessionId, text) => {
        prompted.push({ sessionId, text })
        return { prompted: true }
      },
    })

    for (const path of ['/goal', '/start', '/probes/answer', '/diagnosis/end']) {
      const method = path === '/goal' ? 'GET' : 'POST'
      expect((await invokeHttp(handler, { method, path })).status).toBe(401)
    }
    expect(prompted).toHaveLength(0)

    const readOk = await invokeHttp(handler, { peer, path: '/goal?sessionId=s1' })
    expect(readOk.status).toBe(200)
    expect(readOk.json).toEqual({ ok: true, view: null })

    const started = await invokeHttp(handler, {
      method: 'POST',
      path: '/start',
      peer,
      body: { sessionId: 'sess-http', goal: 'HTTP ETag', locale: 'en' },
    })
    expect(started.status).toBe(200)
    expect(started.json.prompted).toBe(true)
    expect(prompted.length).toBe(1)
    expect(prompted[0]?.text).toContain('ask briefly about my background in chat')

    // Re-binding an already-linked session is rejected with 409
    const rebind = await invokeHttp(handler, {
      method: 'POST',
      path: '/start',
      peer,
      body: { sessionId: 'sess-http', goal: 'Overwrite goal', locale: 'en' },
    })
    expect(rebind.status).toBe(409)

    const goalId = ((started.json.view as { goal: { id: string } }).goal.id)
    await store.applyMapOps(goalId, 0, [{ op: 'add', id: 'etag', label: 'ETag' }])
    const { probe } = await store.createProbe(goalId, 'sess-http', {
      conceptIds: ['etag'],
      kind: 'choice',
      question: 'Which header validates an ETag?',
      options: ['If-None-Match', 'Accept'],
      intent: 'Check header name',
    })

    // Write routes no longer accept goalId without sessionId
    const goalIdOnly = await invokeHttp(handler, {
      method: 'POST',
      path: '/probes/answer',
      peer,
      body: { goalId, probeId: probe.id, option: 0 },
    })
    expect(goalIdOnly.status).toBe(400)

    // Card option answer via HTTP
    const answered = await invokeHttp(handler, {
      method: 'POST',
      path: '/probes/answer',
      peer,
      body: { sessionId: 'sess-http', probeId: probe.id, option: 0 },
    })
    expect(answered.status).toBe(200)
    const viewAfter = answered.json.view as { unjudgedProbe: { answer: { text: string; via: string; option: number } } }
    expect(viewAfter.unjudgedProbe.answer).toMatchObject({ text: 'If-None-Match', via: 'card', option: 0 })

    // Duplicate answer rejected with 409
    const dup = await invokeHttp(handler, {
      method: 'POST',
      path: '/probes/answer',
      peer,
      body: { sessionId: 'sess-http', probeId: probe.id, option: 1 },
    })
    expect(dup.status).toBe(409)

    // Learner ends diagnosis via HTTP
    const ended = await invokeHttp(handler, {
      method: 'POST',
      path: '/diagnosis/end',
      peer,
      body: { sessionId: 'sess-http' },
    })
    expect(ended.status).toBe(200)
    expect((ended.json.view as { phase: string }).phase).toBe('ready-for-blueprint')
  })
})
