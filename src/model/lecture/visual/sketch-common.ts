/** 图上的坐标只用于排版。绝不把画布尺寸、示意角度或默认实验值当成题设。 */
import { checkGrow } from '../scene.js'
import type { SceneAction, ScenePart } from '../scene.js'

export interface Sketch {
  readonly id: string
  readonly line: string
  readonly context: readonly string[]
  readonly zh: boolean
  readonly models: readonly string[]
}

export const held = /先(?:来|自己)?(?:猜|预测|试着|想一想)|猜(?:想|测|一猜|一下|猜|出|对)|请预测|不(?:要|需|必|用|许|想|再|能)(?:要)?(?:先|再|看|给|去|把|任何|这|来|补|展示|显示|生成|一张|用){0,3}(?:画|绘|图|演示|标出)|(?:别|不|无需|暂缓|暂不|跳过|不用|先不)(?:再|看|急着|去|补|给|用|这张)?(?:画|绘|图|展示|演示|标出)|只(?:用文字|要口述|口头|讲概念)|不要揭晓|留空|\b(?:guess|predict|without (?:a |the )?(?:drawing|diagram|plot|graph)|no (?:need (?:for|to) )?(?:drawing|diagram|plot|graph)|(?:do not|don['’]t|never|avoid|skip)\s+(?:draw|show|plot|graph|reveal)|before (?:you |we )?(?:draw|plot|show))/i

/** 只把相邻的同题证据交给明确回指它的句子。某句先点名了对象，即使无法作图，也不能退回旧题。 */
export function subject(q: Sketch, named: RegExp, refers: RegExp): string | undefined {
  if (named.test(q.line)) return q.line
  if (!refers.test(q.line)) return
  for (const part of q.context) {
    if (!named.test(part)) continue
    if (!held.test(part)) return part + '。' + q.line
    return
  }
}

export function segment(id: string, x: number, y: number, x2: number, y2: number, more: Partial<ScenePart> = {}): ScenePart {
  return { id, is: 'line', x, y, x2, y2, ...more }
}
export function pointer(id: string, x: number, y: number, x2: number, y2: number, more: Partial<ScenePart> = {}): ScenePart {
  return segment(id, x, y, x2, y2, { arrow: true, thick: true, look: 'bright', ...more })
}
export function tag(id: string, x: number, y: number, text: string): ScenePart {
  return { id, is: 'text', x, y, text }
}
export function dot(id: string, x: number, y: number): ScenePart {
  return { id, is: 'shape', x, y, r: 1, look: 'bright' }
}
export function scene(q: Sketch, label: string, parts: ScenePart[]): SceneAction | undefined {
  if (!parts.length || parts.length > 24 || checkGrow([], { add: parts }).length) return
  return { type: 'scene', id: q.id, label, parts }
}
