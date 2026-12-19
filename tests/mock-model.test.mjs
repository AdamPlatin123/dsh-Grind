import { describe, expect, it } from 'vitest'

import { DtutorStore } from '../src/host/store.ts'
import { createTutorRegistry } from '../src/host/tutor/tools.ts'
import { writeBlueprint } from '../src/host/http-blueprint.ts'
import { formatContextSummary } from '../src/model/summary.ts'
import { decideAction } from '../tools/e2e/mock-model.mjs'
import { Journal } from '../tools/e2e/lib/m1-journal.mjs'
import { diagnosisDone, transcript } from '../tools/e2e/lib/m1-report.mjs'
import { checkRepair } from '../tools/e2e/lib/m2-results.mjs'

const user = text => ({ role: 'user', content: [{ type: 'text', text }] })
const reminder = text => user(`<system-reminder>\n${text}\n</system-reminder>`)

// 只替换持久化和宿主消息传输，下一步动作吃到的校验错误、骨架和版号都来自真实导师工具。
async function session(fallback = false, locale = 'zh') {
  const agent = { id: 'mock-session' }
  const tables = {}
  const store = new DtutorStore({
    table(name) {
      const rows = tables[name] ??= new Map()
      return { get: id => rows.get(id), put: (id, row) => rows.set(id, row), entries: () => rows.entries() }
    },
  })
  const { goal } = await store.createGoalForSession({ sessionId: agent.id, text: 'HTTP', locale })
  const tools = createTutorRegistry({ on() {}, get: () => ({ list: () => [agent] }) }, store)
  const history = []
  const journal = new Journal('', agent.id)
  const view = () => store.goalView(goal.id)
  let turn = 0
  async function run(text, names) {
    history.push(user(text))
    turn++
    const next = () => decideAction([...history, reminder(formatContextSummary(view()))], true, false, fallback)
    const args = []
    for (const name of names) {
      const action = next()
      expect(action).toMatchObject({ kind: 'tool', name })
      args.push(action.args)
      const callId = `call_${history.length}`
      const raw = JSON.stringify(action.args)
      history.push({ role: 'assistant', tool_calls: [{ id: callId, function: { name, arguments: raw } }] })
      journal.consume({ type: 'tool/call', data: { name, callId, arguments: raw, turn } })
      let result
      try {
        result = JSON.stringify(await tools.get(name, agent).execute(action.args, { agent }))
      } catch (error) {
        result = `Error: ${error.message}`
      }
      history.push({ role: 'tool', tool_call_id: callId, content: result })
      const message = { source: { callId }, content: [{ type: 'text', text: result }] }
      journal.consume({ type: 'tool/result', data: { turn, message } })
    }
    const reply = next()
    expect(reply.kind).toBe('text')
    expect(reply.text).not.toContain('Mock stopped')
    history.push({ role: 'assistant', content: reply.text })
    return { args, turn, reply: reply.text }
  }
  const start = await run('开始诊断', ['tutor_intake', 'tutor_map', 'tutor_ask'])
  expect(start.reply).toContain('Please answer the question card above')
  return { store, goal, run, view, journal }
}

describe('mock tutor and blueprint evidence', () => {
  it('repairs the first draft in the fifth judgment turn and records the saved result', async () => {
    const { store, goal, run, view, journal } = await session()
    for (let i = 1; i <= 5; i++) {
      const probe = view().pendingProbe
      const text = probe.options?.[0] ?? '不会'
      await store.recordAnswer(goal.id, probe.id, { via: probe.options ? 'card' : 'chat', text, at: new Date().toISOString() })
      const { turn, reply } = await run(text, ['tutor_judge', ...(i === 5 ? ['tutor_blueprint', 'tutor_blueprint'] : ['tutor_ask'])])
      if (i === 1) expect(reply).toContain('Please pick an option on the question card above')
      if (i === 5) expect(checkRepair(journal.blueprints, view().edges, false, turn).status).toBe('passed')
    }
    const { blueprint, concepts, phase } = view()
    expect(phase).toBe('blueprint-draft')
    expect(blueprint.latest).toMatchObject({ rev: 1, author: 'tutor' })
    expect(blueprint.latest.modules).toHaveLength(2)
    expect(blueprint.latest.modules.flatMap(m => m.lessons)).toMatchObject(
      concepts.map(c => ({ id: 'l-' + c.id, conceptIds: [c.id], goal: expect.stringMatching(/^(?=.*`[^`]+`).{120,200}$/) })))
  })

  it('recognizes three invalid calls even though the third returns a successful skeleton', async () => {
    const { store, goal, run, view, journal } = await session(true)
    await store.endDiagnosisByLearner(goal.id)
    const { turn } = await run('我结束了诊断，请总结并起草学习路线。', Array(3).fill('tutor_blueprint'))
    expect(view().blueprint.latest).toMatchObject({ rev: 1, author: 'fallback' })
    const attempts = journal.blueprints
    expect(checkRepair(attempts, view().edges, true, turn).status).toBe('passed')
    expect(checkRepair(attempts.slice(1), view().edges, true, turn).status).toBe('failed')
    attempts[2].concepts = view().concepts.map(c => [c.id])
    expect(checkRepair(attempts, view().edges, true, turn).status).toBe('failed')
  })

  it.each(['en', 'zh'])('handles early end with a pending question and reads the edited rev for %s replans', async locale => {
    const { store, goal, run, view, journal } = await session(false, locale)
    await store.endDiagnosisByLearner(goal.id)
    const end = locale === 'zh' ? '我结束了诊断，请总结并起草学习路线。' : 'I ended the diagnosis. Please summarize it and draft my learning route.'
    const { turn } = await run(end, ['tutor_blueprint', 'tutor_blueprint'])
    expect(checkRepair(journal.blueprints, view().edges, false, turn).status).toBe('passed')
    const lessonId = 'l-http-requests'
    await store.editBlueprintByLearner(goal.id, { basedOnRev: 1, ops: [
      { op: 'rename-lesson', lessonId, title: '练习' }, { op: 'set-minutes', lessonId, minutes: 40 },
      { op: 'move-lesson', lessonId, toModuleId: 'basics', index: 1 }, { op: 'delete-lesson', lessonId: 'l-shared-cache' },
    ] })
    const request = '恢复完整课序，把第一课改为 25 分钟'
    let message
    await writeBlueprint({ store, prompt: (_, text) => { message = text; return { prompted: true } } },
      '/blueprint/replan', { sessionId: journal.id, request })
    const { args } = await run(message, ['tutor_state', 'tutor_blueprint'])
    expect(args[1]).toMatchObject({ expectedRev: 2, basedOnRev: 2, changeNote: expect.stringContaining(request) })
    const { latest } = view().blueprint
    expect(latest).toMatchObject({ author: 'tutor', rev: 3 })
    expect(latest.modules[0].lessons[0]).toMatchObject({ id: lessonId, title: '练习', minutes: 25 })
    await store.confirmBlueprint(goal.id, 3)
    expect(diagnosisDone(view())).toBe(true)
    const log = transcript({}, { completed: true, diagnosisTurn: turn }, view(), [], [])
    expect(log).toContain('## 学习路线')
    expect(log).toContain('v1 · tutor · 6 课')
    expect(log).toContain('v2 · learner · 5 课')
    expect(log).toContain('v3 · tutor · 6 课 · ' + request)
  })

  it('stops on other rejections and after three blueprint errors despite status reminders', () => {
    const reject = (name, content) => ({ role: 'tool', name, content })
    const failure = reject('tutor_blueprint', 'Error: modules[0].lessons[0].minutes: Too small')
    for (const results of [
      [reject('tutor_judge', 'Error: unanswered')],
      [reject('tutor_blueprint', 'Error: phase-error: diagnosing')],
      [reject('tutor_blueprint', 'Error: revision-conflict: stale revision')],
      [failure, failure, failure],
    ]) {
      expect(decideAction([...results, reminder('state')], true)).toMatchObject({ kind: 'text', text: expect.stringContaining('Mock stopped') })
    }
    expect(decideAction([user('我结束了诊断')], false).text).toContain('Ordinary session mock reply')
  })

  it('passes a real first draft that is valid at once, counts rejections before v1, and warns on fallback', () => {
    const saved = { saved: { rev: 1, author: 'tutor' } }
    const rejected = { issue: 'validation' }
    const check = attempts => checkRepair(attempts, [], false, 1, 'real')
    expect(check([saved])).toMatchObject({ status: 'passed', rejectedBeforeFirst: 0, firstAuthor: 'tutor' })
    expect(check([rejected, saved])).toMatchObject({ status: 'passed', rejectedBeforeFirst: 1 })
    expect(check([{ issue: 'Error: revision-conflict' }, saved])).toMatchObject({ status: 'passed', rejectedBeforeFirst: 0 })
    expect(check([rejected, rejected, { saved: { rev: 1, author: 'fallback' } }]))
      .toMatchObject({ status: 'warning', rejectedBeforeFirst: 2, firstAuthor: 'fallback' })
    expect(check([rejected]).status).toBe('failed')
    expect(check([]).status).toBe('failed')
  })
})
