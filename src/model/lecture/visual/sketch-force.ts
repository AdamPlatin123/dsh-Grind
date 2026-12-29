import type { SceneAction, ScenePart } from '../scene.js'
import { dot, held, pointer, scene, segment, subject, tag, type Sketch } from './sketch-common.js'

const incline = /斜面|斜坡|坡面|\b(?:incline[d]?|slope|ramp)\b/i
const flat = /水平(?:面|地面|桌面|台面|平面)|桌面|水平放置的桌子|\b(?:horizontal (?:surface|table|plane|floor)|level ground|tabletop)\b/i
const falling = /自由落体|抛体|平抛|斜抛|\b(?:free fall|projectile)\b/i
const weight = /重力|重量|\b(?:gravity|weight|mg)\b/i
const split = /分解|分量|分力|投影|\b(?:components?|resolve|decompose|projection)\b/i
const force = /受力|力图|重力|支持力|法向力|摩擦力|分(?:量|力)|\b(?:free.body|gravity|weight|forces?|components?|friction)\b/i
const applied = /(?:受到?|施加|施以|有|加上|加一|向[上下左右])[一两]?(?:个|道|组)?(?:水平|竖直|向[上下左右]|斜向|恒定|额外|大小为|沿着?斜面).{0,12}(?:的力|恒力|推力|拉力)|另(?:一)?(?:个)?力|冲力|牵引力|压力|升力|水平力|施力|horizontal force|extra force/i
const extra = /浮力|拉力|绳|索|弹簧|推力|推着|推[动向上下一]|外力|斜拉|电[磁场荷]|磁力|受压|曲面|升降|加速(?:的)?(?:车|斜面|平台)|转动|滚动|滚下|传送带|滑轮|(?:多|两)(?:个|只|辆|块|件)(?!分量|分力|方向)|叠放|相互作用|惯性力|压强|力矩|\b(?:buoyan\w*|rope|tension|pull\w*|push\w*|spring|applied|external|electric|magnetic|accelerating (?:plane|ramp|frame)|roll\w*|pulley|two|torque)\b/i

interface Slope {
  /** s > 0。d = 1 表示向右升高，-1 表示向左升高。 */
  s: number
  c: number
  d: number
  caption: string
}
function slopeOf(q: Sketch, text: string): Slope | undefined {
  const angles = [...text.replace(/\^?\{?\\circ\}?/g, '°').matchAll(/([+-]?\d+(?:\.\d+)?)\s*(?:°|度|degrees?\b)/gi)]
  if (angles.length > 1 || /(?:与竖直|与铅直|法线夹角|倾角为?\s*(?:[零一二三四五六七八九十百\d]+(?![\d.°度])|[π]|\\pi)|\d+\s*rad\b|from (?:the )?vertical)/i.test(text)) return
  const degrees = angles[0] ? Number(angles[0][1]) : undefined
  // 未给角度时只显示 θ；屏幕角仅排版。极扁、极陡时一支箭头太短，看不清就不补。
  if (degrees !== undefined && (degrees < 20 || degrees > 70)) return
  const a = (degrees ?? 36) * Math.PI / 180
  const left = /左高|右低|向左(?:上|升)|向右(?:下|降)|(?:rises? (?:to the )?left|slopes? down (?:to the )?right)/i.test(text)
  const right = /右高|左低|向右(?:上|升)|向左(?:下|降)|(?:rises? (?:to the )?right|slopes? down (?:to the )?left)/i.test(text)
  if (left && right) return
  return { s: Math.sin(a), c: Math.cos(a), d: left ? -1 : 1, caption: degrees === undefined
    ? (q.zh ? '倾角 θ · 示意' : 'Slope angle θ') : 'θ = ' + degrees + '°' }
}

/** y 轴朝下。两条虚线只闭合投影平行四边形，不再画支持力。 */
function components(q: Sketch, { c, s, d, caption }: Slope): SceneAction | undefined {
  const x = 50, y = 22, length = 31
  const u = length * s * c * d, v = length * s * s, w = length * c * c
  const a = 33, b = Math.min(29, 11 / s)
  const start = x + 5 * s * d, top = y + 5 * c
  return scene(q, q.zh ? '斜面上的重力分解' : 'Weight components on an incline', [
    tag('title', 50, 5, q.zh ? '重力分解' : 'Resolve mg'),
    segment('slope', start - a * c * d, top + a * s, start + b * c * d, top - b * s, { look: 'faint' }),
    dot('body', x, y), pointer('weight', x, y, x, y + length, { thick: false, look: 'plain' }), tag('mg', x, y + length + 5, 'mg'),
    pointer('along', x, y, x - u, y + v, { tone: 'mine', thick: false, look: 'plain' }),
    tag('parallel', x - 32 * d, y + v - 6, 'mg sin θ'),
    pointer('into', x, y, x + u, y + w, { tone: 'mine', thick: false, look: 'plain' }),
    tag('perpendicular', x + 32 * d, y + w + 2, 'mg cos θ'),
    segment('joinAlong', x - u, y + v, x, y + length, { look: 'ghost' }),
    segment('joinInto', x + u, y + w, x, y + length, { look: 'ghost' }),
    tag('angle', 50, 65, caption),
  ])
}

/** 忽略空气阻力的飞行段，速度箭头不进入受力图。 */
function flight(q: Sketch, text: string): SceneAction | undefined {
  if (!/自由落体|忽略(?:空气)?阻力|不计(?:空气)?阻力|无空气阻力|真空|\b(?:free fall|without (?:air resistance|drag)|neglect\w* (?:air resistance|drag)|in vacuum)\b/i.test(text)) return
  if (/轨迹|路径|速度方向|速度分量|起飞|起跳|着地|落地瞬间|接触|碰撞|推力|轨道|\b(?:trajectory|path|velocity|contact|collision|thrust)\b/i.test(text)) return
  return scene(q, q.zh ? '飞行中只受重力' : 'Weight in free fall', [
    tag('title', 50, 7, q.zh ? '飞行中 · 无阻力' : 'Free fall'),
    dot('body', 50, 20), pointer('weight', 50, 20, 50, 51),
    tag('gravity', 50, 59, q.zh ? '重力 mg' : 'Weight mg'),
  ])
}

const noFriction = /光滑|无摩擦|不计摩擦|忽略摩擦|摩擦力为零|\b(?:smooth|frictionless|without friction|neglect\w* friction)\b/i
const hasFriction = /粗糙|动摩擦|静摩擦|摩擦力|\b(?:rough|friction\w*)\b/i
const resting = /静止|平衡|静置|搁在|放在|\b(?:at rest|stationary|equilibrium|rests? on|sits? on)\b/i
const slidingDown = /下滑|滑下|沿(?:着)?斜面(?:向下|往下)滑|(?:滑块|物块)向下滑|\bslid\w* down\b/i
const slidingUp = /上滑|滑上|沿(?:着)?斜面(?:向上|往上)滑|(?:滑块|物块)向上滑|\bslid\w* up\b/i

function onRamp(q: Sketch, text: string, slope: Slope): SceneAction | undefined {
  const { s, c, d, caption } = slope
  const bare = text.replace(/忽略(?:空气)?阻力|不计(?:空气)?阻力|无空气阻力|without (?:air resistance|drag)/gi, '')
  if (/(?:不|非|并非|未必)(?:是|够|一定)?(?:光滑|粗糙|无摩擦|静止|平衡)|不(?:能)?忽略|不能不计|不能认为|不稳定|有摩擦.{0,6}光滑|光滑.{0,24}有摩擦|阻力|拖力|(?:not|non[- ]?|isn.t)\s*(?:smooth|frictionless|rough|at rest)|air resistance|drag/i.test(bare)) return
  const smooth = noFriction.test(text)
  const friction = hasFriction.test(text.replace(noFriction, ''))
  const down = slidingDown.test(text), up = slidingUp.test(text)
  // “放在斜面上”仅说明位置。光滑斜面仍可下滑，粗糙斜面也不能据此断言静摩擦。
  const still = resting.test(text.replace(/放在|搁在/g, '')) && !up && !down
  const steady = /匀速|constant (?:speed|velocity)/i.test(text)
  if (/重力(?:方向)?(?:竖直)?向上|(?:支持力|法向力)(?:方向)?(?:竖直|沿斜面|垂直(?:于)?斜面向下)|重力沿斜面|静摩擦力为零/.test(text)) return
  if (up && down || smooth && (friction || still || steady) || !smooth && (!still && !(friction && (down || up)) || steady && up)) return
  const x = 50, y = 33, length = 20
  const n = c * length
  const a = Math.min(35, 18 / s)
  const start = x + 4 * s * d, top = y + 4 * c
  const parts: ScenePart[] = [
    tag('angle', 50, 5, caption),
    segment('slope', start - a * c * d, top + a * s, start + a * c * d, top - a * s, { look: 'faint' }),
    dot('body', x, y), pointer('weight', x, y, x, y + length), tag('mg', x + 7 * d, y + length + 1, 'mg'),
    pointer('normal', x, y, x - n * s * d, y - n * c),
    tag('N', x - (n * s + 6) * d, y - n * c - 2, 'N'),
  ]
  if (/物块|木块|滑块|方块|\bblock\b/i.test(text)) {
    // 正方形的内切圆半径恰为质心到斜面的距离。镜像时底边也贴合坡面。
    parts.splice(2, 0, { id: 'block', is: 'shape', x, y, sides: 4, r: 4 * Math.SQRT2, turn: 45 - d * Math.asin(s) * 180 / Math.PI })
  }
  if (!smooth) {
    const f = (up ? -1 : 1) * (still || steady ? s * length : 16)
    parts.push(pointer('friction', x, y, x + f * c * d, y - f * s, { tone: 'mine' }),
      tag('f', x + (f * c + Math.sign(f) * 7) * d, y - f * s - 2, still ? 'fₛ' : 'fₖ'))
  }
  parts.push(tag('scope', 50, 64, q.zh ? '受力方向示意' : 'Force directions'))
  return scene(q, q.zh ? '斜面上物块的受力方向' : 'Forces on a block on a slope', parts)
}

function onTable(q: Sketch, text: string): SceneAction | undefined {
  if (!(resting.test(text) || noFriction.test(text)) || /滑动|运动|匀速|摩擦力|水平方向|竖直方向上加速|friction |mov\w*|slid\w*/i.test(text)) return
  return scene(q, q.zh ? '水平面上物体的受力' : 'Forces on a level surface', [
    segment('surface', 13, 39, 87, 39, { look: 'faint' }), dot('body', 50, 35),
    pointer('normal', 50, 35, 50, 12), tag('N', 68, 13, q.zh ? '支持力 N' : 'Normal N'),
    pointer('weight', 50, 35, 50, 58), tag('mg', 68, 57, q.zh ? '重力 mg' : 'Weight mg'),
    tag('caption', 50, 65, q.zh ? '水平面 · 受力图' : 'Level surface'),
  ])
}

export function mechanics(q: Sketch): SceneAction | undefined {
  if (!force.test(q.line)) return
  let text = subject(q, /斜面|斜坡|坡面|水平面|桌面|水平地面|自由落体|抛体|平抛|斜抛|incline|horizontal surface|tabletop|free fall|projectile|slope|ramp/i, force)
  // 上一句给斜面条件，本句只说“支持力垂直斜面”时也须承接同题倾角。
  const prior = q.context[0]
  if (text === q.line && prior && incline.test(prior) && !held.test(prior) && !/上题|这题|换成|改成|另一个|分情况|另一道/.test(prior) && incline.test(q.line)
    && !/换|另|改为|现在|变成|改成|不同|对比|other|another|change|different/i.test(q.line)
    && !/光滑|粗糙|无摩擦|倾角|静止|下滑|上滑|\d|smooth|rough|frictionless/i.test(q.line)
    && /支持力|法向力|重力方向|normal force/i.test(q.line)) text = prior + '。' + q.line
  if (!text || applied.test(text) || extra.test(text) || /合力|加速度|作用点|受力大小|力的大小|计算|求出|数值|大小关系|运动轨迹|\b(?:resultant|net force|acceleration|calculate|magnitude)\b/i.test(q.line)) return
  if (incline.test(text)) {
    const slope = slopeOf(q, text)
    if (!slope) return
    if (split.test(text) && weight.test(text)) {
      if (/支持力|摩擦力|其它力|所有力|完整受力|normal force|\bfriction\b/i.test(q.line)) return
      return components(q, slope)
    }
    if (split.test(text)) return
    return onRamp(q, text, slope)
  }
  if (flat.test(text)) return onTable(q, text)
  if (falling.test(text)) return flight(q, text)
}
