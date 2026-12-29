import type { SceneAction } from '../scene.js'
import { dot, pointer, scene, segment, tag, type Sketch } from './sketch-common.js'

const market = /供需|供给|供求|需求|供应|\b(?:supply|demand)\b/i
const other = /[=<>≥≤%％\d]|[+-]\s*[PQ]|增加|减少|增大|减小|[上下左右内外平]移|向[左右]|移动|变[化动]|改变|新旧|新[的均]|先后|冲击|调整|原来|比较|对比|两条(?:供|需)|多个|斜率|弹性|公式|函数|方程|价格为|截距|数值|计算|求出|[求算]均衡|过剩|短缺|剩余|最高限价|控制|管制|税|补贴|垂直|水平|非线性|曲折|特殊|例外|反常|非常规|非典型|罕见|例题|两种情况|倒挂|曲线重合|下降的供给|上升的需求|吉芬|炫耀|劳动|劳动力|货币|总需|总供|原油|股票|需求.{0,5}向上|供给.{0,5}向下|通货|政策|限价|配给|交易量|限量|收入|成本|福利|无交点|不相交|反向|双曲线|边际|短期|长期|固定不变|\b(?:shift\w*|move\w*|changes?|slope|elastic\w*|tax\w*|surplus|shortage|subsid\w*|vertical|horizontal|increase\w*|decrease\w*|labor|labour|money|price (?:ceiling|floor)|giffen|equation|calculate|aggregate|costs?|prior|before|after|new|shocks?|marginal|fixed)\b/i

/** 标准局部市场的定性方向。两条线只表达斜率符号，坐标轴只标数量、价格及相交处的符号。 */
export function marketScene(q: Sketch): SceneAction | undefined {
  const text = q.line
  if (!/供[需求]|(?:供给|供[应需]).{0,20}需求|需求.{0,20}供[给应]|\b(?:demand.{0,24}supply|supply.{0,24}demand)\b/i.test(text)
    || !/曲线|图像|交点|相交|均衡点|\b(?:curves?|intersect\w*|equilibrium|diagram|graph)\b/i.test(text)) return
  if (other.test(text) || q.context.slice(0, 2).some(line => market.test(line) && other.test(line))) return
  return scene(q, q.zh ? '供需相交处的均衡价格与数量' : 'Market equilibrium', [
    tag('scope', 53, 5, q.zh ? '通常情形 · 示意' : 'Usual case · sketch'),
    pointer('priceAxis', 15, 59, 15, 7, { look: 'plain', thick: false }),
    pointer('quantityAxis', 15, 59, 94, 59, { look: 'plain', thick: false }),
    tag('price', 8, 13, q.zh ? '价格' : 'P'), tag('quantity', 89, 65, q.zh ? '数量' : 'Q'),
    segment('demand', 23, 15, 79, 53, { look: 'bright' }), tag('D', 87, 51, q.zh ? '需求 D' : 'Demand'),
    segment('supply', 23, 53, 79, 15, { look: 'bright', tone: 'mine' }), tag('S', 87, 14, q.zh ? '供给 S' : 'Supply'),
    segment('toPrice', 15, 34, 51, 34, { look: 'ghost' }), segment('toQuantity', 51, 34, 51, 59, { look: 'ghost' }),
    dot('point', 51, 34), tag('equilibrium', 51, 26, 'E'),
    tag('p', 9, 34, 'P*'), tag('q', 51, 65, 'Q*'),
  ])
}
