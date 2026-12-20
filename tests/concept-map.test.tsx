// @vitest-environment jsdom
/**
 * 知识点地图和大纲联动：把白板主体（`GoalBoard`）挂到 jsdom 里真的点。
 *
 * 布局照常用 `layoutGraph`，只在需要时换成「画不了图」的结果；断言只看节点、边和角色，不看坐标，布局算法可以随便换。
 * 试算和历史版本由假的 `fetch` 回，试算结果用宿主同一个 `applyLearnerOps` 算。
 */
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { LayoutResult } from '../src/client/board/layout.js'
import { layoutGraph } from '../src/client/board/layout.js'
import { fill, getLocale, getText, setLocale, statusLabel } from '../src/client/text.js'
import { GoalBoard } from '../src/client/views/board.js'
import { applyLearnerOps, blueprintStats } from '../src/model/blueprint.js'
import type { ConceptStatus, ConceptView, GoalView } from '../src/model/derive.js'
import type { Blueprint, Edge, Evidence, LearnerOp, Probe } from '../src/model/schema.js'
import { CONCEPTS, goalView, NOW, TUTOR_MODULES, V1, V2 } from './outline-fixtures.js'

const forced = vi.hoisted(() => ({ reason: null as 'too-narrow' | 'too-tangled' | null }))
vi.mock('../src/client/board/layout.js', async (importOriginal) => {
  const real = await importOriginal<typeof import('../src/client/board/layout.js')>()
  return {
    ...real,
    layoutGraph: vi.fn((...args: Parameters<typeof real.layoutGraph>): LayoutResult => {
      if (forced.reason === null) return real.layoutGraph(...args)
      const ids = args[0].map((node) => node.id)
      return { kind: 'list', reason: forced.reason, layers: [ids.slice(0, 2), ids.slice(2)] }
    }),
  }
})

const zh = getText('zh')

/* ------------------------------------------------------------- 夹具 */

const EVIDENCE: Evidence = {
  source: 'probe', id: 'p-1', conceptIds: ['for-loop'], kind: 'explain', verdict: 'partial', selfReport: false,
  question: 'for 循环会跑几次？', answer: { text: '大概三次吧', via: 'chat', at: NOW }, reason: '说不清结束条件', at: NOW,
}
const extra = (id: string, label: string, status: ConceptStatus, more: Partial<ConceptView> = {}): ConceptView =>
  ({ id, label, status, probeCount: 0, evidence: [], ...more })

/** 六种状态各一个，外加一个已归档的。大纲夹具 V1：1.1 列表下标、1.2 列表方法、2.1 for 循环。 */
const ALL: readonly ConceptView[] = [
  ...CONCEPTS.map((c) => (c.id === 'for-loop' ? { ...c, summary: '把每一项过一遍', evidence: [EVIDENCE] } : c)),
  extra('slicing', '切片', 'claimed'),
  extra('comprehension', '列表推导式', 'unprobed', { blockedBy: ['list-index'] }),
  extra('old-topic', '旧知识点', 'gap', { archived: true }),
]
const LINKS: readonly Edge[] = [
  { from: 'variables', to: 'list-index' },
  { from: 'list-index', to: 'for-loop' },
  { from: 'list-index', to: 'slicing' },
  { from: 'for-loop', to: 'comprehension' },
  { from: 'old-topic', to: 'for-loop' },
]
const withMap = (view: GoalView): GoalView => ({ ...view, concepts: ALL, edges: LINKS })
const PLANNED = withMap(goalView([V1]))

const PENDING: Probe = {
  v: 1, id: 'p-2', goalId: 'g-1', seq: 2, sessionId: 'sess-1', conceptIds: ['slicing'], kind: 'explain',
  question: 'a[1:3] 取到哪几项？', intent: 'check slicing', askedAt: NOW,
}
const DIAGNOSING: GoalView = {
  ...withMap(goalView([])), phase: 'diagnosing', diagnosisComplete: false, pendingProbe: PENDING,
}

/* ------------------------------------------------------------- 页面操作 */

let root: Root
let host: HTMLElement
const scrolls: { readonly target: Element; readonly options: ScrollIntoViewOptions }[] = []

const json = (body: unknown): Response => new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } })
const fakeFetch = vi.fn((url: string, init?: RequestInit): Promise<Response> => {
  if (url.includes('/blueprint?')) return Promise.resolve(json({ ok: true, blueprint: V1 satisfies Blueprint }))
  if (!url.endsWith('/blueprint/preview')) return Promise.reject(new Error(`没料到的请求 ${url}`))
  const { ops } = JSON.parse(String(init?.body)) as { ops: LearnerOp[] }
  const modules = applyLearnerOps(TUTOR_MODULES, ops)
  return Promise.resolve(json({ ok: true, modules, warnings: [], ...blueprintStats(modules) }))
})

async function mount(view: GoalView): Promise<void> {
  await act(async () => { root.render(<GoalBoard sessionId="sess-1" view={view} />) })
}

const find = <T extends HTMLElement>(selector: string, within: ParentNode = host): T | null => within.querySelector<T>(selector)
function get<T extends HTMLElement>(selector: string, within: ParentNode = host): T {
  const element = find<T>(selector, within)
  expect(element, selector).not.toBeNull()
  return element!
}
const all = (selector: string): HTMLElement[] => [...host.querySelectorAll<HTMLElement>(selector)]

async function click(selector: string, within: ParentNode = host): Promise<void> {
  const element = get<HTMLButtonElement>(selector, within)
  expect(element.disabled, `${selector} 应该能点`).toBe(false)
  await act(async () => {
    element.click()
    // 等假请求的回应落到界面上
    await new Promise((resolve) => { setTimeout(resolve, 5) })
  })
}
const press = (element: Element, key: string): Promise<void> =>
  act(async () => { element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true })) })

const action = (name: string): string => `[data-dt2-action="${name}"]`
const node = (id: string): string => `[data-dt2-node="${id}"]`
const lessonName = (id: string): string => `[data-dt2-lesson="${id}"] ${action('select-lesson')}`
const tag = (lesson: string, id: string): string => `[data-dt2-lesson="${lesson}"] [data-dt2-concept-tag="${id}"]`

const panel = () => find('[data-dt2-map-panel]')
const panelText = () => get('[data-dt2-map-panel]').textContent!
const position = (i: number, n: number): string => fill(zh.lessonPosition, { i, n })
const roles = () => Object.fromEntries(all('[data-dt2-node]').map((el) => [el.dataset.dt2Node, el.dataset.dt2NodeRole]))
const edgeRoles = () => Object.fromEntries(
  [...host.querySelectorAll('[data-dt2-edge]')].map((el) => [el.getAttribute('data-dt2-edge'), el.getAttribute('data-dt2-edge-role')]),
)
const linked = () => all('[data-dt2-lesson][data-dt2-linked]').map((el) => el.dataset.dt2Lesson)

const NO_ROLES = {
  variables: undefined, 'list-index': undefined, 'for-loop': undefined, 'list-methods': undefined, slicing: undefined, comprehension: undefined,
}
/** 选中讲 for 循环的课，或者选中 for 循环本身。 */
const FOR_LOOP_ROLES = {
  variables: 'prereq', 'list-index': 'prereq', 'for-loop': 'target', 'list-methods': 'dim', slicing: 'dim', comprehension: 'dim',
}

const initialLocale = getLocale()
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('fetch', fakeFetch)
  fakeFetch.mockClear()
  vi.mocked(layoutGraph).mockClear()
  forced.reason = null
  scrolls.length = 0
  // jsdom 没有 scrollIntoView
  Element.prototype.scrollIntoView = function scrollIntoView(this: Element, options?: boolean | ScrollIntoViewOptions): void {
    scrolls.push({ target: this, options: options as ScrollIntoViewOptions })
  }
  setLocale('zh')
  host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
})
afterEach(async () => {
  await act(async () => { root.unmount() })
  host.remove()
  Reflect.deleteProperty(Element.prototype, 'scrollIntoView')
  vi.unstubAllGlobals()
})
afterAll(() => setLocale(initialLocale))

/* ------------------------------------------------------------- 地图 */

for (const locale of ['zh', 'en'] as const) {
  describe(`the map itself (${locale})`, () => {
    const copy = getText(locale)
    beforeEach(async () => {
      setLocale(locale)
      await mount(PLANNED)
    })

    it('draws every active concept with its own glyph, and a legend of the statuses in use', async () => {
      const statuses = Object.fromEntries(all('[data-dt2-node]').map((el) => [el.dataset.dt2Node, el.dataset.dt2NodeStatus]))
      expect(statuses).toEqual({
        variables: 'shown', 'list-index': 'gap', 'for-loop': 'partial', 'list-methods': 'misconception', slicing: 'claimed', comprehension: 'unprobed',
      })
      const glyphs = all('[data-dt2-node]').map((el) => {
        const glyph = el.querySelector('[data-dt2-glyph]')!
        expect(glyph.getAttribute('data-dt2-glyph')).toBe(el.dataset.dt2NodeStatus)
        expect(glyph.classList.contains(`dt2-status-${el.dataset.dt2NodeStatus}`)).toBe(true)
        return glyph.innerHTML
      })
      expect(new Set(glyphs).size).toBe(6)

      const legend = () => all('[data-dt2-legend]').map((el) => [el.dataset.dt2Legend, el.textContent])
      const order: readonly ConceptStatus[] = ['shown', 'partial', 'gap', 'misconception', 'claimed', 'unprobed']
      expect(legend()).toEqual(order.map((status) => [status, statusLabel(copy, status)]))
      // 没出现的状态不进图例
      await mount(goalView([V1]))
      expect(legend().map(([status]) => status)).toEqual(['shown', 'partial', 'gap', 'misconception'])
    })

    it('leaves out archived concepts and the links that touch them', () => {
      expect(find(node('old-topic'))).toBeNull()
      expect(Object.keys(edgeRoles()).sort()).toEqual([
        'for-loop>comprehension', 'list-index>for-loop', 'list-index>slicing', 'variables>list-index',
      ])
    })

    it('names each node for screen readers, and keeps the links out of their way', () => {
      const label = (id: string) => get(node(id)).getAttribute('aria-label')
      expect(label('variables')).toBe(locale === 'zh' ? '变量，会' : '变量, Demonstrated')
      expect(label('for-loop')).toBe(locale === 'zh' ? 'for 循环，部分会，需要先会：列表下标' : 'for 循环, Partial, builds on: 列表下标')
      expect(get(node('for-loop')).title).toBe('for 循环')
      expect(get('.dt2-map-lines').getAttribute('aria-hidden')).toBe('true')
      expect(get('.dt2-map-canvas [role="group"]').getAttribute('aria-label')).toBe(copy.mapTitle)
      expect(get('[data-dt2-map]').textContent).toContain(copy.mapHintOutline)
      expect(get(action('walk-route')).textContent).toBe(copy.walkRoute)
    })

    it('explains the concept and lesson panels in the current language', async () => {
      await click(node('slicing'))
      expect(panelText()).toContain(copy.conceptNoLesson)
      expect(panelText()).toContain(copy.evidenceEmpty)
      await click(action('walk-route'))
      expect(panelText()).toContain(fill(copy.lessonPosition, { i: 1, n: 3 }))
      expect(panelText()).toContain(copy.whyTitle)
      expect(host.textContent).not.toMatch(/\{\w+\}|undefined|%/)
    })
  })
}

describe('selecting a concept', () => {
  beforeEach(() => mount(PLANNED))

  it('lights up its whole prerequisite chain and dims the rest; a second click clears it', async () => {
    expect(roles()).toEqual(NO_ROLES)
    expect(edgeRoles()['list-index>for-loop']).toBeNull()
    await click(node('for-loop'))
    expect(roles()).toEqual(FOR_LOOP_ROLES)
    expect(edgeRoles()).toEqual({
      'variables>list-index': 'on', 'list-index>for-loop': 'on', 'list-index>slicing': 'dim', 'for-loop>comprehension': 'dim',
    })
    expect(get(node('for-loop')).getAttribute('aria-pressed')).toBe('true')
    expect(get(node('list-index')).getAttribute('aria-pressed')).toBe('false')
    await click(node('for-loop'))
    expect(roles()).toEqual(NO_ROLES)
    expect(panel()).toBeNull()
  })

  it('shows its neighbours, lessons and recorded answers in the panel', async () => {
    await click(node('for-loop'))
    expect([panel()!.dataset.dt2MapPanel, panel()!.dataset.dt2PanelConcept]).toEqual(['concept', 'for-loop'])
    expect(panel()!.getAttribute('role')).toBe('region')
    expect(panel()!.getAttribute('aria-label')).toBe('for 循环')
    const chips = (selector: string) => [...panel()!.querySelectorAll<HTMLElement>(selector)].map((el) => el.textContent)
    expect(chips('button[data-dt2-panel-concept]')).toEqual(['列表下标', '列表推导式'])
    expect(chips('button[data-dt2-panel-lesson]')).toEqual(['2.1 用 for 遍历列表'])
    for (const text of ['把每一项过一遍', zh.status_partial, zh.prerequisitesLabel, zh.neededForLabel, zh.conceptLessonsLabel]) {
      expect(panelText()).toContain(text)
    }
    expect(get('[data-dt2-evidence="p-1"] [data-dt2-evidence-answer]', panel()!).textContent).toBe('大概三次吧')
  })

  it('walks to a neighbour from the panel without losing the keyboard focus', async () => {
    await click(node('for-loop'))
    await click('button[data-dt2-panel-concept="comprehension"]')
    expect(panel()!.dataset.dt2PanelConcept).toBe('comprehension')
    expect(panelText()).toContain('先不问：它要用到的「列表下标」还没掌握。')
    expect(roles()).toMatchObject({ comprehension: 'target', 'for-loop': 'prereq', 'list-index': 'prereq', variables: 'prereq' })
    expect(document.activeElement).toBe(panel())
  })

  it('highlights the lessons that teach it, from a node or from a tag in the table', async () => {
    await click(node('for-loop'))
    expect(linked()).toEqual(['l-for'])
    expect(get('[data-dt2-lesson-goal="l-index"]').classList.contains('dt2-ol-linked')).toBe(false)
    await click(tag('l-index', 'list-index'))
    expect(panel()!.dataset.dt2PanelConcept).toBe('list-index')
    expect(linked()).toEqual(['l-index'])
    // 目标那一行一起变色
    expect(get('[data-dt2-lesson-goal="l-index"]').classList.contains('dt2-ol-linked')).toBe(true)
    expect(get(tag('l-index', 'list-index')).getAttribute('aria-pressed')).toBe('true')
    await click(tag('l-index', 'list-index'))
    expect(panel()).toBeNull()
    expect(linked()).toEqual([])
  })

  it('closes with the button or Escape, hands the focus back, and keeps that Escape from the host', async () => {
    const hostHears = vi.fn()
    document.addEventListener('keydown', hostHears)
    await click(node('for-loop'))
    await act(async () => { panel()!.focus() })
    await click(action('close-panel'))
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(get(node('for-loop')))

    await click(node('for-loop'))
    await press(get(node('variables')), 'Escape')
    expect(panel()).toBeNull()
    expect(hostHears).not.toHaveBeenCalled()
    // 没有选中时，Esc 照常归宿主
    await press(get(node('variables')), 'Escape')
    expect(hostHears).toHaveBeenCalledTimes(1)
    document.removeEventListener('keydown', hostHears)
  })

  it('treats a concept that was archived meanwhile as not selected', async () => {
    await click(node('slicing'))
    await mount({ ...PLANNED, concepts: ALL.map((c) => (c.id === 'slicing' ? { ...c, archived: true } : c)) })
    expect(panel()).toBeNull()
    expect(roles()).toMatchObject({ variables: undefined, 'for-loop': undefined })
  })
})

describe('when the map can’t be drawn', () => {
  it.each([['too-narrow', zh.mapTooNarrow], ['too-tangled', zh.mapTooTangled]] as const)('lists concepts by level (%s)', async (reason, text) => {
    forced.reason = reason
    await mount(PLANNED)
    const map = get('[data-dt2-map]')
    expect(map.dataset.dt2Map).toBe('list')
    expect(map.textContent).toContain(text)
    expect(map.querySelector('.dt2-map-lines')).toBeNull()
    const levels = [...map.querySelectorAll('.dt2-map-list [role="group"]')]
    expect(levels.map((el) => el.getAttribute('aria-label'))).toEqual(['第 1 层', '第 2 层'])
    expect(levels[0]!.querySelectorAll('[data-dt2-node]')).toHaveLength(2)
    await click(node('for-loop'))
    expect(roles()).toEqual(FOR_LOOP_ROLES)
    expect(panel()!.dataset.dt2PanelConcept).toBe('for-loop')
  })
})

describe('while diagnosing', () => {
  it('marks the concept being asked about, and offers no route yet', async () => {
    await mount(DIAGNOSING)
    expect(all('[data-dt2-node-asking]').map((el) => el.dataset.dt2Node)).toEqual(['slicing'])
    expect(get(node('slicing')).getAttribute('aria-label')).toBe('切片，只有自述，正在问，需要先会：列表下标')
    expect(get('[data-dt2-map]').textContent).toContain(zh.mapHintAnswers)
    expect(find(action('walk-route'))).toBeNull()
    await click(node('for-loop'))
    expect(panelText()).not.toContain(zh.conceptLessonsLabel)
    expect(panelText()).toContain('大概三次吧')
    // 有了大纲就不再催答，也不标「正在问」
    await mount({ ...PLANNED, diagnosisComplete: false, pendingProbe: PENDING })
    expect(all('[data-dt2-node-asking]')).toEqual([])
  })

  it('shows no map until there is an active concept', async () => {
    await mount({ ...DIAGNOSING, concepts: ALL.filter((c) => c.archived), pendingProbe: null })
    expect(find('[data-dt2-map]')).toBeNull()
  })
})

describe('refreshes and width', () => {
  it('keeps the selection and the drawing when a poll brings the same content in a new object', async () => {
    await mount(PLANNED)
    await click(node('for-loop'))
    const before = get(node('for-loop'))
    const drawn = vi.mocked(layoutGraph).mock.calls.length
    await mount(structuredClone(PLANNED))
    expect(get(node('for-loop'))).toBe(before)
    expect(roles()).toEqual(FOR_LOOP_ROLES)
    expect(panel()!.dataset.dt2PanelConcept).toBe('for-loop')
    expect(vi.mocked(layoutGraph).mock.calls).toHaveLength(drawn)
  })

  it('lays out for 640 px when the width is unknown, and follows the real width when it can be measured', async () => {
    const widths = () => vi.mocked(layoutGraph).mock.calls.map((call) => call[2])
    await mount(PLANNED)
    expect(new Set(widths())).toEqual(new Set([640]))

    let width = 500
    const notify: (() => void)[] = []
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: () => void) { notify.push(callback) }
      observe(): void {}
      disconnect(): void {}
    })
    const measured = vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(() => width)
    const resize = (next: number): Promise<void> => act(async () => {
      width = next
      for (const run of notify) run()
    })
    // 收起再展开，重新量
    await click(action('toggle-map'))
    await click(action('toggle-map'))
    expect(widths().at(-1)).toBe(500)
    const drawn = widths().length
    await resize(500)
    // 白板被藏起来时量到 0，不重画
    await resize(0)
    expect(widths()).toHaveLength(drawn)
    await resize(320)
    expect(widths().at(-1)).toBe(320)
    measured.mockRestore()
  })
})

/* ------------------------------------------------------------- 和大纲联动 */

describe('selecting a lesson', () => {
  beforeEach(() => mount(PLANNED))

  it('explains it under its row and lights up its concepts on the map; a second click clears it', async () => {
    await click(lessonName('l-for'))
    expect(roles()).toEqual(FOR_LOOP_ROLES)
    // 课里的知识点是目标，但点中的是课
    expect(get(node('for-loop')).getAttribute('aria-pressed')).toBe('false')
    expect(linked()).toEqual(['l-for'])
    expect([panel()!.dataset.dt2MapPanel, panel()!.dataset.dt2PanelLesson]).toEqual(['lesson', 'l-for'])
    const why = get('[data-dt2-lesson-why="l-for"]').textContent!
    expect(why).toContain(zh.whyTitle)
    expect(why).toContain('列表下标（1.1 讲）')
    expect(panelText()).toContain('列表下标（1.1 讲）')
    await click(lessonName('l-for'))
    expect(find('[data-dt2-lesson-why]')).toBeNull()
    expect(panel()).toBeNull()
    expect(roles()).toEqual(NO_ROLES)
  })

  it('dims nothing for a lesson without concepts', async () => {
    const modules = [{ ...TUTOR_MODULES[0]!, lessons: [{ ...TUTOR_MODULES[0]!.lessons[0]!, conceptIds: [] }] }, TUTOR_MODULES[1]!]
    await mount(withMap(goalView([{ ...V1, modules }])))
    await click(lessonName('l-index'))
    expect(roles()).toEqual(NO_ROLES)
    expect(panelText()).toContain(zh.whyNoConcepts)
  })

  it('opens the map, scrolls to it and moves the focus to the panel from “show on map”', async () => {
    await click(lessonName('l-for'))
    await click(action('toggle-map'))
    expect(get('[data-dt2-map]').dataset.dt2Map).toBe('collapsed')
    expect(panel()).toBeNull()
    expect(all('[data-dt2-node]')).toEqual([])
    await click(action('show-on-map'))
    expect(get('[data-dt2-map]').dataset.dt2Map).toBe('graph')
    expect(document.activeElement).toBe(panel())
    expect(scrolls.map((s) => s.target)).toEqual([get('[data-dt2-map]')])
    expect(scrolls[0]!.options.behavior).toBe('smooth')
  })
})

describe('walking through the route', () => {
  beforeEach(() => mount(PLANNED))

  it('steps one lesson at a time, stops at both ends, and changes no data', async () => {
    await click(action('walk-route'))
    expect(document.activeElement).toBe(panel())
    expect(panelText()).toContain(position(1, 3))
    expect(get<HTMLButtonElement>(action('walk-prev')).disabled).toBe(true)
    expect(linked()).toEqual(['l-index'])
    await click(action('walk-next'))
    expect(panelText()).toContain(position(2, 3))
    expect(panelText()).toContain('1.2 append 和 extend')
    expect(linked()).toEqual(['l-methods'])
    await act(async () => { get(action('walk-next')).focus() })
    await click(action('walk-next'))
    expect(panelText()).toContain(position(3, 3))
    expect(get<HTMLButtonElement>(action('walk-next')).disabled).toBe(true)
    // 按钮到头禁用了，焦点留在面板上
    expect(document.activeElement).toBe(panel())
    await click(action('walk-prev'))
    expect(panelText()).toContain(position(2, 3))
    await act(async () => { panel()!.focus() })
    await press(panel()!, 'Escape')
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(get(action('walk-route')))
    expect(fakeFetch).not.toHaveBeenCalled()
  })

  it('goes from a concept to its lesson in the table', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    await click(node('for-loop'))
    await click('button[data-dt2-panel-lesson="l-for"]')
    expect(panel()!.dataset.dt2PanelLesson).toBe('l-for')
    expect(document.activeElement).toBe(get(lessonName('l-for')))
    // 系统设置了减少动态效果：直接跳过去，不平滑滚动
    expect(scrolls).toEqual([{ target: get('[data-dt2-lesson="l-for"]'), options: { block: 'center', behavior: 'auto' } }])
  })
})

describe('for screen readers', () => {
  it('announces only the position and the lesson name when stepping through lessons', async () => {
    await mount(PLANNED)
    await click(action('walk-route'))
    const live = () => [...panel()!.querySelectorAll('[aria-live="polite"]')]
    const before = live()
    expect(before.map((el) => el.textContent)).toEqual([position(1, 3), '1.1 下标从 0 开始'])
    expect(panel()!.closest('[aria-live]')).toBeNull()
    await act(async () => { get(action('walk-next')).focus() })
    await click(action('walk-next'))
    // 焦点留在按钮上；播报区还是原来的元素，只换了文字，读屏才会念
    expect(document.activeElement).toBe(get(action('walk-next')))
    expect(live().every((el, i) => el === before[i])).toBe(true)
    expect(live().map((el) => el.textContent)).toEqual([position(2, 3), '1.2 append 和 extend'])
  })
})

describe('when a background update removes what is selected', () => {
  const archive = (view: GoalView, id: string): GoalView =>
    ({ ...view, concepts: ALL.map((c) => (c.id === id ? { ...c, archived: true } : c)) })

  it('moves the focus from the panel to “walk through the route”', async () => {
    await mount(PLANNED)
    await click(lessonName('l-methods'))
    await act(async () => { get(action('close-panel')).focus() })
    // 新版本里没有这一课
    await mount(withMap(goalView([V1, V2])))
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(get(action('walk-route')))
  })

  it('moves it to “hide map” while there is no outline yet', async () => {
    await mount(DIAGNOSING)
    await click(node('list-methods'))
    await act(async () => { panel()!.focus() })
    await mount(archive(DIAGNOSING, 'list-methods'))
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(get(action('toggle-map')))
  })

  it('leaves the focus alone when it was not in the panel', async () => {
    await mount(PLANNED)
    await click(node('slicing'))
    await act(async () => { get(node('variables')).focus() })
    await mount(archive(PLANNED, 'slicing'))
    expect(panel()).toBeNull()
    expect(document.activeElement).toBe(get(node('variables')))
  })
})

describe('the map follows the outline on screen', () => {
  it('counts the lessons of the trial table while editing, and closes the panel when its lesson is deleted', async () => {
    await mount(PLANNED)
    await click(lessonName('l-methods'))
    expect(panelText()).toContain(position(2, 3))
    await click(action('edit-outline'))
    // 编辑时课名仍是输入框，标签不能点，只有高亮
    expect(find('[data-dt2-lesson="l-methods"] .dt2-ol-title input')).not.toBeNull()
    expect(find(`[data-dt2-outline] ${action('select-lesson')}`)).toBeNull()
    expect(find('button[data-dt2-concept-tag]')).toBeNull()
    expect(find('[data-dt2-lesson-why]')).toBeNull()
    expect(linked()).toEqual(['l-methods'])
    await click('[data-dt2-lesson-goal="l-for"] [data-dt2-op="delete"]')
    expect(panelText()).toContain(position(2, 2))
    await click('[data-dt2-lesson-goal="l-methods"] [data-dt2-op="delete"]')
    expect(panel()).toBeNull()
    expect(roles()).toEqual(NO_ROLES)
  })

  it('uses the lessons of the old version while one is open', async () => {
    await mount(withMap(goalView([V1, V2])))
    await click(lessonName('l-for'))
    expect(panelText()).toContain(position(1, 2))
    expect(panelText()).toContain('列表下标（排在后面的 2.1）')
    await click('[data-dt2-version="1"]')
    expect(get('[data-dt2-viewing]').dataset.dt2Viewing).toBe('1')
    expect(panelText()).toContain(position(3, 3))
    expect(panelText()).toContain('列表下标（1.1 讲）')
    await click(action('back-to-latest'))
    expect(panelText()).toContain(position(1, 2))
  })
})

describe('two boards at once', () => {
  it('keeps arrows, selection and scrolling inside each board', async () => {
    await act(async () => {
      root.render(<>
        <div data-board="main"><GoalBoard sessionId="sess-1" view={PLANNED} /></div>
        <div data-board="mirror"><GoalBoard sessionId="sess-1" view={PLANNED} /></div>
      </>)
    })
    const main = get('[data-board="main"]')
    const mirror = get('[data-board="mirror"]')
    const ids = [...host.querySelectorAll('marker')].map((el) => el.id)
    expect(new Set(ids).size).toBe(ids.length)
    await click(node('for-loop'), mirror)
    await click('button[data-dt2-panel-lesson="l-for"]', mirror)
    expect(scrolls.map((s) => mirror.contains(s.target))).toEqual([true])
    expect(find('[data-dt2-map-panel]', mirror)).not.toBeNull()
    expect(find('[data-dt2-map-panel]', main)).toBeNull()
  })
})
