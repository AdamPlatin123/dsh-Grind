/**
 * 方案 D 大纲对话行（`dtutor-blueprint`）：
 *   1. `tutorBlueprintDefinition` 事件匹配、草稿/保存/兜底/失败隐藏与 PTC 路径；
 *   2. `TutorBlueprintRowView` 在中英文下的渲染、打开白板按钮与异常数据兜底；
 *   3. `TutorBlueprintToolView` 在对话行激活（摘要模式）与退回（完整卡片）两种路径的切换；
 *   4. `mountBlueprintRow` 与 `apply(ctx)` 的可选挂接、卸载清理及「在白板查看」联动。
 */
import type { Context } from '@deepseek-ai/cordis'
import type { ReactElement } from 'react'
import { isValidElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'

import * as goalStore from '../src/client/goal-store.js'
import type {
  ConversationMatch,
  ConversationNodeContext,
  ConversationNodeDefinition,
  ConversationViewNode,
} from '../src/client/host-types.js'
import { apply } from '../src/client/index.js'
import { PANEL_ID } from '../src/client/layout/index.js'
import {
  countLabel, durationLabel, fill, getLocale, getText, outlineCountsLabel, setLocale,
} from '../src/client/text.js'
import {
  BLUEPRINT_ROW_KIND,
  mountBlueprintRow,
  setBlueprintRowActive,
  tutorBlueprintDefinition,
  TutorBlueprintRowView,
  type BlueprintRowState,
} from '../src/client/views/blueprint-row.js'
import { QUESTION_ROW_KIND, setQuestionRowActive } from '../src/client/views/question-row.js'
import { TutorBlueprintToolView } from '../src/client/views/toolviews.js'
import { goalView, V1 } from './outline-fixtures.js'

const SAMPLE_MODULES = [
  {
    id: 'm-1',
    title: '列表基础',
    lessons: [
      { id: 'l-1', title: '下标', minutes: 40, conceptIds: ['list-index'], goal: '' },
      { id: 'l-2', title: '方法', minutes: 45, conceptIds: ['list-methods'], goal: '' },
    ],
  },
  {
    id: 'm-2',
    title: '循环',
    lessons: [{ id: 'l-3', title: 'for 循环', minutes: 60, conceptIds: ['for-loop'], goal: '' }],
  },
]

function esc(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}

function makeContext(
  id: string,
  start: ConversationMatch | undefined,
  state: BlueprintRowState | undefined,
  currentNode: ConversationViewNode | null = null,
): ConversationNodeContext<BlueprintRowState> {
  const current = new Map<string, ConversationViewNode | null>()
  if (currentNode !== null) current.set('chat', currentNode)
  return {
    key: `${BLUEPRINT_ROW_KIND}:${id}`,
    kind: BLUEPRINT_ROW_KIND,
    id,
    matches: start ? [start] : [],
    start,
    state,
    current,
  }
}

const initialLocale = getLocale()
afterEach(() => {
  setBlueprintRowActive(false)
  setQuestionRowActive(false)
  vi.restoreAllMocks()
})
afterAll(() => {
  setLocale(initialLocale)
})

describe('tutorBlueprintDefinition (Plan D turn-level row)', () => {
  it('matches tutor_blueprint tool/call and PTC events, ignores other tools, and matches tool/result by callId', () => {
    expect(
      tutorBlueprintDefinition.match({
        type: 'tool/call',
        seq: 10,
        data: { name: 'tutor_blueprint', callId: 'call_bp1', arguments: '{}' },
      }),
    ).toEqual({ id: 'call_bp1', role: 'start' })

    expect(
      tutorBlueprintDefinition.match({
        type: 'tool/ptc-dispatch-start',
        seq: 11,
        data: { name: 'tutor_blueprint', subCallId: 'sub_bp1' },
      }),
    ).toEqual({ id: 'sub_bp1', role: 'start' })

    expect(
      tutorBlueprintDefinition.match({
        type: 'tool/ptc-dispatch',
        seq: 12,
        data: { name: 'tutor_blueprint', subCallId: 'sub_bp1' },
      }),
    ).toEqual({ id: 'sub_bp1', role: 'update' })

    for (const other of ['tutor_ask', 'tutor_judge', 'tutor_map']) {
      expect(
        tutorBlueprintDefinition.match({
          type: 'tool/call',
          seq: 13,
          data: { name: other, callId: 'call_other', arguments: '{}' },
        }),
      ).toBeNull()
    }

    expect(
      tutorBlueprintDefinition.match({
        type: 'tool/result',
        seq: 14,
        data: { message: { source: { kind: 'tool', callId: 'call_bp1' }, content: [] } },
      }),
    ).toEqual({ id: 'call_bp1', role: 'update' })
  })

  it('produces a visible groupTree="turn" node for drafting, saved tutor draft, and saved fallback draft', () => {
    const startMatch: ConversationMatch = {
      role: 'start',
      location: { kind: 'step', turn: 3, step: 1 },
      event: {
        type: 'tool/call',
        seq: 20,
        data: {
          name: 'tutor_blueprint',
          callId: 'call_bp1',
          arguments: JSON.stringify({ expectedRev: 0, changeNote: '首版大纲', modules: SAMPLE_MODULES }),
        },
      },
    }

    const startState = tutorBlueprintDefinition.start(makeContext('call_bp1', startMatch, undefined), startMatch, null)
    const startNode = tutorBlueprintDefinition.buildViewNode!(makeContext('call_bp1', startMatch, startState))

    expect(startNode).toMatchObject({
      kind: BLUEPRINT_ROW_KIND,
      target: 'chat',
      groupTree: 'turn',
      visibility: 'visible',
      anchorSeq: 20,
      location: { kind: 'step', turn: 3, step: 1 },
      data: {
        callId: 'call_bp1',
        phase: 'start',
        card: { state: 'drafting', moduleCount: 2, lessonCount: 3 },
      },
    })

    // Non-result update preserves existing state
    const ignored = tutorBlueprintDefinition.update(
      { ...makeContext('call_bp1', startMatch, startState), state: startState },
      startMatch,
    )
    expect(ignored).toBe(startState)

    const savedMatch: ConversationMatch = {
      role: 'update',
      location: { kind: 'step', turn: 3, step: 1 },
      event: {
        type: 'tool/result',
        seq: 21,
        data: {
          message: {
            source: { kind: 'tool', callId: 'call_bp1' },
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  ok: true,
                  rev: 1,
                  author: 'tutor',
                  moduleCount: 2,
                  lessonCount: 3,
                  totalMinutes: 145,
                  warnings: [],
                  warningCount: 0,
                  next: 'Explain the ordering.',
                }),
              },
            ],
          },
        },
      },
    }

    const savedState = tutorBlueprintDefinition.update(
      { ...makeContext('call_bp1', startMatch, startState), state: startState },
      savedMatch,
    )
    const savedNode = tutorBlueprintDefinition.buildViewNode!(
      makeContext('call_bp1', startMatch, savedState, startNode),
    )

    expect(savedNode).toMatchObject({
      kind: BLUEPRINT_ROW_KIND,
      target: 'chat',
      groupTree: 'turn',
      visibility: 'visible',
      anchorSeq: 21,
      data: {
        phase: 'result',
        card: {
          state: 'saved',
          rev: 1,
          fallback: false,
          moduleCount: 2,
          lessonCount: 3,
          totalMinutes: 145,
          warningCount: 0,
        },
      },
    })

    // Program-generated fallback draft stays visible in the turn row
    const fallbackMatch: ConversationMatch = {
      role: 'update',
      location: { kind: 'step', turn: 3, step: 3 },
      event: {
        type: 'tool/result',
        seq: 25,
        data: {
          message: {
            source: { kind: 'tool', callId: 'call_bp1' },
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  ok: true,
                  rev: 1,
                  author: 'fallback',
                  moduleCount: 2,
                  lessonCount: 3,
                  totalMinutes: 90,
                  warnings: [{}, {}],
                  warningCount: 2,
                }),
              },
            ],
          },
        },
      },
    }
    const fallbackState = tutorBlueprintDefinition.update(
      { ...makeContext('call_bp1', startMatch, startState), state: startState },
      fallbackMatch,
    )
    const fallbackNode = tutorBlueprintDefinition.buildViewNode!(
      makeContext('call_bp1', startMatch, fallbackState, startNode),
    )
    expect(fallbackNode).toMatchObject({
      visibility: 'visible',
      groupTree: 'turn',
      anchorSeq: 25,
      data: { card: { state: 'saved', rev: 1, fallback: true, warningCount: 2 } },
    })
  })

  it('hides failed validation attempts so retries do not clutter the chat stream', () => {
    const startMatch: ConversationMatch = {
      role: 'start',
      location: { kind: 'step', turn: 3, step: 1 },
      event: {
        type: 'tool/call',
        seq: 30,
        data: { name: 'tutor_blueprint', callId: 'call_fail', arguments: '{"expectedRev":0,"modules":[]}' },
      },
    }
    const startState = tutorBlueprintDefinition.start(makeContext('call_fail', startMatch, undefined), startMatch, null)
    const startNode = tutorBlueprintDefinition.buildViewNode!(makeContext('call_fail', startMatch, startState))

    const failurePayloads: Array<Record<string, unknown>> = [
      {
        isError: true,
        message: {
          source: { callId: 'call_fail' },
          content: [{ type: 'text', text: 'invalid-input: Cover at least one concept.' }],
        },
      },
      {
        message: {
          source: { callId: 'call_fail' },
          content: [{ type: 'text', text: 'invalid-input: plain text error without isError flag' }],
        },
      },
      {
        message: {
          source: { callId: 'call_fail' },
          content: [{ type: 'text', text: JSON.stringify({ ok: false, error: 'invalid-input' }) }],
        },
      },
      {
        message: {
          source: { callId: 'call_fail' },
          content: [{ type: 'text', text: JSON.stringify({ ok: true, rev: 0 }) }],
        },
      },
      {
        isError: true,
        message: {
          source: { callId: 'call_fail' },
          content: [{ type: 'text', text: JSON.stringify({ ok: true, rev: 1, author: 'tutor' }) }],
        },
      },
    ]

    for (const data of failurePayloads) {
      const failMatch: ConversationMatch = {
        role: 'update',
        location: { kind: 'step', turn: 3, step: 1 },
        event: { type: 'tool/result', seq: 31, data },
      }
      const failedState = tutorBlueprintDefinition.update(
        { ...makeContext('call_fail', startMatch, startState), state: startState },
        failMatch,
      )
      expect(failedState.failed).toBe(true)
      const hiddenNode = tutorBlueprintDefinition.buildViewNode!(
        makeContext('call_fail', startMatch, failedState, startNode),
      )
      expect(hiddenNode?.visibility).toBe('hidden')
    }

    // Unmatched tool/result with no start state yields null
    expect(tutorBlueprintDefinition.buildViewNode!(makeContext('other_tool', undefined, undefined))).toBeNull()
  })

  it('extracts data.result and data.output from tool/ptc-dispatch updates', () => {
    const startMatch: ConversationMatch = {
      role: 'start',
      location: { kind: 'step', turn: 4, step: 1 },
      event: {
        type: 'tool/ptc-dispatch-start',
        seq: 40,
        data: { name: 'tutor_blueprint', subCallId: 'sub_bp1' },
      },
    }
    const startState = tutorBlueprintDefinition.start(makeContext('sub_bp1', startMatch, undefined), startMatch, null)
    const startNode = tutorBlueprintDefinition.buildViewNode!(makeContext('sub_bp1', startMatch, startState))

    const fromResult: ConversationMatch = {
      role: 'update',
      location: { kind: 'step', turn: 4, step: 1 },
      event: {
        type: 'tool/ptc-dispatch',
        seq: 41,
        data: {
          name: 'tutor_blueprint',
          subCallId: 'sub_bp1',
          result: {
            ok: true,
            rev: 1,
            author: 'tutor',
            moduleCount: 2,
            lessonCount: 3,
            totalMinutes: 120,
            warningCount: 0,
          },
        },
      },
    }
    const resultState = tutorBlueprintDefinition.update(
      { ...makeContext('sub_bp1', startMatch, startState), state: startState },
      fromResult,
    )
    expect(
      tutorBlueprintDefinition.buildViewNode!(makeContext('sub_bp1', startMatch, resultState, startNode)),
    ).toMatchObject({
      kind: BLUEPRINT_ROW_KIND,
      groupTree: 'turn',
      visibility: 'visible',
      anchorSeq: 41,
      data: {
        phase: 'result',
        card: {
          state: 'saved',
          rev: 1,
          fallback: false,
          moduleCount: 2,
          lessonCount: 3,
          totalMinutes: 120,
          warningCount: 0,
        },
      },
    })

    const fromOutput: ConversationMatch = {
      role: 'update',
      location: { kind: 'step', turn: 4, step: 2 },
      event: {
        type: 'tool/ptc-dispatch',
        seq: 42,
        data: {
          name: 'tutor_blueprint',
          subCallId: 'sub_bp1',
          output: JSON.stringify({
            ok: true,
            rev: 2,
            author: 'fallback',
            moduleCount: 1,
            lessonCount: 2,
            totalMinutes: 60,
            warningCount: 1,
          }),
        },
      },
    }
    const outputState = tutorBlueprintDefinition.update(
      { ...makeContext('sub_bp1', startMatch, startState), state: startState },
      fromOutput,
    )
    expect(
      tutorBlueprintDefinition.buildViewNode!(makeContext('sub_bp1', startMatch, outputState, startNode)),
    ).toMatchObject({
      visibility: 'visible',
      anchorSeq: 42,
      data: {
        phase: 'result',
        card: {
          state: 'saved',
          rev: 2,
          fallback: true,
          moduleCount: 1,
          lessonCount: 2,
          totalMinutes: 60,
          warningCount: 1,
        },
      },
    })
  })

  it('falls back to presentation.rawInput and rawInput when start arguments are truncated or invalid', () => {
    const truncatedMatch: ConversationMatch = {
      role: 'start',
      location: { kind: 'step', turn: 5, step: 1 },
      event: {
        type: 'tool/call',
        seq: 50,
        data: {
          name: 'tutor_blueprint',
          callId: 'call_trunc',
          arguments: '{"expectedRev":0,"modules":[',
          presentation: {
            rawInput: {
              rev: 1,
              author: 'tutor',
              moduleCount: 4,
              lessonCount: 13,
              totalMinutes: 500,
              warningCount: null,
            },
          },
        },
      },
    }
    const truncatedState = tutorBlueprintDefinition.start(
      makeContext('call_trunc', truncatedMatch, undefined),
      truncatedMatch,
      null,
    )
    expect(truncatedState).toMatchObject({
      callId: 'call_trunc',
      phase: 'start',
      anchorSeq: 50,
      card: { state: 'drafting', moduleCount: 4, lessonCount: 13 },
    })

    const invalidMatch: ConversationMatch = {
      role: 'start',
      location: { kind: 'step', turn: 5, step: 2 },
      event: {
        type: 'tool/call',
        seq: 51,
        data: {
          name: 'tutor_blueprint',
          callId: 'call_invalid',
          arguments: 'not-json',
          rawInput: { moduleCount: 3, lessonCount: 7 },
        },
      },
    }
    const invalidState = tutorBlueprintDefinition.start(
      makeContext('call_invalid', invalidMatch, undefined),
      invalidMatch,
      null,
    )
    expect(invalidState.card).toEqual({ state: 'drafting', moduleCount: 3, lessonCount: 7 })

    const emptyMatch: ConversationMatch = {
      role: 'start',
      location: { kind: 'step', turn: 5, step: 3 },
      event: {
        type: 'tool/call',
        seq: 52,
        data: {
          name: 'tutor_blueprint',
          callId: 'call_empty',
          arguments: '{"expectedRev":0',
        },
      },
    }
    const emptyState = tutorBlueprintDefinition.start(
      makeContext('call_empty', emptyMatch, undefined),
      emptyMatch,
      null,
    )
    expect(emptyState.card).toEqual({ state: 'drafting', moduleCount: undefined, lessonCount: undefined })
  })
})

for (const locale of ['zh', 'en'] as const) {
  describe(`TutorBlueprintRowView and TutorBlueprintToolView modes (${locale})`, () => {
    const copy = getText(locale)
    const runtimeProps = {
      sessionId: 'sess-1',
      usePanelInfo: vi.fn(),
      useDocumentPortal: vi.fn(),
      useDocumentViewport: vi.fn(),
    }

    it('renders the promoted turn-row card for saved tutor and fallback drafts with open-board action', () => {
      setLocale(locale)
      const tutorNode: ConversationViewNode = {
        key: `${BLUEPRINT_ROW_KIND}:c1`,
        id: 'c1',
        kind: BLUEPRINT_ROW_KIND,
        target: 'chat',
        groupTree: 'turn',
        visibility: 'visible',
        data: {
          callId: 'c1',
          phase: 'result',
          anchorSeq: 21,
          card: {
            state: 'saved',
            rev: 1,
            fallback: false,
            moduleCount: 4,
            lessonCount: 13,
            totalMinutes: 500,
            warningCount: 0,
          },
        },
      }
      const html = renderToStaticMarkup(
        <TutorBlueprintRowView {...runtimeProps} node={tutorNode} onOpenBoard={vi.fn()} />,
      )
      const title = [`${copy.bpCardDraft} v1`, outlineCountsLabel(copy, 4, 13), durationLabel(copy, 500, true)].join(' · ')
      expect(html).toContain('class="dt2-toolcard dt2-bp-card"')
      expect(html).toContain('data-dt2-blueprint-source="turn-row"')
      expect(html).not.toContain('data-dt2-toolview=')
      expect(html).toContain('data-dt2-blueprint-card="saved"')
      expect(html).toContain('data-dt2-rev="1"')
      expect(html).toContain(`data-dt2-blueprint-title="">${esc(title)}</p>`)
      expect(html).toContain(`<p class="dt2-muted">${esc(copy.bpCardNote)}</p>`)
      expect(html).toContain(`data-dt2-action="open-board">${esc(copy.viewOnBoard)}</button>`)

      const fallbackNode: ConversationViewNode = {
        ...tutorNode,
        data: {
          callId: 'c2',
          phase: 'result',
          anchorSeq: 22,
          card: {
            state: 'saved',
            rev: 1,
            fallback: true,
            moduleCount: 2,
            lessonCount: 3,
            totalMinutes: 90,
            warningCount: 2,
          },
        },
      }
      const fallbackHtml = renderToStaticMarkup(
        <TutorBlueprintRowView {...runtimeProps} node={fallbackNode} onOpenBoard={vi.fn()} />,
      )
      const fallbackTitle = [
        `${copy.author_fallback} v1`,
        outlineCountsLabel(copy, 2, 3),
        durationLabel(copy, 90, true),
        countLabel(copy.countNotes, 2),
      ].join(' · ')
      expect(fallbackHtml).toContain(`data-dt2-blueprint-title="">${esc(fallbackTitle)}</p>`)
      expect(fallbackHtml).toContain('data-dt2-action="open-board"')
    })

    it('follows the board only when the tool result belongs to the goal on the board', () => {
      setLocale(locale)
      // 白板上的目标是 g-1，它的 v1 已经确认
      vi.spyOn(goalStore, 'useGoalState').mockReturnValue({
        view: goalView([V1], 'confirmed'), tutorRunning: false, loading: false, error: null,
      })
      const row = (goalId: string): string => {
        const start: ConversationMatch = {
          role: 'start',
          location: { kind: 'step', turn: 1, step: 1 },
          event: { type: 'tool/call', seq: 1, data: { name: 'tutor_blueprint', callId: 'c9', arguments: '{}' } },
        }
        const text = JSON.stringify({ ok: true, goalId, rev: 1, author: 'tutor', moduleCount: 2, lessonCount: 3 })
        const saved: ConversationMatch = {
          role: 'update',
          location: { kind: 'step', turn: 1, step: 1 },
          event: {
            type: 'tool/result',
            seq: 2,
            data: { message: { source: { kind: 'tool', callId: 'c9' }, content: [{ type: 'text', text }] } },
          },
        }
        const started = tutorBlueprintDefinition.start(makeContext('c9', start, undefined), start, null)
        const state = tutorBlueprintDefinition.update({ ...makeContext('c9', start, started), state: started }, saved)
        const node = tutorBlueprintDefinition.buildViewNode!(makeContext('c9', start, state))
        return renderToStaticMarkup(<TutorBlueprintRowView {...runtimeProps} node={node!} onOpenBoard={vi.fn()} />)
      }
      expect(row('g-1')).toContain(`<p class="dt2-muted">${esc(copy.bpCardConfirmed)}</p>`)
      const other = row('g-2')
      expect(other).toContain(`<p class="dt2-muted">${esc(copy.bpCardNote)}</p>`)
      expect(other).toContain('data-dt2-action="open-board"')
    })

    it('renders drafting state in the turn row without open-board button and handles malformed node data', () => {
      setLocale(locale)
      const draftingNode: ConversationViewNode = {
        key: `${BLUEPRINT_ROW_KIND}:c3`,
        id: 'c3',
        kind: BLUEPRINT_ROW_KIND,
        target: 'chat',
        groupTree: 'turn',
        visibility: 'visible',
        data: {
          callId: 'c3',
          phase: 'start',
          anchorSeq: 20,
          card: { state: 'drafting', moduleCount: 2, lessonCount: 3 },
        },
      }
      const html = renderToStaticMarkup(
        <TutorBlueprintRowView {...runtimeProps} node={draftingNode} onOpenBoard={vi.fn()} />,
      )
      expect(html).toContain('data-dt2-blueprint-source="turn-row"')
      expect(html).toContain('data-dt2-blueprint-card="drafting"')
      expect(html).toContain(
        `role="status">${esc(copy.bpCardDrafting)}<span class="dt2-muted dt2-mono"> · ${esc(outlineCountsLabel(copy, 2, 3))}</span></p>`,
      )
      expect(html).not.toContain('data-dt2-action="open-board"')

      const malformedNode: ConversationViewNode = { ...draftingNode, data: null }
      const malformedHtml = renderToStaticMarkup(
        <TutorBlueprintRowView {...runtimeProps} node={malformedNode} onOpenBoard={vi.fn()} />,
      )
      expect(malformedHtml).toContain('data-dt2-blueprint-card="drafting"')
      expect(malformedHtml).not.toMatch(/\b(undefined|null|NaN)\b/)
    })

    it('switches TutorBlueprintToolView to compact summary mode when turn row is active, and keeps failed note', () => {
      setLocale(locale)
      setBlueprintRowActive(true)
      const savedPayload = JSON.stringify({
        ok: true, rev: 2, author: 'tutor', moduleCount: 3, lessonCount: 8, totalMinutes: 240, warningCount: 0,
      })
      const savedHtml = renderToStaticMarkup(
        <TutorBlueprintToolView
          {...runtimeProps}
          phase="result"
          block={{ content: [{ type: 'text', text: savedPayload }] }}
          onOpenBoard={vi.fn()}
        />,
      )
      expect(savedHtml).toContain('data-dt2-toolview="tutor_blueprint"')
      expect(savedHtml).toContain('data-dt2-toolview-mode="summary"')
      expect(savedHtml).toContain('data-dt2-blueprint-card="saved"')
      expect(savedHtml).toContain('data-dt2-rev="2"')
      expect(savedHtml).toContain(esc(fill(copy.bpToolSummary, { rev: 2 })))
      expect(savedHtml).toContain(esc(outlineCountsLabel(copy, 3, 8)))
      expect(savedHtml).toContain(esc(durationLabel(copy, 240, true)))
      expect(savedHtml).not.toContain(esc(copy.bpCardNote))
      expect(savedHtml).not.toContain('data-dt2-action="open-board"')

      const fallbackPayload = JSON.stringify({
        ok: true, rev: 1, author: 'fallback', moduleCount: 2, lessonCount: 3, totalMinutes: 90, warningCount: 1,
      })
      const fallbackHtml = renderToStaticMarkup(
        <TutorBlueprintToolView
          {...runtimeProps}
          phase="result"
          block={{ content: [{ type: 'text', text: fallbackPayload }] }}
          onOpenBoard={vi.fn()}
        />,
      )
      expect(fallbackHtml).toContain(`<span class="dt2-badge">${esc(copy.author_fallback)}</span>`)
      expect(fallbackHtml).toContain(esc(countLabel(copy.countNotes, 1)))

      const failedHtml = renderToStaticMarkup(
        <TutorBlueprintToolView
          {...runtimeProps}
          phase="result"
          block={{ content: [{ type: 'text', text: 'invalid-input: Cover every gap.' }] }}
          onOpenBoard={vi.fn()}
        />,
      )
      expect(failedHtml).toContain('data-dt2-toolview-mode="summary"')
      expect(failedHtml).toContain('data-dt2-blueprint-card="failed"')
      expect(failedHtml).toContain(`role="status">${esc(copy.bpCardFailed)}</p>`)
      expect(failedHtml).not.toContain('Cover every gap')
      expect(failedHtml).not.toContain('data-dt2-action="open-board"')
    })
  })
}

describe('mountBlueprintRow and client apply integration', () => {
  interface FakeHarness {
    readonly ctx: Context
    readonly selectPanel: ReturnType<typeof vi.fn>
    readonly registeredEvents: Map<string, ConversationNodeDefinition<unknown>>
    readonly registeredChatNodes: Map<string, (props: Record<string, unknown>) => unknown>
    readonly registeredMainPanels: Map<string, (props: Record<string, unknown>) => unknown>
    readonly disposeAll: () => void
  }

  function createFakeContext(opts: { readonly withUiConversation?: boolean; readonly registerThrows?: boolean } = {}): FakeHarness {
    const disposers: Array<() => void> = []
    const selectPanel = vi.fn()
    const registeredEvents = new Map<string, ConversationNodeDefinition<unknown>>()
    const registeredChatNodes = new Map<string, (props: Record<string, unknown>) => unknown>()
    const registeredMainPanels = new Map<string, (props: Record<string, unknown>) => unknown>()

    const registerSlot = (desc: { readonly name: string; readonly key?: string }, comp: (props: Record<string, unknown>) => unknown) => {
      if (desc.name === 'conversation.chat.node' && desc.key) {
        registeredChatNodes.set(desc.key, comp)
      }
      if (desc.name === 'main' && desc.key) {
        registeredMainPanels.set(desc.key, comp)
      }
      return () => {
        if (desc.name === 'conversation.chat.node' && desc.key) {
          registeredChatNodes.delete(desc.key)
        }
        if (desc.name === 'main' && desc.key) {
          registeredMainPanels.delete(desc.key)
        }
      }
    }

    const uiConversation = {
      events: {
        register: (def: ConversationNodeDefinition<unknown>) => {
          if (opts.registerThrows) throw new Error('register rejected')
          registeredEvents.set(def.kind, def)
          return () => {
            registeredEvents.delete(def.kind)
          }
        },
      },
    }

    const services: Record<string, unknown> = {
      layout: { selectPanel },
      uiSession: undefined,
      sidebarRight: undefined,
      sessions: { retain: (sessionId: string) => ({ sessionId, binding: {}, release: () => {} }) },
      ...(opts.withUiConversation === false ? {} : { uiConversation }),
    }

    const base = {
      get: (name: string) => services[name],
      on: () => () => {},
      effect: (fn: () => void | (() => void) | Array<() => void>) => {
        const res = fn()
        if (typeof res === 'function') disposers.push(res)
        else if (Array.isArray(res)) disposers.push(...res)
      },
      sidebarRightTabs: { register: () => () => {} },
      slots: {
        inject: (_name: string, fn: () => (() => void) | Array<() => void>) => {
          const res = fn()
          return () => {
            if (typeof res === 'function') res()
            else for (const d of res) d()
          }
        },
        register: registerSlot,
      },
      inject: (deps: readonly string[], fn: (subCtx: Context) => void) => {
        if (deps.every((dep) => services[dep] !== undefined)) {
          fn(base as unknown as Context)
        }
      },
    }

    return {
      ctx: base as unknown as Context,
      selectPanel,
      registeredEvents,
      registeredChatNodes,
      registeredMainPanels,
      disposeAll: () => {
        for (const dispose of disposers.splice(0).reverse()) dispose()
      },
    }
  }

  it('mounts both dtutor-question and dtutor-blueprint turn rows, wires open-board to layout.selectPanel, and cleans up', () => {
    const harness = createFakeContext({ withUiConversation: true })
    apply(harness.ctx)

    expect(harness.registeredEvents.has(QUESTION_ROW_KIND)).toBe(true)
    expect(harness.registeredEvents.has(BLUEPRINT_ROW_KIND)).toBe(true)
    expect(harness.registeredChatNodes.has(QUESTION_ROW_KIND)).toBe(true)
    expect(harness.registeredChatNodes.has(BLUEPRINT_ROW_KIND)).toBe(true)

    // Toolview switches to summary mode while mounted
    const toolProps = {
      sessionId: 'sess-1',
      usePanelInfo: vi.fn(),
      useDocumentPortal: vi.fn(),
      useDocumentViewport: vi.fn(),
    }
    const savedBlock = {
      content: [{ type: 'text', text: JSON.stringify({ ok: true, rev: 1, author: 'tutor', moduleCount: 2, lessonCount: 3, totalMinutes: 90, warningCount: 0 }) }],
    }
    expect(renderToStaticMarkup(<TutorBlueprintToolView {...toolProps} phase="result" block={savedBlock} />))
      .toContain('data-dt2-toolview-mode="summary"')

    // Registered main panel receives subscribeBoardFocus so narrow mode switches back to Board tab
    const BoundMainPanel = harness.registeredMainPanels.get(PANEL_ID)!
    const mainElement = BoundMainPanel({
      renderSlot: vi.fn(),
      SessionProvider: () => null,
    }) as ReactElement<{ readonly subscribeBoardFocus?: (fn: () => void) => () => void }>
    const focusListener = vi.fn()
    const unsubscribe = mainElement.props.subscribeBoardFocus?.(focusListener)

    // Registered chat node wires onOpenBoard -> layout.selectPanel(PANEL_ID) + focusListener
    const BoundRow = harness.registeredChatNodes.get(BLUEPRINT_ROW_KIND)!
    const element = BoundRow({
      ...toolProps,
      node: {
        key: `${BLUEPRINT_ROW_KIND}:c1`,
        id: 'c1',
        kind: BLUEPRINT_ROW_KIND,
        target: 'chat',
        data: {
          callId: 'c1',
          phase: 'result',
          anchorSeq: 21,
          card: { state: 'saved', rev: 1, fallback: false, moduleCount: 2, lessonCount: 3, totalMinutes: 90, warningCount: 0 },
        },
      },
    }) as ReactElement<{ readonly onOpenBoard?: () => void }>
    expect(isValidElement(element)).toBe(true)
    element.props.onOpenBoard?.()
    expect(harness.selectPanel).toHaveBeenCalledWith(PANEL_ID)
    expect(focusListener).toHaveBeenCalledTimes(1)
    unsubscribe?.()

    // Dispose cleans up registrations and returns toolview to fallback full-card mode
    harness.disposeAll()
    expect(harness.registeredEvents.size).toBe(0)
    expect(harness.registeredChatNodes.size).toBe(0)
    expect(renderToStaticMarkup(<TutorBlueprintToolView {...toolProps} phase="result" block={savedBlock} onOpenBoard={vi.fn()} />))
      .toContain('data-dt2-blueprint-source="toolview"')
  })

  it('falls back silently to full toolview when uiConversation is absent or rejects registration', () => {
    const withoutConv = createFakeContext({ withUiConversation: false })
    expect(() => mountBlueprintRow(withoutConv.ctx, vi.fn())).not.toThrow()
    expect(withoutConv.registeredEvents.size).toBe(0)

    const throwing = createFakeContext({ withUiConversation: true, registerThrows: true })
    expect(() => mountBlueprintRow(throwing.ctx, vi.fn())).not.toThrow()
    expect(throwing.registeredChatNodes.size).toBe(0)

    const toolProps = {
      sessionId: 'sess-1',
      usePanelInfo: vi.fn(),
      useDocumentPortal: vi.fn(),
      useDocumentViewport: vi.fn(),
    }
    const savedBlock = {
      content: [{ type: 'text', text: JSON.stringify({ ok: true, rev: 1, author: 'tutor', moduleCount: 2, lessonCount: 3, totalMinutes: 90, warningCount: 0 }) }],
    }
    const html = renderToStaticMarkup(
      <TutorBlueprintToolView {...toolProps} phase="result" block={savedBlock} onOpenBoard={vi.fn()} />,
    )
    expect(html).toContain('data-dt2-blueprint-source="toolview"')
    expect(html).toContain('data-dt2-action="open-board"')
  })
})
