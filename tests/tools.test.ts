import { mkdtemp, mkdir, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Context } from '@deepseek-ai/cordis'
import AgentRegistry, { type Agent } from '@deepseek-ai/dsh-agent'
import { bindScopeParent } from '@deepseek-ai/dsh-scope'
import Storage from '@deepseek-ai/dsh-storage'
import * as storageDomain from '@deepseek-ai/dsh-storage-domain'
import * as storageJson from '@deepseek-ai/dsh-storage-json'
import SystemPrompt from '@deepseek-ai/dsh-system-prompt'
import Tools, { type ToolDefinition, type ToolRunContext } from '@deepseek-ai/dsh-tools'
import { NativeToolRegistry, ToolStep } from '@deepseek-ai/dsh-tools/pipeline'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { apply as applyDiagnosticTutor } from '../src/host/index.js'
import { DTUTOR_DOMAIN_NAME, openDtutorStore } from '../src/host/store.js'
import { STOP_RETRY_HINT } from '../src/host/tutor/guard.js'
import { createTutorRegistry } from '../src/host/tutor/tools.js'
import { ProbeSchema } from '../src/model/schema.js'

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

function fakeAgent(id: string): Agent {
  return { id, session: { id } } as Agent
}

async function setupHost() {
  const { ctx, store } = await setupStorage()
  ctx.provide('sessionProjections', { register: vi.fn() })
  await ctx.plugin(AgentRegistry)
  await ctx.plugin(SystemPrompt, {})
  await ctx.plugin(Tools, {})
  ctx.tools.setRoot(new NativeToolRegistry())
  return { ctx, store }
}

async function setupTools() {
  const { ctx, store } = await setupHost()
  ctx.tools.include(createTutorRegistry(ctx, store))
  const execFor = async (sessionId: string) => {
    const agent = fakeAgent(sessionId)
    await ctx.agents.register(agent)
    return fakeExec(agent)
  }
  return { ctx, store, tools: ctx.tools.getAll(), execFor }
}

function fakeExec(agent?: Agent): ToolRunContext {
  const controller = new AbortController()
  return {
    callId: 'call-1' as never,
    rootCallId: 'call-1' as never,
    token: Symbol('tok') as never,
    name: 'test',
    arguments: {},
    ...(agent === undefined ? {} : { agent }),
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

describe('tutor_* tools by Agent', () => {
  const names = ['tutor_state', 'tutor_intake', 'tutor_map', 'tutor_ask', 'tutor_judge']

  it('offers all five tools only to the newly linked Agent and never inherits them in a child', async () => {
    const { ctx, store, tools } = await setupTools()
    const parent = fakeAgent('sess-linked')
    const child = fakeAgent('sess-child')
    bindScopeParent(child, parent)
    await ctx.agents.register(parent)
    const declared = (agent: Agent) => ToolStep.capture(ctx.tools, agent).declarations.map(t => t.name)
    expect(tools.map(t => t.name)).toEqual(names)
    expect(declared(parent)).toEqual([])
    for (const name of names) expect(ctx.tools.get(name, parent)).toBeUndefined()

    const goal = { sessionId: parent.id, text: 'HTTP caching', locale: 'en' } as const
    await store.createGoalForSession(goal)
    expect(declared(parent)).toEqual(names)
    for (const tool of tools) expect(ctx.tools.get(tool.name, parent)).toBe(tool)
    await expect(store.createGoalForSession(goal)).rejects.toThrow(/already linked/)

    await ctx.agents.register(child)
    expect(declared(child)).toEqual([])
    for (const name of names) expect(ctx.tools.get(name, child)).toBeUndefined()
    expect(declared(parent)).toEqual(names)

    await ctx.storageDomain.get(DTUTOR_DOMAIN_NAME)!.table('session_links').delete(parent.id)
    expect(declared(parent)).toEqual([])
    await expect(tools[0]!.execute({}, fakeExec(parent))).rejects.toThrow(/not-a-learning-session/)
  })

  it('restores live Agents on plugin load and refreshes new, disposed and preset scopes independently', async () => {
    const { ctx, store } = await setupHost()
    const linked = fakeAgent('sess-linked')
    const ordinary = fakeAgent('sess-ordinary')
    await store.createGoalForSession({ sessionId: linked.id, text: 'HTTP caching', locale: 'en' })
    await store.close()
    const dispose = await ctx.agents.register(linked)
    await ctx.agents.register(ordinary)
    await applyDiagnosticTutor(ctx)
    expect(ctx.tools.getAll(linked).map(t => t.name)).toEqual(names)
    expect(ctx.tools.getAll(ordinary)).toEqual([])
    const state = ctx.tools.get('tutor_state', linked)!
    await expect(state.execute({}, fakeExec(linked))).resolves.toMatchObject({ goalText: 'HTTP caching' })

    await dispose()
    expect(ctx.tools.getAll(linked)).toEqual([])
    await expect(state.execute({}, fakeExec(linked))).rejects.toThrow(/not-a-learning-session/)
    const resumed = fakeAgent(linked.id)
    await ctx.agents.register(resumed)
    expect(ctx.tools.getAll(resumed).map(t => t.name)).toEqual(names)
    expect(ctx.tools.getAll(linked)).toEqual([])

    const reads = vi.spyOn(ctx.storageDomain.get(DTUTOR_DOMAIN_NAME)!.table('session_links'), 'get')
    ctx.emit('session/event', resumed.session, { type: 'agent-preset/selected', data: { agentPreset: 'default' } } as never)
    expect(reads).toHaveBeenCalledWith(resumed.id)
    expect(ctx.tools.getAll(resumed).map(t => t.name)).toEqual(names)
    expect(ctx.tools.getAll(ordinary)).toEqual([])
  })

  it('rejects every unscoped definition without touching storage for missing and unlinked Agents', async () => {
    const { ctx, tools, execFor } = await setupTools()
    const ordinary = await execFor('ordinary-session')
    const args: Record<string, unknown> = {
      tutor_state: {},
      tutor_intake: { background: 'Built APIs' },
      tutor_map: { expectedRev: 0, ops: [{ op: 'add', id: 'etag', label: 'ETag' }] },
      tutor_ask: { conceptIds: ['etag'], kind: 'explain', question: 'What is ETag?', intent: 'Check understanding' },
      tutor_judge: { probeId: 'p-one', verdict: 'gap', reason: 'No explanation' },
    }
    const access = vi.spyOn(ctx.storageDomain.get(DTUTOR_DOMAIN_NAME)!, 'table')
    expect(tools.map(t => t.name)).toEqual(names)
    for (const tool of tools) {
      await expect(tool.execute(args[tool.name], fakeExec())).rejects.toThrow(/active conversation/)
      await expect(tool.execute(args[tool.name], ordinary)).rejects.toThrow(/not-a-learning-session/)
    }
    expect(access).not.toHaveBeenCalled()
  })
})

describe('tutor_* tools validation and rejection rules', () => {
  it('asks for both questions and judgments in the learner’s language', async () => {
    const { tools } = await setupTools()
    const language = 'in the language of the learner’s original goal and recent messages.'
    expect(toolByName(tools, 'tutor_ask').description).toContain(`Write the question and options ${language}`)
    expect(toolByName(tools, 'tutor_judge').description).toContain(`Write reason and misconception ${language}`)
  })

  it('trims the misconception before normalizing and storing it', async () => {
    const { store, tools, execFor } = await setupTools()
    const sessionId = 'sess-trim'
    const { goal } = await store.createGoalForSession({ sessionId, text: 'python 入门', locale: 'zh' })
    await store.applyMapOps(goal.id, 0, [{ op: 'add', id: 'assignment', label: '赋值' }])
    const { probe } = await store.createProbe(goal.id, sessionId, {
      conceptIds: ['assignment'], kind: 'predict', question: 'a 的值是多少？', intent: '检查赋值',
    })
    await store.recordAnswer(goal.id, probe.id, { text: '5，因为赋值后不能改', via: 'chat', at: new Date().toISOString() })
    await toolByName(tools, 'tutor_judge').execute({
      probeId: probe.id, verdict: 'misconception', reason: '认为不能重新赋值',
      misconception: '  以为这行不生效\\n```python\\na = a + 3\\n```\n  ',
    }, await execFor(sessionId))
    expect(store.listProbes(goal.id)[0]?.judgment?.misconception).toBe('以为这行不生效\n```python\na = a + 3\n```')
  })

  it('repairs model fields before storing the probe and returns the repaired question and options', async () => {
    const { store, tools, execFor } = await setupTools()
    const sessionId = 'sess-python'
    const { goal } = await store.createGoalForSession({ sessionId, text: 'python 入门', locale: 'zh' })
    await store.applyMapOps(goal.id, 0, [{ op: 'add', id: 'assignment', label: '赋值' }])
    const exec = await execFor(sessionId)
    const question = '变量 a 里保存的值是多少？\n```python\na = 5\na = a + 3\n```'
    const options = ['```python\n5\n```', '```python\n8\n```', 'print("a\\nb")']
    const result = await toolByName(tools, 'tutor_ask').execute({
      conceptIds: ['assignment'], kind: 'choice', intent: '检查赋值',
      question: question.replaceAll('\n', '\\n'),
      options: options.map(option => option.replaceAll('\n', '\\n')),
    }, exec)
    expect(result).toMatchObject({ question, options })
    const [probe] = store.listProbes(goal.id)
    expect(probe).toMatchObject({ question, options })

    const answer = '```python\\n5\\n```'
    await store.recordAnswer(goal.id, probe!.id, { text: answer, via: 'chat', at: new Date().toISOString() })
    await toolByName(tools, 'tutor_judge').execute({
      probeId: probe!.id, verdict: 'misconception',
      reason: '只考虑了第一行\\n```python\\na = 5\\n```',
      misconception: '以为赋值后不能改变\\n```python\\na = a + 3\\n```',
    }, exec)
    expect(store.listProbes(goal.id)[0]).toMatchObject({
      answer: { text: answer },
      judgment: {
        reason: '只考虑了第一行\n```python\na = 5\n```',
        misconception: '以为赋值后不能改变\n```python\na = a + 3\n```',
      },
    })
  })

  it('limits questions to 600 characters in both tutor_ask and stored probes', async () => {
    const { store, tools, execFor } = await setupTools()
    const sessionId = 'sess-length'
    const { goal } = await store.createGoalForSession({ sessionId, text: 'Python', locale: 'en' })
    await store.applyMapOps(goal.id, 0, [{ op: 'add', id: 'assignment', label: 'Assignment' }])
    const exec = await execFor(sessionId)
    const ask = toolByName(tools, 'tutor_ask')
    const input = { conceptIds: ['assignment'], kind: 'predict', intent: 'Check assignment' }
    const question = 'x'.repeat(600)
    await expect(ask.execute({ ...input, question: question + '?' }, exec)).rejects.toThrow(/invalid arguments: question/)
    await expect(ask.execute({ ...input, question }, exec)).resolves.toMatchObject({ question })
    const [probe] = store.listProbes(goal.id)
    expect(probe?.question).toBe(question)
    expect(ProbeSchema.safeParse({ ...probe, question: question + '?' }).success).toBe(false)
  })

  it('rejects three directly tested concepts with a readable tutor_ask error', async () => {
    const { store, tools, execFor } = await setupTools()
    const sessionId = 'sess-three-concepts'
    const { goal } = await store.createGoalForSession({ sessionId, text: 'HTTP caching', locale: 'en' })
    await store.applyMapOps(goal.id, 0, [
      { op: 'add', id: 'cache-control', label: 'Cache-Control' },
      { op: 'add', id: 'etag', label: 'ETag' },
      { op: 'add', id: 'freshness', label: 'Freshness' },
    ])
    const ask = toolByName(tools, 'tutor_ask')
    const probe = { kind: 'compare', question: 'How do freshness and revalidation interact?', intent: 'Assess both' }
    const exec = await execFor(sessionId)

    await expect(ask.execute({ ...probe, conceptIds: ['cache-control', 'etag', 'freshness'] }, exec))
      .rejects.toThrow(/conceptIds: List at most 2 concepts directly tested by this question\./)
    expect(store.listProbes(goal.id)).toHaveLength(0)
    await expect(ask.execute({ ...probe, conceptIds: ['etag', 'freshness'] }, exec)).resolves.toMatchObject({ ok: true })
  })

  it('enforces intake, map revision/cycles, single pending probe, answer-before-judge, and self-rate downgrade', async () => {
    const { store, tools, execFor } = await setupTools()
    const stateTool = toolByName(tools, 'tutor_state')
    const intakeTool = toolByName(tools, 'tutor_intake')
    const mapTool = toolByName(tools, 'tutor_map')
    const askTool = toolByName(tools, 'tutor_ask')
    const judgeTool = toolByName(tools, 'tutor_judge')

    const exec = await execFor('sess-learn')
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
    const { store, tools, execFor } = await setupTools()
    const sessionId = 'sess-choice-downgrade'
    const { goal } = await store.createGoalForSession({ sessionId, text: 'HTTP caching', locale: 'en' })
    await store.applyMapOps(goal.id, 0, [{ op: 'add', id: 'etag', label: 'ETag' }])
    const exec = await execFor(sessionId)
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

  it('keeps misconception evidence and reports only gap prerequisites in tutor_state', async () => {
    const { store, tools, execFor } = await setupTools()
    const stateTool = toolByName(tools, 'tutor_state')
    const mapTool = toolByName(tools, 'tutor_map')
    const askTool = toolByName(tools, 'tutor_ask')
    const judgeTool = toolByName(tools, 'tutor_judge')

    const exec = await execFor('sess-mis')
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
    const { store, tools, execFor } = await setupTools()
    const mapTool = toolByName(tools, 'tutor_map')
    const intakeTool = toolByName(tools, 'tutor_intake')

    const execA = await execFor('sess-a')
    const execB = await execFor('sess-b')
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
