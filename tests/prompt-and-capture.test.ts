import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { Context } from '@deepseek-ai/cordis'
import Storage from '@deepseek-ai/dsh-storage'
import * as storageDomain from '@deepseek-ai/dsh-storage-domain'
import * as storageJson from '@deepseek-ai/dsh-storage-json'
import SystemPrompt, { renderContextSnapshot, renderPrompt } from '@deepseek-ai/dsh-system-prompt'
import type { ToolRunContext } from '@deepseek-ai/dsh-tools'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { attachAnswerCapture, parseLearnerMessageEvent } from '../src/host/capture.js'
import { API_PREFIX, createHttpHandler } from '../src/host/http.js'
import { openDtutorStore } from '../src/host/store.js'
import { registerTutorPrompt } from '../src/host/tutor/prompt.js'
import { TUTOR_PROTOCOL, TUTOR_PROTOCOL_MARKER } from '../src/host/tutor/protocol.js'
import { createTutorTools } from '../src/host/tutor/tools.js'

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
  await ctx.plugin(SystemPrompt, {})
  const store = await openDtutorStore(ctx.storageDomain)
  ctx.effect(() => () => store.close())
  return { ctx, store }
}

async function invokeHttp(
  handler: (req: IncomingMessage, res: ServerResponse) => Promise<void>,
  options: { method?: string; path: string; body?: unknown; headers?: Record<string, string> },
): Promise<{ status: number; json: Record<string, unknown> }> {
  const payload = options.body === undefined ? '' : JSON.stringify(options.body)
  const req = Readable.from(payload ? [Buffer.from(payload)] : []) as unknown as IncomingMessage
  req.method = options.method ?? 'GET'
  req.url = `${API_PREFIX}${options.path}`
  req.headers = { host: '127.0.0.1:18732', ...(options.headers ?? {}) }

  let status = 200
  let rawBody = ''
  const res = {
    get statusCode() { return status },
    set statusCode(code: number) { status = code },
    setHeader: () => {},
    end: (chunk?: string | Buffer) => { rawBody += chunk ? String(chunk) : '' },
  } as unknown as ServerResponse

  await handler(req, res)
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

  it('includes judging standards, one-question-at-a-time, and end-of-diagnosis summary rules in protocol.ts', () => {
    expect(TUTOR_PROTOCOL).toContain(TUTOR_PROTOCOL_MARKER)
    expect(TUTOR_PROTOCOL).toMatch(/one question at a time/i)
    for (const verdict of ['`solid`', '`partial`', '`gap`', '`misconception`', '`skipped`']) {
      expect(TUTOR_PROTOCOL).toContain(verdict)
    }
    expect(TUTOR_PROTOCOL).toContain('ready-for-blueprint')
    expect(TUTOR_PROTOCOL).toMatch(/summarize/i)
    expect(TUTOR_PROTOCOL).toMatch(/never.*percentage/i)
    expect(TUTOR_PROTOCOL.split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(1200)
  })
})

describe('capture.ts session/event listener', () => {
  it('only accepts user/message with source.kind === "user" and ignores plugin followup/injected events', () => {
    expect(
      parseLearnerMessageEvent({
        type: 'user/message',
        data: { id: 'msg-1', source: { kind: 'user' }, content: [{ type: 'text', text: 'max-age sets freshness' }] },
      }),
    ).toEqual({ messageId: 'msg-1', text: 'max-age sets freshness' })

    expect(
      parseLearnerMessageEvent({
        type: 'user/message',
        data: { id: 'msg-2', source: { kind: 'diagnostic-tutor' }, content: [{ type: 'text', text: 'followup' }] },
      }),
    ).toBeNull()

    expect(
      parseLearnerMessageEvent({
        type: 'assistant/message',
        data: { id: 'msg-3', source: { kind: 'user' }, content: [{ type: 'text', text: 'nope' }] },
      }),
    ).toBeNull()
  })

  it('captures the next real learner chat message onto the pending probe so tutor_judge succeeds', async () => {
    const { ctx, store } = await bootHarness()
    ctx.effect(() => attachAnswerCapture(ctx, store))

    const view = await store.createGoalForSession({ sessionId: 'sess-cap', text: 'TCP', locale: 'en' })
    await store.applyMapOps(view.goal.id, 0, [{ op: 'add', id: 'syn-ack', label: 'Three-way handshake' }])
    const { probe } = await store.createProbe(view.goal.id, 'sess-cap', {
      conceptIds: ['syn-ack'],
      kind: 'explain',
      question: 'What are the 3 packets?',
      intent: 'Check basics',
    })

    // Plugin followup event must be ignored
    ctx.emit('session/event', { id: 'sess-cap' } as never, {
      type: 'user/message',
      data: { id: 'm-plugin', source: { kind: 'diagnostic-tutor' }, content: [{ type: 'text', text: 'plugin wake' }] },
    } as never)
    await vi.waitFor(() => {
      expect(store.goalView(view.goal.id)?.pendingProbe?.id).toBe(probe.id)
    })

    // Real learner message is captured
    ctx.emit('session/event', { id: 'sess-cap' } as never, {
      type: 'user/message',
      data: { id: 'm-user', source: { kind: 'user' }, content: [{ type: 'text', text: 'SYN, SYN-ACK, ACK' }] },
    } as never)
    await vi.waitFor(() => {
      const after = store.goalView(view.goal.id)
      expect(after?.pendingProbe).toBeNull()
      expect(after?.unjudgedProbe?.answer).toMatchObject({ text: 'SYN, SYN-ACK, ACK', via: 'chat', messageId: 'm-user' })
    })

    const judged = await store.judgeProbe(view.goal.id, {
      probeId: probe.id,
      verdict: 'solid',
      reason: 'Named all three packets accurately',
    })
    expect(judged.storedVerdict).toBe('solid')
  })

  it('tracks tutorSilent during diagnosing, exposes it in GoalView/HTTP/context, resets on any tutor_* call, and ignores non-learning/non-diagnosing sessions', async () => {
    const { ctx, store } = await bootHarness()
    ctx.effect(() => attachAnswerCapture(ctx, store))
    ctx.effect(() => registerTutorPrompt(ctx.systemPrompt, store))

    const tools = createTutorTools(store)
    const stateTool = tools.find((t) => t.name === 'tutor_state')!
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

    // 1. Non-learning session is not counted
    for (let i = 1; i <= 4; i += 1) sendLearnerMsg('sess-ordinary', `ord-${i}`, `hi ${i}`)
    expect(store.getTutorSilentCount('sess-ordinary')).toBe(0)

    // 2. Learning session in intake phase is not counted
    const initial = await store.createGoalForSession({ sessionId: 'sess-silent', text: 'HTTP', locale: 'en' })
    for (let i = 1; i <= 3; i += 1) sendLearnerMsg('sess-silent', `in-${i}`, `intake ${i}`)
    expect(store.getTutorSilentCount('sess-silent')).toBe(0)
    expect(store.goalViewForSession('sess-silent')?.tutorSilent).toBeUndefined()

    // Enter diagnosing phase (no pending probe — messages still count even if not captured as answers)
    await store.applyMapOps(initial.goal.id, 0, [{ op: 'add', id: 'headers', label: 'Headers' }])
    expect(store.goalViewForSession('sess-silent')?.phase).toBe('diagnosing')

    sendLearnerMsg('sess-silent', 'd-1', 'hello 1')
    sendLearnerMsg('sess-silent', 'd-2', 'hello 2')
    expect(store.goalViewForSession('sess-silent')?.tutorSilent).toBeUndefined()

    // 3rd learner message triggers tutorSilent across store, HTTP /goal, and systemPrompt context
    sendLearnerMsg('sess-silent', 'd-3', 'hello 3')
    expect(store.goalViewForSession('sess-silent')?.tutorSilent).toBe(true)

    const httpBefore = await invokeHttp(handler, { path: '/goal?sessionId=sess-silent' })
    expect(httpBefore.status).toBe(200)
    expect((httpBefore.json.view as { tutorSilent?: boolean }).tutorSilent).toBe(true)

    const assembled = await ctx.systemPrompt.assemble({ agent: { id: 'sess-silent' } as never })
    expect(renderContextSnapshot(assembled)).toContain(
      'Learner has sent 3 messages without any tutor_* tool call; resume the protocol: call tutor_state, then judge or ask.',
    )

    // Any tutor_* tool call resets the counter (even a failing one, or a successful one)
    const exec: ToolRunContext = {
      callId: 'c1' as never,
      rootCallId: 'c1' as never,
      token: Symbol('t') as never,
      name: 'tutor_state',
      arguments: {},
      agent: { id: 'sess-silent' } as never,
      signal: new AbortController().signal,
      deferContext: () => {},
      concludeTurn: () => {},
    }
    await stateTool.execute({}, exec)
    expect(store.getTutorSilentCount('sess-silent')).toBe(0)
    expect(store.goalViewForSession('sess-silent')?.tutorSilent).toBeUndefined()

    const httpAfter = await invokeHttp(handler, { path: '/goal?sessionId=sess-silent' })
    expect((httpAfter.json.view as { tutorSilent?: boolean }).tutorSilent).toBeUndefined()

    // Failed tutor_* call also resets the silence counter
    for (let i = 4; i <= 6; i += 1) sendLearnerMsg('sess-silent', `d-${i}`, `hello ${i}`)
    expect(store.goalViewForSession('sess-silent')?.tutorSilent).toBe(true)
    const mapTool = tools.find((t) => t.name === 'tutor_map')!
    await expect(mapTool.execute({ expectedRev: 99, ops: [] }, exec)).rejects.toThrow()
    expect(store.getTutorSilentCount('sess-silent')).toBe(0)
    expect(store.goalViewForSession('sess-silent')?.tutorSilent).toBeUndefined()

    // Non-diagnosing phase (ready-for-blueprint) does not count
    await store.endDiagnosisByLearner(initial.goal.id)
    for (let i = 7; i <= 9; i += 1) sendLearnerMsg('sess-silent', `end-${i}`, `after ${i}`)
    expect(store.getTutorSilentCount('sess-silent')).toBe(0)
    expect(store.goalViewForSession('sess-silent')?.tutorSilent).toBeUndefined()
    // Flush queued capture checks before teardown closes the storage domain
    await store.endDiagnosisByLearner(initial.goal.id)
  })
})

describe('http.ts routes and trust fence', () => {
  const SAME_ORIGIN_HEADERS = {
    origin: 'http://127.0.0.1:18732',
    'sec-fetch-site': 'same-origin',
  }

  it('blocks untrusted hosts, enforces same-origin write fence, and handles /start, /goal, /probes/answer, /diagnosis/end', async () => {
    const { store } = await bootHarness()
    const prompted: Array<{ sessionId: string | undefined; text: string }> = []
    const handler = createHttpHandler({
      store,
      prompt: (sessionId, text) => {
        prompted.push({ sessionId, text })
        return { prompted: true }
      },
    })

    // Trust fence rejects non-loopback host
    const blocked = await invokeHttp(handler, {
      path: '/goal?sessionId=s1',
      headers: { host: 'evil.example.com' },
    })
    expect(blocked.status).toBe(403)

    // GET /goal remains accessible from loopback without browser fetch headers
    const readOk = await invokeHttp(handler, { path: '/goal?sessionId=s1' })
    expect(readOk.status).toBe(200)
    expect(readOk.json).toEqual({ ok: true, view: null })

    // Write routes reject non-browser POST (missing sec-fetch-site / origin) with 403
    const noFetchSite = await invokeHttp(handler, {
      method: 'POST',
      path: '/start',
      headers: { origin: 'http://127.0.0.1:18732' },
      body: { sessionId: 'sess-curl', goal: 'Spoofed', locale: 'en' },
    })
    expect(noFetchSite.status).toBe(403)

    const noOrigin = await invokeHttp(handler, {
      method: 'POST',
      path: '/start',
      headers: { 'sec-fetch-site': 'same-origin' },
      body: { sessionId: 'sess-curl', goal: 'Spoofed', locale: 'en' },
    })
    expect(noOrigin.status).toBe(403)

    // Write routes reject mismatched Origin vs Host (different port or hostname) with 403
    const wrongPort = await invokeHttp(handler, {
      method: 'POST',
      path: '/start',
      headers: { origin: 'http://127.0.0.1:9999', 'sec-fetch-site': 'same-origin' },
      body: { sessionId: 'sess-curl', goal: 'Spoofed', locale: 'en' },
    })
    expect(wrongPort.status).toBe(403)

    const wrongHost = await invokeHttp(handler, {
      method: 'POST',
      path: '/start',
      headers: { origin: 'http://localhost:18732', 'sec-fetch-site': 'same-origin' },
      body: { sessionId: 'sess-curl', goal: 'Spoofed', locale: 'en' },
    })
    expect(wrongHost.status).toBe(403)

    // Same-origin browser POST /start succeeds
    const started = await invokeHttp(handler, {
      method: 'POST',
      path: '/start',
      headers: SAME_ORIGIN_HEADERS,
      body: { sessionId: 'sess-http', goal: 'HTTP ETag', locale: 'en' },
    })
    expect(started.status).toBe(200)
    expect(started.json.prompted).toBe(true)
    expect(prompted.length).toBe(1)

    // Re-binding an already-linked session is rejected with 409
    const rebind = await invokeHttp(handler, {
      method: 'POST',
      path: '/start',
      headers: SAME_ORIGIN_HEADERS,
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
      headers: SAME_ORIGIN_HEADERS,
      body: { goalId, probeId: probe.id, option: 0 },
    })
    expect(goalIdOnly.status).toBe(400)

    // Card option answer via same-origin HTTP
    const answered = await invokeHttp(handler, {
      method: 'POST',
      path: '/probes/answer',
      headers: SAME_ORIGIN_HEADERS,
      body: { sessionId: 'sess-http', probeId: probe.id, option: 0 },
    })
    expect(answered.status).toBe(200)
    const viewAfter = answered.json.view as { unjudgedProbe: { answer: { text: string; via: string; option: number } } }
    expect(viewAfter.unjudgedProbe.answer).toMatchObject({ text: 'If-None-Match', via: 'card', option: 0 })

    // Duplicate answer rejected with 409
    const dup = await invokeHttp(handler, {
      method: 'POST',
      path: '/probes/answer',
      headers: SAME_ORIGIN_HEADERS,
      body: { sessionId: 'sess-http', probeId: probe.id, option: 1 },
    })
    expect(dup.status).toBe(409)

    // Learner ends diagnosis via same-origin HTTP
    const ended = await invokeHttp(handler, {
      method: 'POST',
      path: '/diagnosis/end',
      headers: SAME_ORIGIN_HEADERS,
      body: { sessionId: 'sess-http' },
    })
    expect(ended.status).toBe(200)
    expect((ended.json.view as { phase: string }).phase).toBe('ready-for-blueprint')
  })
})
