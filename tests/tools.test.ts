import { mkdtemp, mkdir, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import Storage from '@deepseek-ai/dsh-storage'
import * as storageDomain from '@deepseek-ai/dsh-storage-domain'
import * as storageJson from '@deepseek-ai/dsh-storage-json'
import type { ToolActivationContext, ToolDefinition, ToolRunContext } from '@deepseek-ai/dsh-tools'
import { afterEach, describe, expect, it } from 'vitest'

import { DTUTOR_DOMAIN_NAME, openDtutorStore } from '../src/host/store.js'
import { STOP_RETRY_HINT } from '../src/host/tutor/guard.js'
import { createTutorTools, tutorToolActivation } from '../src/host/tutor/tools.js'

const cleanupDirs: string[] = []
const activeContexts: Context[] = []

afterEach(async () => {
  while (activeContexts.length > 0) {
    const ctx = activeContexts.pop()!
    await ctx.fiber.dispose()
  }
  while (cleanupDirs.length > 0) {
    await rm(cleanupDirs.pop()!, { recursive: true, force: true })
  }
})

async function setupStorage(seed?: (root: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), 'dtutor-test-'))
  cleanupDirs.push(dir)
  if (seed) await seed(dir)

  const ctx = new Context()
  activeContexts.push(ctx)
  await ctx.plugin(Storage)
  await ctx.plugin(storageJson, { root: dir })
  await ctx.plugin(storageDomain, { backend: 'json' })

  const store = await openDtutorStore(ctx.storageDomain)
  ctx.effect(() => () => store.close())
  return { dir, ctx, store }
}

function fakeExec(sessionId?: string): ToolRunContext {
  const controller = new AbortController()
  return {
    callId: 'call-1' as never,
    rootCallId: 'call-1' as never,
    token: Symbol('tok') as never,
    name: 'test',
    arguments: {},
    ...(sessionId === undefined ? {} : { agent: { id: sessionId } as never }),
    signal: controller.signal,
    deferContext: () => {},
    concludeTurn: () => {},
  }
}

function toolByName(tools: readonly ToolDefinition[], name: string): ToolDefinition {
  const found = tools.find((t) => t.name === name)
  if (!found) throw new Error(`missing tool ${name}`)
  return found
}

describe('per-record storage & backup-and-skip', () => {
  it('opens dtutor in per-record layout, backs up a corrupt record, and keeps valid records readable', async () => {
    const { dir, store } = await setupStorage(async (root) => {
      const goalsDir = join(root, DTUTOR_DOMAIN_NAME, 'goals')
      await mkdir(goalsDir, { recursive: true })
      await writeFile(
        join(goalsDir, 'corrupt-goal.json'),
        JSON.stringify({ version: 1, record: { v: 1, broken: true } }, null, 2),
      )
    })

    const files = await readdir(join(dir, DTUTOR_DOMAIN_NAME, 'goals'))
    expect(files.some((f) => f.startsWith('corrupt-goal.json.bak.'))).toBe(true)
    expect(files).not.toContain('corrupt-goal.json')
    expect(store.getGoal('corrupt-goal')).toBeUndefined()

    const view = await store.createGoalForSession({ sessionId: 'sess-ok', text: 'Learn Rust', locale: 'en' })
    expect(store.getGoal(view.goal.id)?.text).toBe('Learn Rust')
  })
})

describe('tutor_* tools validation and rejection rules', () => {
  it('rejects calls from unlinked conversations or missing sessions', async () => {
    const { store } = await setupStorage()
    const tools = createTutorTools(store)
    const stateTool = toolByName(tools, 'tutor_state')

    await expect(stateTool.execute({}, fakeExec(undefined))).rejects.toThrow(/active conversation/)
    await expect(stateTool.execute({}, fakeExec('ordinary-session'))).rejects.toThrow(/not-a-learning-session/)
  })

  it('rejects three directly tested concepts with a readable tutor_ask error', async () => {
    const { store } = await setupStorage()
    const sessionId = 'sess-three-concepts'
    const { goal } = await store.createGoalForSession({ sessionId, text: 'HTTP caching', locale: 'en' })
    await store.applyMapOps(goal.id, 0, [
      { op: 'add', id: 'cache-control', label: 'Cache-Control' },
      { op: 'add', id: 'etag', label: 'ETag' },
      { op: 'add', id: 'freshness', label: 'Freshness' },
    ])
    const ask = toolByName(createTutorTools(store), 'tutor_ask')
    const probe = { kind: 'compare', question: 'How do freshness and revalidation interact?', intent: 'Assess both' }
    const exec = fakeExec(sessionId)

    await expect(ask.execute({ ...probe, conceptIds: ['cache-control', 'etag', 'freshness'] }, exec))
      .rejects.toThrow(/conceptIds: List at most 2 concepts directly tested by this question\./)
    expect(store.listProbes(goal.id)).toHaveLength(0)
    await expect(ask.execute({ ...probe, conceptIds: ['etag', 'freshness'] }, exec)).resolves.toMatchObject({ ok: true })
  })

  it('enforces intake, map revision/cycles, single pending probe, answer-before-judge, and self-rate downgrade', async () => {
    const { store } = await setupStorage()
    const tools = createTutorTools(store)
    const stateTool = toolByName(tools, 'tutor_state')
    const intakeTool = toolByName(tools, 'tutor_intake')
    const mapTool = toolByName(tools, 'tutor_map')
    const askTool = toolByName(tools, 'tutor_ask')
    const judgeTool = toolByName(tools, 'tutor_judge')

    const exec = fakeExec('sess-learn')
    const initial = await store.createGoalForSession({ sessionId: 'sess-learn', text: 'HTTP caching', locale: 'en' })
    const goalId = initial.goal.id

    // Cannot ask before concepts exist
    await expect(
      askTool.execute(
        { conceptIds: ['cache-control'], kind: 'explain', question: 'Q?', intent: 'probe' },
        exec,
      ),
    ).rejects.toThrow(/tutor_map/)

    // Intake records self-report
    const intakeRes = (await intakeTool.execute({ background: 'Built Express APIs' }, exec)) as Record<string, unknown>
    expect(intakeRes.recorded).toEqual(['background'])
    expect(store.getGoal(goalId)?.intake.background?.source).toBe('self-report')

    // Map rejects wrong expectedRev
    await expect(
      mapTool.execute(
        { expectedRev: 2, ops: [{ op: 'add', id: 'cache-control', label: 'Cache-Control' }] },
        exec,
      ),
    ).rejects.toThrow(/expectedRev/)

    // Map rejects cycles
    await expect(
      mapTool.execute(
        {
          expectedRev: 0,
          ops: [
            { op: 'add', id: 'a', label: 'A' },
            { op: 'add', id: 'b', label: 'B' },
            { op: 'link', from: 'a', to: 'b' },
            { op: 'link', from: 'b', to: 'a' },
          ],
        },
        exec,
      ),
    ).rejects.toThrow(/cycle/)

    // Valid map add + link
    const mapRes = (await mapTool.execute(
      {
        expectedRev: 0,
        ops: [
          { op: 'add', id: 'cache-control', label: 'Cache-Control' },
          { op: 'add', id: 'etag', label: 'ETag' },
          { op: 'link', from: 'cache-control', to: 'etag' },
        ],
      },
      exec,
    )) as Record<string, unknown>
    expect(mapRes.rev).toBe(1)

    // Ask self-rate probe
    const ask1 = (await askTool.execute(
      {
        conceptIds: ['cache-control'],
        kind: 'self-rate',
        question: 'How familiar are you with Cache-Control?',
        intent: 'Initial self-check',
      },
      exec,
    )) as { probeId: string }
    expect(ask1.probeId).toBeTruthy()

    // Rejects asking a second question while first is unanswered
    await expect(
      askTool.execute(
        { conceptIds: ['etag'], kind: 'explain', question: 'What is ETag?', intent: 'second' },
        exec,
      ),
    ).rejects.toThrow(/still unanswered/)

    // Rejects judging before learner answer is captured
    await expect(
      judgeTool.execute({ probeId: ask1.probeId, verdict: 'solid', reason: 'guessed' }, exec),
    ).rejects.toThrow(/no captured learner answer/)

    // Plugin captures answer, then rejects asking another question before judging
    await store.recordAnswer(goalId, ask1.probeId, {
      text: 'Very familiar',
      via: 'chat',
      at: new Date().toISOString(),
    })
    await expect(
      askTool.execute(
        { conceptIds: ['etag'], kind: 'explain', question: 'What is ETag?', intent: 'skip judge' },
        exec,
      ),
    ).rejects.toThrow(new RegExp(`call tutor_judge for ${ask1.probeId} first`))

    // tutor_judge downgrades self-rate solid -> claimed
    const judge1 = (await judgeTool.execute(
      { probeId: ask1.probeId, verdict: 'solid', reason: 'Learner feels confident' },
      exec,
    )) as { storedVerdict: string; selfRateDowngraded: boolean }
    expect(judge1.storedVerdict).toBe('claimed')
    expect(judge1.selfRateDowngraded).toBe(true)

    const stateRes = (await stateTool.execute({}, exec)) as {
      concepts: Array<{ id: string; status: string }>
    }
    expect(stateRes.concepts.find((c) => c.id === 'cache-control')?.status).toBe('claimed')
  })

  it('stores choice solid as partial and keeps explain solid through tutor_judge', async () => {
    const { store } = await setupStorage()
    const sessionId = 'sess-choice-downgrade'
    const { goal } = await store.createGoalForSession({ sessionId, text: 'HTTP caching', locale: 'en' })
    await store.applyMapOps(goal.id, 0, [{ op: 'add', id: 'etag', label: 'ETag' }])
    const exec = fakeExec(sessionId)
    const tools = createTutorTools(store)
    const ask = toolByName(tools, 'tutor_ask')
    const judge = toolByName(tools, 'tutor_judge')
    const choice = await ask.execute({
      conceptIds: ['etag'], kind: 'choice', question: 'Which header returns a saved ETag?',
      options: ['If-None-Match', 'Accept'], intent: 'Check recognition',
    }, exec) as { probeId: string }
    await store.recordAnswer(goal.id, choice.probeId, { text: 'If-None-Match', via: 'card', option: 0, at: new Date().toISOString() })
    await expect(judge.execute({ probeId: choice.probeId, verdict: 'solid', reason: 'Correct option' }, exec))
      .resolves.toMatchObject({ storedVerdict: 'partial', choiceDowngraded: true, selfRateDowngraded: false, updatedConcepts: [{ status: 'partial' }] })
    expect(store.listProbes(goal.id).find((p) => p.id === choice.probeId)?.judgment)
      .toMatchObject({ verdict: 'partial', choiceDowngraded: true })

    const explain = await ask.execute({
      conceptIds: ['etag'], kind: 'explain', question: 'Why send an ETag back?', intent: 'Check the reasoning',
    }, exec) as { probeId: string }
    await store.recordAnswer(goal.id, explain.probeId, { text: 'To check whether the server version has changed', via: 'chat', at: new Date().toISOString() })
    await expect(judge.execute({ probeId: explain.probeId, verdict: 'solid', reason: 'Explained validation' }, exec))
      .resolves.toMatchObject({ storedVerdict: 'solid', choiceDowngraded: false, updatedConcepts: [{ status: 'shown' }] })
    expect(store.listProbes(goal.id).find((p) => p.id === explain.probeId)?.judgment?.verdict).toBe('solid')
  })

  it('tutorToolActivation.when gates tools strictly to sessions linked to a goal', async () => {
    const { store } = await setupStorage()
    const activation = tutorToolActivation(store)
    expect(typeof activation.when).toBe('function')

    const makeContext = (sessionId: string): ToolActivationContext => ({
      agent: { id: sessionId } as ToolActivationContext['agent'],
      modelSelection: {} as ToolActivationContext['modelSelection'],
      signal: new AbortController().signal,
    })

    expect(activation.when!(makeContext('ordinary-session'))).toBe(false)

    await store.createGoalForSession({
      sessionId: 'sess-linked',
      text: 'HTTP caching',
      locale: 'en',
    })

    expect(activation.when!(makeContext('sess-linked'))).toBe(true)
    expect(activation.when!(makeContext('ordinary-session'))).toBe(false)

    // Session cannot be re-bound to a second goal
    await expect(
      store.createGoalForSession({
        sessionId: 'sess-linked',
        text: 'Another goal',
        locale: 'en',
      }),
    ).rejects.toThrow(/already linked/)
  })

  it('keeps misconception evidence and reports only gap prerequisites in tutor_state', async () => {
    const { store } = await setupStorage()
    const tools = createTutorTools(store)
    const stateTool = toolByName(tools, 'tutor_state')
    const mapTool = toolByName(tools, 'tutor_map')
    const askTool = toolByName(tools, 'tutor_ask')
    const judgeTool = toolByName(tools, 'tutor_judge')

    const exec = fakeExec('sess-mis')
    const initial = await store.createGoalForSession({ sessionId: 'sess-mis', text: 'HTTP', locale: 'en' })
    const goalId = initial.goal.id

    await mapTool.execute(
      {
        expectedRev: 0,
        ops: [
          { op: 'add', id: 'headers', label: 'Headers' },
          { op: 'add', id: 'conditional-requests', label: 'Conditional requests' },
          { op: 'add', id: 'etag', label: 'ETag' },
          { op: 'link', from: 'headers', to: 'etag' },
          { op: 'link', from: 'conditional-requests', to: 'etag' },
        ],
      },
      exec,
    )

    const ask1 = (await askTool.execute(
      { conceptIds: ['headers'], kind: 'explain', question: 'What is a header?', intent: 'check' },
      exec,
    )) as { probeId: string }
    await store.recordAnswer(goalId, ask1.probeId, {
      text: 'Headers are stored in localStorage',
      via: 'chat',
      at: new Date().toISOString(),
    })

    // Missing or blank misconception rejected with field path
    await expect(
      judgeTool.execute({ probeId: ask1.probeId, verdict: 'misconception', reason: 'Wrong model' }, exec),
    ).rejects.toThrow(/misconception:/)
    await expect(
      judgeTool.execute(
        { probeId: ask1.probeId, verdict: 'misconception', reason: 'Wrong model', misconception: '   ' },
        exec,
      ),
    ).rejects.toThrow(/misconception:/)

    // Valid misconception succeeds and propagates into Evidence.misconception
    await judgeTool.execute(
      {
        probeId: ask1.probeId,
        verdict: 'misconception',
        reason: 'Confused HTTP headers with browser storage',
        misconception: 'Thinks HTTP headers are stored in localStorage',
      },
      exec,
    )
    const viewAfterMis = store.goalView(goalId)
    expect(viewAfterMis?.concepts.find((c) => c.id === 'headers')?.evidence[0]?.misconception).toBe(
      'Thinks HTTP headers are stored in localStorage',
    )

    const ask2 = (await askTool.execute(
      {
        conceptIds: ['headers', 'conditional-requests'], kind: 'apply',
        question: 'Give an example of an HTTP header used in a conditional request.', intent: 'follow-up',
      },
      exec,
    )) as { probeId: string }
    await store.recordAnswer(goalId, ask2.probeId, {
      text: 'I do not know',
      via: 'chat',
      at: new Date().toISOString(),
    })
    // Extra misconception on non-misconception verdict is ignored
    await judgeTool.execute(
      { probeId: ask2.probeId, verdict: 'gap', reason: 'Did not know', misconception: 'should be ignored' },
      exec,
    )
    expect(store.goalView(goalId)?.concepts.find((c) => c.id === 'headers')?.evidence[1]?.misconception).toBeUndefined()

    const stateRes = (await stateTool.execute({}, exec)) as {
      concepts: Array<{ id: string; status: string; blockedBy?: string[] }>
    }
    expect(stateRes.concepts.find((c) => c.id === 'headers')?.status).toBe('misconception')
    const etag = stateRes.concepts.find((c) => c.id === 'etag')
    expect(etag?.status).toBe('unprobed')
    expect(etag?.blockedBy).toEqual(['conditional-requests'])
  })

  it('appends stop-retry hint on the 3rd consecutive failure per (session, tool), resets on success, and isolates sessions/tools', async () => {
    const { store } = await setupStorage()
    const tools = createTutorTools(store)
    const mapTool = toolByName(tools, 'tutor_map')
    const intakeTool = toolByName(tools, 'tutor_intake')

    const execA = fakeExec('sess-a')
    const execB = fakeExec('sess-b')
    await store.createGoalForSession({ sessionId: 'sess-a', text: 'Goal A', locale: 'en' })
    await store.createGoalForSession({ sessionId: 'sess-b', text: 'Goal B', locale: 'en' })

    const badMap = { expectedRev: 99, ops: [{ op: 'add', id: 'c1', label: 'C1' }] }

    // Failures 1 & 2 on (sess-a, tutor_map): no stop hint yet
    await expect(mapTool.execute(badMap, execA)).rejects.toThrow(/expectedRev/)
    try {
      await mapTool.execute(badMap, execA)
      throw new Error('expected failure')
    } catch (err) {
      expect((err as Error).message).not.toContain(STOP_RETRY_HINT)
    }

    // Separate session and separate tool do not share the counter
    try {
      await mapTool.execute(badMap, execB)
      throw new Error('expected failure')
    } catch (err) {
      expect((err as Error).message).not.toContain(STOP_RETRY_HINT)
    }
    try {
      await intakeTool.execute({}, execA)
      throw new Error('expected failure')
    } catch (err) {
      expect((err as Error).message).not.toContain(STOP_RETRY_HINT)
    }

    // 3rd consecutive failure on (sess-a, tutor_map) includes STOP_RETRY_HINT
    try {
      await mapTool.execute(badMap, execA)
      throw new Error('expected failure')
    } catch (err) {
      const msg = (err as Error).message
      expect(msg).toContain('expectedRev')
      expect(msg).toContain(STOP_RETRY_HINT)
    }

    // 4th consecutive failure keeps STOP_RETRY_HINT
    try {
      await mapTool.execute(badMap, execA)
      throw new Error('expected failure')
    } catch (err) {
      expect((err as Error).message).toContain(STOP_RETRY_HINT)
    }

    // A successful call resets the counter to 0
    await mapTool.execute({ expectedRev: 0, ops: [{ op: 'add', id: 'c1', label: 'C1' }] }, execA)
    try {
      await mapTool.execute(badMap, execA)
      throw new Error('expected failure')
    } catch (err) {
      expect((err as Error).message).not.toContain(STOP_RETRY_HINT)
    }
  })
})
