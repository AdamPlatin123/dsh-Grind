/**
 * 白板诊断结果页（M1）：用 `react-dom/server` 把 `GoalBoard` 渲染成静态 HTML 来核对，不需要 jsdom。
 * 夹具是手写的 GoalView（`blockedBy`、`tutorSilent`、`misconception` 由后端另行实现）。
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'

import * as goalStore from '../src/client/goal-store.js'
import {
  fieldLabel,
  fill,
  getLocale,
  getText,
  groupTitleLabel,
  kindLabel,
  progressLabel,
  resultReasonLabel,
  setLocale,
  statusLabel,
  verdictLabel,
} from '../src/client/text.js'
import { GoalBoard } from '../src/client/views/board.js'
import { RESULT_GROUP_ORDER } from '../src/client/views/diagnosis-result.js'
import { QuestionCardBody } from '../src/client/views/question-card.js'
import { QUESTION_ROW_KIND, TutorQuestionRowView } from '../src/client/views/question-row.js'
import { TutorAskToolView, TutorJudgeToolView } from '../src/client/views/toolviews.js'
import type { ConceptStatus, ConceptView, DiagnosisCompleteReason, GoalView } from '../src/model/derive.js'
import type { Edge, Evidence, Probe } from '../src/model/schema.js'

const NOW = '2026-12-10T10:00:00.000Z'

/** 学习者原话：多行，带需要转义的字符，用来核对「原样显示、保留换行」。 */
const RAW_ANSWER = 'no-cache 就是完全不缓存吧？\n浏览器每次都重新下载 <整个> 文件 & 不看 "ETag"。'
/** 未超过存储上限的长回答，界面应显示全部内容。 */
const LONG_ANSWER = '我觉得条件请求就是浏览器带上上次拿到的标记去问服务器，没变就回 304，变了才重新给内容。'.repeat(12)
const MISCONCEPTION = '以为 no-cache 等于完全不缓存'

function ev(id: string, conceptId: string, verdict: Evidence['verdict'], extra: Partial<Evidence> = {}): Evidence {
  return {
    source: 'probe',
    id,
    conceptIds: [conceptId],
    kind: 'explain',
    verdict,
    selfReport: false,
    question: `关于 ${conceptId} 的题目 ${id}`,
    answer: { text: `学习者对 ${id} 的回答`, via: 'chat', at: NOW },
    reason: `导师对 ${id} 的理由`,
    at: NOW,
    ...extra,
  }
}

function concept(
  id: string,
  label: string,
  status: ConceptStatus,
  evidence: readonly Evidence[] = [],
  extra: Partial<ConceptView> = {},
): ConceptView {
  return { id, label, status, probeCount: evidence.length, evidence, ...extra }
}

const CONCEPTS: readonly ConceptView[] = [
  concept('http-headers', 'HTTP 头基础', 'shown', [ev('p-1', 'http-headers', 'solid')], {
    summary: '请求和响应里带的那些头字段',
  }),
  concept('freshness', '缓存新鲜度', 'misconception', [
    ev('p-2', 'freshness', 'misconception', {
      question: 'Cache-Control: no-cache 是什么意思？',
      answer: { text: RAW_ANSWER, via: 'chat', at: NOW },
      reason: '把「先验证再用」理解成了「完全不缓存」',
      misconception: MISCONCEPTION,
    }),
  ]),
  concept('etag', 'ETag 校验', 'gap', [
    ev('p-3', 'etag', 'gap', { kind: 'choice', answer: { text: 'Cache-Control', via: 'card', option: 1, at: NOW } }),
  ]),
  concept('conditional', '条件请求', 'gap', [
    ev('p-4', 'conditional', 'gap', { answer: { text: LONG_ANSWER, via: 'chat', at: NOW } }),
  ]),
  concept('vary', 'Vary 头', 'partial', [ev('p-5', 'vary', 'partial', { kind: 'choice', choiceDowngraded: true })]),
  concept('cdn', 'CDN 缓存', 'claimed', [
    ev('p-6', 'cdn', 'claimed', {
      kind: 'self-rate',
      selfReport: true,
      answer: { text: '我挺熟的，天天配', via: 'chat', at: NOW },
    }),
  ]),
  concept('service-worker', 'Service Worker 缓存', 'unprobed', [], { blockedBy: ['etag', 'conditional'] }),
  concept('heuristic', '启发式缓存', 'unprobed'),
  concept('old-topic', '已归档的旧知识点', 'shown', [ev('p-0', 'old-topic', 'solid')], { archived: true }),
]

const ACTIVE = CONCEPTS.filter((c) => !c.archived)

const EDGES: readonly Edge[] = [
  { from: 'http-headers', to: 'freshness' },
  { from: 'http-headers', to: 'etag' },
  { from: 'etag', to: 'conditional' },
  { from: 'conditional', to: 'service-worker' },
]

const EXPECTED_COUNTS: Readonly<Record<ConceptStatus, number>> = {
  misconception: 1,
  gap: 2,
  partial: 1,
  claimed: 1,
  unprobed: 2,
  shown: 1,
}

const PENDING: Probe = {
  v: 1,
  id: 'p-7',
  goalId: 'g-1',
  seq: 7,
  sessionId: 'sess-1',
  conceptIds: ['heuristic'],
  kind: 'choice',
  question: '响应里没有 Cache-Control 时，浏览器还会缓存吗？',
  options: ['会按启发式规则缓存', '一律不缓存'],
  intent: 'check heuristic caching',
  askedAt: NOW,
}

/** 没有选项的开放题：只能在对话里回答。 */
const OPEN_PENDING: Probe = {
  v: 1,
  id: 'p-open',
  goalId: 'g-1',
  seq: 7,
  sessionId: 'sess-1',
  conceptIds: ['heuristic'],
  kind: 'explain',
  question: '用自己的话说说：响应里没有 Cache-Control 时，浏览器会怎么处理？',
  intent: 'check heuristic caching',
  askedAt: NOW,
}

const BASE: GoalView = {
  blueprint: null,
  goal: {
    v: 1,
    id: 'g-1',
    text: '学会 HTTP 缓存',
    locale: 'zh',
    createdAt: NOW,
    intake: {},
    diagnosisEndedByLearner: false,
  },
  phase: 'diagnosing',
  missingIntake: [],
  mapRev: 3,
  concepts: CONCEPTS,
  edges: EDGES,
  probes: [],
  pendingProbe: PENDING,
  unjudgedProbe: null,
  probeCount: 7,
  maxProbes: 15,
  diagnosisComplete: false,
  nextFocus: null,
}

function diagnosingView(extra: Partial<GoalView> = {}): GoalView {
  return { ...BASE, ...extra }
}

/** 诊断结束；学习者点结束时还有一道没答的题（不应再催答）。 */
function doneView(reason: DiagnosisCompleteReason = 'learner-ended', extra: Partial<GoalView> = {}): GoalView {
  return {
    ...BASE,
    goal: { ...BASE.goal, diagnosisEndedByLearner: reason === 'learner-ended' },
    phase: 'ready-for-blueprint',
    probes: reason === 'learner-ended' ? [PENDING] : [],
    pendingProbe: null,
    diagnosisComplete: true,
    diagnosisCompleteReason: reason,
    ...extra,
  }
}

function render(view: GoalView, locale: 'zh' | 'en'): string {
  setLocale(locale)
  return renderToStaticMarkup(<GoalBoard sessionId="sess-1" view={view} />)
}

/** 和 React 渲染文本时的转义规则一致。 */
function esc(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
}

/** 取出带某个属性值的第一个元素（这些元素都不嵌套同名标签）。 */
function sliceBy(html: string, tag: 'section' | 'details' | 'article', attr: string, value: string): string {
  const match = html.match(new RegExp(`<${tag}[^>]*${attr}="${value}"[^>]*>[\\s\\S]*?</${tag}>`))
  expect(match, `<${tag} ${attr}="${value}">`).not.toBeNull()
  return match![0]
}

/** 结果页上「诊断为什么结束」那一句。 */
function sliceReason(html: string): string {
  const match = html.match(/data-dt2-result-reason="">([^<]*)<\/p>/)
  expect(match, 'data-dt2-result-reason').not.toBeNull()
  return match![1]!
}

/** 去掉标签（连同属性），只留学习者看得到的文字。 */
function visibleText(html: string): string {
  return html.replace(/<[^>]+>/g, ' ')
}

const initialLocale = getLocale()
afterAll(() => {
  setLocale(initialLocale)
})

describe('result group order', () => {
  it('lists what most needs work first and what is already known last', () => {
    expect(RESULT_GROUP_ORDER).toEqual(['misconception', 'gap', 'partial', 'claimed', 'unprobed', 'shown'])
  })
})

for (const locale of ['zh', 'en'] as const) {
  describe(`GoalBoard (${locale})`, () => {
    it('puts the result on top: end reason, per-status counts in group order, then the map, the outline area and the groups', () => {
      const copy = getText(locale)
      const html = render(doneView(), locale)

      expect(html.startsWith('<section class="dt2-result"')).toBe(true)
      expect(html).toContain(esc(copy.resultTitle))
      expect(html).toContain(esc(resultReasonLabel(copy, 'learner-ended', 7, 15)))
      // 结果摘要 → 知识点地图 → 课程大纲区（还在起草）→ 知识点分组；不再出现「学习路线下一步再定」
      const order = ['data-dt2-result-counts', 'data-dt2-map="graph"', 'data-dt2-outline="ready-for-blueprint"', 'data-dt2-result-groups']
        .map((marker) => html.indexOf(marker))
      expect(order.every((p) => p > 0)).toBe(true)
      expect([...order].sort((a, b) => a - b)).toEqual(order)
      expect(html).toContain(`role="status">${esc(copy.outlineDrafting)}</p>`)
      expect(Object.keys(copy)).not.toContain('resultRouteNext')
      expect(html).not.toContain('下一步再定')

      const groupPositions = RESULT_GROUP_ORDER.map((status) => html.indexOf(`data-dt2-group="${status}"`))
      const countPositions = RESULT_GROUP_ORDER.map((status) => html.indexOf(`data-dt2-count="${status}"`))
      for (const positions of [groupPositions, countPositions]) {
        expect(positions.every((p) => p > 0)).toBe(true)
        expect([...positions].sort((a, b) => a - b)).toEqual(positions)
      }

      for (const status of RESULT_GROUP_ORDER) {
        const n = EXPECTED_COUNTS[status]
        expect(html).toContain(`<span data-dt2-count="${status}">${esc(statusLabel(copy, status))} ${n}</span>`)
        const group = sliceBy(html, 'section', 'data-dt2-group', status)
        expect(group).toContain(esc(groupTitleLabel(copy, status, n)))
        expect(group.match(/<details /g)?.length).toBe(n)
        for (const c of ACTIVE.filter((item) => item.status === status)) {
          expect(group).toContain(`data-dt2-concept="${c.id}"`)
        }
      }

      // 已归档的不出现；学习者已经结束，不再显示待答提示、结束按钮
      expect(html).not.toContain('data-dt2-concept="old-topic"')
      expect(html).not.toContain(esc('已归档的旧知识点'))
      expect(html).not.toContain('data-dt2-pending')
      expect(html).not.toContain('data-dt2-action="end-diagnosis"')
    })

    it('collapses every card after the diagnosis; opening it shows the question and the exact original words', () => {
      const copy = getText(locale)
      const html = render(doneView(), locale)

      const openTags = html.match(/<details[^>]*>/g) ?? []
      expect(openTags).toHaveLength(ACTIVE.length)
      for (const tag of openTags) expect(tag).not.toMatch(/\sopen/)
      expect(html).not.toContain('<article')

      for (const c of ACTIVE) {
        const card = sliceBy(html, 'details', 'data-dt2-concept', c.id)
        const summaryEnd = card.indexOf('</summary>')
        expect(card.startsWith(`<details class="dt2-card dt2-concept" data-dt2-concept="${c.id}"`)).toBe(true)
        expect(card).toContain('<summary class="dt2-concept-summary">')
        // 收起时露出：名字和状态
        expect(card.slice(0, summaryEnd)).toContain(esc(c.label))
        expect(card.slice(0, summaryEnd)).toContain(esc(statusLabel(copy, c.status)))
        if (c.evidence.length === 0) expect(card).toContain(esc(copy.evidenceEmpty))
        for (const e of c.evidence) {
          // 点开（<summary> 之后）才看到：题目、原话、判定和理由
          const question = card.indexOf(esc(e.question))
          const answer = card.indexOf(`<p class="dt2-quote dt2-answer" data-dt2-evidence-answer="">${esc(e.answer.text)}</p>`)
          expect(question).toBeGreaterThan(summaryEnd)
          expect(answer).toBeGreaterThan(summaryEnd)
          expect(card).toContain(esc(fieldLabel(copy, copy.questionLabel)))
          expect(card).toContain(esc(fieldLabel(copy, copy.yourAnswerLabel)))
          expect(card).toContain(esc(verdictLabel(copy, e.verdict)))
          expect(card).toContain(esc(e.reason))
          expect(card).toContain(esc(kindLabel(copy, e.kind)))
          expect(card).toContain(esc(e.answer.via === 'card' ? copy.viaCard : copy.viaChat))
        }
      }

      // 原样展示已存内容，保留换行并转义 HTML
      expect(html).toContain(`data-dt2-evidence-answer="">${esc(RAW_ANSWER)}</p>`)
      expect(esc(RAW_ANSWER)).toContain('\n')
      expect(html).not.toContain('<整个>')
      expect(html).toContain(`data-dt2-evidence-answer="">${LONG_ANSWER}</p>`)
      expect(html).not.toContain(esc(copy.answerTruncated))
    })

    it('shows the tutor’s misconception on its own line, and marks self-rate answers as self-report only', () => {
      const copy = getText(locale)
      const html = render(doneView(), locale)

      const misconceived = sliceBy(html, 'details', 'data-dt2-concept', 'freshness')
      expect(misconceived).toContain(
        `<div class="dt2-line" data-dt2-misconception=""><span class="dt2-key">${esc(fieldLabel(copy, copy.misconceptionLabel))}</span><span class="dt2-rich-text">${esc(MISCONCEPTION)}</span></div>`,
      )
      expect(html.match(/data-dt2-misconception=/g)).toHaveLength(1)

      const claimed = sliceBy(html, 'details', 'data-dt2-concept', 'cdn')
      expect(claimed).toContain(`data-dt2-self-report="">${esc(copy.selfReportNote)}</p>`)
      expect(html.match(/data-dt2-self-report=/g)).toHaveLength(1)
    })

    it('shows blocked concepts as “held off for now” with prerequisite names, never as “not learned yet”', () => {
      const copy = getText(locale)
      const note = locale === 'zh'
        ? '先不问：它要用到的「ETag 校验」、「条件请求」还没掌握。'
        : 'Held off for now: it relies on “ETag 校验”, “条件请求”, which aren’t in place yet.'

      for (const [html, tag] of [
        [render(doneView(), locale), 'details'],
        [render(diagnosingView(), locale), 'article'],
      ] as const) {
        const card = sliceBy(html, tag, 'data-dt2-concept', 'service-worker')
        expect(card).toContain('data-dt2-status="unprobed"')
        expect(card).toContain(`<span class="dt2-badge dt2-status-unprobed">${esc(statusLabel(copy, 'unprobed'))}</span>`)
        expect(card).toContain(note)
        expect(card).not.toContain('dt2-status-gap')
        // 卡片上任何地方（徽章、说明、前置那一行）都不出现「还不会」
        expect(visibleText(card)).not.toContain(esc(statusLabel(copy, 'gap')))
        // 前置用名字显示，不露出知识点 id
        expect(visibleText(card)).not.toMatch(/\betag\b|\bconditional\b/)
        // 没有被前置挡住的「还没问」不带这句说明
        expect(sliceBy(html, tag, 'data-dt2-concept', 'heuristic')).not.toContain('data-dt2-blocked-by')
      }

      const done = render(doneView(), locale)
      const card = sliceBy(done, 'details', 'data-dt2-concept', 'service-worker')
      expect(card.slice(0, card.indexOf('</summary>'))).toContain(note)
      expect(sliceBy(done, 'section', 'data-dt2-group', 'unprobed')).toContain('data-dt2-concept="service-worker"')
      expect(sliceBy(done, 'section', 'data-dt2-group', 'gap')).not.toContain('data-dt2-concept="service-worker"')
      expect(card).toContain(locale === 'zh' ? '先不问' : 'Held off for now')
    })

    it('explains the choice downgrade in board evidence and in the result', () => {
      const note = esc(getText(locale).choiceDowngraded)
      for (const view of [diagnosingView(), doneView()]) {
        const html = render(view, locale)
        const card = sliceBy(html, view.diagnosisComplete ? 'details' : 'article', 'data-dt2-concept', 'vary')
        expect(card).toContain(`data-dt2-choice-downgraded="">${note}</p>`)
        expect(html.match(/data-dt2-choice-downgraded=/g)).toHaveLength(1)
      }
    })

    it('shows the tutor-silent notice at the top only when tutorSilent is true during the diagnosis', () => {
      const copy = getText(locale)
      const notice = `<div class="dt2-banner dt2-banner-warn" role="status" data-dt2-tutor-silent="">${esc(copy.tutorSilentNotice)}</div>`

      const on = render(diagnosingView({ tutorSilent: true }), locale)
      expect(on.startsWith(notice)).toBe(true)

      for (const view of [diagnosingView({ tutorSilent: false }), diagnosingView(), doneView('learner-ended', { tutorSilent: true })]) {
        const off = render(view, locale)
        expect(off).not.toContain('data-dt2-tutor-silent')
        expect(off).not.toContain(esc(copy.tutorSilentNotice))
      }
    })

    it('keeps the live view while diagnosing: progress, end button, pending and unjudged prompts, expanded evidence', () => {
      const copy = getText(locale)
      const html = render(diagnosingView(), locale)
      expect(html).toContain(`data-dt2-progress="">${esc(progressLabel(copy, 7, 15))}</span>`)
      expect(html).toContain('data-dt2-action="end-diagnosis"')
      expect(html).toContain('data-dt2-pending="p-7"')
      expect(html).toContain(esc(PENDING.question))
      // 有选项的题显示选项按钮，不显示「直接在对话里回答」那句；没有选项的题才显示
      expect(html).toContain('data-dt2-board-option="0"')
      expect(html).not.toContain(esc(copy.replyInChatHint))
      const open = render(diagnosingView({ pendingProbe: OPEN_PENDING }), locale)
      expect(open).toContain('data-dt2-pending="p-open"')
      expect(open).toContain(esc(copy.replyInChatHint))
      expect(open).not.toContain('data-dt2-board-option')
      expect(html).not.toContain('<details')
      expect(html).not.toContain('data-dt2-result')
      expect(html).toContain(`data-dt2-evidence-answer="">${esc(RAW_ANSWER)}</p>`)

      const answered: Probe = { ...PENDING, answer: { text: '应该会吧\n按最后修改时间估一个', via: 'chat', at: NOW } }
      const unjudged = render(diagnosingView({ pendingProbe: null, unjudgedProbe: answered }), locale)
      expect(unjudged).toContain('data-dt2-unjudged="p-7"')
      expect(unjudged).toContain(esc(copy.unjudgedBanner))
      // 地图夹在提示和知识点列表之间
      for (const [page, banner] of [[html, 'data-dt2-pending='], [unjudged, 'data-dt2-unjudged=']] as const) {
        const order = [banner, 'data-dt2-map="graph"', '<section class="dt2-list"'].map((marker) => page.indexOf(marker))
        expect(order.every((p) => p > 0)).toBe(true)
        expect([...order].sort((a, b) => a - b)).toEqual(order)
      }
    })

    it('words every end reason in plain language', () => {
      const copy = getText(locale)
      const reasons: readonly DiagnosisCompleteReason[] = ['learner-ended', 'max-probes', 'all-covered']
      // 夹具里有一个知识点被前置挡住（Service Worker），只影响「都问到了」这一句
      const sentences = reasons.map((reason) => resultReasonLabel(copy, reason, 7, 15, 1))
      expect(new Set(sentences).size).toBe(reasons.length)
      expect(sentences[0]).toBe(resultReasonLabel(copy, 'learner-ended', 7, 15))
      expect(sentences[1]).toBe(resultReasonLabel(copy, 'max-probes', 7, 15))
      expect(sentences[1]).toContain('15')
      reasons.forEach((reason, index) => {
        const html = render(doneView(reason), locale)
        expect(html).toContain(`data-dt2-result-reason="">${esc(sentences[index]!)}</p>`)
      })
    })

    it('says which concepts wait for their prerequisites instead of claiming everything was covered', () => {
      const copy = getText(locale)
      const reason = (concepts: readonly ConceptView[]): string =>
        sliceReason(render(doneView('all-covered', { concepts }), locale))
      const waiting = (id: string) => concept(id, id, 'unprobed', [], { blockedBy: ['etag'] })
      const one = reason(CONCEPTS)
      const two = reason([...CONCEPTS, waiting('workbox')])
      expect(one).toBe(esc(locale === 'zh'
        ? '能问的都问到了，一共问了 7 题。另有 1 个要先补前置，这次先不问。'
        : 'We checked everything we could. Questions asked: 7. Held off for now until the prerequisites are in place: 1 concept.'))
      expect(two).toBe(esc(locale === 'zh'
        ? '能问的都问到了，一共问了 7 题。另有 2 个要先补前置，这次先不问。'
        : 'We checked everything we could. Questions asked: 7. Held off for now until the prerequisites are in place: 2 concepts.'))

      // 没有被挡住的和已归档的都不算，保持原来那句
      const covered = esc(fill(copy.resultReasonAllCovered, { n: 7 }))
      expect(reason(CONCEPTS.filter((c) => c.id !== 'service-worker'))).toBe(covered)
      expect(reason([
        concept('heuristic', '启发式缓存', 'unprobed', [], { blockedBy: [] }),
        { ...waiting('workbox'), archived: true },
      ])).toBe(covered)
    })

    it('counts a self-rated concept that waits for its prerequisites, and still groups it as self-rated', () => {
      const claimed: ConceptView = { ...CONCEPTS.find((c) => c.id === 'cdn')!, blockedBy: ['etag'] }
      expect(claimed.status).toBe('claimed')
      const html = render(doneView('all-covered', { concepts: [claimed] }), locale)
      expect(sliceReason(html)).toBe(esc(locale === 'zh'
        ? '能问的都问到了，一共问了 7 题。另有 1 个要先补前置，这次先不问。'
        : 'We checked everything we could. Questions asked: 7. Held off for now until the prerequisites are in place: 1 concept.'))
      expect(html).toContain('data-dt2-group="claimed"')
      expect(html).not.toContain('data-dt2-group="unprobed"')
    })

    it('never shows a percentage or a score', () => {
      const views = [
        doneView('learner-ended'),
        doneView('max-probes'),
        doneView('all-covered'),
        diagnosingView({ tutorSilent: true }),
      ]
      for (const view of views) {
        const html = render(view, locale)
        expect(html).not.toContain('%')
        expect(visibleText(html)).not.toMatch(/\d\s*\/\s*\d/)
      }
    })

    it('has no empty copy, leftover placeholders or internal field names', () => {
      const copy = getText(locale)
      for (const [key, value] of Object.entries(copy)) {
        expect(value.trim().length, `copy.${key} (${locale})`).toBeGreaterThan(0)
      }
      for (const view of [doneView(), diagnosingView({ tutorSilent: true })]) {
        const html = render(view, locale)
        expect(html).not.toMatch(/<(strong|span|p|h2|h3|summary)( [^>]*)?><\/\1>/)
        const text = visibleText(html)
        expect(text).not.toMatch(/\{(n|max|label|name|names)\}/)
        expect(text).not.toMatch(/\b(undefined|null|NaN)\b/)
        expect(text).not.toMatch(/blockedBy|tutorSilent|verdict|diagnosisComplete|selfReport|learner-ended|max-probes|all-covered|unprobed/)
      }
    })
  })

  describe(`Conversation cards and answer evidence (${locale})`, () => {
    const copy = getText(locale)
    const toolProps = {
      sessionId: 'sess-1', usePanelInfo: vi.fn(), useDocumentPortal: vi.fn(), useDocumentViewport: vi.fn(),
    }
    const argsRaw = JSON.stringify({ probeId: PENDING.id, verdict: 'solid', reason: 'Proposed reason' })
    const judgeCard = (text: string) => renderToStaticMarkup(
      <TutorJudgeToolView {...toolProps} phase="result" block={{ call: { argsRaw }, content: [{ type: 'text', text }] }} />,
    )
    const questionCard = () => renderToStaticMarkup(
      <QuestionCardBody sessionId="sess-1" source="turn-row" phase="result" probeId={PENDING.id} />,
    )
    afterEach(() => { vi.restoreAllMocks() })

    it('renders code in the pending question and options on the board, chat row and full tool card', () => {
      const probe = { ...PENDING, question: '计算 `a`\n```python\na = 5\na = a + 3\n```', options: ['`5`', '```python\n8\n```'] }
      const view = diagnosingView({ pendingProbe: probe, probes: [probe] })
      const data = { phase: 'result', probeId: probe.id, question: probe.question, options: probe.options }
      const node = { id: 'ask', key: 'ask', kind: QUESTION_ROW_KIND, target: 'chat', data }
      const block = { content: [{ type: 'text', text: JSON.stringify(data) }] }
      const board = render(view, locale)
      const row = renderToStaticMarkup(<TutorQuestionRowView {...toolProps} node={node} />)
      const tool = renderToStaticMarkup(<TutorAskToolView {...toolProps} phase="result" block={block} />)
      for (const html of [board, row, tool]) {
        expect(html).toContain('计算 <code>a</code>')
        expect(html).toContain('<code>a = 5\na = a + 3</code></pre>')
        expect(html).toContain('<code>5</code>')
        expect(html).toContain('<code>8</code></pre>')
      }
    })

    it('formats tutor evidence in ConceptCard and the judgment card but keeps learner markup verbatim', () => {
      const answer = { text: '我选 `5`\n```python\na = 5\n```', via: 'chat', at: NOW } as const
      const judgment = { verdict: 'misconception', reason: '漏看了\n```python\na += 3\n```', misconception: '以为 `a` 不变', at: NOW } as const
      const probe = { ...PENDING, question: '求 `a` 的值', answer, judgment }
      const evidence = ev(probe.id, 'heuristic', judgment.verdict, { question: probe.question, answer, ...judgment })
      const concepts = [concept('heuristic', '赋值', 'misconception', [evidence])]
      const view = doneView('learner-ended', { concepts, probes: [probe] })
      vi.spyOn(goalStore, 'useGoalState').mockReturnValue({ view, tutorRunning: true, loading: false, error: null })
      const card = sliceBy(render(view, locale), 'details', 'data-dt2-concept', 'heuristic')
      expect(card).toContain('求 <code>a</code> 的值')
      expect(card).toContain('以为 <code>a</code> 不变')
      expect(card).toContain(`data-dt2-evidence-answer="">${answer.text}</p>`)
      expect(questionCard()).toContain(answer.text)
      for (const html of [card, judgeCard(JSON.stringify({ ok: true, probeId: probe.id }))]) {
        expect(html).toContain('<code>a += 3</code></pre>')
      }
    })

    it('shows no proposed verdict or reason for an unrecorded assessment', () => {
      setLocale(locale)
      const starting = renderToStaticMarkup(<TutorJudgeToolView {...toolProps} phase="start" block={{ argsRaw }} />)
      const failed = judgeCard('unanswered: no captured answer')
      for (const html of [starting, failed]) {
        expect(html).not.toContain('<span class="dt2-badge">')
        expect(html).not.toContain(esc(copy.judgeCardTitle))
        expect(html).not.toContain('Proposed reason')
      }
      expect(failed).toContain(esc(copy.judgeNotRecorded))
      const saved = judgeCard(JSON.stringify({ storedVerdict: 'partial', choiceDowngraded: true }))
      expect(saved).toContain(`<span class="dt2-badge">${esc(copy.verdict_partial)}</span>`)
      expect(saved).toContain(esc(copy.choiceDowngraded))
    })

    it('uses the saved judgment for a successful result but never attributes it to a failed duplicate', () => {
      setLocale(locale)
      const judged: Probe = {
        ...PENDING, answer: { text: 'Skip', via: 'chat', at: NOW },
        judgment: { verdict: 'skipped', reason: 'Declined to answer', at: NOW },
      }
      const view = diagnosingView({ probes: [judged], pendingProbe: null })
      vi.spyOn(goalStore, 'useGoalState').mockReturnValue({ view, tutorRunning: true, loading: false, error: null })
      const html = judgeCard(JSON.stringify({ ok: true, probeId: PENDING.id }))
      expect(html).toContain(`<span class="dt2-badge">${esc(copy.verdict_skipped)}</span>`)
      expect(html).toContain('Declined to answer')
      expect(html).not.toContain('Proposed reason')
      for (const failure of ['already-judged', JSON.stringify({ ok: false })]) {
        const duplicate = judgeCard(failure)
        expect(duplicate).toContain(esc(copy.judgeNotRecorded))
        expect(duplicate).not.toContain('<span class="dt2-badge">')
        expect(duplicate).not.toContain('Declined to answer')
        expect(duplicate).not.toContain('Proposed reason')
      }
    })

    it('disables the old choice card and stops asking for an answer after diagnosis ends', () => {
      setLocale(locale)
      const state = vi.spyOn(goalStore, 'useGoalState')
      state.mockReturnValue({ view: diagnosingView({ probes: [PENDING] }), tutorRunning: true, loading: false, error: null })
      const live = questionCard()
      expect(live).toContain(esc(copy.askWaiting))
      expect(live).not.toContain('disabled=""')
      state.mockReturnValue({ view: doneView(), tutorRunning: true, loading: false, error: null })
      const ended = questionCard()
      expect(ended).not.toContain(esc(copy.askWaiting))
      expect(ended.match(/disabled=""/g)).toHaveLength(2)
    })

    it('marks shortened quotes on the board and on the question and assessment cards', () => {
      setLocale(locale)
      const answer = { text: '答'.repeat(4000), via: 'chat', at: NOW, truncated: true } as const
      const evidence = ev(PENDING.id, 'heuristic', 'gap', { answer, kind: 'choice', question: PENDING.question })
      const judged: Probe = { ...PENDING, answer, judgment: { verdict: 'gap', reason: evidence.reason, at: NOW } }
      const concepts = [concept('heuristic', 'Heuristic caching', 'gap', [evidence])]
      const view = diagnosingView({ concepts, probes: [judged], pendingProbe: null })
      vi.spyOn(goalStore, 'useGoalState').mockReturnValue({ view, tutorRunning: true, loading: false, error: null })
      const waiting = diagnosingView({ pendingProbe: null, unjudgedProbe: { ...PENDING, answer } })
      for (const board of [waiting, view, doneView('learner-ended', { concepts, probes: [judged] })]) {
        const html = render(board, locale)
        expect(html).toContain(answer.text)
        expect(html).toContain(esc(copy.answerTruncated))
      }
      expect(questionCard()).toContain(esc(copy.answerTruncated))
      expect(judgeCard(JSON.stringify({ storedVerdict: 'gap' }))).toContain(esc(copy.answerTruncated))
    })
  })
}

describe('locale switching', () => {
  it('renders different wording for zh and en from the same view', () => {
    const zh = render(doneView(), 'zh')
    const en = render(doneView(), 'en')
    expect(zh).toContain(esc(getText('zh').resultTitle))
    expect(en).toContain(esc(getText('en').resultTitle))
    expect(zh).not.toEqual(en)
  })
})
