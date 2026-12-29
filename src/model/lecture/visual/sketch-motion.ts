import type { SceneAction, ScenePart } from '../scene.js'
import { dot, pointer, scene, segment, subject, tag, type Sketch } from './sketch-common.js'

/** 理想平抛。只画形状，用释放点作原点、向下为正。终端没有地面，不能从画框读出射程或落地时间。 */
function horizontal(q: Sketch, text: string): SceneAction | undefined {
  if (!/轨迹|路径|曲线|轨道|trajectory|path|curve/i.test(q.line)
    || !/平抛|水平抛出|水平飞出|horizontal(?:ly)? (?:launch\w*|project\w*|throw\w*)|(?:thrown|launched) horizontally/i.test(text)) return
  const bare = text.replace(/忽略(?:空气)?阻力|不计(?:空气)?阻力|无空气阻力|without (?:air resistance|drag)|(?:neglect\w*|ignor\w*) (?:air resistance|drag)/gi, '')
  if (/阻力|斜抛|竖直上抛|风|落点|射程|末速度|落地|分量|受力|抛出点高度|最高点|角度|两条|比较|匀速直线|数值|加速度方向|\d|drag|air resistance|wind|compare|range|landing|components?|force|acceleration|two\b/i.test(bare)) return
  const left = /向左|往左|to the left|leftward/i.test(text), x = left ? 83 : 17, y = 16, d = left ? -1 : 1
  const parts: ScenePart[] = [
    tag('scope', 50, 5, q.zh ? '平抛 · 无阻力' : 'Horizontal launch'),
    dot('start', x, y), tag('origin', x - d * 6, y - 5, 'O'),
    pointer('x', x, y, x + 70 * d, y, { thick: false, look: 'plain' }), tag('xAxis', x + 77 * d, y, 'x'),
    pointer('y', x, y, x, 55, { thick: false, look: 'plain' }), tag('yAxis', x, 61, 'y'),
  ]
  // 不插入实验参数。抛物线在同一取景框内分段取样，不把末端标成落点。
  const at = (p: number) => [x + d * 64 * p, y + 39 * p ** 2] as const
  for (let i = 0; i < 14; i++) {
    const a = at(i / 14), b = at((i + 1) / 14)
    parts.push(segment('arc' + i, a[0], a[1], b[0], b[1], { look: 'bright', tone: 'mine' }))
  }
  parts.push(tag('relation', 50, 49, 'y ∝ x²'), tag('note', 50, 63, q.zh ? '轨迹示意' : 'No drag · sketch'))
  return scene(q, q.zh ? '平抛轨迹，纵轴向下' : 'Horizontal launch, y positive down', parts)
}

function float(q: Sketch, text: string): SceneAction | undefined {
  if (!/浮力|buoyan\w*/i.test(q.line) || !/浸在|浸入|浸没|浸水|漂浮|悬浮|水中|液体中|immersed|submerged|in (?:water|a liquid)|floating/i.test(text)) return
  if (/触底|底部|贴底|沉底|容器底|接触|水面下方|吸盘|密度|斜面|绳|弹簧|外力|流动|加速|电梯|太空|漂浮深度|大小|数值|体积|计算|排开|中心|作用点|不同|比较|浮力变化|\d|bottom|contact|density|spring|rope|flowing|accelerat\w*|volume|magnitude|center of|compare/i.test(text)) return
  const equilibrium = /漂浮|悬浮|静止在水面|水面静止|floating at rest|neutrally buoyant/i.test(text)
  const all = /受力|平衡|重力|合力|free.body|weight|equilibrium/i.test(text)
  if (all && !equilibrium) return
  if (!all && !/上|方向|示意|浮力箭头|upward|direction|arrow/i.test(q.line)) return
  return scene(q, all ? (q.zh ? '静止时的浮力与重力' : 'Weight and buoyancy at rest') : (q.zh ? '浮力方向' : 'Direction of buoyancy'), [
    tag('scope', 50, 6, all ? (q.zh ? '漂浮或悬浮 · 静止' : 'At rest') : (q.zh ? '只看浮力方向' : 'Buoyancy only')),
    { id: 'body', is: 'shape', x: 50, y: 35, sides: 4, turn: 45, r: 10 },
    dot('center', 50, 35), pointer('buoyancy', 50, 35, 50, 14), tag('B', 70, 17, q.zh ? '浮力' : 'Buoyancy'),
    ...(all ? [pointer('weight', 50, 35, 50, 56, { tone: 'mine' }), tag('W', 70, 54, q.zh ? '重力' : 'Weight')] : []),
    tag('note', 50, 64, q.zh ? '液体中 · 示意' : 'In a fluid'),
  ])
}

export function motion(q: Sketch): SceneAction | undefined {
  const text = subject(q, /平抛|水平抛出|水平飞出|漂浮|悬浮|浸入|水中|thrown horizontally|launched horizontally|horizontal\w* (?:launch|project|throw)|in water|floating|submerged/i,
    /曲线|轨迹|路径|浮力|trajectory|buoyan\w*/i)
  if (!text) return
  return horizontal(q, text) ?? float(q, text)
}
