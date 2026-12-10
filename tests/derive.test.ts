import { describe, expect, it } from 'vitest'

import {
  deriveConceptStatus,
  deriveGoalView,
  evidenceFromProbes,
  formatContextSummary,
  hasCycle,
} from '../src/model/derive.js'
import type { ConceptMap, Goal, Probe } from '../src/model/schema.js'

const NOW = '2026-12-10T10:00:00.000Z'

function makeGoal(overrides: Partial<Goal> = {}): Goal {
  return {
    v: 1,
    id: 'g-1',
    text: 'Learn HTTP caching',
    locale: 'zh',
    createdAt: NOW,
    intake: {},
    diagnosisEndedByLearner: false,
    ...overrides,
  }
}

function makeMap(concepts: ConceptMap['concepts'], edges: ConceptMap['edges'] = []): ConceptMap {
  return { v: 1, goalId: 'g-1', rev: 1, concepts, edges, updatedAt: NOW }
}

function makeProbe(overrides: Partial<Probe> = {}): Probe {
  return {
    v: 1,
    id: 'p-1',
    goalId: 'g-1',
    seq: 1,
    sessionId: 'sess-1',
    conceptIds: ['cache-control'],
    kind: 'explain',
    question: 'What does max-age do?',
    intent: 'Check freshness understanding',
    askedAt: NOW,
    ...overrides,
  }
}

describe('deriveConceptStatus & evidenceFromProbes', () => {
  it('returns unprobed when no judged answers exist, and never uses percentages', () => {
    const unanswered = makeProbe()
    const answeredOnly = makeProbe({ answer: { text: '60 seconds', via: 'chat', at: NOW } })
    expect(evidenceFromProbes([unanswered, answeredOnly])).toEqual([])
    expect(deriveConceptStatus([])).toBe('unprobed')
  })

  it('maps self-rate solid to claimed, never shown, until real evidence arrives', () => {
    const selfRate = makeProbe({
      id: 'p-self',
      seq: 1,
      kind: 'self-rate',
      answer: { text: 'I know it well', via: 'chat', at: NOW },
      judgment: { verdict: 'solid', reason: 'Learner claims fluency', at: NOW },
    })
    const ev1 = evidenceFromProbes([selfRate])
    expect(ev1[0]?.verdict).toBe('claimed')
    expect(deriveConceptStatus(ev1)).toBe('claimed')

    const real = makeProbe({
      id: 'p-real',
      seq: 2,
      kind: 'explain',
      answer: { text: 'Browser reuses response for 60s', via: 'chat', at: NOW },
      judgment: { verdict: 'solid', reason: 'Accurate explanation', at: NOW },
    })
    expect(deriveConceptStatus(evidenceFromProbes([selfRate, real]))).toBe('shown')
  })

  it('derives partial, gap, and misconception from latest real verdict', () => {
    const p1 = makeProbe({
      id: 'p-1',
      seq: 1,
      answer: { text: 'a', via: 'chat', at: NOW },
      judgment: { verdict: 'gap', reason: 'missed', at: NOW },
    })
    const p2 = makeProbe({
      id: 'p-2',
      seq: 2,
      answer: { text: 'b', via: 'chat', at: NOW },
      judgment: { verdict: 'misconception', reason: 'confused with cookies', at: NOW },
    })
    const p3 = makeProbe({
      id: 'p-3',
      seq: 3,
      answer: { text: 'c', via: 'chat', at: NOW },
      judgment: { verdict: 'partial', reason: 'half right', at: NOW },
    })
    expect(deriveConceptStatus(evidenceFromProbes([p1]))).toBe('gap')
    expect(deriveConceptStatus(evidenceFromProbes([p1, p2]))).toBe('misconception')
    expect(deriveConceptStatus(evidenceFromProbes([p1, p2, p3]))).toBe('partial')
  })

  it('carries judgment.misconception into Evidence.misconception when present', () => {
    const withMis = makeProbe({
      id: 'p-mis',
      seq: 1,
      answer: { text: 'max-age is milliseconds', via: 'chat', at: NOW },
      judgment: {
        verdict: 'misconception',
        reason: 'Confused seconds with milliseconds',
        misconception: 'Believes Cache-Control max-age uses milliseconds instead of seconds',
        at: NOW,
      },
    })
    const withoutMis = makeProbe({
      id: 'p-ok',
      seq: 2,
      answer: { text: '60 seconds', via: 'chat', at: NOW },
      judgment: { verdict: 'solid', reason: 'Accurate', at: NOW },
    })

    const evidence = evidenceFromProbes([withMis, withoutMis])
    expect(evidence[0]?.misconception).toBe(
      'Believes Cache-Control max-age uses milliseconds instead of seconds',
    )
    expect(evidence[1]?.misconception).toBeUndefined()
  })
})

describe('blockedBy prerequisite inference and tutorSilent summary', () => {
  it('propagates blockedBy transitively in topological order without changing status, and completes diagnosis', () => {
    const map = makeMap(
      [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
        { id: 'c', label: 'C' },
      ],
      [
        { from: 'a', to: 'b' },
        { from: 'b', to: 'c' },
      ],
    )
    const gapA = makeProbe({
      id: 'p-a',
      seq: 1,
      conceptIds: ['a'],
      answer: { text: 'no idea', via: 'chat', at: NOW },
      judgment: { verdict: 'gap', reason: 'Could not explain A', at: NOW },
    })

    const view = deriveGoalView({ goal: makeGoal(), map, probes: [gapA] })
    const a = view.concepts.find((c) => c.id === 'a')
    const b = view.concepts.find((c) => c.id === 'b')
    const c = view.concepts.find((c) => c.id === 'c')

    expect(a?.status).toBe('gap')
    expect(a?.blockedBy).toBeUndefined()
    expect(b?.status).toBe('unprobed')
    expect(b?.blockedBy).toEqual(['a'])
    expect(c?.status).toBe('unprobed')
    expect(c?.blockedBy).toEqual(['a'])

    // All active concepts are covered (a has real evidence, b & c are blocked)
    expect(view.diagnosisComplete).toBe(true)
    expect(view.diagnosisCompleteReason).toBe('all-covered')
    expect(view.phase).toBe('ready-for-blueprint')
    expect(view.nextFocus).toBeNull()

    const summary = formatContextSummary(view)
    expect(summary).toContain('b=unprobed(0,blocked:a)')
    expect(summary).toContain('c=unprobed(0,blocked:a)')
    expect(summary).not.toMatch(/\d+%/)
  })

  it('does not block concepts with non-self-report evidence, but still blocks self-rated claimed concepts', () => {
    const map = makeMap(
      [
        { id: 'js-closures', label: 'JS Closures' },
        { id: 'react-hooks', label: 'React Hooks' },
        { id: 'custom-hooks', label: 'Custom Hooks' },
      ],
      [
        { from: 'js-closures', to: 'react-hooks' },
        { from: 'react-hooks', to: 'custom-hooks' },
      ],
    )
    const gapClosures = makeProbe({
      id: 'p-1',
      seq: 1,
      conceptIds: ['js-closures'],
      answer: { text: 'dunno', via: 'chat', at: NOW },
      judgment: { verdict: 'gap', reason: 'No knowledge of closures', at: NOW },
    })
    const claimedHooks = makeProbe({
      id: 'p-2',
      seq: 2,
      conceptIds: ['react-hooks'],
      kind: 'self-rate',
      answer: { text: 'I use hooks daily', via: 'chat', at: NOW },
      judgment: { verdict: 'solid', reason: 'Self-reported', at: NOW },
    })
    const realCustom = makeProbe({
      id: 'p-3',
      seq: 3,
      conceptIds: ['custom-hooks'],
      kind: 'explain',
      answer: { text: 'Extracts stateful logic with use* prefix', via: 'chat', at: NOW },
      judgment: { verdict: 'solid', reason: 'Clear explanation', at: NOW },
    })

    const view = deriveGoalView({
      goal: makeGoal(),
      map,
      probes: [gapClosures, claimedHooks, realCustom],
    })
    const hooks = view.concepts.find((c) => c.id === 'react-hooks')
    const custom = view.concepts.find((c) => c.id === 'custom-hooks')

    expect(hooks?.status).toBe('claimed')
    expect(hooks?.blockedBy).toEqual(['js-closures'])
    expect(custom?.status).toBe('shown')
    expect(custom?.blockedBy).toBeUndefined()

    const summary = formatContextSummary(view)
    expect(summary).toContain('react-hooks=claimed(1,blocked:js-closures)')
  })

  it('lists multiple gap prerequisites in topological order and makes rule 2 skip blocked prerequisites', () => {
    const map = makeMap(
      [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
        { id: 'd', label: 'D' },
        { id: 'c', label: 'C' },
        { id: 'e', label: 'E' },
      ],
      [
        { from: 'a', to: 'b' },
        { from: 'b', to: 'c' },
        { from: 'd', to: 'c' },
        { from: 'c', to: 'e' },
      ],
    )
    const gapA = makeProbe({
      id: 'p-a',
      seq: 1,
      conceptIds: ['a'],
      answer: { text: 'no', via: 'chat', at: NOW },
      judgment: { verdict: 'gap', reason: 'Gap on A', at: NOW },
    })
    const gapC = makeProbe({
      id: 'p-c',
      seq: 2,
      conceptIds: ['c'],
      answer: { text: 'no', via: 'chat', at: NOW },
      judgment: { verdict: 'gap', reason: 'Gap on C', at: NOW },
    })

    const view = deriveGoalView({ goal: makeGoal(), map, probes: [gapA, gapC] })
    expect(view.phase).toBe('diagnosing')
    // b is blocked by a, so rule 2 skips b and selects unblocked prerequisite d of gap c
    expect(view.concepts.find((x) => x.id === 'b')?.blockedBy).toEqual(['a'])
    expect(view.concepts.find((x) => x.id === 'e')?.blockedBy).toEqual(['a', 'c'])
    expect(view.nextFocus).toEqual({
      conceptId: 'd',
      label: 'D',
      reason: 'gap-prerequisite',
    })
  })

  it('adds protocol resume reminder to summary when tutorSilent is true', () => {
    const map = makeMap([{ id: 'http-headers', label: 'HTTP Headers' }])
    const view = deriveGoalView({ goal: makeGoal(), map, probes: [] })
    const silentSummary = formatContextSummary({ ...view, tutorSilent: true }, { silentMessageCount: 4 })
    expect(silentSummary).toContain(
      'Learner has sent 4 messages without any tutor_* tool call; resume the protocol: call tutor_state, then judge or ask.',
    )

    const normalSummary = formatContextSummary(view)
    expect(normalSummary).not.toContain('without any tutor_* tool call')
  })
})

describe('deriveGoalView phases, pending/unjudged probes, and nextFocus', () => {
  it('transitions from intake -> diagnosing -> ready-for-blueprint -> confirmed', () => {
    const intakeView = deriveGoalView({ goal: makeGoal(), map: undefined, probes: [] })
    expect(intakeView.phase).toBe('intake')
    expect(intakeView.nextFocus).toBeNull()

    const map = makeMap(
      [
        { id: 'http-headers', label: 'HTTP Headers' },
        { id: 'cache-control', label: 'Cache-Control' },
      ],
      [{ from: 'http-headers', to: 'cache-control' }],
    )
    const diagView = deriveGoalView({ goal: makeGoal(), map, probes: [] })
    expect(diagView.phase).toBe('diagnosing')
    expect(diagView.nextFocus?.conceptId).toBe('http-headers')

    const coveredProbes = [
      makeProbe({
        id: 'p-1',
        seq: 1,
        conceptIds: ['http-headers'],
        answer: { text: 'headers carry metadata', via: 'chat', at: NOW },
        judgment: { verdict: 'solid', reason: 'clear', at: NOW },
      }),
      makeProbe({
        id: 'p-2',
        seq: 2,
        conceptIds: ['cache-control'],
        answer: { text: 'controls freshness', via: 'card', option: 0, at: NOW },
        judgment: { verdict: 'solid', reason: 'correct', at: NOW },
      }),
    ]
    const readyView = deriveGoalView({ goal: makeGoal(), map, probes: coveredProbes })
    expect(readyView.phase).toBe('ready-for-blueprint')
    expect(readyView.diagnosisComplete).toBe(true)
    expect(readyView.diagnosisCompleteReason).toBe('all-covered')

    const endedByLearner = deriveGoalView({
      goal: makeGoal({ diagnosisEndedByLearner: true }),
      map,
      probes: [],
    })
    expect(endedByLearner.phase).toBe('ready-for-blueprint')
    expect(endedByLearner.diagnosisCompleteReason).toBe('learner-ended')

    const confirmed = deriveGoalView({
      goal: makeGoal({ confirmedBlueprintRev: 1 }),
      map,
      probes: coveredProbes,
    })
    expect(confirmed.phase).toBe('confirmed')
  })

  it('tracks pendingProbe (unanswered) vs unjudgedProbe (answered) and prioritizes misconception/gap prereqs', () => {
    const map = makeMap(
      [
        { id: 'base', label: 'Base' },
        { id: 'mid', label: 'Mid' },
      ],
      [{ from: 'base', to: 'mid' }],
    )
    const pending = makeProbe({ id: 'p-open', seq: 1, conceptIds: ['mid'] })
    const viewPending = deriveGoalView({ goal: makeGoal(), map, probes: [pending] })
    expect(viewPending.pendingProbe?.id).toBe('p-open')
    expect(viewPending.unjudgedProbe).toBeNull()

    const answered = makeProbe({
      id: 'p-open',
      seq: 1,
      conceptIds: ['mid'],
      answer: { text: 'not sure', via: 'chat', at: NOW },
    })
    const viewUnjudged = deriveGoalView({ goal: makeGoal(), map, probes: [answered] })
    expect(viewUnjudged.pendingProbe).toBeNull()
    expect(viewUnjudged.unjudgedProbe?.id).toBe('p-open')

    const judgedGap = makeProbe({
      ...answered,
      judgment: { verdict: 'gap', reason: 'no idea', at: NOW },
    })
    const viewGap = deriveGoalView({ goal: makeGoal(), map, probes: [judgedGap] })
    expect(viewGap.nextFocus).toEqual({
      conceptId: 'base',
      label: 'Base',
      reason: 'gap-prerequisite',
    })

    const summary = formatContextSummary(viewGap)
    expect(summary).toContain('[Diagnostic Tutor State]')
    expect(summary).toContain('mid=gap(1)')
    expect(summary).toContain('Recommended nextFocus: base')
    expect(summary).not.toMatch(/\d+%/)
  })
})

describe('hasCycle', () => {
  it('detects direct cycles, 3-node cycles, and accepts valid DAGs', () => {
    const concepts = [
      { id: 'a', label: 'A' },
      { id: 'b', label: 'B' },
      { id: 'c', label: 'C' },
    ]
    expect(hasCycle(concepts, [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }])).toBe(false)
    expect(hasCycle(concepts, [{ from: 'a', to: 'a' }])).toBe(true)
    expect(hasCycle(concepts, [{ from: 'a', to: 'b' }, { from: 'b', to: 'c' }, { from: 'c', to: 'a' }])).toBe(true)
  })
})
