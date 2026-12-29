import { compileExpr } from '../expr.js'
import { plotRange } from '../layout.js'
import type { PlotAction } from '../types.js'
import { subject, type Sketch } from './sketch-common.js'

const equation = /(?<![\w+*/.−'-])(?:y|f\s*\(\s*x\s*\)|f\s+(?:of\s+)?x)\s*(?:=|等于|equals\b)/i
const curve = /函数|抛物线|曲线|图像|图象|\b(?:function|parabola|curve|graph|plot)\b/i
const moreThanGraph = /切线|割线|法线|阴影|面积|交点|两条|比较|对比|分段|分支|反函数|极坐标|平移|翻折|旋转|拉伸|阶跃|导(?:数|函数)|渐近线|标(?:出|注)|画点|连线|离散|整数|取整|参数方程|\b(?:tangent|secant|compare|both|shade\w*|area|piecewise|inverse|derivative|asymptote|intersections?|mark|translated?|shift\w*|discrete|integers?)\b/i

function normalize(s: string): string {
  return s.replace(/[−–﹣]/g, '-').replaceAll('＝', '=').replace(/[（]/g, '(').replace(/[）]/g, ')')
    .replace(/[$`]|\\(?:left|right|[()[\]])/g, ' ').replace(/\\(?:cdot|times)|[·×]/g, '*').replaceAll('÷', '/')
    .replace(/\\pi|π/g, 'pi').replace(/\\in\b/g, '∈').replace(/\\leq?\b|<=/g, '≤')
    .replace(/\\(sin|cos|exp|ln|tanh|log)\b/g, '$1').replace(/\\sqrt\{([^{}]+)\}/g, 'sqrt($1)')
    .replace(/\\(?:d|t)?frac\{([^{}]+)\}\{([^{}]+)\}/g, '(($1)/($2))')
    .replace(/\^\{([^{}]+)\}/g, '^($1)').replace(/[²³⁴]/g, n => '^' + ('²³⁴'.indexOf(n) + 2))
    .replace(/x\s*(?:的)?平方|x\s+squared\b/gi, 'x^2').replace(/x\s*(?:的)?立方|x\s+cubed\b/gi, 'x^3')
    .replace(/√\s*x\b/g, 'sqrt(x)').replace(/√\s*\(/g, 'sqrt(').replace(/\|x\|/g, 'abs(x)')
}

const number = String.raw`[+-]?(?:\d+(?:\.\d+)?(?:\*?pi)?|pi)`
const interval = new RegExp(
  String.raw`(?:在\s*)?(?:x\s*∈\s*|(?:定义域|区间|范围|[Oo]ver|[Oo]n)\s*(?:是|为|[:：])?\s*)?\[\s*(${number})\s*[,，]\s*(${number})\s*\]` +
  String.raw`|(${number})\s*≤\s*x\s*≤\s*(${number})` +
  String.raw`|(?:\bx\s*)?(?:from|从)\s*(${number})\s*(?:到|至|to)\s*(${number})(?![\w/]|\.\d)`, 'ig',
)
function limit(end: string): number {
  if (!end.endsWith('pi')) return Number(end)
  const coefficient = end.replace(/\*?pi$/, '')
  return (coefficient === '-' ? -1 : Number(coefficient || 1)) * Math.PI
}
const restriction = /[∈∉≠=<>≤≥∞\[\]{}]|定义域|区间|范围|仅在|只看|只取|正半轴|负半轴|象限|至少|至多|大于|小于|当\s*x|x\s*(?:为|是|从|取)|\b(?:domain|interval|where|restricted|between|only|positive|negative)\b/i

/** 必须读完整个右端。遇到未知常数、条件或其它运算时放弃，不取能解析的前缀。 */
function formula(text: string): string | undefined {
  const matches = [...text.matchAll(new RegExp(equation, 'ig'))]
  if (!matches.length) {
    // 只有名称本身唯一确定的标准函数才可单独用。不能把「二次函数」擅自画成 y = x²。
    if (/\d|[()+*/^]|变换|幅值|振幅|倍频|偏移|同一|叠加|周期为|相位|倍角|正余弦|正弦[和与、及]余弦|余弦[和与、及]正弦/.test(text)) return
    const names = [...text.matchAll(/正弦(?:函数|曲线)|余弦(?:函数|曲线)|绝对值函数|平方根函数|\b(?:sine|cosine|absolute value|square root) function\b/ig)]
    if (names.length !== 1) return
    const name = names[0]![0]
    return /正弦|^sine/i.test(name) ? 'sin(x)' : /余弦|^cosine/i.test(name) ? 'cos(x)' : /绝对值|absolute/i.test(name) ? 'abs(x)' : 'sqrt(x)'
  }
  if (matches.length !== 1) return
  const prefix = text.slice(0, matches[0]!.index).trimEnd()
  if (/[+\-*/^=<>≤≥|\\]$/.test(prefix)) return
  const rhs = text.slice(matches[0]!.index! + matches[0]![0].length).trim()
  const expression = rhs.split(/(?:的(?:图|曲线|函数|走势|形状|开口|变化|大致|趋势|抛物线)|[，,。;；！？?!：:]|画|绘|这(?:个|条)|在(?:图|坐标|平面|这里)|看看|时的|并观察|\s+(?:in the|on the|and observe|as a|using)\b)/i)[0]?.trim().replace(/\.$/, '')
  if (!expression) return
  // 宿主会把上标念成「x 的平方」，括号和负号在口读中却可能不再可逆。
  // 只还原独立的幂、和差与单一函数调用，不能把「整体的平方」误读成末项的平方。
  const raw = expression
    .replace(/^x\s*的绝对值$/i, 'abs(x)').replace(/^根号\s*x$|^square root of x$/i, 'sqrt(x)')
    .replace(/^(?:sine|正弦)\s*x$/i, 'sin(x)').replace(/^(?:cosine|余弦)\s*x$/i, 'cos(x)')
    .replace(/(?:加|\bplus\b)/gi, '+').replace(/(?:减|\bminus\b)/gi, '-')
    .replace(/(?<![一二三四五六七八九十百])([一二三四五六七八九])(?=\s*x)/g, (_, n: string) => String('零一二三四五六七八九'.indexOf(n)))
  if (!/^[a-z\d().*+\-^/\s]+$/i.test(raw) || /\d\s+\d|\b(?:log|tan)\b|\.{2}|[+-]\s*[+-]/i.test(raw)) return
  const fn = raw.toLowerCase().replace(/\b(sin|cos|ln|exp|tanh)\s*x\b/g, '$1(x)')
    .replace(/\s+/g, '').replace(/(\d|\))(?=x|pi|sin|cos|ln|exp|sqrt|abs|\()/g, '$1*')
    .replace(/(pi|x)(?=\()/g, '$1*').replaceAll('**', '^')
  if (fn.length > 36 || /\d\/\d+\*x/.test(fn) && !raw.includes('*')) return
  return fn
}

export function graph(q: Sketch): PlotAction | undefined {
  const local = /(?:(?:[yf]\s*(?:\(\s*x\s*\))?|f\s+(?:of\s+)?x)\s*(?:[=＝]|等于|equals\b)|正弦(?:函数|曲线)|余弦(?:函数|曲线)|绝对值函数|平方根函数|\b(?:sine|cosine|absolute value|square root) function\b)/i
  const source = subject(q, local, /这个函数|这(?:个|条)(?:曲线|抛物线|图像)|它的图像|该函数|上(?:面|述)的?函数|\b(?:this|the given|that) (?:function|curve|graph|parabola)\b/i)
  if (!source || moreThanGraph.test(source) || !(curve.test(q.line) || /画|绘|描|sketch|draw/i.test(q.line))) return
  const normalized = normalize(source)
  const bounds = [...normalized.matchAll(interval)]
  if (bounds.length > 1 && new Set(bounds.map(m => m.slice(1).filter(s => s !== undefined).join(','))).size > 1) return
  const trimmed = normalized.replace(interval, '，')
  if (restriction.test(trimmed.replace(new RegExp(equation, 'ig'), ''))) return
  if (/整体|分之|[，,]\s*(?:乘|再加|再减|除以)|(?:在|从)\s*[正负]?\s*\d+\s*[,，]|(?:on|over)\s+(?:positive|negative)\s+\d/i.test(trimmed)) return
  // 当步讲稿和学生同一句请求可能重复点名。只允许重复同一条已完整解析的表达式。
  const claims = trimmed.split(/[。！？!?\n；;]/).filter(s => equation.test(s))
  const expressions = claims.length ? claims.map(formula) : [formula(trimmed)]
  if (new Set(expressions).size !== 1) return
  const fn = expressions[0]
  if (!fn) return
  // 没有给定义域时只定取景框。坐标轴刻度来自同一个原生 plot，图注不把视窗说成题设区间。
  const ends = bounds[0]?.slice(1).filter(s => s !== undefined)
  const [xMin, xMax] = ends ? [limit(ends[0]!), limit(ends[1]!)]
    : /sin|cos/.test(fn) ? [-2 * Math.PI, 2 * Math.PI]
    : fn === 'sqrt(x)' ? [0, 5] : fn === 'ln(x)' ? [0.1, 5] : [-4, 4]
  if (!(xMax - xMin >= 1e-5 && Math.max(Math.abs(xMin), Math.abs(xMax)) <= 1e5)) return
  const action: PlotAction = { type: 'plot', id: q.id, fn, xMin, xMax, label: 'y = ' + fn }
  try {
    const f = compileExpr(fn)
    const { min, max, valid } = plotRange(action)
    if (/(?:最低点|最高点|顶点)(?:在|是|位于)原点|过原点|through the origin/i.test(source) && f(0) !== 0) return
    if (valid < 0.3 || !Number.isFinite(min + max) || Math.max(Math.abs(min), Math.abs(max)) > 1e10) return
    if (ends && (!Number.isFinite(f(xMin)) || !Number.isFinite(f(xMax)))) return
    return action
  } catch {
    return
  }
}
