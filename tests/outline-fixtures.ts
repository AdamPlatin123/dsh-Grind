/** 大纲测试共用的夹具：一份导师草稿（V1）、一份学习者改过的（V2）、一份程序骨架，以及按它们算出的 GoalView。 */
import { blueprintView } from '../src/model/blueprint.js'
import type { ConceptStatus, ConceptView, GoalView } from '../src/model/derive.js'
import type { Blueprint, Edge, Goal } from '../src/model/schema.js'

export const NOW = '2026-12-16T02:00:00.000Z'
export const LATER = '2026-12-16T03:30:00.000Z'

export type Modules = Blueprint['modules']
type Lesson = Modules[number]['lessons'][number]

const concept = (id: string, label: string, status: ConceptStatus): ConceptView =>
  ({ id, label, status, probeCount: 0, evidence: [] })
export const CONCEPTS: readonly ConceptView[] = [
  concept('variables', '变量', 'shown'),
  concept('list-index', '列表下标', 'gap'),
  concept('for-loop', 'for 循环', 'partial'),
  concept('list-methods', '列表方法', 'misconception'),
]
const EDGES: readonly Edge[] = [{ from: 'list-index', to: 'for-loop' }]

export const lesson = (id: string, title: string, minutes: number, conceptIds: string[], goal = ''): Lesson =>
  ({ id, title, minutes, conceptIds, goal })
export const INDEX = lesson('l-index', '下标从 0 开始', 40, ['list-index'], '能说出 a[0] 和 a[-1] 各取到哪一项')
export const METHODS = lesson('l-methods', 'append 和 extend', 45, ['list-methods'], '纠正误解：append 把整个列表当成一项放进去')
export const LOOP = lesson('l-for', '用 for 遍历列表', 60, ['for-loop'])

/** 导师起草：先补下标和误解，再学循环（2 个模块 3 课，共 145 分钟，没有提示）。 */
export const TUTOR_MODULES: Modules = [
  { id: 'm-lists', title: '列表基础', lessons: [INDEX, METHODS] },
  { id: 'm-loops', title: '循环', lessons: [LOOP] },
]
/** 学习者把循环挪到最前、删掉纠正误解那课：前置顺序和覆盖各出一条提示（2 课，共 100 分钟）。 */
export const LEARNER_MODULES: Modules = [
  { id: 'm-loops', title: '循环', lessons: [LOOP] },
  { id: 'm-lists', title: '列表基础', lessons: [INDEX] },
]

export const GOAL: Goal = {
  v: 1, id: 'g-1', text: '学会 Python 列表', locale: 'zh', createdAt: NOW, intake: {}, diagnosisEndedByLearner: true,
}
export const record = (rev: number, author: Blueprint['author'], modules: Modules, changeNote: string, createdAt = NOW): Blueprint => ({
  v: 1, goalId: GOAL.id, rev, ...(rev > 1 ? { parentRev: rev - 1 } : {}), author, changeNote, modules, createdAt,
})
export const V1 = record(1, 'tutor', TUTOR_MODULES, '先补下标和误解，再学循环')
export const V2 = record(2, 'learner', LEARNER_MODULES, '先学循环', LATER)
export const FALLBACK = record(1, 'fallback', TUTOR_MODULES, '程序根据诊断结果生成的路线草稿。')

export function goalView(blueprints: readonly Blueprint[], phase?: GoalView['phase']): GoalView {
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
