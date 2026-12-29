import type { SceneAction } from '../scene.js'
import { dot, held, pointer, scene, tag, type Sketch } from './sketch-common.js'

const photo = /光电效应|光电子|光电管|photoelectric|photoemission/i
const voltage = /遏止(?:电压|电势差)|截止电压|stopping (?:potential|voltage)/i
const frequency = /频率|光频|入射频|frequenc(?:y|ies)/i
const cutoffMark = /(?:截止|阈值?|极限|临界|红限)(?:频率|频)|(?:threshold|cutoff) frequenc(?:y|ies)/gi
const different = /[\d=<>≤≥]|[一二三四五六七八九十百几半](?:点|毫?伏|电子伏)|电流|光强|波长|光谱|强度|光源功率|光子数|光子能量|电子数|最大动能|速度|颜色|照度|逸出功为|多光子|双光子|不同|两种|两条|多个|比较|对比|非线性|曲面|散点|拟合|实测|单位换算|计算|求出|截距|外推|负斜率|反比|过原点|带符号|有符号|有正负|电压为负|逆函数|横轴|纵轴|横坐标|纵坐标|频率随.{0,9}电压|频率对.{0,8}电压|低于阈频.{0,6}(?:仍|也)|减小|下降|不变|为零|零电流|\b(?:photocurrent|current|wavelength|intensity|power|kinetic|multiphoton|two.photon|different|compare|fit|measure\w*|calculate|negative|signed|axis|axes|frequency (?:vs|versus|against)|decreas\w*|intercept|extrapolat\w*|constant)\b/i

/** 同一材料，单光子模型。纵轴为遏止电压的大小。阈频以下没有光电子，不延长直线或画零值段。 */
export function threshold(q: Sketch): SceneAction | undefined {
  const prior = q.context[0]
  const line = q.line
  if (!voltage.test(line) || !frequency.test(line.replace(cutoffMark, '')) || !/画|标|图|关系|直线|斜率|随|曲线|plot|sketch|graph|against|versus|\bvs\b|relation|slope/i.test(line)) return
  if (!photo.test(line) && !/遏止电压.{0,20}(?:入射光|光频)|入射光.{0,20}遏止电压/i.test(line) && !(prior && photo.test(prior) && !held.test(prior))) return
  if (different.test(line) || prior && (photo.test(prior) || /逸出功|功函数|单光子|光强|入射光|work function|incident light/i.test(prior)) && different.test(prior)) return
  const below = /低于|不到阈频|小于阈频|(?:截止频率|阈频|阈值频率|极限频率)(?:以下|之前|左侧)|\b(?:below|under) (?:the )?threshold/i
  if (below.test(line) && !/无光电子|没有光电子|无电子|不(?:会)?逸出|no (?:photo)?electrons?|no emission/i.test(line)) return
  const { zh } = q
  const base = 54, cutoff = 44
  return scene(q, zh ? '光电效应 · 遏止电压大小与频率' : 'Stopping potential magnitude', [
    tag('scope', 50, 5, zh ? '单光子模型 · 定性图' : 'One photon · sketch'),
    pointer('voltage', 16, base, 16, 11, { thick: false, look: 'plain' }),
    pointer('frequency', 16, base, 94, base, { thick: false, look: 'plain' }),
    tag('y', 8, 15, '|Uₛ|'), tag('x', 86, 63, zh ? '频率 ν' : 'ν'),
    dot('cutoff', cutoff, base), tag('threshold', cutoff, 63, zh ? '阈频 ν₀' : 'Threshold ν₀'),
    pointer('allowed', cutoff, base, 86, 14, { look: 'bright', thick: true }),
    tag('slope', 47, 20, zh ? '斜率 h/e' : 'Slope h/e'),
    tag('below', zh ? 30 : 31.5, 44, zh ? '无光电子' : 'No emission'),
  ])
}
