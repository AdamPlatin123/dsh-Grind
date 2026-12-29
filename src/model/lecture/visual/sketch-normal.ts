import type { SceneAction, ScenePart } from '../scene.js'
import { held, pointer, scene, segment, subject, tag, type Sketch } from './sketch-common.js'

const normal = /(?:正态|高斯)(?:分布|曲线|密度)|\b(?:normal|gaussian) (?:distribution|curve|density|pdf)\b/i
const different = /非正态|对数正态|半正态|截断|双峰|偏态|偏斜|偏[左右]|混合|联合|条件分布|[二三多]元|[二三多]维|标准化|近似分布|分布函数|累计|累积|阴影|涂色|概率区间|概率值|面积|分位|临界值|区间|范围|超过|两条|比较|对比|样本|抽样|直方|柱状|移动|平移|变大|变小|增大|减小|调整|变化|如何变|最小值|峰度|置信|左侧|右侧|左边|右边|不在|是否|并非|偏移|对称轴以外|曲线下面|取值域|三个标准差|拐点|中位数|众数|[<>≤≥%％~≈]|\b(?:non[- ]?normal|log[- ]?normal|truncated|bivariate|multivariate|mixture|joint|sample|histogram|test|cumulative|cdf|quantile|percentile|area|shade\w*|interval|compare|different|changes?|shift\w*|skew\w*|median|mode|increase\w*|decrease\w*)\b/i

interface Labels { mean?: string; scale?: string }

function labels(raw: string): Labels | undefined {
  const text = raw.replace(/[−–]/g, '-').replace(/\\mu\b/g, 'μ').replace(/\\sigma\b/g, 'σ')
    .replace(/\^\{?2\}?/g, '²').replace(/[$]/g, '').replace(/方差\s*σ²/gi, 'σ²')
  if (different.test(text) || /\d\s*(?:公斤|千克|毫秒|米|厘米|元|分|度|次|个|枚|伏|升|岁|年|月|天|周|斤|克|人|点|℃|摄氏|°)/.test(text)) return
  const standard = /标准正态|standard normal/i.test(text)
  const mean = /(?:均值|数学期望|平均值|mean|μ)\s*(?:为|等于|是|=|is|of|:|：)?\s*([+-]?\d{1,5}(?:\.\d{1,4})?)(?![\d]|[.,]\d|\s*(?:[a-z]|分之|倍|万|亿|元|秒|米))/gi
  const scale = /(?:方差|标准差|standard deviation|variance|σ²?)\s*(?:为|等于|是|=|is|of|:|：)?\s*(\d{1,5}(?:\.\d{1,4})?)(?![\d]|[.,]\d|\s*(?:[a-z]|分之|倍|万|亿|元|秒|米))/gi
  const centers = [...text.matchAll(mean)], widths = [...text.matchAll(scale)]
  const residue = text.replace(mean, '').replace(scale, '')
  if (centers.length > 1 || widths.length > 1 || /[\d=+*\/]|[-−]\s*[a-zμσ]|[零一二两三四五六七八九十百半]点|(?:均值|方差|标准差|σ²?|μ)\s*(?:为|是|等于)\s*[零一二两三四五六七八九十百半负]|单位为|负数|为负/i.test(residue)) return
  const mu = centers[0]?.[1], w = widths[0]?.[1]
  if (mu && mu.length > 6 || w && (w.length > 6 || Number(w) <= 0)) return
  if (standard && (mu && Number(mu) !== 0 || w && Number(w) !== 1)) return
  const squared = widths[0] && /方差|variance|σ²/i.test(widths[0][0])
  return {
    ...(mu || standard ? { mean: 'μ = ' + (mu ?? '0') } : {}),
    ...(w || standard ? { scale: (squared ? 'σ² = ' : 'σ = ') + (w ?? '1') } : {}),
  }
}

/** x 以 μ 为中心，每 σ 同宽。高度按 f(x) / f(μ) 映射；只给取景范围，不把尾部截点标成零。 */
export function normalCurve(q: Sketch): SceneAction | undefined {
  if (!/画|曲线|图像|图形|图象|标出|标注|示意|draw|sketch|plot|graph|curve|mark/i.test(q.line)) return
  const source = subject(q, normal, /这条曲线|这个分布|该分布|它的均值|this (?:curve|distribution)/i)
  if (!source) return
  const prior = q.context[0]
  // 相邻数据需明确属于正态或为单独的参数声明，不能拿另一种分布的均值来标注。
  const declaration = /^(?:已知|给定|这里|本题|设|given|let)?\s*[$]?\s*(?:均值|数学期望|平均值|方差|标准差|μ|σ|\\mu|\\sigma|mean|variance|standard deviation)/i
  const withData = prior && source === q.line && prior !== source && !held.test(prior)
    && (normal.test(prior) || declaration.test(prior))
    && !/上个例子|上一题|上一个|换一道|另一[个道条]|刚才那题|另画|重新设定|previous example|another (?:normal|curve)|泊松|二项|均匀分布|指数分布|poisson|binomial|uniform distribution/i.test(prior + '。' + source)
    && /(?:均值|方差|标准差|μ|σ|mean|variance|standard deviation).{0,10}[\d负零一二三四五六七八九十]|标准正态|standard normal/i.test(prior)
  const params = labels(withData ? prior + '。' + source : source)
  if (!params) return
  const { zh } = q
  const title = params.scale ? (zh ? '正态密度示意' : 'PDF sketch') + ' · ' + params.scale
    : (zh ? '正态密度 f(x) · 示意' : 'Normal density · sketch')
  const center = 50, sigma = 15, axis = 52, height = 36
  const parts: ScenePart[] = [tag('density', center, 6, title),
    pointer('axis', 4, axis, 96, axis, { look: 'plain', thick: false }),
    segment('center', center, axis, center, axis - height, { look: 'ghost' }),
    tag('mean', center, 64, params.mean ?? (zh ? '均值 μ' : 'Mean μ'))]
  for (const d of [-1, 1]) {
    const id = d < 0 ? 'minus' : 'plus', x = center + d * sigma
    parts.push(segment(id + 'Tick', x, axis - 1, x, axis + 2), tag(id, x, 58, d < 0 ? 'μ−σ' : 'μ+σ'))
  }
  // 顶部和两肩加密，拐点邻域较直。插值误差小于峰高的 0.65%。
  const knots = [0, 0.225, 0.46, 0.75, 1.245, 1.59, 1.90, 2.25, 2.70]
  const z = [...knots.slice(1).reverse().map(t => -t), ...knots]
  const y = (t: number) => axis - height * Math.exp(-t * t / 2)
  for (let i = 1; i < z.length; i++) {
    const a = z[i - 1]!, b = z[i]!
    parts.push(segment('pdf' + i, center + sigma * a, y(a), center + sigma * b, y(b), { look: 'bright', tone: 'mine' }))
  }
  return scene(q, zh ? '正态分布与均值 · 示意' : 'Normal density and its mean', parts)
}
