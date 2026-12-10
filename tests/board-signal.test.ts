import { describe, expect, it } from 'vitest'
import { boardSignal } from '../src/host/board-signal.js'

describe('dtutor session projection', () => {
  it('publishes the seq of learner messages, tutor results and turn ends; ignores unrelated events by reference', () => {
    let state = boardSignal.init()
    const apply = (seq: number, type: string, data: object) => boardSignal.apply(state, { seq, type, data } as never)
    expect(boardSignal.wire.summary).toBe(false)
    expect(apply(1, 'step/start', {})).toBe(state)
    expect(apply(2, 'user/message', { source: { kind: 'diagnostic-tutor' } })).toBe(state)
    expect(apply(3, 'tool/call', { name: 'other', callId: 'x' })).toBe(state)
    state = apply(4, 'tool/call', { name: 'tutor_ask', callId: 'a' })
    state = apply(5, 'tool/call', { name: 'tutor_state', callId: 'b' })
    expect(boardSignal.wire.view(state)).toBe(0)
    expect(apply(6, 'tool/result', { message: { source: { callId: 'x' } } })).toBe(state)
    state = apply(7, 'tool/result', { message: { source: { callId: 'b' } } })
    expect(state).toEqual({ rev: 7, tutorCalls: ['a'] })
    state = apply(8, 'user/message', { source: { kind: 'user' } })
    expect(boardSignal.wire.view(state)).toBe(8)
    state = apply(9, 'tool/result', { message: { source: { callId: 'a' } } })
    expect(boardSignal.wire.view(state)).toBe(9)
    expect(apply(10, 'turn/end', {})).toEqual({ rev: 10, tutorCalls: [] })
  })
})
