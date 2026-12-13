/**
 * 界面文案唯一字典（中英双语），语言跟随宿主 `ctx.locale`。
 *
 * - 宿主提供 `ctx.locale.getLocale().active` 与 `locale/change` 事件（rc.5 asar:478021-478044）。
 * - 宿主不可用时（测试或无 locale 服务），回退到浏览器 `navigator.language`。
 * - `ZH` 用 `typeof EN` 强约束，保证中英键一一对齐、零漏翻。
 */
import { useSyncExternalStore } from 'react'

import type { ConceptStatus, DiagnosisCompleteReason, GoalPhase } from '../model/derive.js'
import type { Locale, ProbeKind, Verdict } from '../model/schema.js'
import type { HostLocaleService } from './host-types.js'

const EN = {
  panelLabel: 'Diagnostic Tutor',
  mirrorTabTitle: 'Tutor Board',
  boardHeading: 'Diagnostic Whiteboard',
  chatHeading: 'Tutor Chat',
  tabBoard: 'Board',
  tabChat: 'Chat',
  noSession: 'Open or create a conversation to start learning.',
  loading: 'Loading learning state…',
  returnToChat: 'Back to chat',
  openMirror: 'Sidebar view',
  openEmbedded: 'Split view',
  refresh: 'Refresh',

  // Intake form
  intakeTitle: 'What do you want to learn?',
  intakeHint: 'Share your goal and a bit of background. The tutor will ask one question at a time to see what you already know and where to start.',
  goalLabel: 'Learning goal',
  goalPlaceholder: 'e.g. HTTP caching, linear algebra, financial statements, Python basics…',
  backgroundLabel: 'Background (optional, self-report)',
  backgroundPlaceholder: 'What you already know or have built',
  purposeLabel: 'Why learn this (optional)',
  purposePlaceholder: 'Project, interview, coursework, curiosity…',
  targetLevelLabel: 'Target depth (optional)',
  targetLevelPlaceholder: 'e.g. get the big picture, apply it confidently at work…',
  timeBudgetLabel: 'Time budget (optional)',
  timeBudgetPlaceholder: 'e.g. 30 min/day for 2 weeks',
  startButton: 'Start diagnosis',
  startingButton: 'Starting…',
  notPromptedNote: 'Saved. If the tutor doesn’t reply automatically, send a message in the chat.',

  // Goal view & diagnosis
  progressLabel: 'Questions asked: {n} · up to {max}',
  endDiagnosis: 'End diagnosis',
  endingDiagnosis: 'Ending…',
  pendingBanner: 'Waiting for your answer',
  unjudgedBanner: 'Answer received — tutor is reviewing…',
  replyInChatHint: 'Reply in the chat — saying “I’m not sure” is completely fine.',
  tutorSilentNotice: 'The tutor hasn’t updated the board in its last few replies. You can ask it in chat to keep asking questions, or click “End diagnosis”.',
  conceptsTitle: 'Concept Status (based on your answers)',
  conceptsEmpty: 'Waiting for the tutor to draft the initial concept map…',
  prerequisitesLabel: 'Builds on',
  blockedNote: 'Held off for now: it relies on {names}, which you haven’t learned yet.',
  quotedName: '“{name}”',
  listSeparator: ', ',
  evidenceEmpty: 'No answers recorded yet.',
  fieldFormat: '{label}:',
  questionLabel: 'Question',
  yourAnswerLabel: 'Your answer',
  answerTruncated: 'Your answer was too long. Only the first 4,000 characters were saved.',
  viaChat: 'chat',
  viaCard: 'card',
  tutorVerdictLabel: 'Tutor’s assessment',
  reasonLabel: 'Reason',
  misconceptionLabel: 'Misconception',
  selfReportNote: 'Self-reported only — not confirmed with a question yet.',

  // Diagnosis result (no percentages, no scores)
  resultTitle: 'Diagnosis results',
  resultReasonLearnerEnded: 'You ended the diagnosis. Questions asked: {n}.',
  resultReasonMaxProbes: 'Reached the {max}-question limit, so the diagnosis stopped here.',
  resultReasonAllCovered: 'Every concept we needed to check is covered. Questions asked: {n}.',
  resultReasonDone: 'The diagnosis has finished. Questions asked: {n}.',
  resultRouteNext: 'Your learning route comes next. For now, open any concept below to see each question, your own words, and the tutor’s reasoning.',
  resultGroupTitle: '{label} ({n})',
  resultEmpty: 'No concepts were recorded in this diagnosis.',

  // Phases
  phase_intake: 'Setting goal',
  phase_diagnosing: 'Diagnosing',
  phase_ready_for_blueprint: 'Diagnosis complete',
  phase_blueprint_draft: 'Route draft',
  phase_confirmed: 'Confirmed',

  // Concept statuses (no percentages)
  status_shown: 'Demonstrated',
  status_partial: 'Partial',
  status_gap: 'Not learned yet',
  status_misconception: 'Misconception',
  status_claimed: 'Self-reported',
  status_unprobed: 'Not asked yet',

  // Probe kinds
  kind_explain: 'Explain',
  kind_apply: 'Apply',
  kind_predict: 'Predict',
  kind_compare: 'Compare',
  kind_choice: 'Choice',
  kind_self_rate: 'Self-rate',

  // Judge verdicts
  verdict_solid: 'Demonstrated',
  verdict_partial: 'Partial',
  verdict_gap: 'Not learned yet',
  verdict_misconception: 'Misconception',
  verdict_skipped: 'Skipped',
  verdict_claimed: 'Self-reported',

  // Toolviews
  askCardTitle: 'Diagnostic Question',
  askToolSummary: 'Asked a diagnostic question',
  askToolSummarySeq: 'Asked question #{n}',
  askPreparing: 'Preparing question…',
  askSubmitError: 'Could not submit answer',
  askAnswered: 'Answered',
  askWaiting: 'Reply in the chat below, or pick an option if shown',
  judgeCardTitle: 'Assessment recorded',
  judgeNotRecorded: 'Assessment not recorded',
  judgeDowngraded: 'Self-rating is recorded as “Self-reported” until confirmed with a question.',
  choiceDowngraded: 'The choice answer was recorded as “Partial” because choosing an option did not show the reasoning.',
} as const

type CopyMap = { readonly [K in keyof typeof EN]: string }

const ZH: CopyMap = {
  panelLabel: '诊断导师',
  mirrorTabTitle: '导师白板',
  boardHeading: '诊断白板',
  chatHeading: '导师对话',
  tabBoard: '白板',
  tabChat: '对话',
  noSession: '请先在左栏新建或打开一个对话，再开始学习。',
  loading: '正在读取学习状态…',
  returnToChat: '回原对话',
  openMirror: '侧栏视图',
  openEmbedded: '分栏布局',
  refresh: '刷新',

  intakeTitle: '你想学什么？',
  intakeHint: '写下目标和简短背景。导师会一次问一道题，摸清你已经会什么、卡在哪里。',
  goalLabel: '学习目标',
  goalPlaceholder: '例如：HTTP 缓存、线性代数、财务报表、Python 入门…',
  backgroundLabel: '已有基础（选填，仅作自述）',
  backgroundPlaceholder: '已经会什么、做过什么',
  purposeLabel: '为什么学（选填）',
  purposePlaceholder: '做项目、面试、考试、兴趣…',
  targetLevelLabel: '想学到什么程度（选填）',
  targetLevelPlaceholder: '例如：懂基本概念、能上手做题或用在工作里…',
  timeBudgetLabel: '时间预算（选填）',
  timeBudgetPlaceholder: '例如：每天 30 分钟，持续两周',
  startButton: '开始诊断',
  startingButton: '正在启动…',
  notPromptedNote: '已记下来了；如果导师没有自动回复，请在对话里发一句消息。',

  progressLabel: '已问 {n} 题 · 最多 {max} 题',
  endDiagnosis: '结束诊断',
  endingDiagnosis: '正在结束…',
  pendingBanner: '等待你的回答',
  unjudgedBanner: '已收到你的回答，导师正在看…',
  replyInChatHint: '直接在对话里回答就行，说「不确定」也可以。',
  tutorSilentNotice: '导师最近几轮回复没有更新白板。你可以在对话里让它继续出题，或者点「结束诊断」。',
  conceptsTitle: '知识点状态（只基于真实回答）',
  conceptsEmpty: '等待导师建立初始知识点地图…',
  prerequisitesLabel: '需要先会',
  blockedNote: '先不问：它要用到的{names}你还没学过。',
  quotedName: '「{name}」',
  listSeparator: '、',
  evidenceEmpty: '还没有问答记录。',
  fieldFormat: '{label}：',
  questionLabel: '题目',
  yourAnswerLabel: '你的原话',
  answerTruncated: '原话过长，只保存了前 4000 字',
  viaChat: '对话回答',
  viaCard: '卡片选择',
  tutorVerdictLabel: '导师判断',
  reasonLabel: '理由',
  misconceptionLabel: '误解',
  selfReportNote: '仅来自你的自述，还没用题目确认。',

  resultTitle: '诊断结果',
  resultReasonLearnerEnded: '你点了「结束诊断」，一共问了 {n} 题。',
  resultReasonMaxProbes: '已经问满 {max} 题，诊断到这里结束。',
  resultReasonAllCovered: '该问的知识点都问到了，一共问了 {n} 题。',
  resultReasonDone: '诊断已结束，一共问了 {n} 题。',
  resultRouteNext: '学习路线下一步再定。现在可以点开下面的知识点，看看每道题、你的原话和导师的理由。',
  resultGroupTitle: '{label}（{n} 个）',
  resultEmpty: '这次诊断没有记录任何知识点。',

  phase_intake: '了解目标',
  phase_diagnosing: '诊断中',
  phase_ready_for_blueprint: '诊断已完成',
  phase_blueprint_draft: '路线草稿',
  phase_confirmed: '已确认',

  status_shown: '会',
  status_partial: '部分会',
  status_gap: '还不会',
  status_misconception: '有误解',
  status_claimed: '只有自述',
  status_unprobed: '还没问',

  kind_explain: '解释',
  kind_apply: '应用',
  kind_predict: '预测',
  kind_compare: '对比',
  kind_choice: '选择',
  kind_self_rate: '自评',

  verdict_solid: '会',
  verdict_partial: '部分会',
  verdict_gap: '还不会',
  verdict_misconception: '有误解',
  verdict_skipped: '跳过',
  verdict_claimed: '只有自述',

  askCardTitle: '诊断提问',
  askToolSummary: '已出一道诊断题',
  askToolSummarySeq: '出了第 {n} 题',
  askPreparing: '正在出题…',
  askSubmitError: '提交回答失败',
  askAnswered: '已作答',
  askWaiting: '可在下方对话回复，有选项时也可直接点击',
  judgeCardTitle: '已记录判断',
  judgeNotRecorded: '未记录',
  judgeDowngraded: '自评先记为「只有自述」，需通过提问确认。',
  choiceDowngraded: '这道选择题改记为「部分会」，因为选项作答未体现推理过程。',
}

export type Copy = CopyMap

export function normalizeLocale(tag: unknown): Locale {
  if (typeof tag === 'string' && /^zh\b|^zh[-_]/i.test(tag.trim())) return 'zh'
  return 'en'
}

function detectBrowserLocale(): Locale {
  const nav = typeof navigator !== 'undefined' ? navigator.language : ''
  const doc = typeof document !== 'undefined' ? document.documentElement?.lang ?? '' : ''
  return normalizeLocale(nav || doc)
}

let activeLocale: Locale = detectBrowserLocale()
const localeListeners = new Set<() => void>()

function publishLocale(next: Locale): void {
  if (next === activeLocale) return
  activeLocale = next
  for (const listener of [...localeListeners]) listener()
}

export function getLocale(): Locale {
  return activeLocale
}

export function setLocale(next: Locale): void {
  publishLocale(next)
}

export function getText(locale: Locale = activeLocale): Copy {
  return locale === 'zh' ? ZH : EN
}

export function useLocale(): Locale {
  return useSyncExternalStore(
    (listener) => {
      localeListeners.add(listener)
      return () => {
        localeListeners.delete(listener)
      }
    },
    getLocale,
    getLocale,
  )
}

export function useText(): Copy {
  return getText(useLocale())
}

export function phaseLabel(copy: Copy, phase: GoalPhase): string {
  switch (phase) {
    case 'intake': return copy.phase_intake
    case 'diagnosing': return copy.phase_diagnosing
    case 'ready-for-blueprint': return copy.phase_ready_for_blueprint
    case 'blueprint-draft': return copy.phase_blueprint_draft
    case 'confirmed': return copy.phase_confirmed
  }
}

export function statusLabel(copy: Copy, status: ConceptStatus): string {
  switch (status) {
    case 'shown': return copy.status_shown
    case 'partial': return copy.status_partial
    case 'gap': return copy.status_gap
    case 'misconception': return copy.status_misconception
    case 'claimed': return copy.status_claimed
    case 'unprobed': return copy.status_unprobed
  }
}

export function kindLabel(copy: Copy, kind: ProbeKind): string {
  switch (kind) {
    case 'explain': return copy.kind_explain
    case 'apply': return copy.kind_apply
    case 'predict': return copy.kind_predict
    case 'compare': return copy.kind_compare
    case 'choice': return copy.kind_choice
    case 'self-rate': return copy.kind_self_rate
  }
}

export function verdictLabel(copy: Copy, verdict: Verdict): string {
  switch (verdict) {
    case 'solid': return copy.verdict_solid
    case 'partial': return copy.verdict_partial
    case 'gap': return copy.verdict_gap
    case 'misconception': return copy.verdict_misconception
    case 'skipped': return copy.verdict_skipped
    case 'claimed': return copy.verdict_claimed
  }
}

/**
 * 把文案模板里的 `{key}` 换成对应的值。用函数做替换，知识点名称等值里的 `$` 不会被当成特殊写法；
 * 填进去的值也不会被再次替换。
 */
function fill(template: string, values: Readonly<Record<string, string | number>>): string {
  return template.replace(/\{(\w+)\}/g, (whole: string, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : whole,
  )
}

export function askToolSummaryLabel(copy: Copy, seq: number | undefined): string {
  return seq !== undefined ? fill(copy.askToolSummarySeq, { n: seq }) : copy.askToolSummary
}

/** 字段标签后的冒号按语言来：「题目：」「Question:」。 */
export function fieldLabel(copy: Copy, label: string): string {
  return fill(copy.fieldFormat, { label })
}

/** 诊断进度：「已问 N 题 · 最多 M 题」（不写成分数或百分比）。 */
export function progressLabel(copy: Copy, asked: number, max: number): string {
  return fill(copy.progressLabel, { n: asked, max })
}

/** 诊断结束原因的一句话。 */
export function resultReasonLabel(
  copy: Copy,
  reason: DiagnosisCompleteReason | undefined,
  asked: number,
  max: number,
): string {
  switch (reason) {
    case 'learner-ended': return fill(copy.resultReasonLearnerEnded, { n: asked })
    case 'max-probes': return fill(copy.resultReasonMaxProbes, { max })
    case 'all-covered': return fill(copy.resultReasonAllCovered, { n: asked })
    default: return fill(copy.resultReasonDone, { n: asked })
  }
}

/** 结果区分组标题：「还不会（2 个）」。 */
export function groupTitleLabel(copy: Copy, status: ConceptStatus, count: number): string {
  return fill(copy.resultGroupTitle, { label: statusLabel(copy, status), n: count })
}

/** 「先不问：它要用到的「X」、「Y」你还没学过。」——只是暂时不问的说明，不是「还不会」的判定。 */
export function blockedNoteLabel(copy: Copy, prerequisiteNames: readonly string[]): string {
  const names = prerequisiteNames.map((name) => fill(copy.quotedName, { name })).join(copy.listSeparator)
  return fill(copy.blockedNote, { names })
}

/** 绑定宿主 `ctx.locale` 服务与 `locale/change` 事件，卸载时自动清理。 */
export function bindHostLocale(ctx: {
  get?(name: string): unknown
  on?(event: string, listener: (payload?: { readonly active?: string }) => void): () => void
}): () => void {
  const readHost = (): void => {
    try {
      const svc = ctx.get?.('locale') as HostLocaleService | undefined
      const active = svc?.getLocale?.()?.active
      if (typeof active === 'string' && active.length > 0) publishLocale(normalizeLocale(active))
    } catch {
      // 宿主没有挂载 locale 服务时保持浏览器语言
    }
  }
  readHost()
  let off: (() => void) | undefined
  try {
    off = ctx.on?.('locale/change', (payload) => {
      if (typeof payload?.active === 'string' && payload.active.length > 0) {
        publishLocale(normalizeLocale(payload.active))
      } else {
        readHost()
      }
    })
  } catch {
    off = undefined
  }
  return () => {
    off?.()
  }
}
