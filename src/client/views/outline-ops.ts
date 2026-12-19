/**
 * 大纲界面的纯函数：编号、模块合计、上移下移换算成学习者操作、提示和报错的本地化。
 *
 * - 界面不推导改动后的大纲，也不自己算规则：改动只换算成 `LearnerOp`，结果和提示都来自服务端试算。
 * - 移动的 `index` 是移除源项后在目标列表里的位置，从 0 开始（和宿主端 `applyLearnerOps` 一致）。
 * - 只 `import type` 模型类型，确保模型校验运行时不进入客户端产物。
 */
import type { Issue } from '../../model/blueprint.js'
import type { ConceptView } from '../../model/derive.js'
import type { Blueprint, LearnerOp } from '../../model/schema.js'
import type { Copy } from '../text.js'
import { fill, statusLabel } from '../text.js'

export type Modules = Blueprint['modules']
export type Direction = 'up' | 'down'

/** 模块编号 `M01`。 */
export function moduleCode(index: number): string {
  return `M${String(index + 1).padStart(2, '0')}`
}

/** 课时编号 `1.1`。 */
export function lessonCode(moduleIndex: number, lessonIndex: number): string {
  return `${moduleIndex + 1}.${lessonIndex + 1}`
}

/** 模块合计分钟（只是显示用的加总）。 */
export function moduleMinutes(mod: Modules[number]): number {
  return mod.lessons.reduce((sum, lesson) => sum + lesson.minutes, 0)
}

/**
 * 课的上移 / 下移。模块内和相邻的课换位；在模块顶上再上移，移到上一个模块末尾；
 * 在模块底部再下移，移到下一个模块开头。第一课再上移、最后一课再下移时返回 null。
 */
export function lessonMoveOp(modules: Modules, lessonId: string, direction: Direction): LearnerOp | null {
  const mi = modules.findIndex((m) => m.lessons.some((l) => l.id === lessonId))
  const mod = modules[mi]
  if (mod === undefined) return null
  const li = mod.lessons.findIndex((l) => l.id === lessonId)
  const move = (toModuleId: string, index: number): LearnerOp => ({ op: 'move-lesson', lessonId, toModuleId, index })
  if (direction === 'up') {
    if (li > 0) return move(mod.id, li - 1)
    const prev = modules[mi - 1]
    return prev === undefined ? null : move(prev.id, prev.lessons.length)
  }
  if (li < mod.lessons.length - 1) return move(mod.id, li + 1)
  const next = modules[mi + 1]
  return next === undefined ? null : move(next.id, 0)
}

/** 模块整体上移 / 下移；已经在最前或最后时返回 null。 */
export function moduleMoveOp(modules: Modules, moduleId: string, direction: Direction): LearnerOp | null {
  const from = modules.findIndex((m) => m.id === moduleId)
  const to = direction === 'up' ? from - 1 : from + 1
  return from < 0 || to < 0 || to >= modules.length ? null : { op: 'move-module', moduleId, index: to }
}

/** 一项改动落在哪一行（课或模块）：改动被拒时把说明放在这一行下面。 */
export function opRowId(op: LearnerOp): string {
  return 'lessonId' in op ? op.lessonId : op.moduleId
}

/**
 * 把服务端的提示写成本地化的一句话：知识点用地图里的标签，课用当前表格里的课名。
 * 查不到名字时退回笼统的说法，不显示写给模型看的英文 message。
 */
export function warningTexts(
  copy: Copy,
  warnings: readonly Issue[],
  modules: Modules,
  concepts: readonly ConceptView[],
): string[] {
  const conceptById = new Map(concepts.map((c) => [c.id, c]))
  const lessonTitle = new Map(modules.flatMap((m) => m.lessons).map((l) => [l.id, l.title]))
  const quote = (name: string | undefined): string | undefined =>
    name === undefined ? undefined : fill(copy.quotedName, { name })
  return warnings.map(({ code, conceptId, prerequisiteId, lessonId }) => {
    const concept = conceptId === undefined ? undefined : conceptById.get(conceptId)
    const name = quote(concept?.label)
    const prereq = quote(prerequisiteId === undefined ? undefined : conceptById.get(prerequisiteId)?.label)
    const lesson = quote(lessonId === undefined ? undefined : lessonTitle.get(lessonId))
    if (code === 'uncovered' && concept && name) {
      return fill(copy.warnUncovered, { name, status: statusLabel(copy, concept.status) })
    }
    if (code === 'prerequisite-order' && name && prereq) return fill(copy.warnPrerequisiteOrder, { name, prereq })
    if (code === 'empty-lesson' && lesson) return fill(copy.warnEmptyLesson, { lesson })
    if (code === 'shown-only' && lesson) return fill(copy.warnShownOnly, { lesson })
    return copy.warnGeneric
  })
}

/** 服务端拒绝一项改动时的本地化说明：按出错的字段判断，不显示英文 message。 */
export function issueText(copy: Copy, issue: Issue | undefined): string {
  const path = issue?.path ?? ''
  if (path.endsWith('.title')) return copy.issueTitle
  if (path.endsWith('.minutes')) return copy.issueMinutes
  if (path === 'modules') return copy.issueKeepOne
  return copy.issueGeneric
}
