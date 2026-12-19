import { BlueprintSchema, LearnerOpsSchema } from './schema.js'
import type { Blueprint, Concept, ConceptStatus, Edge, Goal, LearnerOp } from './schema.js'
import { topologicalOrder } from './graph.js'

type Modules = Blueprint['modules']
interface MapView {
  readonly concepts: readonly (Concept & { readonly status: ConceptStatus })[]
  readonly edges: readonly Edge[]
}

export interface Issue {
  code: string
  path: string
  message: string
  /** 提示涉及的知识点、它的前置和课时，界面据此用标签和课名写本地化提示。 */
  conceptId?: string
  prerequisiteId?: string
  lessonId?: string
}

export function schemaIssues(
  issues: readonly { code: string; path: readonly PropertyKey[]; message: string }[],
  prefix = '',
): Issue[] {
  return issues.map(({ code, path, message }) => ({
    code,
    path: path.reduce<string>((out, part) => typeof part === 'number'
      ? `${out}[${part}]` : `${out ? out + '.' : ''}${String(part)}`, prefix) || '<root>',
    message,
  }))
}

export class BlueprintValidationError extends Error {
  constructor(readonly issues: Issue[]) {
    super(issues.map(({ path, message }) => `${path}: ${message}`).join('; '))
  }
}

export function requiresLesson(status: ConceptStatus): boolean {
  return status === 'gap' || status === 'partial' || status === 'misconception'
}

export function checkBlueprint(modules: unknown, view: MapView, author: Blueprint['author'] = 'tutor') {
  const errors: Issue[] = []
  const warnings: Issue[] = []
  const teaching = author === 'tutor' ? errors : warnings
  const parsed = BlueprintSchema.shape.modules.safeParse(modules)
  if (!parsed.success) return { errors: schemaIssues(parsed.error.issues, 'modules'), warnings }

  const active = new Map(view.concepts.filter(c => !c.archived).map(c => [c.id, c.status]))
  const first = new Map<string, { position: number; path: string; lessonId: string }>()
  const ids = new Set<string>()
  function register(id: string, path: string) {
    if (ids.has(id)) errors.push({ code: 'duplicate-id', path, message: `Module and lesson IDs must be unique. Duplicate "${id}".` })
    ids.add(id)
  }

  let position = 0
  for (const [i, module] of parsed.data.entries()) {
    register(module.id, `modules[${i}].id`)
    for (const [j, lesson] of module.lessons.entries()) {
      const path = `modules[${i}].lessons[${j}]`
      register(lesson.id, path + '.id')
      position++
      if (position === 41) errors.push({ code: 'too-many-lessons', path, message: 'Use at most 40 lessons in total.' })
      const conceptsPath = path + '.conceptIds'
      const lessonId = lesson.id
      if (!lesson.conceptIds.length) {
        teaching.push({ code: 'empty-lesson', path: conceptsPath, lessonId, message: 'Cover at least one concept in this lesson.' })
      } else if (lesson.conceptIds.every(id => active.get(id) === 'shown')) {
        warnings.push({ code: 'shown-only', path: conceptsPath, lessonId, message: 'All concepts were demonstrated. Consider merging or skipping this lesson.' })
      }
      for (const [k, id] of lesson.conceptIds.entries()) {
        const ref = `${conceptsPath}[${k}]`
        if (!active.has(id)) errors.push({ code: 'unknown-concept', path: ref, message: `Concept "${id}" is missing or archived.` })
        else if (!first.has(id)) first.set(id, { position, path: ref, lessonId })
      }
    }
  }
  for (const { from, to } of view.edges) {
    const a = first.get(from)
    const b = first.get(to)
    if (a && b && a.position >= b.position) {
      teaching.push({
        code: 'prerequisite-order', path: b.path, conceptId: to, prerequisiteId: from, lessonId: b.lessonId,
        message: `Teach prerequisite "${from}" in an earlier lesson than "${to}".`,
      })
    }
  }
  for (const [id, status] of active) {
    if (first.has(id) || status === 'shown') continue
    const target = requiresLesson(status) ? teaching : warnings
    target.push({ code: 'uncovered', path: 'modules', conceptId: id, message: `No lesson covers "${id}" (${status}).` })
  }
  return { errors, warnings }
}

const COPY = {
  zh: { join: '、', goal: (title: string) => `能用自己的话解释「${title}」。`, note: '程序根据诊断结果生成的路线草稿。' },
  en: { join: ', ', goal: (title: string) => `Explain ${title} in your own words.`, note: 'Program-generated draft based on the diagnosis.' },
}
export function fallbackChangeNote(goal: Goal): string { return COPY[goal.locale].note }

export function fallbackBlueprint(view: MapView & { readonly goal: Goal }): Modules {
  const copy = COPY[view.goal.locale]
  const ordered = topologicalOrder(view.concepts, view.edges)
  const depth = new Map<string, number>()
  const layers: (typeof ordered)[] = []
  for (const concept of ordered) {
    const parents = view.edges.filter(e => e.to === concept.id)
    const level = Math.max(0, ...parents.map(e => (depth.get(e.from) ?? -1) + 1))
    depth.set(concept.id, level)
    if (concept.status === 'shown') continue
    const layer = layers[level] ??= []
    layer.push(concept)
  }

  const modules: Modules = []
  for (const layer of layers) {
    if (!layer) continue
    if (modules.length < 8) modules.push({ id: `m-${modules.length + 1}`, title: '', lessons: [] })
    const module = modules.at(-1)!
    for (const { id, label } of layer) {
      const title = module.title ? module.title + copy.join + label : label
      if (title.length <= 120) module.title = title
      module.lessons.push({ id: `l-${id}`, title: label, minutes: 30, conceptIds: [id], goal: copy.goal(label) })
    }
  }
  if (modules.length) return modules

  // 全部已掌握时只留一课复习；建图前就结束时只能使用学习者原话，不编造知识点。
  const review = ordered[0]
  const title = review?.label ?? view.goal.text.slice(0, 120)
  return [{ id: 'm-1', title, lessons: [{
    id: review ? `l-${review.id}` : 'l-goal', title, minutes: 30,
    conceptIds: review ? [review.id] : [], goal: copy.goal(title),
  }] }]
}

/** index 是移除源项后在目标列表中的位置，从 0 开始。 */
export function applyLearnerOps(modules: Modules, ops: readonly LearnerOp[]): Modules {
  const parsed = LearnerOpsSchema.safeParse(ops)
  if (!parsed.success) throw new BlueprintValidationError(schemaIssues(parsed.error.issues, 'ops'))
  const result = structuredClone(modules)
  for (const [i, op] of parsed.data.entries()) {
    function invalid(field: string, message: string): never {
      throw new BlueprintValidationError([{ code: 'invalid-operation', path: `ops[${i}].${field}`, message }])
    }
    function insert<T>(items: T[], index: number, item: T) {
      if (index > items.length) invalid('index', 'Move index is out of range.')
      items.splice(index, 0, item)
    }
    if ('moduleId' in op) {
      const module = result.find(m => m.id === op.moduleId) ?? invalid('moduleId', `Unknown module "${op.moduleId}".`)
      if (op.op === 'rename-module') module.title = op.title
      else {
        result.splice(result.indexOf(module), 1)
        if (op.op === 'move-module') insert(result, op.index, module)
      }
    } else {
      const source = result.find(m => m.lessons.some(l => l.id === op.lessonId))
        ?? invalid('lessonId', `Unknown lesson "${op.lessonId}".`)
      const lesson = source.lessons.find(l => l.id === op.lessonId)!
      if (op.op === 'rename-lesson') lesson.title = op.title
      else if (op.op === 'set-minutes') lesson.minutes = op.minutes
      else {
        source.lessons.splice(source.lessons.indexOf(lesson), 1)
        if (op.op === 'move-lesson') {
          const target = result.find(m => m.id === op.toModuleId) ?? invalid('toModuleId', `Unknown module "${op.toModuleId}".`)
          insert(target.lessons, op.index, lesson)
        }
        if (!source.lessons.length) result.splice(result.indexOf(source), 1)
      }
    }
  }
  const checked = BlueprintSchema.shape.modules.safeParse(result)
  if (!checked.success) throw new BlueprintValidationError(schemaIssues(checked.error.issues, 'modules'))
  return result
}

export function blueprintStats(modules: Modules) {
  const lessons = modules.flatMap(m => m.lessons)
  return { lessonCount: lessons.length, totalMinutes: lessons.reduce((sum, l) => sum + l.minutes, 0) }
}

type Version = Pick<Blueprint, 'rev' | 'parentRev' | 'author' | 'changeNote' | 'createdAt'> & ReturnType<typeof blueprintStats>

export interface BlueprintView {
  latest: Blueprint
  latestRev: number
  confirmedRev: number | null
  warnings: Issue[]
  totalMinutes: number
  versions: Version[]
}

export function blueprintView(blueprints: readonly Blueprint[], goal: Goal, view: MapView): BlueprintView | null {
  const ordered = [...blueprints].sort((a, b) => a.rev - b.rev)
  const latest = ordered.at(-1)
  if (!latest) return null
  const versions = ordered.map(({ rev, parentRev, author, changeNote, createdAt, modules }) => ({
    rev, ...(parentRev === undefined ? {} : { parentRev }), author, changeNote, createdAt, ...blueprintStats(modules),
  }))
  return {
    latest, latestRev: latest.rev, confirmedRev: goal.confirmedBlueprintRev ?? null,
    // 导师交稿时已经按严格规则校验过。若之后补判或变更前置，复核时给学习者提示。
    warnings: checkBlueprint(latest.modules, view, 'learner').warnings,
    totalMinutes: versions.at(-1)!.totalMinutes, versions,
  }
}
