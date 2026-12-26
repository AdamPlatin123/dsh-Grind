/** 预览用的假数据：几个学过的主题、一堂示范课、一份诊断到各个阶段的样子。 */
import { LOST_SAY } from '../../src/model/lecture/pointing.js'
import { BOARDS } from './boards.js'
import { deriveGoalView } from '../../src/model/derive.js'
import type { GoalView } from '../../src/model/derive.js'
import type { Cursor, LectureView, Segment } from '../../src/model/lecture/types.js'
import type { Blueprint, ConceptMap, Goal, Judgment, Probe } from '../../src/model/schema.js'
import type { StudyTopic } from '../../src/model/study.js'
// @ts-expect-error 脚本文件没有类型
import { ANSWER, LESSON } from '../e2e/lib/lecture-script.mjs'

const ago = (hours: number): string => new Date(Date.now() - hours * 3_600_000).toISOString()
export const SESSION = 's-now'

export const TOPICS: StudyTopic[] = [
  { sessionId: 's-1', title: '高等数学：极限和导数', locale: 'zh', mode: 'course', lastAt: ago(0.4), teach: null, review: null, course: { kind: 'review', phase: 'learning', total: 6, done: 2, next: { no: 3, title: '平均速度', started: true, taught: true } } },
  { sessionId: SESSION, title: 'CPU 是怎么从内存里取数据的', background: '会一点 Python', locale: 'zh', mode: 'teach', lastAt: ago(1), teach: { ready: true, finished: false, at: { part: 2, title: '沿着曲线往低处走' } }, review: null, course: null },
  { sessionId: 's-2', title: 'HTTP 缓存', locale: 'zh', mode: 'review', lastAt: ago(27), teach: null, review: { phase: 'blueprint-draft', answered: 12, pending: false }, course: null },
  { sessionId: 's-3', title: '导数的直觉：为什么切线的斜率就是变化率', locale: 'zh', mode: 'teach', lastAt: ago(70), teach: { ready: true, finished: true, at: { part: 4, title: '小结' } }, review: null, course: null },
  { sessionId: 's-4', title: 'Python 列表', locale: 'zh', mode: 'review', lastAt: ago(120), teach: null, review: { phase: 'diagnosing', answered: 3, pending: true }, course: null },
  { sessionId: 's-5', title: '光合作用', locale: 'zh', mode: 'teach', lastAt: ago(200), teach: { ready: true, finished: false, at: { part: 1, title: '叶子里的工厂' } }, review: null, course: null },
  { sessionId: 's-6', title: '供给和需求', locale: 'zh', mode: 'teach', lastAt: ago(300), teach: { ready: true, finished: false }, review: null, course: null },
  { sessionId: 's-8', title: '我想学线性代数', locale: 'zh', mode: 'course', lastAt: ago(320), teach: null, review: null, course: { kind: 'long', phase: 'learning', total: 20, done: 4, next: { no: 5, title: '阶段测验一', started: false } } },
  { sessionId: 's-9', title: '我想学线性代数', locale: 'zh', mode: 'course', lastAt: ago(330), teach: null, review: null, course: { kind: 'long', phase: 'asking', total: 0, done: 0 } },
  { sessionId: 's-10', title: '概率统计期末', original: '明天考概率统计', pinned: true, locale: 'zh', mode: 'course', lastAt: ago(400), teach: null, review: null, course: { kind: 'review', phase: 'finished', total: 7, done: 7 } },
  { sessionId: 's-11', title: '梯度下降', away: true, locale: 'zh', mode: 'teach', lastAt: ago(500), teach: { ready: true, finished: true }, review: null, course: null },
  { sessionId: 's-7', title: '罗马共和国为什么变成帝国', locale: 'zh', mode: 'teach', lastAt: ago(800), teach: { ready: true, finished: true }, review: null, course: null },
]

/** 一段日子里每天学了多少。用固定的式子算，每次看都一样。 */
export const activity = (kind: string): { days: { date: string; steps: number; answers: number }[]; firstAt: string | null } => {
  if (kind === 'empty') return { days: [], firstAt: null }
  const days = Array.from({ length: 96 }, (_, i) => ({ i, on: ((i * 37) % 11) % (i < 40 ? 2 : 3) === 0 })).filter(({ on }) => on)
  return {
    days: days.map(({ i }) => { const day = new Date(Date.now() - i * 86_400_000); return { date: `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`, steps: (i * 13) % 47 + 3, answers: (i * 7) % 12 } }),
    firstAt: ago(24 * 95),
  }
}

interface Part { kind: 'lesson' | 'answer'; title: string; steps: Segment['steps']; last?: boolean }
const segment = (part: Part, seq: number, extra: Partial<Segment> = {}): Segment => ({ v: 1, id: `seg-${seq}`, sessionId: SESSION, seq, createdAt: ago(1), ...structuredClone(part), ...extra })
const [first, second] = LESSON as Part[]

export function lecture(kind: string): LectureView {
  const shown = BOARDS[kind]
  if (shown) { const rest = lecture('default'); return { lecture: { ...rest.lecture, cursor: { segmentId: 'seg-1', step: shown[0]!.steps.length - 1 } }, segments: shown } }
  const base = { v: 1 as const, sessionId: SESSION, topic: TOPICS[0]!.title, background: '会一点 Python', locale: 'zh' as const, createdAt: ago(1) }
  const at = (segmentId: string, step: number): Cursor => ({ segmentId, step })
  switch (kind) {
    case 'end': return { lecture: { ...base, cursor: at('seg-2', second!.steps.length - 1), finishedAt: ago(1) }, segments: [segment(first!, 1, { reply: null, repliedAfter: 1 }), segment(second!, 2, { last: true })] }
    case 'empty': return { lecture: { ...base, createdAt: ago(0.012) }, segments: [] }
    case 'ready': return { lecture: base, segments: [segment(first!, 1)] }
    case 'mid': return { lecture: { ...base, cursor: at('seg-1', 4) }, segments: [segment(first!, 1)] }
    // 这一步的画面没画出来
    case 'lost': { const part = segment(first!, 1); return { lecture: { ...base, cursor: at('seg-1', 3) }, segments: [{ ...part, lost: [3], steps: part.steps.map((step, i) => (i === 3 ? { say: LOST_SAY.zh } : step)) }] } }
    case 'ask': return { lecture: { ...base, cursor: at('seg-1', 6) }, segments: [segment(first!, 1)] }
    case 'answer': return { lecture: { ...base, cursor: at('seg-2', 1) }, segments: [segment(first!, 1, { reply: '每个数都要在总线上来回一趟', repliedAfter: 1 }), segment(ANSWER as Part, 2, { anchor: 'seg-1:6' }), segment(second!, 3)] }
    case 'plot': return { lecture: { ...base, cursor: at('seg-2', 4) }, segments: [segment(first!, 1, { reply: null, repliedAfter: 1 }), segment(second!, 2)] }
    default: return { lecture: { ...base, cursor: at('seg-2', 6) }, segments: [segment(first!, 1, { reply: '每个数都要在总线上来回一趟', repliedAfter: 1 }), segment(second!, 2)] }
  }
}

const said = (text: string) => ({ text, source: 'self-report' as const, by: 'learner' as const, at: ago(3) })
const GOAL: Goal = { v: 1, id: 'g-1', text: 'Python 列表', locale: 'zh', createdAt: ago(3), diagnosisEndedByLearner: false, intake: { background: said('学过一点 C'), purpose: said('写脚本处理表格'), targetLevel: said('能自己写'), timeBudget: said('每天一小时') } }
const MAP = {
  v: 1, goalId: 'g-1', rev: 1, updatedAt: ago(3),
  concepts: [
    { id: 'variables', label: '变量', summary: '名字指向一个值' }, { id: 'list-index', label: '列表下标', summary: '从 0 开始数' },
    { id: 'for-loop', label: 'for 循环', summary: '把每一项过一遍' }, { id: 'list-methods', label: '列表方法', summary: 'append、extend、pop' },
    { id: 'slice', label: '切片', summary: '取出连续的一段' }, { id: 'mutability', label: '可变与引用', summary: '两个名字可能指向同一个列表' }, { id: 'comprehension', label: '列表推导式', summary: '一行写出新列表' },
  ],
  edges: [{ from: 'variables', to: 'list-index' }, { from: 'list-index', to: 'for-loop' }, { from: 'list-index', to: 'slice' }, { from: 'variables', to: 'mutability' }, { from: 'for-loop', to: 'comprehension' }, { from: 'list-methods', to: 'mutability' }, { from: 'list-index', to: 'list-methods' }],
} as unknown as ConceptMap
const verdict = (value: string, reason: string, misconception?: string): Judgment => ({ verdict: value, reason, at: ago(2), ...(misconception ? { misconception } : {}) }) as unknown as Judgment
const probe = (seq: number, conceptId: string, kind: string, question: string, answer?: string, judgment?: Judgment, options?: string[]): Probe => ({
  v: 1, id: `p-${seq}`, goalId: 'g-1', seq, conceptIds: [conceptId], kind, question, sessionId: SESSION, intent: '', askedAt: ago(3), ...(options ? { options } : {}),
  ...(answer ? { answer: { text: answer, via: 'card', at: ago(2) } } : {}), ...(judgment ? { judgment } : {}),
}) as unknown as Probe
const ANSWERED: Probe[] = [
  probe(1, 'variables', 'explain', '`a = 3` 这一行做了什么？', '把名字 a 指到 3 上', verdict('solid', '说清了名字和值的关系')),
  probe(2, 'list-index', 'predict', '`a = [5, 6, 7]`，`a[1]` 是多少？', '5', verdict('gap', '下标从 0 开始，这里取到的是 6')),
  probe(3, 'for-loop', 'explain', 'for 循环遍历列表时，循环变量拿到的是什么？', '每一项的值', verdict('partial', '说对了大方向，没有提到顺序')),
  probe(4, 'list-methods', 'predict', '`a.append([1, 2])` 之后，a 多了几项？', '多了两项', verdict('misconception', 'append 只加一项', 'append 会把列表拆开加进去')),
  probe(5, 'mutability', 'predict', '`b = a` 之后改 b，a 会变吗？', '不会，b 是新的', verdict('gap', 'b 和 a 指向同一个列表')),
]
const PENDING = probe(6, 'slice', 'predict', '`a = [1, 2, 3, 4]`，`a[1:3]` 会得到什么？', undefined, undefined, ['`[1, 2, 3]`', '`[2, 3]`', '`[2, 3, 4]`', '说不准'])
const OPEN = probe(6, 'slice', 'explain', '`a = [1, 2, 3, 4]`，执行 `b = a[1:3]` 以后改 `b[0]`，`a` 会不会变？说说你的理由。')

const l = (id: string, title: string, minutes: number, conceptIds: string[], goal: string) => ({ id, title, minutes, conceptIds, goal })
const BLUEPRINT = {
  v: 1, goalId: 'g-1', rev: 1, author: 'tutor', changeNote: '先补下标和误解，再学循环', createdAt: ago(1),
  modules: [
    { id: 'm-1', title: '列表基础', lessons: [l('l-1', '下标从 0 开始', 40, ['list-index'], '能说出 a[0] 和 a[-1] 各取到哪一项'), l('l-2', 'append 和 extend', 45, ['list-methods'], '纠正误解：append 把整个列表当成一项放进去'), l('l-3', '切片取一段', 30, ['slice'], '能写出取中间三项的切片')] },
    { id: 'm-2', title: '引用和循环', lessons: [l('l-4', '两个名字，一个列表', 50, ['mutability'], '能预测改 b 会不会影响 a'), l('l-5', '用 for 遍历列表', 60, ['for-loop'], '能写出求和、找最大值'), l('l-6', '一行写出新列表', 35, ['comprehension'], '能把三行循环改成推导式')] },
  ],
} as unknown as Blueprint

export function review(kind: string): GoalView {
  const build = (goal: Goal, map: ConceptMap | undefined, probes: Probe[], blueprints: Blueprint[] = []): GoalView => deriveGoalView({ goal, map, probes, blueprints })
  const ended = { ...GOAL, diagnosisEndedByLearner: true } as Goal
  switch (kind) {
    case 'intake': return build({ ...GOAL, intake: { background: said('学过一点 C') } }, undefined, [])
    case 'mapping': return build(GOAL, undefined, [])
    case 'open': return build(GOAL, MAP, [...ANSWERED, OPEN])
    case 'judging': return build(GOAL, MAP, [...ANSWERED, { ...PENDING, answer: { text: '[2, 3]', via: 'card', at: ago(0) } } as unknown as Probe])
    case 'drafting': return build(ended, MAP, ANSWERED)
    case 'draft': return build(ended, MAP, ANSWERED, [BLUEPRINT])
    case 'confirmed': return build({ ...ended, confirmedBlueprintRev: 1 } as Goal, MAP, ANSWERED, [BLUEPRINT])
    default: return build(GOAL, MAP, [...ANSWERED, PENDING])
  }
}
