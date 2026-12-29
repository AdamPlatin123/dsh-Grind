import type { SceneAction } from '../scene.js'
import type { Action, PhysicsAction } from '../types.js'
import { dot, pointer, scene, segment, subject, tag, type Sketch } from './sketch-common.js'

/** 只展示一对姐妹染色单体的局部。分开后着丝粒领先，两臂朝向细胞中央。 */
function anaphase(q: Sketch, text: string): SceneAction | undefined {
  if (!/有丝分裂|\bmito(?:sis|tic)\b/i.test(text) || !/姐妹染色单体|sister chromatids?/i.test(text)) return
  if (!/两极|分离|分开|separat\w*|opposite poles/i.test(q.line)) return
  if (/\d|减数|同源|联会|交换|复制|变异|前期|中期|末期|条数|计数|全过程|纺锤体结构|meio\w*|homolog\w*|crossing over|replicat\w*|metaphase|count/i.test(text)) return
  return scene(q, q.zh ? '有丝分裂后期，姐妹染色单体分离' : 'Sister chromatids in anaphase', [
    tag('title', 50, 6, q.zh ? '有丝分裂后期' : 'Anaphase'),
    tag('poleL', 13, 21, q.zh ? '一极' : 'Pole'), dot('left', 13, 34),
    tag('poleR', 87, 21, q.zh ? '另一极' : 'Pole'), dot('right', 87, 34),
    segment('middle', 50, 15, 50, 54, { look: 'ghost' }),
    segment('armL1', 43, 20, 34, 34, { look: 'bright' }), segment('armL2', 34, 34, 43, 48, { look: 'bright' }),
    segment('armR1', 57, 20, 66, 34, { look: 'bright' }), segment('armR2', 66, 34, 57, 48, { look: 'bright' }),
    dot('centromereL', 34, 34), dot('centromereR', 66, 34),
    pointer('moveL', 31, 34, 17, 34, { tone: 'mine', thick: false, look: 'plain' }),
    pointer('moveR', 69, 34, 83, 34, { tone: 'mine', thick: false, look: 'plain' }),
    tag('scope', 50, 63, q.zh ? '一对分离 · 局部' : 'One pair · detail'),
  ])
}

/** 指明两侧都有水，才画穿膜方向。这里没有净通量、压力或溶质浓度的大小信息。 */
function membrane(q: Sketch, text: string): SceneAction | undefined {
  if (!/半透膜|选择透过性膜|semipermeable membrane|semi-permeable membrane|selectively permeable membrane/i.test(text)) return
  if (!/水分子|水穿过|水通过|water molecules?|water crosses/i.test(text) || !/穿|通过|跨|移动|运动|进出|双向|across|through|both ways/i.test(q.line)) return
  if (/\d|净(?:流|移|扩散)|单向|流向|方向|速度|浓度|溶质|渗透压|细胞壁|高渗|低渗|等渗|向左|向右|液面|体积|离子|通道|蛋白|net |towards?|only|direction|faster|gradient|concentration|pressure|solute|sugar|salt|channel|protein|tonic/i.test(text)) return
  return scene(q, q.zh ? '水分子可以双向通过半透膜' : 'Water crosses a semipermeable membrane', [
    tag('title', 50, 6, q.zh ? '半透膜' : 'Semipermeable'),
    segment('wallA', 48, 14, 48, 54, { look: 'ghost' }), segment('wallB', 52, 14, 52, 54, { look: 'ghost' }),
    tag('moleculeA', 19, 24, 'H₂O'), tag('moleculeB', 81, 44, 'H₂O'),
    pointer('crossA', 29, 24, 71, 24, { thick: false, look: 'plain' }), pointer('crossB', 71, 44, 29, 44, { thick: false, look: 'plain' }),
    tag('scope', 50, 63, q.zh ? '双向可过 · 净流未定' : 'Net flow unknown'),
  ])
}

export function spatialMolecule(q: Sketch): PhysicsAction | undefined {
  const raw = subject(q, /甲烷|水分子|二氧化碳|\b(?:C\s*H|H|C\s*O)\s*[_₂₄24{]|methane|water molecule|carbon dioxide|(?:spatial structure|molecular geometry) of water\b/i, /这个分子|该分子|this molecule/i)
  if (!raw || !/分子|构型|正四面体|空间结构|键角|三维|旋转|molecul\w*|tetrahed\w*|geometry|shape|bond angle|spatial structure|rotate/i.test(q.line)) return
  const text = raw.replace(/(?:spatial structure|molecular geometry) of water\b/i, 'water molecule')
    .replace(/[_{}$]/g, '').replace(/[₀₁₂₃₄₅₆₇₈₉]/g, c => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(c))).replace(/\bC\s*H\s+4\b/g, 'CH4').replace(/\bH\s+2\s+O\b/g, 'H2O').replace(/\bC\s+O\s+2\b/g, 'CO2')
  if (/过氧|溶液|分子间|硫化氢|二氧化硫|臭氧|直角|平角|锐角|互相垂直|孤对|极性|偶极|电荷|氢键|轨道|杂化|反应|键长|共振|离子|晶格|路易斯|结构式|电子式|球棍比例|端视|投影|方向角|方位角|比较|对比|另一个|氨|乙烷|甲醇|甲醛|[⁺⁻→⇌°]|度|lone pair|polarity|hybrid|reaction|projection|charge|hydrogen bond|compare|degrees?|lewis|ammonia|methanol/i.test(text)) return
  const groups = [/二氧化碳|\bCO2\b|carbon dioxide/i, /水分子|\bH2O\b|water molecule/i, /(?<![氯溴碘氟])甲烷|\bCH4\b|\bmethane\b/i]
  const selected = groups.map(r => r.test(text))
  const remaining = text.replace(/\b(?:CH4|H2O|CO2|3D|VSEPR)\b/ig, '')
  if (selected.filter(Boolean).length !== 1 || /\d|(?:[A-Z][a-z]?){2,}|(?:Cl|Br|Na)\b/.test(remaining)) return
  const species = selected.indexOf(true)
  if (species !== 2 && /正四面体|tetrahedron/i.test(text) || species === 2 && /平面|直线|planar|linear/i.test(text)) return
  if ((species === 0 && /折角|折线|弯曲|V[形型]|bent/i.test(text)) || (species === 1 && /直线|线性|linear/i.test(text))) return
  const bonds = /(?:([一二两三四五六])(?:根|条|个)\s*)?([A-Z])\s*[-–—−]\s*([A-Z])(?:\s*键)?/g
  for (const bond of text.matchAll(bonds)) {
    if (bond.slice(2).sort().join('') !== ['CO', 'HO', 'CH'][species]) return
    if (bond[1] && '零一二三四五六'.indexOf(bond[1].replace('两', '二')) !== (species === 2 ? 4 : 2)) return
  }
  if (/[一二两三四五六](?:根|条|个).{0,5}键/.test(text.replace(bonds, ''))) return
  // 起始视角只设相机，几何由分子种类唯一确定。
  return { type: 'physics', id: q.id, model: 'vsepr', params: [{ key: 'species', value: species }, { key: 'azimuth', value: 0 }] }
}

export function particles(q: Sketch): Action | undefined {
  const text = subject(q, /有丝分裂|减数分裂|半透膜|选择透过性膜|\b(?:mitosis|mitotic|meiosis|membrane)\b/i,
    /姐妹染色单体|穿过膜|通过膜|水分子.*跨膜|sister chromatids|cross the membrane/i)
  if (text) return anaphase(q, text) ?? membrane(q, text)
  if (/甲烷|\bC\s*H\s*[_₄4{]|methane|三维|空间(?:构型|结构)|spatial structure|molecular geometry of water|旋转|3D\b|rotate/i.test(q.line)) return spatialMolecule(q)
}
