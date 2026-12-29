import type { Action } from '../types.js'
import { eclipses } from './sketch-eclipse.js'
import { junction } from './sketch-junction.js'
import { cube } from './sketch-limits.js'
import { marketScene } from './sketch-market.js'
import { motion } from './sketch-motion.js'
import { normalCurve } from './sketch-normal.js'
import { particles, spatialMolecule } from './sketch-particles.js'
import { held, type Sketch } from './sketch-common.js'
import { mechanics } from './sketch-force.js'
import { graph } from './sketch-function.js'
import { geometry } from './sketch-geometry.js'
import { molecular } from './sketch-micro.js'
import { structure } from './sketch-structure.js'
import { threshold } from './sketch-threshold.js'
import { timing } from './sketch-timing.js'
import { processDiagram } from './sketch-language.js'
import { distribution, timeline, voyage } from './sketch-records.js'

/**
 * 在当步已确定要看图、且没有可精确绑定的实验或合适的原图时使用。
 * 一个动作必须足以呈现当步要看的对象。候选键不构成题设，不能仅凭匹配分数画默认例题。
 */
export function sketchVisual(kind: string, models: readonly string[], line: string, context: readonly string[], id: string, zh: boolean): Action | undefined {
  const redirect = line.match(/(?:^|[，,。])\s*(?:不画|不用画|不要画|别画|先不画)[^。！？\n]{1,64}?[，,]\s*(?:而是|改为|改成|改|先)?((?:画|绘制|标出).+)$/)
  if (redirect) line = redirect[1]!
  if (/^(?:画(?:一下|出来|出来看一看|个图)?|把它画出来|draw it|sketch it)[！!。.?？]*$/i.test(line.trim())) {
    const prior = context[0]
    if (!prior || prior.length > 180 || held.test(prior)) return
    line = prior + '。' + line
  }
  if (!/^[A-Za-z][A-Za-z0-9_-]{0,31}$/.test(id) || !line.trim() || line.length > 1400 || held.test(line)) return
  const q: Sketch = { id, line: line.trim(), context: context.slice(0, 6).filter(t => t && t.length <= 1400), models, zh }
  switch (kind) {
    case 'function': return threshold(q) ?? marketScene(q) ?? graph(q)
    case 'geometry': return geometry(q)
    case 'force': return motion(q) ?? mechanics(q)
    case 'space': return eclipses(q) ?? spatialMolecule(q) ?? cube(q)
    case 'micro': return junction(q) ?? threshold(q) ?? particles(q) ?? molecular(q)
    case 'structure': return structure(q)
    case 'timing': return timing(q)
    case 'process': return processDiagram(q)
    case 'timeline': return timeline(q)
    case 'distribution': return normalCurve(q) ?? distribution(q)
    case 'map': return voyage(q)
    default: return undefined
  }
}
