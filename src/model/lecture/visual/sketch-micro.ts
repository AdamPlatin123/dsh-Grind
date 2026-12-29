import { MOLECULES } from '../molecule.js'
import type { Formula, MoleculeAction, MoleculeShow } from '../types.js'
import { subject, type Sketch } from './sketch-common.js'

const catalog: readonly [Formula, RegExp][] = [
  ['H2O', /水分子|(?<![\w])H2O(?![\w+\-])|\bwater molecule\b/i],
  ['CO2', /二氧化碳|(?<![\w])CO2(?![\w+\-])|\bcarbon dioxide\b/i],
  ['H2S', /硫化氢|(?<![\w])H2S(?![\w+\-])|\bhydrogen sul(?:f|ph)ide\b/i],
  ['SO2', /二氧化硫|(?<![\w])SO2(?![\w+\-])|\bsul(?:f|ph)ur dioxide\b/i],
  ['NO2', /二氧化氮|(?<![\w])NO2(?![\w+\-])|\bnitrogen dioxide\b/i],
  ['O3', /臭氧|(?<![\w])O3(?![\w+\-])|\bozone\b/i],
]
const atomName = /水分子|二氧化[碳硫氮]|硫化氢|臭氧|[A-Z][a-z]?[0-9₂₃]|水的(?:键角|分子结构)|(?:water molecule|carbon dioxide|nitrogen dioxide|hydrogen sul(?:f|ph)ide|sul(?:f|ph)ur dioxide|ozone)\b/
const shape = /结构|形状|构型|键角|夹角|孤(?:对|电子)|极性|偏[正负]|电荷分布|成键|化学键|连接方式|连接关系|模型|画出?.*分子|\b(?:geometry|shape|model|structure|angles?|bonding|lone pair\w*|partial charges?|polarity|draw)\b/i
const unrelated = /半透膜|细胞膜|穿过|穿膜|流向|净流|渗透|膜两侧|膜内外|通道|分子间|分子之间|(?:两|多)个(?:不同的?)?(?:水|气体)?分子|另一个|比较|与.+分子|和.+分子|氢键|轨道|杂化|反应|溶解|扩散|运动|碰撞|振动|吸收|光谱|水合|晶体|晶格|配位|形成过程|结构式|离子|共振|路易斯|电子式|形式电荷|成键过程|同位素|氨|甲烷|过氧化|[⁺⁻→⇌]|\b(?:membrane|osmosis|intermolecular|compare|between|hydrogen bond\w*|orbital\w*|hybridi\w*|reaction|diffusion|motions?|vibration\w*|crystal\w*|ions?|resonance|lewis|formal charge|methane|ammonia|peroxide)\b/i

/** 三原子分子沿用现有活模型的固定几何与可拖动原子。只打开本步要看的层。 */
export function molecular(q: Sketch): MoleculeAction | undefined {
  if (!shape.test(q.line)) return
  const compact = (s: string) => s.replace(/[_{}$]/g, '')
    .replace(/\b([HSNC])\s+([O2])\s+([2SO])\b/g, '$1$2$3').replace(/\bO\s+3\b/g, 'O3')
  const raw = subject({ ...q, line: compact(q.line), context: q.context.map(compact) }, atomName, /这个分子|该分子|它的(?:键角|构型)|\b(?:its bond angle|this molecule)\b/i)
  if (!raw || unrelated.test(raw)) return
  if (/三维|空间(?:结构|构型)|旋转|3D\b|rotate|与.{0,12}对比|氢氧化|甲醇|甲酸|硫酸|碳酸|硝酸|过氧|水溶液|水蒸气分子间|结晶水/i.test(raw)) return
  const text = raw.replace(/水的(?=键角|分子结构)/g, '水分子的').replace(/[_{}$]/g, '').replace(/₂/g, '2').replace(/₃/g, '3')
  const found = catalog.filter(([, pattern]) => pattern.test(text))
  if (found.length !== 1 || /(?:[A-Z][a-z]?\d*){2,}/.test(text.replace(new RegExp(found[0]![1], 'ig'), '').replaceAll('VSEPR', ''))) return
  const formula = found[0]![0]
  const facts = MOLECULES[formula]
  if (facts.angle === 180 ? /折线|弯折|弯曲|V[形型]|bent|v.shaped/i.test(text) : /直线[形型]|呈直线|linear molecule/i.test(text)) return
  if ([...text.matchAll(/(\d+(?:\.\d+)?)\s*(?:°|度|degrees?\b)/gi)].some(m => Math.abs(Number(m[1]) - facts.angle) > 0.05)) return
  const layers: MoleculeShow[] = []
  if (/键角|夹角|angle/i.test(q.line)) layers.push('angle')
  if (/孤(?:对|电子)|lone pair/i.test(q.line)) {
    if (!facts.spare.includes(2) || /外围|端原子|氧原子/.test(text) && facts.center !== 'O') return
    layers.push('pairs')
  }
  if (/极性|偏[正负]|电荷分布|偶极|polarity|partial charges?|dipole/i.test(q.line)) layers.push('charge')
  return { type: 'molecule', id: q.id, formula, show: layers }
}
