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
  returnToChat: 'Host chat',
  openMirror: 'Mirror view',
  openEmbedded: 'Split view',
  refresh: 'Refresh',

  // Intake form
  intakeTitle: 'What do you want to learn?',
  intakeHint: 'Tell the tutor your goal and brief background. The tutor will grill you one question at a time to map what you really know.',
  goalLabel: 'Learning goal',
  goalPlaceholder: 'e.g. HTTP caching, transformer attention, Rust ownership…',
  backgroundLabel: 'Background (optional, self-report)',
  backgroundPlaceholder: 'What you already know or have built',
  purposeLabel: 'Why learn this (optional)',
  purposePlaceholder: 'Project, interview, coursework, curiosity…',
  targetLevelLabel: 'Target depth (optional)',
  targetLevelPlaceholder: 'Conceptual overview, production fluency…',
  timeBudgetLabel: 'Time budget (optional)',
  timeBudgetPlaceholder: 'e.g. 30 min/day for 2 weeks',
  startButton: 'Start diagnosis',
  startingButton: 'Starting…',
  notPromptedNote: 'Goal saved. Send any message in the chat if the tutor did not wake automatically.',

  // Goal view & diagnosis
  progressLabel: 'Questions asked: {n} · at most {max}',
  endDiagnosis: 'End diagnosis',
  endingDiagnosis: 'Ending…',
  pendingBanner: 'Waiting for your answer',
  unjudgedBanner: 'Answer captured — tutor is evaluating…',
  replyInChatHint: 'Reply in the chat on the right, or pick an option on the question card.',
  tutorSilentNotice: 'The tutor’s last few replies didn’t record anything for the diagnosis. You can remind it in the chat to keep asking questions, or click “End diagnosis”.',
  conceptsTitle: 'Knowledge Map (Evidence-based)',
  conceptsEmpty: 'Waiting for the tutor to draft the initial concept map…',
  prerequisitesLabel: 'Prereqs',
  blockedNote: 'Not tested for now: it builds on {names}, which you don’t know yet.',
  quotedName: '“{name}”',
  listSeparator: ', ',
  evidenceEmpty: 'No recorded evidence yet.',
  fieldFormat: '{label}:',
  questionLabel: 'Question',
  yourAnswerLabel: 'Your answer',
  viaChat: 'chat',
  viaCard: 'card',
  tutorVerdictLabel: 'Tutor’s judgment',
  reasonLabel: 'Reason',
  misconceptionLabel: 'Misconception',
  selfReportNote: 'Self-report only — it doesn’t count as knowing it.',

  // Diagnosis result (no percentages, no scores)
  resultTitle: 'Diagnosis results',
  resultReasonLearnerEnded: 'You ended the diagnosis. Questions asked: {n}.',
  resultReasonMaxProbes: 'All {max} questions have been asked, so the diagnosis stopped here.',
  resultReasonAllCovered: 'Every concept has been asked about. Questions asked: {n}.',
  resultReasonDone: 'The diagnosis has finished. Questions asked: {n}.',
  resultRouteNext: 'Your learning route comes in the next step. For now, open any concept below to see each question, your own words, and why the tutor judged it that way.',
  resultGroupTitle: '{label} ({n})',
  resultEmpty: 'No concepts were recorded in this diagnosis.',

  // Phases
  phase_intake: 'Intake',
  phase_diagnosing: 'Diagnosing',
  phase_ready_for_blueprint: 'Diagnosis complete',
  phase_blueprint_draft: 'Blueprint draft',
  phase_confirmed: 'Confirmed',

  // Concept statuses (no percentages)
  status_shown: 'Demonstrated',
  status_partial: 'Partial',
  status_gap: 'Gap',
  status_misconception: 'Misconception',
  status_claimed: 'Self-reported',
  status_unprobed: 'Not tested yet',

  // Probe kinds
  kind_explain: 'Explain',
  kind_apply: 'Apply',
  kind_predict: 'Predict',
  kind_compare: 'Compare',
  kind_choice: 'Choice',
  kind_self_rate: 'Self-rate',

  // Judge verdicts
  verdict_solid: 'Solid',
  verdict_partial: 'Partial',
  verdict_gap: 'Gap',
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
  askWaiting: 'Answer in chat below or pick an option',
  judgeCardTitle: 'Diagnosis Recorded',
  judgeDowngraded: 'Self-rate recorded as Self-reported (never Demonstrated)',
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
  openMirror: '镜像布局',
  openEmbedded: '分栏布局',
  refresh: '刷新',

  intakeTitle: '你想学什么？',
  intakeHint: '写下目标和简短背景。导师会一次出一道追问题，摸清你真正会什么、卡在哪里。',
  goalLabel: '学习目标',
  goalPlaceholder: '例如：HTTP 缓存、Transformer 注意力机制、Rust 所有权…',
  backgroundLabel: '已有基础（选填，仅作自述）',
  backgroundPlaceholder: '已经会什么、做过什么',
  purposeLabel: '为什么学（选填）',
  purposePlaceholder: '做项目、面试、考试、兴趣…',
  targetLevelLabel: '想学到什么程度（选填）',
  targetLevelPlaceholder: '建立直觉、能写工程代码…',
  timeBudgetLabel: '时间预算（选填）',
  timeBudgetPlaceholder: '例如：每天 30 分钟，持续两周',
  startButton: '开始诊断',
  startingButton: '正在启动…',
  notPromptedNote: '目标已保存；如果导师没有自动开口，请在对话里发一句消息。',

  progressLabel: '已问 {n} 题 · 最多 {max} 题',
  endDiagnosis: '结束诊断',
  endingDiagnosis: '正在结束…',
  pendingBanner: '等待你的回答',
  unjudgedBanner: '已记录你的回答，导师正在评估…',
  replyInChatHint: '可以直接在右侧对话里回答，或点击题目卡片上的选项。',
  tutorSilentNotice: '导师最近几次回复都没有记录诊断。可以在对话里提醒它继续出题，或者点「结束诊断」。',
  conceptsTitle: '知识点状态（只基于真实回答）',
  conceptsEmpty: '等待导师建立初始知识点地图…',
  prerequisitesLabel: '前置',
  blockedNote: '暂不测：前置{names}还不会。',
  quotedName: '「{name}」',
  listSeparator: '、',
  evidenceEmpty: '还没有真实作答记录。',
  fieldFormat: '{label}：',
  questionLabel: '题目',
  yourAnswerLabel: '你的原话',
  viaChat: '对话回答',
  viaCard: '卡片选择',
  tutorVerdictLabel: '导师判定',
  reasonLabel: '理由',
  misconceptionLabel: '误解',
  selfReportNote: '只是自述，不算会。',

  resultTitle: '诊断结果',
  resultReasonLearnerEnded: '你点了「结束诊断」，一共问了 {n} 题。',
  resultReasonMaxProbes: '已经问满 {max} 题，诊断到这里结束。',
  resultReasonAllCovered: '每个知识点都问到了，一共问了 {n} 题。',
  resultReasonDone: '诊断已结束，一共问了 {n} 题。',
  resultRouteNext: '学习路线下一步再定。现在可以点开下面的知识点，看看每道题、你的原话和导师的理由。',
  resultGroupTitle: '{label}（{n} 个）',
  resultEmpty: '这次诊断没有记录任何知识点。',

  phase_intake: '了解目标',
  phase_diagnosing: '诊断追问中',
  phase_ready_for_blueprint: '诊断已完成',
  phase_blueprint_draft: '大纲草稿',
  phase_confirmed: '已确认',

  status_shown: '会',
  status_partial: '部分会',
  status_gap: '不会',
  status_misconception: '有误解',
  status_claimed: '只有自述',
  status_unprobed: '还没测',

  kind_explain: '解释',
  kind_apply: '应用',
  kind_predict: '预测',
  kind_compare: '对比',
  kind_choice: '选择',
  kind_self_rate: '自评',

  verdict_solid: '已证明会',
  verdict_partial: '部分会',
  verdict_gap: '不会',
  verdict_misconception: '有误解',
  verdict_skipped: '跳过',
  verdict_claimed: '只有自述',

  askCardTitle: '诊断提问',
  askToolSummary: '已出一道诊断题',
  askToolSummarySeq: '出了第 {n} 题',
  askPreparing: '正在出题…',
  askSubmitError: '提交回答失败',
  askAnswered: '已作答',
  askWaiting: '可在下方对话回复，或点击卡片选项',
  judgeCardTitle: '已记录诊断判断',
  judgeDowngraded: '自评题已按规则记为「只有自述」',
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

/** 结果区分组标题：「不会（2 个）」。 */
export function groupTitleLabel(copy: Copy, status: ConceptStatus, count: number): string {
  return fill(copy.resultGroupTitle, { label: statusLabel(copy, status), n: count })
}

/** 「暂不测：前置「X」、「Y」还不会。」——只是暂时不问的说明，不是「不会」的判定。 */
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
