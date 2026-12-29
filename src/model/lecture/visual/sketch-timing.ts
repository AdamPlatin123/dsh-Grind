import type { SceneAction, ScenePart } from '../scene.js'
import { pointer, scene, segment, subject, tag, type Sketch } from './sketch-common.js'

const rising = /上升沿|正(?:跳变|边沿)|低(?:电平)?(?:跳|变|到|转为|到达)高|(?:rising|positive)(?:[ -]clock)?[ -]edge/i
const falling = /下降沿|负(?:跳变|边沿)|高(?:电平)?(?:跳|变|到|转为|到达)低|(?:falling|negative)(?:[ -]clock)?[ -]edge/i
const window = /建立时间|保持时间|采样窗口|建立和保持|setup(?: time)?|hold time|sampling window/i
const strobe = /采样|锁存数据|采集|触发(?:时刻|瞬间|边沿)|sampl\w*|captur\w*/i
const dataFlip = /(?:^|[^a-z])D\s*[- ]?(?:型?触发器|flip[ -]?flop|寄存器|ff\b)|(?:采样|输入|数据)\s*D\b|\bD\s*(?:输入|采样)|\b(?:sample|capture)\s+D\b/i
const other = /串联|级联|分频|反相|移位|锁存器|异步|亚稳|冒险|毛刺|复位|清零|使能|置位|占空|违例|延时|延迟|周期|频率|计数|输出波形|时序余量|临界路径|松弛|偏斜|跨时钟域|建立时间不足|保持时间不足|逻辑门|\b(?:JK|T|RS|SR)[ -]?(?:触发器|flip.flop)|\b(?:cascade\w*|latch\w*|delay|enable|reset|metastab\w*|latency|slack|skew|period|frequency|shift|counter|glitch|edge rate|violation|duty cycle|asynchronous)\b/i

function axis(y: number): ScenePart[] {
  return [pointer('time', 15, y, 91, y, { thick: false, look: 'plain' }), tag('t', 95, y, 't')]
}

function edges(q: Sketch, up: boolean, down: boolean): SceneAction | undefined {
  const high = 18, low = 42
  const parts = [tag('high', 9, high, '1'), tag('low', 9, low, '0'), ...axis(58)]
  if (up && down) {
    parts.push(segment('start', 15, low, 34, low), segment('rise', 34, low, 34, high, { look: 'bright' }),
      segment('pulse', 34, high, 68, high), segment('fall', 68, high, 68, low, { look: 'bright', tone: 'mine' }),
      segment('end', 68, low, 90, low), tag('up', 31, 9, q.zh ? '上升沿' : 'Rising edge'), tag('down', 71, 9, q.zh ? '下降沿' : 'Falling edge'))
  } else {
    const a = up ? low : high, b = up ? high : low
    parts.push(segment('before', 15, a, 51, a), segment('edge', 51, a, 51, b, { look: 'bright', thick: true }),
      segment('after', 51, b, 90, b), tag('change', 51, 9, up ? (q.zh ? '上升沿' : 'Rising edge') : (q.zh ? '下降沿' : 'Falling edge')))
  }
  return scene(q, q.zh ? '数字信号边沿示意' : 'Digital edges · schematic', parts)
}

/** D 画成未指定数值的稳定带，不能把建立区和保持区画成高低电平。
 * 没给出有效沿极性时只标采样时刻。上下两行共用同一个时轴，不暗示 Q 零延迟。 */
function sampling(q: Sketch, up: boolean, down: boolean, showOutput: boolean): SceneAction | undefined {
  if (up && down) return
  const x = 52
  const parts: ScenePart[] = [
    segment('event', x, 6, x, 53, { look: 'ghost' }),
    tag('input', 11, 33, 'D'), segment('stableTop', 24, 26, 80, 26), segment('stableBottom', 24, 40, 80, 40),
    segment('left', 24, 26, 24, 53, { look: 'ghost' }), segment('right', 80, 26, 80, 53, { look: 'ghost' }),
    tag('stable', 52, 33, q.zh ? 'D 保持稳定' : 'D stable'),
    segment('prior', 24, 51, x, 51, { look: 'bright' }), segment('post', x, 51, 80, 51, { tone: 'mine', look: 'bright' }),
    tag('setup', 38, 46, q.zh ? '建立' : 'Setup'), tag('hold', 66, 46, q.zh ? '保持' : 'Hold'),
    ...axis(56),
  ]
  if (up || down) {
    parts.push(tag('clk', 11, 13, 'CLK'), segment('before', 19, up ? 20 : 6, x, up ? 20 : 6),
      segment('edge', x, up ? 20 : 6, x, up ? 6 : 20, { look: 'bright' }), segment('after', x, up ? 6 : 20, 87, up ? 6 : 20))
  } else parts.push(tag('edge', x, 13, q.zh ? '有效时钟沿' : 'Active edge'))
  parts.push(tag('scope', 50, 64, showOutput ? (q.zh ? '随后 Q 取采样值' : 'Q gets sampled D') : (q.zh ? '采样窗口 · 示意' : 'Sampling window')))
  return scene(q, q.zh ? '沿前建立，沿后保持' : 'Setup and hold around the sampling edge', parts)
}

/** 仅在题目明确 Q 在此沿后改变时标出过渡。两段总线表示旧值和本沿采样值，绝不猜 0 或 1。 */
function capture(q: Sketch, up: boolean, flips = true): SceneAction | undefined {
  return scene(q, q.zh ? 'D 触发器沿后更新输出，间距示意' : 'D flip-flop, timing not to scale', [
    tag('clock', 9, 12, 'CLK'), tag('input', 9, 31, 'D'), tag('output', 9, 51, 'Q'),
    segment('mark', 47, 5, 47, 59, { look: 'ghost' }),
    segment('before', 18, up ? 18 : 6, 47, up ? 18 : 6), segment('edge', 47, up ? 18 : 6, 47, up ? 6 : 18, { look: 'bright' }),
    segment('after', 47, up ? 6 : 18, 92, up ? 6 : 18),
    segment('upper', 28, 25, 66, 25), segment('lower', 28, 37, 66, 37),
    tag('sample', 47, 31, q.zh ? '采样值' : 'Sample'),
    segment('oldHi', 18, 45, 55, 45), segment('oldLo', 18, 57, 55, 57),
    tag('past', 32, 51, q.zh ? '旧值' : 'Prior'),
    // 未给出旧值时，两段 Q 可以相等。只用虚线分隔，不能画出每个时钟沿必然翻转的交叉。
    ...(flips ? [segment('a', 55, 45, 62, 57, { tone: 'mine' }), segment('b', 55, 57, 62, 45, { tone: 'mine' })] :
      [segment('update', 58, 43, 58, 59, { look: 'ghost' })]),
    segment('newHi', 62, 45, 92, 45, { look: 'bright' }), segment('newLo', 62, 57, 92, 57, { look: 'bright' }),
    tag('new', 77, 51, q.zh ? '采样值' : 'Sample'), ...axis(65),
  ])
}

/** 只取题目给出的等时位序列。每个单元正好一位，边界才允许跳变。 */
function bits(q: Sketch, text: string): SceneAction | undefined {
  if (!/等(?:时|长)|每(?:一)?(?:拍|个时钟|位时间)|不归零|NRZ(?:-L)?\b|equal (?:bits?|slots?|intervals?)|per (?:clock|cycle)/i.test(text)) return
  if (/NRZ[- ]?I\b|反码|曼彻斯特|反向|反相|双极性|极性翻转|低有效|逆序|最低位|LSB|inverted|reverse|Manchester|active low/i.test(text)) return
  const groups = [...text.matchAll(/(?<![\w.])[01]{2,6}(?![\w.]\d|\w)/g)]
  if (groups.length !== 1 || /\d/.test(text.replace(groups[0]![0], '')) || dataFlip.test(text)) return
  const code = groups[0]![0]
  const parts: ScenePart[] = [tag('high', 8, 19, '1'), tag('low', 8, 43, '0'), ...axis(56)]
  const span = 76 / code.length
  let previous = 0
  for (let i = 0; i < code.length; i++) {
    const x = 15 + i * span, y = code[i] === '1' ? 19 : 43
    if (i) parts.push(y === previous ? segment('tick' + i, x, 15, x, 49, { look: 'ghost' })
      : segment('jump' + i, x, previous, x, y, { look: 'bright' }))
    parts.push(segment('bit' + i, x, y, x + span, y, { look: 'bright' }), tag('value' + i, x + span / 2, 8, code[i]!))
    previous = y
  }
  parts.push(tag('code', 50, 64, q.zh ? '等时位序列' : 'Equal bit times'))
  return scene(q, q.zh ? '二进制逻辑电平' : 'Binary logic levels', parts)
}

export function timing(q: Sketch): SceneAction | undefined {
  const text = subject(q, /上升沿|下降沿|时钟|建立时间|保持时间|触发器|正边沿|负边沿|不归零|等时|每拍|NRZ|edge|setup|hold time|flip[ -]?flop|clock/i, /波形|时序图|采样|timing|waveform/i)
  if (!text || other.test(text)) return
  if (/\d/.test(text)) return bits(q, text)
  const up = rising.test(text) || /上升和下降沿|rising and falling edges/i.test(text)
  const down = falling.test(text) || /下降和上升沿|falling and rising edges/i.test(text)
  if (window.test(text) || strobe.test(text) && dataFlip.test(text)) {
    if (up !== down && !window.test(text) && !/高电平|低电平|总是|一定|每次|必然|always|every/i.test(text)
      && /\bQ\s*(?:随后|接着|之后|然后|才)(?:发生)?(?:翻转|改变|变化)|\bQ (?:then |subsequently )(?:changes|switches|toggles)\b/i.test(text)) return capture(q, up)
    if (/高电平|低电平|翻转|Q\s*(?:变化|波形|输出)|输出\s*Q|toggle|switches?|changes?|Q waveform/i.test(text)) return
    if (up !== down && !window.test(text) && /输出|时序图|\bQ\b|output|timing diagram/i.test(text)) return capture(q, up, false)
    return sampling(q, up, down, !window.test(text) && dataFlip.test(text))
  }
  if ((!up && !down) || dataFlip.test(text) || strobe.test(text) || /宽度|边沿时间|rise time|fall time/i.test(text)) return
  return edges(q, up, down)
}
