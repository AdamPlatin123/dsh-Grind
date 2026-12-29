import type { Action } from '../types.js'
import { held, type Sketch } from './sketch-common.js'
import { mechanics } from './sketch-force.js'
import { graph } from './sketch-function.js'
import { geometry } from './sketch-geometry.js'
import { molecular } from './sketch-micro.js'

/**
 * 在当步已确定要看图、且没有可精确绑定的实验或合适的原图时使用。
 * 一个动作必须足以呈现当步要看的对象。候选键不构成题设，不能仅凭匹配分数画默认例题。
 */
export function sketchVisual(kind: string, models: readonly string[], line: string, context: readonly string[], id: string, zh: boolean): Action | undefined {
  if (!/^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(id) || !line.trim() || line.length > 1400 || held.test(line)) return
  const q: Sketch = { id, line: line.trim(), context: context.slice(0, 6).filter(t => t && t.length <= 1400), models, zh }
  switch (kind) {
    case 'function': return graph(q)
    case 'geometry': return geometry(q)
    case 'force': return mechanics(q)
    case 'micro': return molecular(q)
    default: return undefined
  }
}
