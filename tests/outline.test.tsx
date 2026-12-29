/**
 * M2 课程大纲：白板上的大纲区（`OutlineSection`）和对话里的大纲卡片（`TutorBlueprintToolView`）。
 * 纯函数直接测；界面用 `react-dom/server` 渲染成静态 HTML 核对，不需要 jsdom。
 * 编辑中、确认中、查看历史版本这些状态用 `initialUi` 直接给出；提示用模型里的 `blueprintView` 真实算出。
 * 点击、输入、排队和版本冲突在 `outline-interaction.test.tsx`。
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'

import * as goalStore from '../src/client/goal-store.js'
import {
  countLabel, durationLabel, fill, getLocale, getText, outlineCountsLabel, setLocale, timeLabel,
} from '../src/client/text.js'
import { GoalBoard } from '../src/client/views/board.js'
import type { MapLink, Selection } from '../src/client/views/map-link.js'
import { OutlineSection } from '../src/client/views/outline.js'
import type { OutlineUi } from '../src/client/views/outline.js'
import {
  issueText, lessonCode, lessonMoveOp, moduleCode, moduleMinutes, moduleMoveOp, opRowId, warningTexts,
} from '../src/client/views/outline-ops.js'
import { readBlueprintCard } from '../src/client/views/toolview-helpers.js'
import { TutorBlueprintToolView } from '../src/client/views/toolviews.js'
import { applyLearnerOps } from '../src/model/blueprint.js'
import type { Issue } from '../src/model/blueprint.js'
import type { GoalView } from '../src/model/derive.js'
import type { LearnerOp } from '../src/model/schema.js'
import type { Modules } from './outline-fixtures.js'
import {
  CONCEPTS, FALLBACK, goalView, INDEX, LATER, LEARNER_MODULES, lesson, NOW, record, TUTOR_MODULES, V1, V2,
} from './outline-fixtures.js'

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

/** 只渲染行内代码的短文本（`InlineRichText`）外面都有一层 span。 */
const rich = (text: string): string => `<span class="dt2-rich-text">${esc(text)}</span>`

/** 一课在表格里的第一行，和紧跟着的第二行（目标；没有就是 null）。 */
function lessonRows(html: string, id: string): { first: string; second: string | null } {
  const match = html.match(new RegExp(
    `<tr [^>]*data-dt2-lesson="${id}"[^>]*>.*?</tr>(<tr [^>]*data-dt2-lesson-goal="${id}"[^>]*>.*?</tr>)?`, 's',
  ))
  expect(match, `data-dt2-lesson="${id}"`).not.toBeNull()
  const second = match![1] ?? null
  return { first: match![0].slice(0, match![0].length - (second?.length ?? 0)), second }
}

/** 固定的选中状态，只看渲染结果；点击联动在 `concept-map.test.tsx`。 */
const linkTo = (selection: Selection | null): MapLink =>
  ({ selection, jump: null, select: () => {}, toggle: () => {}, jumpTo: () => {} })
const IDLE = linkTo(null)

function outline(view: GoalView, locale: 'zh' | 'en', initialUi: Partial<OutlineUi> = {}, link = IDLE): string {
  setLocale(locale)
  return renderToStaticMarkup(<OutlineSection sessionId="sess-1" view={view} link={link} initialUi={initialUi} />)
}

/** 查看模式的课名：一个能选中这一课的按钮。 */
const lessonTitle = (title: string, pressed = false): string =>
  `<td class="dt2-ol-title"><button type="button" class="dt2-ol-pick" data-dt2-action="select-lesson" aria-pressed="${pressed}">`
  + `<span class="dt2-ol-lesson-title">${rich(title)}</span></button></td>`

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
    const result = { ok: true, goalId: 'g-1', rev: 2, author: 'fallback', moduleCount: 2, lessonCount: 3, totalMinutes: 90, warningCount: 1 }
    expect(readBlueprintCard('result', undefined, result)).toEqual({
      state: 'saved', goalId: 'g-1', rev: 2, fallback: true, moduleCount: 2, lessonCount: 3, totalMinutes: 90, warningCount: 1,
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

    it('shows the drafting line when no answer is awaiting judgment', () => {
      const html = outline(goalView([]), locale)
      expect(html).toContain('data-dt2-outline="ready-for-blueprint"')
      expect(html).toContain(`>${rich(copy.outlineTitle)}</h2>`)
      expect(html).toContain(`data-dt2-drafting="">${esc(copy.outlineDrafting)}</span>`)
      expect(html).toContain('role="status"')
      expect(html).toContain('dt2-building')
      expect(html).not.toContain('<button')
    })

    it('shows review of the last answer before drafting, with a draft notice taking precedence', () => {
      const ready = goalView([])
      const waiting: GoalView = {
        ...ready,
        unjudgedProbe: {
          v: 1, id: 'p-last', goalId: ready.goal.id, seq: 6, sessionId: 'sess-1', conceptIds: ['list-index'],
          kind: 'explain', question: 'Explain indexing', intent: 'Check', askedAt: NOW,
          answer: { text: 'Answer', via: 'chat', at: NOW },
        },
      }
      const html = outline(waiting, locale)
      expect(html).toContain(`data-dt2-drafting="">${esc(copy.outlineReviewing)}</span>`)
      expect(html).not.toContain(esc(copy.outlineDrafting))

      const notice = renderToStaticMarkup(
        <OutlineSection sessionId="sess-1" view={waiting} link={IDLE} draftNotice={copy.draftNotPrompted} />,
      )
      expect(notice).toContain(`data-dt2-draft-notice="">${esc(copy.draftNotPrompted)}</span>`)
      expect(notice).not.toContain(esc(copy.outlineReviewing))
      expect(notice).not.toContain(esc(copy.outlineDrafting))
      expect(notice).not.toContain('data-dt2-action="request-draft"')
    })

    it('offers to ask for a draft when the tutor is not running, without pretending it is working', () => {
      setLocale(locale)
      const idle = (draftNotice: string | null) => renderToStaticMarkup(
        <OutlineSection sessionId="sess-1" view={goalView([])} link={IDLE} tutorRunning={false} draftNotice={draftNotice} />,
      )
      const html = idle(null)
      expect(html).toContain(`data-dt2-draft-idle="">${esc(copy.outlineNotDrafted)}</span>`)
      expect(html).not.toContain('dt2-building')
      expect(html).not.toContain(esc(copy.outlineDrafting))
      expect(openTag(html, 'button', 'data-dt2-action="request-draft"')).not.toContain('disabled')
      expect(html).toContain(`>${esc(copy.requestDraft)}</button>`)
      if (locale === 'zh') expect([copy.outlineNotDrafted, copy.requestDraft]).toEqual(['导师还没有排路线。', '请导师排路线'])
      // 有说明时先显示说明，按钮照样给
      const noticed = idle(copy.draftNotPrompted)
      expect(noticed).toContain(`data-dt2-draft-notice="">${esc(copy.draftNotPrompted)}</span>`)
      expect(noticed).not.toContain(esc(copy.outlineNotDrafted))
      expect(noticed).toContain('data-dt2-action="request-draft"')
      // 白板把运行状态一路传下来
      const board = renderToStaticMarkup(<GoalBoard sessionId="sess-1" view={goalView([])} tutorRunning={false} />)
      expect(board).toContain('data-dt2-action="request-draft"')
      // 已经有大纲时不受影响
      const drafted = renderToStaticMarkup(<OutlineSection sessionId="sess-1" view={goalView([V1])} link={IDLE} tutorRunning={false} />)
      expect(drafted).not.toContain('data-dt2-action="request-draft"')
    })

    it('renders the tutor draft: header bar, codes, goals, concept tags, minutes and module totals', () => {
      const html = outline(goalView([V1]), locale)
      const header = [fill(copy.outlineDraftRev, { rev: 1 }), copy.author_tutor, outlineCountsLabel(copy, 2, 3), durationLabel(copy, 145, true)]
      expect(header.join(' · ')).toBe(locale === 'zh'
        ? '草稿 v1 · 导师起草 · 2 个模块 3 课 · 约 2 小时 25 分'
        : 'Draft v1 · Drafted by the tutor · 2 modules, 3 lessons · about 2 h 25 min')
      expect(html).toContain(meta(...header))
      expect(html).toContain('<span class="dt2-ol-mod-code">1</span>')
      expect(html).toContain('<span class="dt2-ol-mod-code">2</span>')
      expect(html.indexOf('data-dt2-module="m-lists"')).toBeLessThan(html.indexOf('data-dt2-module="m-loops"'))
      expect(html).toContain(`class="dt2-ol-mod-title">${rich('列表基础')}</td><td class="dt2-ol-min">${esc(durationLabel(copy, 85))}</td>`)
      expect(html).toContain(`class="dt2-ol-mod-title">${rich('循环')}</td><td class="dt2-ol-min">${esc(durationLabel(copy, 60))}</td>`)
      // 四列，列宽固定；一课两行：第一行课名、知识点、时长，第二行目标横跨后三列
      expect(html).toContain('<colgroup><col class="dt2-ol-col-code"/><col/><col class="dt2-ol-col-tags"/><col class="dt2-ol-col-min"/></colgroup>')
      expect(html.match(/<th scope="col"/g)).toHaveLength(4)
      const index = lessonRows(html, 'l-index')
      expect(index.first).toMatch(/<td class="dt2-ol-code" rowspan="2"><span class="dt2-ol-no">1\.1<\/span><\/td>/i)
      expect(index.first).toContain(
        lessonTitle('下标从 0 开始')
        + `<td><button type="button" class="dt2-ol-tag" data-dt2-concept-tag="list-index" aria-pressed="false">${rich('列表下标')}</button></td>`
        + `<td class="dt2-ol-min">${minutes(40)}</td></tr>`,
      )
      expect(index.second).toMatch(/<td colspan="3">/i)
      expect(index.second).toContain(`<p class="dt2-ol-goal">${rich(INDEX.goal)}</p></td></tr>`)
      expect(lessonRows(html, 'l-methods').first).toContain(`<td class="dt2-ol-min">${minutes(45)}</td>`)
      // 没写目标的课只有一行，不留空行
      const loop = lessonRows(html, 'l-for')
      expect(loop.first).toContain(
        `<td class="dt2-ol-code"><span class="dt2-ol-no">2.1</span></td>${lessonTitle('用 for 遍历列表')}`,
      )
      expect(loop.second).toBeNull()
      // 没有选中时，没有高亮，也没有「为什么排在这里」
      expect(html).not.toMatch(/data-dt2-linked|data-dt2-lesson-why|dt2-ol-linked/)
      // 只读：没有操作列和输入框；没有提示就不显示提示区；不是程序生成的就不显示骨架说明
      for (const marker of ['dt2-ol-actions', 'data-dt2-op=', '<input', 'data-dt2-warnings', 'data-dt2-fallback']) {
        expect(html).not.toContain(marker)
      }
      for (const action of ['edit-outline', 'open-replan', 'confirm-outline']) expect(html).toContain(`data-dt2-action="${action}"`)
      expect(html).toContain(`<summary>${esc(fill(copy.historyTitle, { n: 1 }))}</summary>`)
    })

    it('explains the selected lesson right under it, as one block with its goal row', () => {
      const html = outline(goalView([V1]), locale, {}, linkTo({ kind: 'lesson', id: 'l-index' }))
      const { first, second } = lessonRows(html, 'l-index')
      expect(first).toContain('class="dt2-ol-lesson dt2-ol-joined dt2-ol-linked dt2-ol-picked" data-dt2-lesson="l-index" data-dt2-linked=""')
      expect(first).toMatch(/<td class="dt2-ol-code" rowspan="3"><span class="dt2-ol-no">1\.1<\/span><\/td>/i)
      expect(first).toContain(lessonTitle('下标从 0 开始', true))
      expect(second).toContain('class="dt2-ol-lesson-goal dt2-ol-joined dt2-ol-linked dt2-ol-picked"')
      const why = html.slice(html.indexOf('data-dt2-lesson-why="l-index"'), html.indexOf('data-dt2-lesson="l-methods"'))
      expect(why).toMatch(/<td colspan="3">/i)
      expect(why).toContain(`<p class="dt2-why-title">${esc(copy.whyTitle)}</p>`)
      expect(why).toContain(`<dt>${esc(copy.whyCovers)}</dt>`)
      expect(why).toContain(`列表下标 <span class="dt2-badge dt2-status-gap">${esc(copy.status_gap)}</span>`)
      expect(why).toContain(`<dt>${esc(copy.prerequisitesLabel)}</dt><dd>${esc(copy.whyNoPrerequisites)}</dd>`)
      expect(why).toContain(`<dt>${esc(copy.whyLeadsTo)}</dt>`)
      expect(why).toContain(`<span class="dt2-mono">2.1</span> ${rich('用 for 遍历列表')}`)
      expect(visibleText(why)).toContain(esc(copy.showOnMap))
      expect(why).toContain('data-dt2-action="show-on-map"')
      expect(html.match(/data-dt2-lesson-why=/g)).toHaveLength(1)

      // 编辑时只跟着高亮，课名仍是输入框，标签不能点，也不展开说明
      const editing = outline(goalView([V1]), locale, { editingBaseRev: 1 }, linkTo({ kind: 'lesson', id: 'l-index' }))
      const row = lessonRows(editing, 'l-index')
      expect(row.first).toContain('data-dt2-linked=""')
      expect(row.first).toContain('<input')
      expect(row.second).toContain('<span class="dt2-ol-tag" data-dt2-concept-tag="list-index">')
      expect(editing).not.toMatch(/data-dt2-lesson-why|data-dt2-action="select-lesson"/)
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
      for (const note of notes) expect(html).toContain(`<li>${rich(note)}</li>`)
      expect(visibleText(html)).not.toMatch(/list-methods|for-loop|list-index|prerequisite|uncovered/)
      expect(openTag(html, 'button', 'data-dt2-action="confirm-outline"')).not.toContain('disabled')
      expect(html).toContain(meta(fill(copy.outlineDraftRev, { rev: 2 }), copy.author_learner, outlineCountsLabel(copy, 2, 2), durationLabel(copy, 100, true)))
    })

    it('edits in place: name and minute inputs, row actions, and an edit bar that saves only after a change', () => {
      const html = outline(goalView([V1]), locale, { editingBaseRev: 1 })
      const input = (template: string, code: string) => openTag(html, 'input', `aria-label="${esc(fill(template, { code }))}"`)
      expect(input(copy.lessonTitleLabel, '1.1')).toContain('value="下标从 0 开始"')
      expect(input(copy.moduleTitleLabel, 'M01')).toContain('value="列表基础"')
      const mins = input(copy.minutesInputLabel, '1.1')
      for (const attr of ['type="number"', 'min="5"', 'max="120"', 'step="5"', 'value="40"']) expect(mins).toContain(attr)
      // 编辑时三列：知识点列让给课名，标签和操作按钮进第二行，没写目标的课也有第二行
      expect(html).toContain('<colgroup><col class="dt2-ol-col-code"/><col/><col class="dt2-ol-col-min"/></colgroup>')
      expect(html.match(/<th scope="col"/g)).toHaveLength(3)
      for (const [id, code, tag] of [['l-index', '1.1', 'list-index'], ['l-for', '2.1', 'for-loop']] as const) {
        const { first, second } = lessonRows(html, id)
        expect(first).toContain('<input')
        expect(first).not.toMatch(/data-dt2-concept-tag|data-dt2-op=/)
        expect(second).toMatch(/<td colspan="2">/i)
        expect(second).toContain(`role="group" aria-label="${esc(`${copy.colConcepts} ${code}`)}"`)
        expect(second).toContain(`data-dt2-concept-tag="${tag}"`)
        expect(second).toContain(`role="group" aria-label="${esc(`${copy.colActions} ${code}`)}"`)
        expect(second!.match(/data-dt2-op="(up|down|delete)"/g)).toHaveLength(3)
      }
      expect(lessonRows(html, 'l-index').second).toContain(`<p class="dt2-ol-goal">${rich(INDEX.goal)}</p>`)
      expect(lessonRows(html, 'l-for').second).not.toContain('dt2-ol-goal"')
      expect(html).toContain(`role="group" aria-label="${esc(`${copy.colActions} M01`)}"`)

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
      const html = outline(goalView([V1]), locale, { editingBaseRev: 1, ops, preview })
      expect(html).toContain(meta(fill(copy.outlineDraftRev, { rev: 1 }), copy.outlineEditing, outlineCountsLabel(copy, 2, 3), durationLabel(copy, 135, true)))
      expect(openTag(html, 'input', `aria-label="${esc(fill(copy.lessonTitleLabel, { code: '2.1' }))}"`)).toContain('value="遍历列表"')
      expect(openTag(html, 'input', `aria-label="${esc(fill(copy.minutesInputLabel, { code: '1.1' }))}"`)).toContain('value="30"')
      expect(html).toContain(`role="status">${esc(fill(copy.editPending, { n: 2 }))}</p>`)
      expect(openTag(html, 'button', 'data-dt2-action="save-version"')).not.toContain('disabled')
      expect(openTag(html, 'button', 'data-dt2-action="open-replan"')).toContain('disabled=""')
      expect(html).toContain(`data-dt2-replan-blocked="">${esc(copy.replanBlocked)}</span>`)
    })

    it('shows a rejected change right under its row, and other outcomes in one message line', () => {
      const html = outline(goalView([V1]), locale, { editingBaseRev: 1, rowError: { id: 'l-for', text: copy.issueMinutes } })
      const row = html.indexOf('data-dt2-lesson-goal="l-for"')
      expect(row).toBeGreaterThan(0)
      expect(html.indexOf('data-dt2-row-error="l-for"')).toBeGreaterThan(row)
      expect(html).toMatch(/data-dt2-row-error="l-for"><td colspan="3">/i)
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
      const html = outline(goalView([V1, V2]), locale, { confirmingRev: 2 })
      expect(html).toContain('data-dt2-confirm-step="2"')
      expect(html).toContain(`<p class="dt2-line">${esc(copy.confirmPrompt)}</p>`)
      expect(html).toContain(`<p class="dt2-muted">${esc(fill(copy.confirmWarnings, { n: 2 }))}</p>`)
      expect(html).toContain(`data-dt2-action="confirm-yes">${esc(copy.confirmYes)}</button>`)
      expect(html).toContain('data-dt2-action="confirm-cancel"')
      expect(html).not.toContain('data-dt2-action="confirm-outline"')
      const clean = outline(goalView([V1]), locale, { confirmingRev: 1 })
      expect(clean).toContain('data-dt2-confirm-step="1"')
      expect(clean).not.toContain('<p class="dt2-muted">')
    })

    it('turns the whole block read-only once confirmed, keeping the history', () => {
      const html = outline(goalView([V1, V2], 'confirmed'), locale)
      expect(html).toContain('data-dt2-outline="confirmed"')
      expect(html).toContain(meta(fill(copy.outlineConfirmedRev, { rev: 2 }), copy.author_learner, outlineCountsLabel(copy, 2, 2), durationLabel(copy, 100, true)))
      for (const marker of ['data-dt2-op=', '<input', '<textarea', 'data-dt2-warnings', 'data-dt2-outline-bar']) {
        expect(html).not.toContain(marker)
      }
      // 剩下能点的只有课名，点了看它为什么排在这里
      const actions = [...html.matchAll(/data-dt2-action="([^"]+)"/g)].map((m) => m[1])
      expect(actions).toEqual(['select-lesson', 'select-lesson'])
      expect(html).toContain('data-dt2-history=""')
      // 接下来做什么写在最上面的结果卡里：去白板上听课。草稿阶段没有这张卡
      const board = (view: GoalView): string => renderToStaticMarkup(<GoalBoard sessionId="sess-1" view={view} />)
      const confirmed = board(goalView([V1, V2], 'confirmed'))
      expect(confirmed).toContain(`data-dt2-confirmed-note="">${esc(copy.confirmedNote)}</p>`)
      expect(confirmed).toContain(`data-dt2-action="go-teach">${esc(copy.goTeach)}</button>`)
      expect(confirmed.indexOf('data-dt2-action="go-teach"')).toBeLessThan(confirmed.indexOf('data-dt2-outline='))
      expect(board(goalView([V1, V2]))).not.toMatch(/data-dt2-confirmed-note|data-dt2-action="go-teach"/)
    })

    it('renders inline code in titles, goals and version notes, and keeps the raw text in edit inputs', () => {
      const modules: Modules = [{
        id: 'm-1', title: '认识 `list`', lessons: [lesson('l-1', '用 `a[0]` 取值', 30, ['list-index'], '能说出 `a[-1]` 取到哪一项')],
      }]
      const view = goalView([record(1, 'tutor', modules, '先学 `list`')])
      const html = outline(view, locale)
      expect(html).toContain('认识 <code>list</code>')
      expect(html).toContain('<span class="dt2-ol-lesson-title"><span class="dt2-rich-text">用 <code>a[0]</code> 取值</span></span>')
      expect(html).toContain('<p class="dt2-ol-goal"><span class="dt2-rich-text">能说出 <code>a[-1]</code> 取到哪一项</span></p>')
      expect(html).toContain('先学 <code>list</code>')
      expect(html).not.toContain('`')
      expect(html).not.toContain('<pre')

      const editing = outline(view, locale, { editingBaseRev: 1 })
      expect(editing).toContain('value="认识 `list`"')
      expect(editing).toContain('value="用 `a[0]` 取值"')
      expect(editing).toContain('能说出 <code>a[-1]</code> 取到哪一项')
    })

    it('lists versions newest first with author, local time, lessons, duration and note', () => {
      const html = outline(goalView([V1, V2]), locale)
      const line = (rev: number, author: string, at: string, lessons: number, total: number) =>
        [`v${rev}`, author, timeLabel(locale, at), countLabel(copy.countLessons, lessons), durationLabel(copy, total, true)].join(' · ')
      expect(html).toContain(`<summary>${esc(fill(copy.historyTitle, { n: 2 }))}</summary>`)
      expect(html.indexOf('data-dt2-version="2"')).toBeLessThan(html.indexOf('data-dt2-version="1"'))
      expect(html).toContain(
        `<span class="dt2-ol-version-line">${esc(line(2, copy.author_learner, LATER, 2, 100))}</span>`
        + `<span class="dt2-ol-version-note">${rich('先学循环')}</span>`,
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

    it('sits between the result and the concept map on the board, with no empty or leftover text', () => {
      setLocale(locale)
      const html = renderToStaticMarkup(<GoalBoard sessionId="sess-1" view={goalView([V1, V2])} />)
      const order = ['data-dt2-result-counts', 'data-dt2-outline="blueprint-draft"', 'data-dt2-map="graph"', 'data-dt2-result-groups']
        .map((m) => html.indexOf(m))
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
    afterEach(() => { vi.restoreAllMocks() })

    it('sums up a saved tutor draft and links to the board', () => {
      const html = result(JSON.stringify({
        ok: true, rev: 1, author: 'tutor', moduleCount: 4, lessonCount: 13, totalMinutes: 500,
        warnings: [], warningCount: 0, next: 'Explain the ordering in one or two sentences.',
      }))
      const title = [`${copy.bpCardDraft} v1`, outlineCountsLabel(copy, 4, 13), durationLabel(copy, 500, true)].join(' · ')
      expect(title).toBe(locale === 'zh'
        ? '学习路线 v1 · 4 个模块 13 课 · 约 8 小时 20 分'
        : 'Learning route v1 · 4 modules, 13 lessons · about 8 h 20 min')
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

    /** 一张存好的 v1 卡片，白板当前是 `view`。`owner` 是工具结果里写的目标，默认就是白板上这个。 */
    const savedCard = (
      author: 'tutor' | 'fallback', view: GoalView | null, owner: { readonly goalId?: string } = { goalId: 'g-1' },
    ): string => {
      vi.spyOn(goalStore, 'useGoalState').mockReturnValue({ view, tutorRunning: false, loading: false, error: null })
      return result(JSON.stringify({
        ok: true, ...owner, rev: 1, author, moduleCount: 2, lessonCount: 3, totalMinutes: 145, warningCount: 0,
      }))
    }
    const shown = (head: string, note: string): readonly [string, string] => {
      const title = [head, outlineCountsLabel(copy, 2, 3), durationLabel(copy, 145, true)].join(' · ')
      return [`data-dt2-blueprint-title="">${esc(title)}</p>`, `<p class="dt2-muted">${esc(note)}</p>`]
    }

    it('keeps a card as first written when the board shows another goal, or an older result names no goal', () => {
      const [title, note] = shown(`${copy.bpCardDraft} v1`, copy.bpCardNote)
      const owners: ReadonlyArray<{ readonly goalId?: string }> = [{ goalId: 'g-before-branching' }, {}]
      // 白板上的目标也有自己的 v1：一个已经确认，一个后面又有了新版本
      for (const view of [goalView([V1], 'confirmed'), goalView([V1, V2])]) {
        expect(savedCard('tutor', view)).not.toContain(note)
        for (const owner of owners) {
          const html = savedCard('tutor', view, owner)
          expect(html).toContain(title)
          expect(html).toContain(note)
          expect(html).toContain('data-dt2-action="open-board"')
        }
      }
    })

    it.each([['tutor', false], ['fallback', true]] as const)('keeps a saved %s card in step with the board', (author, fallback) => {
      const draftTitle = `${fallback ? copy.author_fallback : copy.bpCardDraft} v1`
      const first = fallback ? FALLBACK : V1
      const cases: ReadonlyArray<readonly [GoalView | null, readonly string[]]> = [
        // 就是最新草稿，或者白板状态读不到、还没有大纲：照刚写好的样子显示
        [goalView([first]), shown(draftTitle, copy.bpCardNote)],
        [null, shown(draftTitle, copy.bpCardNote)],
        [goalView([]), shown(draftTitle, copy.bpCardNote)],
        // 确认的就是这一版
        [goalView([first], 'confirmed'), shown(fill(copy.outlineConfirmedRev, { rev: 1 }), copy.bpCardConfirmed)],
        // 后面又有了新版本，不管新版本确认没有
        [goalView([first, V2]), shown(draftTitle, fill(copy.bpCardOutdated, { rev: 2 }))],
        [goalView([first, V2], 'confirmed'), shown(draftTitle, fill(copy.bpCardOutdated, { rev: 2 }))],
      ]
      for (const [view, expected] of cases) {
        const html = savedCard(author, view)
        for (const part of expected) expect(html).toContain(part)
        expect(html).toContain('data-dt2-blueprint-card="saved" data-dt2-rev="1"')
        expect(html).toContain('data-dt2-action="open-board"')
      }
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
