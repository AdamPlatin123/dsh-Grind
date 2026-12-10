import { describe, expect, it } from 'vitest'

import type { ConversationMatch, ConversationNodeContext, ConversationViewNode } from '../src/client/host-types.js'
import { QUESTION_ROW_KIND, tutorQuestionDefinition } from '../src/client/views/question-row.js'
import type { QuestionRowState } from '../src/client/views/question-row.js'

function makeContext(
  id: string,
  start: ConversationMatch | undefined,
  state: QuestionRowState | undefined,
  currentNode: ConversationViewNode | null = null,
): ConversationNodeContext<QuestionRowState> {
  const current = new Map<string, ConversationViewNode | null>()
  if (currentNode !== null) current.set('chat', currentNode)
  return {
    key: `${QUESTION_ROW_KIND}:${id}`,
    kind: QUESTION_ROW_KIND,
    id,
    matches: start ? [start] : [],
    start,
    state,
    current,
  }
}

describe('tutorQuestionDefinition (Plan D turn-level row)', () => {
  it('matches tutor_ask tool/call as start, ignores other tools, and matches tool/result by message.source.callId', () => {
    expect(
      tutorQuestionDefinition.match({
        type: 'tool/call',
        seq: 4,
        data: { name: 'tutor_ask', callId: 'call_1', arguments: '{}' },
      }),
    ).toEqual({ id: 'call_1', role: 'start' })

    expect(
      tutorQuestionDefinition.match({
        type: 'tool/call',
        seq: 3,
        data: { name: 'tutor_map', callId: 'call_0', arguments: '{}' },
      }),
    ).toBeNull()

    expect(
      tutorQuestionDefinition.match({
        type: 'tool/result',
        seq: 5,
        data: { message: { source: { kind: 'tool', callId: 'call_1' }, content: [] } },
      }),
    ).toEqual({ id: 'call_1', role: 'update' })
  })

  it('produces a visible groupTree="turn" chat node across start and result, and hides failed calls', () => {
    const startMatch: ConversationMatch = {
      role: 'start',
      location: { kind: 'step', turn: 1, step: 2 },
      event: {
        type: 'tool/call',
        seq: 10,
        data: {
          name: 'tutor_ask',
          callId: 'call_q2',
          arguments: JSON.stringify({
            conceptIds: ['etag'],
            kind: 'choice',
            question: 'Which header sends ETag?',
            options: ['If-None-Match', 'Cache-Control'],
          }),
        },
      },
    }

    const startCtx = makeContext('call_q2', startMatch, undefined)
    const state1 = tutorQuestionDefinition.start(startCtx, startMatch, null)
    const node1 = tutorQuestionDefinition.buildViewNode!(makeContext('call_q2', startMatch, state1))

    expect(node1).toMatchObject({
      kind: QUESTION_ROW_KIND,
      target: 'chat',
      groupTree: 'turn',
      visibility: 'visible',
      anchorSeq: 10,
      location: { kind: 'step', turn: 1, step: 2 },
    })

    const resultMatch: ConversationMatch = {
      role: 'update',
      location: { kind: 'step', turn: 1, step: 2 },
      event: {
        type: 'tool/result',
        seq: 11,
        data: {
          message: {
            source: { kind: 'tool', callId: 'call_q2' },
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  ok: true,
                  probeId: 'p-2',
                  seq: 2,
                  kind: 'choice',
                  conceptIds: ['etag'],
                  question: 'Which header sends ETag?',
                  options: ['If-None-Match', 'Cache-Control'],
                }),
              },
            ],
          },
        },
      },
    }

    const state2 = tutorQuestionDefinition.update(
      { ...makeContext('call_q2', startMatch, state1), state: state1 },
      resultMatch,
    )
    const node2 = tutorQuestionDefinition.buildViewNode!(makeContext('call_q2', startMatch, state2, node1))
    expect(node2).toMatchObject({
      kind: QUESTION_ROW_KIND,
      target: 'chat',
      groupTree: 'turn',
      visibility: 'visible',
      anchorSeq: 11,
      data: { probeId: 'p-2', seq: 2, phase: 'result' },
    })

    // Failed tool/result hides previously shown node
    const errorMatch: ConversationMatch = {
      role: 'update',
      location: { kind: 'step', turn: 1, step: 2 },
      event: {
        type: 'tool/result',
        seq: 12,
        data: { isError: true, message: { source: { callId: 'call_q2' }, content: [{ type: 'text', text: '{"ok":false}' }] } },
      },
    }
    const failedState = tutorQuestionDefinition.update(
      { ...makeContext('call_q2', startMatch, state1), state: state1 },
      errorMatch,
    )
    const hiddenNode = tutorQuestionDefinition.buildViewNode!(makeContext('call_q2', startMatch, failedState, node1))
    expect(hiddenNode?.visibility).toBe('hidden')

    // Unmatched tool/result with no start state yields null
    expect(tutorQuestionDefinition.buildViewNode!(makeContext('other_tool', undefined, undefined))).toBeNull()
  })
})
