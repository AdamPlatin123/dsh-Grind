import { focusSketch } from './bind-lens.js'
import { measuredTriangle } from './sketch-triangle.js'
import type { SceneAction, ScenePart } from '../scene.js'
import type { Action, PlaneAction, PlaneVector } from '../types.js'
import { dot, scene, segment, subject, tag, type Sketch } from './sketch-common.js'

const coord = /(?<![\w.])([A-Za-z]\d?)\s*(?:=|为|是|:|：)?\s*\(\s*([+-]?\d+(?:\.\d+)?)\s*,\s*([+-]?\d+(?:\.\d+)?)\s*\)/g
const vector = /向量|矢量|\bvectors?\b/i
const point = /点|坐标|\b(?:points?|coordinates?)\b/i
/** 方向从 A 到 B 时，分量为 B − A。学生拖动任一点，原生 combo 仍保持两端相接。 */
function between(q: Sketch, text: string): PlaneAction | undefined {
  const positions = [...text.matchAll(coord)]
  if (positions.length !== 2 || !vector.test(text) || !point.test(text) || /点积|垂直|夹角|求和|单位向量|法向|和向量|平移|投影|距离|unit vector|normal|orthogonal|sum|angle/i.test(text)) return
  const remaining = text.replace(coord, '')
  if (/[()=\d]/.test(remaining)) return
  const [a, b] = positions.map(m => ({ name: m[1]!, x: Number(m[2]), y: Number(m[3]), as: 'point' as const }))
  if (!a || !b || a.name === b.name || (a.x === b.x && a.y === b.y) || Math.max(Math.abs(a.x), Math.abs(a.y), Math.abs(b.x), Math.abs(b.y)) > 100) return
  const named = remaining.match(/(?:向量|vector)\s*([A-Za-z]{2})\b/)?.[1]
  const fromTo = remaining.match(/(?:从|from)\s*([A-Za-z])\s*(?:到|指向|to)\s*([A-Za-z])\b/i)
  const direction = fromTo ? fromTo[1]! + fromTo[2]! : named
  if (named && named !== direction || !direction && !/按顺序|连成(?:有向线段|向量)|连接成向量|in that order/i.test(text)) return
  const first = a.name + b.name, reverse = b.name + a.name
  if (direction && direction !== first && direction !== reverse) return
  const [from, to] = direction === reverse ? [b, a] : [a, b]
  return { type: 'plane', id: q.id, vectors: [a, b, { name: from.name + to.name, from: from.name,
    combo: [{ of: to.name, by: 1 }, { of: from.name, by: -1 }] }] }
}

const head = /(?:沿(?:着)?|从|在|到)\s*(?:向量|矢量)?\s*([A-Za-z]\d?)\s*的?\s*(?:末端|终点|箭头处|尖端|头部)\s*(?:处)?[,，]?\s*(?:平移|画出?|放置|接上)\s*(?:向量|矢量)?\s*([A-Za-z]\d?)\b/g
const tail = /(?<!\w)(?:把|将|平移|移动|画出?)?\s*(?:向量|矢量)?\s*([A-Za-z]\d?)\s*(?:的?\s*(?:起点|尾部|尾端))?\s*(?:平移|移动|挪|移|接|放|连|画)?(?:到|至|在)\s*(?:向量|矢量)?\s*([A-Za-z]\d?)\s*的?\s*(?:末端|终点|箭头处|尖端|头部)/g
const english = /\b(?:translate|move|place|shift|draw|attach)\s+(?:(?:the )?tail of )?(?:vector )?([a-z]\d?)\s+(?:at|to|from)\s+(?:the )?(?:tip|head|end|endpoint) of (?:vector )?([a-z]\d?)\b/gi

/** 保留从原点画出的两个原向量。平移副本的分量跟随源向量，起点独立跟随另一向量的尖端。 */
function translated(q: Sketch, text: string): PlaneAction | undefined {
  if (!vector.test(text) || /单位向量|反向|点积|投影|旋转|缩放|矩阵|三维|平行四边形|只画|不要|不能|不平移|差向量|相减|向量差|倍|unit vector|subtract|reverse|rotate|matrix|scale by|projection/i.test(text)) return
  const coords = [...text.matchAll(coord)]
  if (coords.length !== 2) return
  const given = coords.map(m => ({ name: m[1]!, x: Number(m[2]), y: Number(m[3]), as: 'arrow' as const }))
  if (given.some(v => Math.max(Math.abs(v.x), Math.abs(v.y)) > 100 || !v.x && !v.y)) return
  const plain = text.replace(coord, ' $1 ')
  const lead = [...plain.matchAll(head)]
  const moved = [...plain.matchAll(tail), ...plain.matchAll(english)]
  if (lead.length + moved.length !== 1) return
  const move = (lead[0] ?? moved[0])!
  const base = given.find(v => v.name === move[lead.length ? 1 : 2])
  const add = given.find(v => v.name === move[lead.length ? 2 : 1])
  if (!base || !add || base === add || base.x * add.y === base.y * add.x) return
  const rest = plain.replace(move[0], '')
  // “u 和向量 v”是并列列举。只有明确求和时才加画合向量。
  const sum = /(?:画出?|标出?|作出?|显示|得到|求出?|给出|表示|再看|它们的|二者的)\s*(?:这个|一个|它们的)?和向量|向量和|它们的和|合向量|\+|\bsum\b/i.test(rest)
  if (rest.split('+').length > 2 || /暂不|还不|先不|暂缓|不求|不要|不标|只需|只要|not yet|without/i.test(rest) && sum) return
  if (rest.includes('+') && ![base.name + '+' + add.name, add.name + '+' + base.name].some(s => rest.replace(/\s/g, '').includes(s))) return
  const words = rest.replace(/\b(?:vectors?|draw|and|then|with|of|also|the|sum|at|from|origin|given|let|show|plot|first|a pair of)\b/gi, '')
  const names = words.match(/\b[A-Za-z]\d?\b/g) ?? []
  if (names.some(n => n !== base.name && n !== add.name)) return
  if (/[a-z\d()=<>*/-]|移|接|点|距离|角|方向|另外|分别再|长度|中垂|变换|变为|变成|求差|加上|乘|减|除|重合/i.test(words.replace(/\b[A-Za-z]\d?\b/g, '').replace(/原点/g, ''))) return
  const vectors: PlaneVector[] = [base, add,
    { name: 'shift', label: add.name + '′', from: base.name, combo: [{ of: add.name, by: 1 }] }]
  if (sum) vectors.push({ name: 'sum', label: base.name + ' + ' + add.name, combo: [{ of: base.name, by: 1 }, { of: add.name, by: 1 }] })
  const label = q.zh ? '将 ' + add.name + ' 平移到 ' + base.name + ' 的末端' : 'Translate ' + add.name + ' to the tip of ' + base.name
  return { type: 'plane', id: q.id, vectors, label }
}

function plane(q: Sketch, text: string): PlaneAction | undefined {
  // “起点 A、终点 B”仍然是两个点确定一支箭头。不能仅见“终点”便当作两支向量首尾平移。
  if (vector.test(text) && /点\s*[A-Za-z]|\bpoints?\b/i.test(text)) return between(q, text)
  if (/(?:平移|末端|终点|头部|尖端|箭头处|translate|(?:tip|head|end|endpoint) of)/i.test(text) && vector.test(text)) return translated(q, text)
  if (/垂足|连(?:接|成|线)|中点|交点|矩阵|投影|三维|变换|从.+到|旋转|平移|反射|法向|夹角|点积|内积|外积|叉积|首尾|平行四边形|差向量|相减|单位化|\b(?:join|connect|midpoint|intersection|project\w*|matrix|transform\w*|rotation|translate|from|angle|dot product|cross product|tip.to.tail|subtract|difference)\b/i.test(text)) return
  const arrows = vector.test(text)
  if (!arrows && !point.test(text)) return
  const matches = [...text.matchAll(coord)]
  if (!matches.length || matches.length > 6) return
  // 不能扔掉另一个没读懂的坐标，也不能把「向量 AB」画成从原点出发的 A、B 两支箭。
  const rest = text.replace(coord, '')
  if (/[()=∈]|\b[A-Z]{2,3}\b/.test(rest) || /(?:点|向量|points?\b|vectors?\b)\s*[a-z]\d?\b(?!\s*\+)/i.test(rest)) return
  const vectors: PlaneVector[] = []
  for (const m of matches) {
    const name = m[1]!, x = Number(m[2]), y = Number(m[3])
    if (vectors.some(v => v.name === name) || Math.max(Math.abs(x), Math.abs(y)) > 100 || (arrows && x === 0 && y === 0)) return
    vectors.push({ name, x, y, as: arrows ? 'arrow' : 'point' })
  }
  const sum = /向量和|的和(?:向量)?(?:[。，]|$)|和向量|相加|加法|\+|\b(?:sum|add|addition)\b/i.test(rest)
  if (sum) {
    if (!arrows || vectors.length !== 2) return
    const a = vectors[0]!, b = vectors[1]!
    const expression = rest.match(/([A-Za-z]\d?)\s*\+\s*([A-Za-z]\d?)/)
    if (rest.includes('+') && (!expression || ![a.name + b.name, b.name + a.name].includes(expression[1]! + expression[2]!) || /[0-9*-]/.test(rest))) return
    if (a.x! === -b.x! && a.y! === -b.y!) return
    vectors.push({ name: 'sum', label: a.name + ' + ' + b.name, combo: [{ of: a.name, by: 1 }, { of: b.name, by: 1 }] })
  }
  return { type: 'plane', id: q.id, vectors }
}

const triangle = /三角形|[△Δ]|\btriangle\b/i
function triangleScene(q: Sketch, text: string): SceneAction | undefined {
  // 没有边长的示意只编码题目指定的关系。已给坐标、角度或比值不能丢。
  const clean = text.replace(/90\s*(?:°|度|degrees?\b)/gi, '⊥')
  if (/\d|[=:：]\s*(?!⊥)|高线|(?:的|作|画|底边上的)高|外角|内角平分|角平分|外接|内切|相似|全等|斜率|钝角|两(?:个|只)|面积|周长|勾股|内角和|正弦|余弦|垂直平分|圆|\b(?:altitude|bisector|circle|area|perimeter|pythagor\w*|obtuse|similar|congruent)\b/i.test(clean)) return
  const labels = clean.match(/(?:三角形|[△Δ]|[Tt]riangle)\s*([A-Z])\s*([A-Z])\s*([A-Z])(?![a-zA-Z])/)
  const names = labels?.slice(1) ?? []
  if (new Set(names).size !== names.length || (clean.match(/三角形|[△Δ]|\btriangle\b/ig)?.length ?? 0) > 1) return
  const right = /直角|⊥|right(?:[- ]angled)? triangle/i.test(clean)
  const equal = /等边|正三角形|equilateral/i.test(clean)
  const iso = /等腰|isosceles/i.test(clean)
  if (right && equal) return
  const at = clean.match(/(?:∠|角|at\s+)([A-Z])\s*(?:为|是|=)?\s*(?:直角|⊥|$)|(?:直角(?:在|顶点(?:是|为|在))|right angle at)\s*([A-Z])/)
  const corner = at?.[1] ?? at?.[2]
  if (right && names.length && (!corner || !names.includes(corner))) return
  if (/([A-Z])([A-Z])(?:[A-Z])?/.test(clean.replace(labels?.[0] ?? '', ''))) return
  const median = /中线|顶点和对边的?中点|对边中点|median|vertex to (?:the )?midpoint/i.test(clean)
  if (median && (right || names.length || /三条|两条|重心/.test(clean))) return
  const vertex = equal || iso ? 50 : right ? 23 : 41
  const left = right ? 23 : 24
  const end = (right && iso) ? 66 : 76
  const top = equal ? 56 - Math.sqrt(3) * (end - left) / 2 : 13
  const parts: ScenePart[] = [
    segment('left', left, 56, vertex, top), segment('side', vertex, top, end, 56, { thick: right }),
    segment('base', left, 56, end, 56),
  ]
  if (right) {
    parts.push(segment('turn', left + 5, 56, left + 5, 51), segment('square', left + 5, 51, left, 51))
    parts.push(tag('hyp', (vertex + end) / 2 + 10, (top + 56) / 2 - 5, q.zh ? '斜边' : 'Hypotenuse'))
  }
  if (median) {
    const mid = (left + end) / 2
    parts.push(segment('median', vertex, top, mid, 56, { look: 'bright', tone: 'mine' }),
      dot('mid', mid, 56), tag('midpoint', mid, 63, q.zh ? '中点' : 'Midpoint'))
    for (const at of [left, end]) parts.push(segment('equal' + at, (mid + at) / 2 - 1, 54, (mid + at) / 2 + 1, 58))
  }
  if (names.length) {
    if (right) names.unshift(...names.splice((names.indexOf(corner!) + 2) % 3))
    parts.push(tag('a', vertex, top - 6, names[0]!), tag('b', left - 4, 61, names[1]!), tag('c', end + 4, 61, names[2]!))
  }
  const title = right ? (q.zh ? '直角三角形' : 'Right triangle') : equal ? (q.zh ? '等边三角形' : 'Equilateral triangle')
    : iso ? (q.zh ? '等腰三角形' : 'Isosceles triangle') : (q.zh ? '三角形' : 'Triangle')
  return scene(q, title + (q.zh ? ' · 示意' : ' · schematic'), parts)
}

const circle = /圆(?:心|周|形|的|上|与|\s*[A-Z])|切点|半径|直径|[⊙]|\b(?:circle|radius|diameter)\b/i
function circleScene(q: Sketch, text: string): SceneAction | undefined {
  if (/\d|椭圆|圆锥|圆柱|圆弧|圆周角|圆心角|圆周运动|弦|扇形|割线|两条|两个|内切|外切|斜率|方程|半圆|面积|周长|单位圆|坐标|\b(?:two|ellipse|chord|arc|unit circle|equation|area|coordinates?)\b/i.test(text)) return
  const tangent = /切线|切点|tangent/i.test(text)
  const diameter = /直径|diameter/i.test(text)
  if (diameter && tangent || !tangent && !diameter && !/半径|radius/i.test(text)) return
  const center = text.match(/(?:圆心(?:为|是)?|圆|⊙|cent(?:er|re)(?:d at)?|circle)\s*([A-Z])\b/)?.[1]
  const touch = text.match(/(?:切[于点]|切点(?:为|是)|于点|过点?|at|point)\s*([A-Z])\b/)?.[1]
  if (center && center === touch || /\b[A-Z]{2}\b/.test(text)) return
  const parts: ScenePart[] = [
    { id: 'circle', is: 'shape', x: 42, y: 35, r: 24 },
    dot('center', 42, 35), tag('origin', 42, 42, center ?? (q.zh ? '圆心' : 'Center')),
    segment('radius', diameter ? 18 : 42, 35, 66, 35, { thick: true, look: 'bright' }),
    tag('length', diameter ? 42 : 54, 28, diameter ? (q.zh ? '直径' : 'Diameter') : (q.zh ? '半径' : 'Radius')),
  ]
  if (tangent) {
    parts.push(segment('tangent', 66, 5, 66, 65), dot('contact', 66, 35),
      segment('turn', 61.5, 35, 61.5, 39.5), segment('square', 61.5, 39.5, 66, 39.5),
      tag('point', 77, 35, touch ?? (q.zh ? '切点' : 'Contact')), tag('line', 77, 11, q.zh ? '切线' : 'Tangent'))
  }
  return scene(q, tangent ? (q.zh ? '切点处的半径与切线垂直' : 'Radius ⟂ tangent at contact')
    : (q.zh ? '圆 · 示意' : 'Circle · schematic'), parts)
}

function bisector(q: Sketch, text: string): SceneAction | undefined {
  if (/\d|坐标|三角|交点|圆|斜率|方程|作图步骤|圆规|triangle|coordinate|compass|equation/i.test(text)) return
  const ends = text.match(/(?:线段|segment)\s*([A-Z])([A-Z])\b/)
  if (ends && ends[1] === ends[2]) return
  const parts: ScenePart[] = [segment('base', 14, 35, 86, 35), segment('axis', 50, 7, 50, 63, { look: 'bright' }),
    dot('middle', 50, 35), segment('turn', 55, 35, 55, 30), segment('square', 55, 30, 50, 30),
    segment('l', 31, 33, 33, 37), segment('r', 67, 33, 69, 37),
    tag('equal', 36, 45, q.zh ? '中点' : 'Midpoint'), tag('cut', 70, 12, q.zh ? '垂直平分线' : 'Bisector')]
  if (ends) parts.push(tag('a', 14, 43, ends[1]!), tag('b', 86, 43, ends[2]!))
  return scene(q, q.zh ? '线段的垂直平分线' : 'Perpendicular bisector', parts)
}

export function geometry(q: Sketch): Action | undefined {
  const focus=focusSketch(q)
  if(focus)return focus
  const source = subject(q, /三角形|[△Δ⊙]|垂直平分线|中垂线|perpendicular bisector|切线|圆心|半径|直径|[(（]\s*[-+−.\d]|\b(?:triangle|circle)\b/i, /这些点|这两个向量|这个图形|末端|终点|箭头处|平移|translate|(?:tip|head|endpoint) of|\bthese (?:points|vectors)\b/i)
  if (!source) return
  const text = source.replace(/[（]/g, '(').replace(/[）]/g, ')').replace(/，/g, ',').replace(/−/g, '-').replace(/[$`]/g, '')
    .replace(/∠\s*([A-Z])\s*等于\s*/g, '∠$1=')
    .replace(/\\vec\{([a-zA-Z])\}/g, '$1').replace(/\\angle\s*/g, '∠').replace(/\\triangle\s*/g, '△')
  if (/垂直平分线|中垂线|perpendicular bisector/i.test(text)) return bisector(q, text)
  if (triangle.test(text)) return measuredTriangle(q, text) ?? triangleScene(q, text)
  if (circle.test(text)) return circleScene(q, text)
  return plane(q, text)
}
