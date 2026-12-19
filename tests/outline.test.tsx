/**
 * M2 课程大纲：白板上的大纲区（`OutlineSection`）和对话里的大纲卡片（`TutorBlueprintToolView`）。
 * 纯函数直接测；界面用 `react-dom/server` 渲染成静态 HTML 核对，不需要 jsdom。
 * 编辑中、确认中、查看历史版本这些状态用 `initialUi` 直接给出；提示用模型里的 `blueprintView` 真实算出。
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, describe, expect, it, vi } from 'vitest'

import {
  countLabel, durationLabel, fill, getLocale, getText, outlineCountsLabel, setLocale, timeLabel,
} from '../src/client/text.js'
import { GoalBoard } from '../src/client/views/board.js'
import { OutlineSection } from '../src/client/views/outline.js'
import type { OutlineUi } from '../src/client/views/outline.js'
import {
  issueText, lessonCode, lessonMoveOp, moduleCode, moduleMinutes, moduleMoveOp, opRowId, warningTexts,
} from '../src/client/views/outline-ops.js'
import { readBlueprintCard } from '../src/client/views/toolview-helpers.js'
import { TutorBlueprintToolView } from '../src/client/views/toolviews.js'
import { applyLearnerOps, blueprintView } from '../src/model/blueprint.js'
import type { Issue } from '../src/model/blueprint.js'
import type { ConceptStatus, ConceptView, GoalView } from '../src/model/derive.js'
import type { Blueprint, Edge, Goal, LearnerOp } from '../src/model/schema.js'

const NOW = '2026-12-16T02:00:00.000Z'
const LATER = '2026-12-16T03:30:00.000Z'

type Modules = Blueprint['modules']
type Lesson = Modules[number]['lessons'][number]

const concept = (id: string, label: string, status: ConceptStatus): ConceptView =>
  ({ id, label, status, probeCount: 0, evidence: [] })
const CONCEPTS: readonly ConceptView[] = [
  concept('variables', '变量', 'shown'),
  concept('list-index', '列表下标', 'gap'),
  concept('for-loop', 'for 循环', 'partial'),
  concept('list-methods', '列表方法', 'misconception'),
]
const EDGES: readonly Edge[] = [{ from: 'list-index', to: 'for-loop' }]

const lesson = (id: string, title: string, minutes: number, conceptIds: string[], goal = ''): Lesson =>
  ({ id, title, minutes, conceptIds, goal })
const INDEX = lesson('l-index', '下标从 0 开始', 40, ['list-index'], '能说出 a[0] 和 a[-1] 各取到哪一项')
const METHODS = lesson('l-methods', 'append 和 extend', 45, ['list-methods'], '纠正误解：append 把整个列表当成一项放进去')
const LOOP = lesson('l-for', '用 for 遍历列表', 60, ['for-loop'])

/** 导师起草：先补下标和误解，再学循环（2 个模块 3 课，共 145 分钟，没有提示）。 */
const TUTOR_MODULES: Modules = [
  { id: 'm-lists', title: '列表基础', lessons: [INDEX, METHODS] },
  { id: 'm-loops', title: '循环', lessons: [LOOP] },
]
/** 学习者把循环挪到最前、删掉纠正误解那课：前置顺序和覆盖各出一条提示（2 课，共 100 分钟）。 */
const LEARNER_MODULES: Modules = [
  { id: 'm-loops', title: '循环', lessons: [LOOP] },
  { id: 'm-lists', title: '列表基础', lessons: [INDEX] },
]

const GOAL: Goal = {
  v: 1, id: 'g-1', text: '学会 Python 列表', locale: 'zh', createdAt: NOW, intake: {}, diagnosisEndedByLearner: true,
}
const record = (rev: number, author: Blueprint['author'], modules: Modules, changeNote: string, createdAt = NOW): Blueprint => ({
  v: 1, goalId: GOAL.id, rev, ...(rev > 1 ? { parentRev: rev - 1 } : {}), author, changeNote, modules, createdAt,
})
const V1 = record(1, 'tutor', TUTOR_MODULES, '先补下标和误解，再学循环')
const V2 = record(2, 'learner', LEARNER_MODULES, '先学循环', LATER)
const FALLBACK = record(1, 'fallback', TUTOR_MODULES, '程序根据诊断结果生成的路线草稿。')

function goalView(blueprints: readonly Blueprint[], phase?: GoalView['phase']): GoalView {
  const latest = blueprints.at(-1)
  const goal: Goal = phase === 'confirmed' && latest ? { ...GOAL, confirmedBlueprintRev: latest.rev } : GOAL
  return {
    goal,
    blueprint: blueprintView(blueprints, goal, { concepts: CONCEPTS, edges: EDGES }),
    phase: phase ?? (latest ? 'blueprint-draft' : 'ready-for-blueprint'),
    missingIntake: [], mapRev: 2, concepts: CONCEPTS, edges: EDGES, probes: [],
    pendingProbe: null, unjudgedProbe: null, probeCount: 6, maxProbes: 15,
    diagnosisComplete: true, diagnosisCompleteReason: 'learner-ended', nextFocus: null,
  }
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

function visibleText(html: string): string {
  return html.replace(/<[^>]+>/g, ' ')
}

/** 第一个带着某段属性文本的开始标签（属性顺序由 React 决定，所以只取标签再逐个核对）。 */
function openTag(html: string, tag: string, attr: string): string {
  const pattern = attr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = html.match(new RegExp(`<${tag}\\b[^>]*${pattern}[^>]*>`))
  expect(match, `<${tag} ${attr}>`).not.toBeNull()
  return match![0]
}

function outline(view: GoalView, locale: 'zh' | 'en', initialUi: Partial<OutlineUi> = {}): string {
  setLocale(locale)
  return renderToStaticMarkup(<OutlineSection sessionId="sess-1" view={view} initialUi={initialUi} />)
}

const initialLocale = getLocale()
afterAll(() => {
  setLocale(initialLocale)
})

describe('outline pure functions', () => {
  const modules: Modules = [
    { id: 'm-1', title: 'A', lessons: [lesson('l-a', 'a', 30, ['a']), lesson('l-b', 'b', 30, ['b'])] },
    { id: 'm-2', title: 'B', lessons: [lesson('l-c', 'c', 30, ['c'])] },
  ]
  const order = (next: Modules) => next.map((m) => `${m.id}:${m.lessons.map((l) => l.id).join(',')}`)
  const apply = (op: LearnerOp | null) => order(applyLearnerOps(modules, [op!]))

  it('numbers modules as M01 and lessons as 1.1, and adds up module minutes', () => {
    expect([moduleCode(0), moduleCode(9), lessonCode(0, 0), lessonCode(1, 2)]).toEqual(['M01', 'M10', '1.1', '2.3'])
    expect(moduleMinutes(TUTOR_MODULES[0]!)).toBe(85)
  })

  it('turns lesson moves into learner ops, crossing into the next or previous module at the edges', () => {
    expect(lessonMoveOp(modules, 'l-b', 'up')).toEqual({ op: 'move-lesson', lessonId: 'l-b', toModuleId: 'm-1', index: 0 })
    expect(lessonMoveOp(modules, 'l-a', 'down')).toEqual({ op: 'move-lesson', lessonId: 'l-a', toModuleId: 'm-1', index: 1 })
    // 模块底部再下移 → 下一个模块开头；模块顶上再上移 → 上一个模块末尾
    expect(lessonMoveOp(modules, 'l-b', 'down')).toEqual({ op: 'move-lesson', lessonId: 'l-b', toModuleId: 'm-2', index: 0 })
    expect(lessonMoveOp(modules, 'l-c', 'up')).toEqual({ op: 'move-lesson', lessonId: 'l-c', toModuleId: 'm-1', index: 2 })
    // 第一课再上移、最后一课再下移、找不到的课：没有操作（按钮禁用）
    expect(lessonMoveOp(modules, 'l-a', 'up')).toBeNull()
    expect(lessonMoveOp(modules, 'l-c', 'down')).toBeNull()
    expect(lessonMoveOp(modules, 'missing', 'up')).toBeNull()
  })

  it('turns module moves into learner ops and stops at both ends', () => {
    expect(moduleMoveOp(modules, 'm-1', 'down')).toEqual({ op: 'move-module', moduleId: 'm-1', index: 1 })
    expect(moduleMoveOp(modules, 'm-2', 'up')).toEqual({ op: 'move-module', moduleId: 'm-2', index: 0 })
    expect(moduleMoveOp(modules, 'm-1', 'up')).toBeNull()
    expect(moduleMoveOp(modules, 'm-2', 'down')).toBeNull()
    expect(moduleMoveOp(modules, 'missing', 'down')).toBeNull()
  })

  it('produces moves that the server applies as exactly one step', () => {
    expect(apply(lessonMoveOp(modules, 'l-b', 'up'))).toEqual(['m-1:l-b,l-a', 'm-2:l-c'])
    expect(apply(lessonMoveOp(modules, 'l-a', 'down'))).toEqual(['m-1:l-b,l-a', 'm-2:l-c'])
    expect(apply(lessonMoveOp(modules, 'l-b', 'down'))).toEqual(['m-1:l-a', 'm-2:l-b,l-c'])
    // 模块里最后一课移走后，空模块由服务端去掉
    expect(apply(lessonMoveOp(modules, 'l-c', 'up'))).toEqual(['m-1:l-a,l-b,l-c'])
    expect(apply(moduleMoveOp(modules, 'm-2', 'up'))).toEqual(['m-2:l-c', 'm-1:l-a,l-b'])
    expect(apply(moduleMoveOp(modules, 'm-1', 'down'))).toEqual(['m-2:l-c', 'm-1:l-a,l-b'])
  })

  it('puts a rejected op on the row it touched', () => {
    expect(opRowId({ op: 'set-minutes', lessonId: 'l-a', minutes: 40 })).toBe('l-a')
    expect(opRowId({ op: 'move-lesson', lessonId: 'l-c', toModuleId: 'm-1', index: 2 })).toBe('l-c')
    expect(opRowId({ op: 'rename-module', moduleId: 'm-1', title: 'X' })).toBe('m-1')
  })

  it('writes durations as about 8 h 20 min, whole hours, and minutes under an hour', () => {
    const zh = getText('zh')
    const en = getText('en')
    expect(durationLabel(zh, 500, true)).toBe('约 8 小时 20 分')
    expect(durationLabel(zh, 45, true)).toBe('约 45 分钟')
    expect(durationLabel(zh, 120)).toBe('2 小时')
    expect(durationLabel(zh, 85)).toBe('1 小时 25 分')
    expect(durationLabel(en, 500, true)).toBe('about 8 h 20 min')
    expect(durationLabel(en, 45, true)).toBe('about 45 min')
    expect(durationLabel(en, 60)).toBe('1 h')
    expect(outlineCountsLabel(zh, 4, 13)).toBe('4 个模块 13 课')
    expect(outlineCountsLabel(en, 4, 13)).toBe('4 modules, 13 lessons')
    expect(outlineCountsLabel(en, 1, 1)).toBe('1 module, 1 lesson')
  })

  it('localizes every warning code with concept labels and lesson titles, never the English message', () => {
    const warnings: Issue[] = [
      { code: 'uncovered', path: 'modules', conceptId: 'list-methods', message: 'No lesson covers "list-methods".' },
      {
        code: 'prerequisite-order', path: 'modules[0].lessons[0].conceptIds[0]', conceptId: 'for-loop',
        prerequisiteId: 'list-index', lessonId: 'l-for', message: 'Teach prerequisite "list-index" earlier.',
      },
      { code: 'empty-lesson', path: 'modules[0].lessons[0].conceptIds', lessonId: 'l-index', message: 'Cover a concept.' },
      { code: 'shown-only', path: 'modules[0].lessons[0].conceptIds', lessonId: 'l-index', message: 'All demonstrated.' },
      { code: 'uncovered', path: 'modules', conceptId: 'gone', message: 'No lesson covers "gone".' },
      { code: 'something-new', path: 'modules', message: 'Some English text' },
    ]
    expect(warningTexts(getText('zh'), warnings, TUTOR_MODULES, CONCEPTS)).toEqual([
      '「列表方法」没有课覆盖（有误解）',
      '「for 循环」要先学的「列表下标」排得更晚',
      '「下标从 0 开始」这课没有知识点',
      '「下标从 0 开始」里的知识点你都已经会了',
      '大纲里有一处可能需要留意',
      '大纲里有一处可能需要留意',
    ])
    expect(warningTexts(getText('en'), warnings, TUTOR_MODULES, CONCEPTS)).toEqual([
      'No lesson covers “列表方法” (Misconception)',
      '“列表下标”, which “for 循环” builds on, comes later',
      '“下标从 0 开始” has no concepts',
      'You already showed you know everything in “下标从 0 开始”',
      'Part of this outline may need a look',
      'Part of this outline may need a look',
    ])
  })

  it('reads the warnings the server computes for a learner edit', () => {
    const { blueprint } = goalView([V1, V2])
    expect(blueprint?.warnings.map((w) => w.code)).toEqual(['prerequisite-order', 'uncovered'])
    expect(warningTexts(getText('zh'), blueprint!.warnings, LEARNER_MODULES, CONCEPTS)).toEqual([
      '「for 循环」要先学的「列表下标」排得更晚',
      '「列表方法」没有课覆盖（有误解）',
    ])
  })

  it('explains a rejected change by the field it touched', () => {
    const copy = getText('zh')
    const issue = (path: string): Issue => ({ code: 'too_big', path, message: 'Too big' })
    expect(issueText(copy, issue('ops[0].title'))).toBe(copy.issueTitle)
    expect(issueText(copy, issue('ops[2].minutes'))).toBe(copy.issueMinutes)
    expect(issueText(copy, issue('modules'))).toBe(copy.issueKeepOne)
    expect(issueText(copy, issue('ops[0].lessonId'))).toBe(copy.issueGeneric)
    expect(issueText(copy, undefined)).toBe(copy.issueGeneric)
  })

  it('reads the chat card from the saved result, the streamed arguments, or a failure', () => {
    const result = { ok: true, rev: 2, author: 'fallback', moduleCount: 2, lessonCount: 3, totalMinutes: 90, warningCount: 1 }
    expect(readBlueprintCard('result', undefined, result)).toEqual({
      state: 'saved', rev: 2, fallback: true, moduleCount: 2, lessonCount: 3, totalMinutes: 90, warningCount: 1,
    })
    expect(readBlueprintCard('start', { modules: TUTOR_MODULES }, undefined)).toEqual({ state: 'drafting', moduleCount: 2, lessonCount: 3 })
    expect(readBlueprintCard('start', { rev: 1, author: 'tutor', moduleCount: 4, lessonCount: 13, totalMinutes: 500, warningCount: null }, undefined))
      .toEqual({ state: 'drafting', moduleCount: 4, lessonCount: 13 })
    expect(readBlueprintCard('preparing', undefined, undefined)).toEqual({ state: 'drafting' })
    for (const failed of [undefined, { ok: false }, { ok: true }, { ok: true, rev: 0 }]) {
      expect(readBlueprintCard('result', undefined, failed)).toEqual({ state: 'failed' })
    }
  })
})

for (const locale of ['zh', 'en'] as const) {
  describe(`OutlineSection (${locale})`, () => {
    const copy = getText(locale)
    const meta = (...parts: string[]) => `data-dt2-outline-meta="">${esc(parts.join(' · '))}</p>`
    const minutes = (m: number) => esc(fill(copy.durationM, { m }))

    it('shows a quiet drafting line until the tutor’s first draft arrives', () => {
      expect(outline(goalView([]), locale)).toBe(
        `<section class="dt2-outline" data-dt2-outline="ready-for-blueprint"><h2 class="dt2-title">${esc(copy.outlineTitle)}</h2>`
        + `<p class="dt2-ol-drafting dt2-pulse" role="status">${esc(copy.outlineDrafting)}</p></section>`,
      )
    })

    it('renders the tutor draft: header bar, codes, goals, concept tags, minutes and module totals', () => {
      const html = outline(goalView([V1]), locale)
      const header = [fill(copy.outlineDraftRev, { rev: 1 }), copy.author_tutor, outlineCountsLabel(copy, 2, 3), durationLabel(copy, 145, true)]
      expect(header.join(' · ')).toBe(locale === 'zh'
        ? '草稿 v1 · 导师起草 · 2 个模块 3 课 · 约 2 小时 25 分'
        : 'Draft v1 · Drafted by the tutor · 2 modules, 3 lessons · about 2 h 25 min')
      expect(html).toContain(meta(...header))
      expect(html).toContain('<span class="dt2-ol-mod-code">M01</span>')
      expect(html).toContain('<span class="dt2-ol-mod-code">M02</span>')
      expect(html.indexOf('data-dt2-module="m-lists"')).toBeLessThan(html.indexOf('data-dt2-module="m-loops"'))
      expect(html).toContain(`class="dt2-ol-mod-title">列表基础</td><td class="dt2-ol-min">${esc(durationLabel(copy, 85))}</td>`)
      expect(html).toContain(`class="dt2-ol-mod-title">循环</td><td class="dt2-ol-min">${esc(durationLabel(copy, 60))}</td>`)
      expect(html).toContain(
        '<tr class="dt2-ol-lesson" data-dt2-lesson="l-index"><td class="dt2-ol-code">1.1</td>'
        + `<td class="dt2-ol-title"><span class="dt2-ol-lesson-title">下标从 0 开始</span><span class="dt2-ol-goal">${esc(INDEX.goal)}</span></td>`
        + '<td class="dt2-ol-tags"><span class="dt2-ol-tag" data-dt2-concept-tag="list-index">列表下标</span></td>'
        + `<td class="dt2-ol-min">${minutes(40)}</td></tr>`,
      )
      expect(html).toContain('<td class="dt2-ol-code">1.2</td>')
      expect(html).toContain(`<td class="dt2-ol-min">${minutes(45)}</td>`)
      // 没写目标的课不留空行
      expect(html).toContain('<td class="dt2-ol-code">2.1</td><td class="dt2-ol-title"><span class="dt2-ol-lesson-title">用 for 遍历列表</span></td>')
      // 只读：没有操作列和输入框；没有提示就不显示提示区；不是程序生成的就不显示骨架说明
      for (const marker of ['dt2-ol-actions', 'data-dt2-op=', '<input', 'data-dt2-warnings', 'data-dt2-fallback']) {
        expect(html).not.toContain(marker)
      }
      for (const action of ['edit-outline', 'open-replan', 'confirm-outline']) expect(html).toContain(`data-dt2-action="${action}"`)
      expect(html).toContain(`<summary>${esc(fill(copy.historyTitle, { n: 1 }))}</summary>`)
    })

    it('explains a program-generated draft above the table', () => {
      const html = outline(goalView([FALLBACK]), locale)
      expect(html).toContain(`<p class="dt2-ol-notice" data-dt2-fallback="">${esc(copy.fallbackNotice)}</p>`)
      expect(html.indexOf('data-dt2-fallback')).toBeLessThan(html.indexOf('<table'))
      expect(html).toContain(`${esc(fill(copy.outlineDraftRev, { rev: 1 }))} · ${esc(copy.author_fallback)} · `)
    })

    it('lists localized warnings as reminders that do not block confirming', () => {
      const view = goalView([V1, V2])
      const html = outline(view, locale)
      const notes = warningTexts(copy, view.blueprint!.warnings, LEARNER_MODULES, CONCEPTS)
      expect(notes).toHaveLength(2)
      expect(html).toContain(
        `data-dt2-warnings="2"><p class="dt2-line"><strong>${esc(copy.warningsTitle)}</strong> `
        + `<span class="dt2-muted">${esc(copy.warningsHint)}</span></p>`,
      )
      for (const note of notes) expect(html).toContain(`<li>${esc(note)}</li>`)
      expect(visibleText(html)).not.toMatch(/list-methods|for-loop|list-index|prerequisite|uncovered/)
      expect(openTag(html, 'button', 'data-dt2-action="confirm-outline"')).not.toContain('disabled')
      expect(html).toContain(meta(fill(copy.outlineDraftRev, { rev: 2 }), copy.author_learner, outlineCountsLabel(copy, 2, 2), durationLabel(copy, 100, true)))
    })

    it('edits in place: name and minute inputs, row actions, and an edit bar that saves only after a change', () => {
      const html = outline(goalView([V1]), locale, { editing: true })
      const input = (template: string, code: string) => openTag(html, 'input', `aria-label="${esc(fill(template, { code }))}"`)
      expect(input(copy.lessonTitleLabel, '1.1')).toContain('value="下标从 0 开始"')
      expect(input(copy.moduleTitleLabel, 'M01')).toContain('value="列表基础"')
      const mins = input(copy.minutesInputLabel, '1.1')
      for (const attr of ['type="number"', 'min="5"', 'max="120"', 'step="5"', 'value="40"']) expect(mins).toContain(attr)
      expect(html).toContain(`<th scope="col" class="dt2-ol-actions">${esc(copy.colActions)}</th>`)

      const button = (label: string, code: string) => openTag(html, 'button', `aria-label="${esc(`${label} ${code}`)}"`)
      // 第一课不能再上移、最后一课不能再下移；模块边界上的课可以跨模块移动
      expect(button(copy.moveUp, '1.1')).toContain('disabled=""')
      expect(button(copy.moveDown, '2.1')).toContain('disabled=""')
      expect(button(copy.moveDown, '1.2')).not.toContain('disabled')
      expect(button(copy.moveUp, '2.1')).not.toContain('disabled')
      expect(button(copy.moveUp, 'M01')).toContain('disabled=""')
      expect(button(copy.moveDown, 'M01')).not.toContain('disabled')
      expect(button(copy.deleteRow, '1.1')).not.toContain('disabled')
      expect(button(copy.deleteRow, 'M02')).not.toContain('disabled')

      expect(html).toContain('data-dt2-outline-bar="edit"')
      expect(html).not.toContain('data-dt2-outline-bar="view"')
      expect(openTag(html, 'button', 'data-dt2-action="save-version"')).toContain('disabled=""')
      expect(openTag(html, 'button', 'data-dt2-action="discard-edits"')).not.toContain('disabled')
      expect(openTag(html, 'input', `aria-label="${esc(copy.saveNoteLabel)}"`)).toContain('value=""')
      // 编辑中不能确认，也不能切换历史版本
      expect(html).not.toContain('data-dt2-action="confirm-outline"')
      expect(openTag(html, 'button', 'data-dt2-version="1"')).toContain('disabled=""')
    })

    it('renders the server preview of all pending ops and blocks replanning until they are saved or discarded', () => {
      const ops: LearnerOp[] = [
        { op: 'rename-lesson', lessonId: 'l-for', title: '遍历列表' },
        { op: 'set-minutes', lessonId: 'l-index', minutes: 30 },
      ]
      const preview = { ok: true as const, modules: applyLearnerOps(TUTOR_MODULES, ops), warnings: [], lessonCount: 3, totalMinutes: 135 }
      const html = outline(goalView([V1]), locale, { editing: true, ops, preview })
      expect(html).toContain(meta(fill(copy.outlineDraftRev, { rev: 1 }), copy.outlineEditing, outlineCountsLabel(copy, 2, 3), durationLabel(copy, 135, true)))
      expect(openTag(html, 'input', `aria-label="${esc(fill(copy.lessonTitleLabel, { code: '2.1' }))}"`)).toContain('value="遍历列表"')
      expect(openTag(html, 'input', `aria-label="${esc(fill(copy.minutesInputLabel, { code: '1.1' }))}"`)).toContain('value="30"')
      expect(html).toContain(`role="status">${esc(fill(copy.editPending, { n: 2 }))}</p>`)
      expect(openTag(html, 'button', 'data-dt2-action="save-version"')).not.toContain('disabled')
      expect(openTag(html, 'button', 'data-dt2-action="open-replan"')).toContain('disabled=""')
      expect(html).toContain(`data-dt2-replan-blocked="">${esc(copy.replanBlocked)}</span>`)
    })

    it('shows a rejected change right under its row, and other outcomes in one message line', () => {
      const html = outline(goalView([V1]), locale, { editing: true, rowError: { id: 'l-for', text: copy.issueMinutes } })
      const row = html.indexOf('data-dt2-lesson="l-for"')
      expect(row).toBeGreaterThan(0)
      expect(html.indexOf('data-dt2-row-error="l-for"')).toBeGreaterThan(row)
      expect(html).toContain(`role="alert">${esc(copy.issueMinutes)}</p>`)
      expect(html.match(/data-dt2-row-error=/g)).toHaveLength(1)

      const info = outline(goalView([V1]), locale, { message: { tone: 'info', text: copy.conflictNotice } })
      expect(info).toContain(`role="status" data-dt2-outline-message="info">${esc(copy.conflictNotice)}</p>`)
      const error = outline(goalView([V1]), locale, { message: { tone: 'error', text: copy.issueKeepOne } })
      expect(error).toContain(`role="alert" data-dt2-outline-message="error">${esc(copy.issueKeepOne)}</p>`)
    })

    it('opens a replan box for a request of up to 500 characters and sends only non-empty text', () => {
      const empty = outline(goalView([V1]), locale, { replanOpen: true })
      expect(empty).toContain('data-dt2-replan=""')
      expect(empty).toContain(`<span class="dt2-label">${esc(copy.replanLabel)}</span>`)
      expect(openTag(empty, 'textarea', 'dt2-ol-textarea')).toMatch(/maxlength="500"/i)
      expect(openTag(empty, 'button', 'data-dt2-action="send-replan"')).toContain('disabled=""')
      const filled = outline(goalView([V1]), locale, { replanOpen: true, replanText: '每课不超过 30 分钟' })
      expect(filled).toContain('每课不超过 30 分钟</textarea>')
      expect(openTag(filled, 'button', 'data-dt2-action="send-replan"')).not.toContain('disabled')
    })

    it('confirms in one inline step that mentions the open notes', () => {
      const html = outline(goalView([V1, V2]), locale, { confirming: true })
      expect(html).toContain('data-dt2-confirm-step=""')
      expect(html).toContain(`<p class="dt2-line">${esc(copy.confirmPrompt)}</p>`)
      expect(html).toContain(`<p class="dt2-muted">${esc(fill(copy.confirmWarnings, { n: 2 }))}</p>`)
      expect(html).toContain(`data-dt2-action="confirm-yes">${esc(copy.confirmYes)}</button>`)
      expect(html).toContain('data-dt2-action="confirm-cancel"')
      expect(html).not.toContain('data-dt2-action="confirm-outline"')
      const clean = outline(goalView([V1]), locale, { confirming: true })
      expect(clean).toContain('data-dt2-confirm-step=""')
      expect(clean).not.toContain('<p class="dt2-muted">')
    })

    it('turns the whole block read-only once confirmed, keeping the history', () => {
      const html = outline(goalView([V1, V2], 'confirmed'), locale)
      expect(html).toContain('data-dt2-outline="confirmed"')
      expect(html).toContain(meta(fill(copy.outlineConfirmedRev, { rev: 2 }), copy.author_learner, outlineCountsLabel(copy, 2, 2), durationLabel(copy, 100, true)))
      for (const marker of ['data-dt2-action=', 'data-dt2-op=', '<input', '<textarea', 'data-dt2-warnings', 'data-dt2-outline-bar']) {
        expect(html).not.toContain(marker)
      }
      expect(html).toContain('data-dt2-history=""')
    })

    it('lists versions newest first with author, local time, lessons, duration and note', () => {
      const html = outline(goalView([V1, V2]), locale)
      const line = (rev: number, author: string, at: string, lessons: number, total: number) =>
        [`v${rev}`, author, timeLabel(locale, at), countLabel(copy.countLessons, lessons), durationLabel(copy, total, true)].join(' · ')
      expect(html).toContain(`<summary>${esc(fill(copy.historyTitle, { n: 2 }))}</summary>`)
      expect(html.indexOf('data-dt2-version="2"')).toBeLessThan(html.indexOf('data-dt2-version="1"'))
      expect(html).toContain(
        `<span class="dt2-ol-version-line">${esc(line(2, copy.author_learner, LATER, 2, 100))}</span>`
        + '<span class="dt2-ol-version-note">先学循环</span>',
      )
      expect(html).toContain(`<span class="dt2-ol-version-line">${esc(line(1, copy.author_tutor, NOW, 3, 145))}</span>`)
      expect(openTag(html, 'button', 'data-dt2-version="2"')).toContain('aria-current="true"')
      expect(openTag(html, 'button', 'data-dt2-version="1"')).not.toContain('aria-current')
      if (locale === 'zh') expect(line(2, copy.author_learner, LATER, 2, 100)).toMatch(/^v2 · 你修改的 · .+ · 2 课 · 约 1 小时 40 分$/)
    })

    it('opens an older version read-only with a way back to the latest', () => {
      const html = outline(goalView([V1, V2]), locale, { viewing: V1 })
      expect(html).toContain(`data-dt2-viewing="1"><span>${esc(fill(copy.historyViewing, { rev: 1 }))}</span>`)
      expect(html).toContain(`data-dt2-action="back-to-latest">${esc(copy.backToLatest)}</button>`)
      expect(html).toContain(meta('v1', copy.author_tutor, outlineCountsLabel(copy, 2, 3), durationLabel(copy, 145, true)))
      expect(html).toContain('data-dt2-lesson="l-methods"')
      for (const action of ['edit-outline', 'confirm-outline', 'open-replan']) expect(html).not.toContain(`data-dt2-action="${action}"`)
      expect(html).not.toContain('data-dt2-warnings')
      expect(openTag(html, 'button', 'data-dt2-version="1"')).toContain('aria-current="true"')
    })

    it('sits between the result summary and the concept groups on the board, with no empty or leftover text', () => {
      setLocale(locale)
      const html = renderToStaticMarkup(<GoalBoard sessionId="sess-1" view={goalView([V1, V2])} />)
      const order = ['data-dt2-result-counts', 'data-dt2-outline="blueprint-draft"', 'data-dt2-result-groups'].map((m) => html.indexOf(m))
      expect(order.every((p) => p > 0)).toBe(true)
      expect([...order].sort((a, b) => a - b)).toEqual(order)
      expect(html).not.toContain('%')
      expect(html).not.toMatch(/<(strong|span|p|h2|h3|summary|li)( [^>]*)?><\/\1>/)
      const text = visibleText(html)
      expect(text).not.toMatch(/\{\w+\}/)
      expect(text).not.toMatch(/\b(undefined|null|NaN)\b/)
      expect(text).not.toMatch(/\d\s*\/\s*\d/)
      // 起草后地图又有变化、覆盖判断变回未完成时，仍然显示结果和大纲
      const reopened = renderToStaticMarkup(<GoalBoard sessionId="sess-1" view={{ ...goalView([V1]), diagnosisComplete: false }} />)
      expect(reopened).toContain('data-dt2-outline="blueprint-draft"')
      expect(reopened).not.toContain('data-dt2-action="end-diagnosis"')
    })
  })

  describe(`TutorBlueprintToolView (${locale})`, () => {
    const copy = getText(locale)
    const toolProps = { sessionId: 'sess-1', usePanelInfo: vi.fn(), useDocumentPortal: vi.fn(), useDocumentViewport: vi.fn() }
    const argsRaw = JSON.stringify({ expectedRev: 0, changeNote: '先补下标', modules: TUTOR_MODULES })
    const card = (phase: string, block: Record<string, unknown>) => {
      setLocale(locale)
      return renderToStaticMarkup(<TutorBlueprintToolView {...toolProps} phase={phase} block={block} onOpenBoard={vi.fn()} />)
    }
    const result = (text: string) => card('result', { call: { argsRaw }, content: [{ type: 'text', text }] })

    it('sums up a saved tutor draft and links to the board', () => {
      const html = result(JSON.stringify({
        ok: true, rev: 1, author: 'tutor', moduleCount: 4, lessonCount: 13, totalMinutes: 500,
        warnings: [], warningCount: 0, next: 'Explain the ordering in one or two sentences.',
      }))
      const title = [`${copy.bpCardDraft} v1`, outlineCountsLabel(copy, 4, 13), durationLabel(copy, 500, true)].join(' · ')
      expect(title).toBe(locale === 'zh'
        ? '大纲草稿 v1 · 4 个模块 13 课 · 约 8 小时 20 分'
        : 'Outline draft v1 · 4 modules, 13 lessons · about 8 h 20 min')
      expect(html).toContain('data-dt2-blueprint-card="saved"')
      expect(html).toContain(`data-dt2-blueprint-title="">${esc(title)}</p>`)
      expect(html).toContain(`<p class="dt2-muted">${esc(copy.bpCardNote)}</p>`)
      expect(html).toContain(`data-dt2-action="open-board">${esc(copy.viewOnBoard)}</button>`)
      expect(html).not.toContain('Explain the ordering')
    })

    it('names a program-generated draft and counts its notes', () => {
      const html = result(JSON.stringify({
        ok: true, rev: 1, author: 'fallback', moduleCount: 2, lessonCount: 3, totalMinutes: 90, warnings: [{}, {}], warningCount: 2,
      }))
      const title = [`${copy.author_fallback} v1`, outlineCountsLabel(copy, 2, 3), durationLabel(copy, 90, true), countLabel(copy.countNotes, 2)]
      if (locale === 'zh') expect(title.join(' · ')).toBe('程序生成的草稿 v1 · 2 个模块 3 课 · 约 1 小时 30 分 · 2 条提示')
      expect(html).toContain(`data-dt2-blueprint-title="">${esc(title.join(' · '))}</p>`)
      expect(html).toContain('data-dt2-action="open-board"')
    })

    it('shows a drafting line with module and lesson counts while the arguments stream in', () => {
      const html = card('start', { argsRaw })
      expect(html).toContain('data-dt2-blueprint-card="drafting"')
      expect(html).toContain(
        `role="status">${esc(copy.bpCardDrafting)}<span class="dt2-muted dt2-mono"> · ${esc(outlineCountsLabel(copy, 2, 3))}</span></p>`,
      )
      expect(html).not.toContain('data-dt2-action="open-board"')
      const fromRawInput = card('start', {
        presentation: { rawInput: { rev: 1, author: 'tutor', moduleCount: 4, lessonCount: 13, totalMinutes: 500, warningCount: null } },
      })
      expect(fromRawInput).toContain(
        `role="status">${esc(copy.bpCardDrafting)}<span class="dt2-muted dt2-mono"> · ${esc(outlineCountsLabel(copy, 4, 13))}</span></p>`,
      )
      expect(card('start', { argsRaw: '{"expectedRev":0,"modu' })).toContain(`role="status">${esc(copy.bpCardDrafting)}</p>`)
    })

    it('says the version did not pass the checks, without the English error', () => {
      const error = 'invalid-input: modules[0].lessons[0].conceptIds: Cover at least one concept in this lesson.'
      for (const text of [error, JSON.stringify({ ok: false, error })]) {
        const html = result(text)
        expect(html).toContain('data-dt2-blueprint-card="failed"')
        expect(html).toContain(`role="status">${esc(copy.bpCardFailed)}</p>`)
        for (const hidden of ['Cover at least one concept', 'invalid-input', 'data-dt2-action="open-board"']) {
          expect(html).not.toContain(hidden)
        }
      }
    })
  })
}
