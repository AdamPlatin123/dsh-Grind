import { otherExample } from '../labs/topic-limits.js'
import { Conditions } from './bind-core.js'
import type { Quantity } from './bind-quantity.js'

// The model takes MHz *after* prescaling. A duty-cycle readout and a
// measured period do not determine the underlying clock and registers.
function countClock(q: Quantity, divider: boolean) {
  const name = q.label.split(/[,;。!?\n]/).at(-1)!.trim()
  if (/输出|系统|总线|晶振|内核|源时钟|分频前|\b(?:output|system|core|bus|crystal|source)\b/i.test(name)) return false
  if (/^(?:fcnt|fcount|ftick)$/.test(q.symbol) ||
    /(?:计数(?:器)?(?:时钟(?:频率)?|频率)|分频后(?:的)?(?:时钟|频率)|(?:count(?:er|ing)?|tick) (?:clock|frequency)(?: frequency)?)$/i.test(name)) return true
  if (divider) return false
  return q.symbol === 'fclk' || /(?:定时器时钟(?:频率)?|\btimer clock(?: frequency)?)$/i.test(name) ||
    q.dimension === 'Hz' && (/^(?:的?计数时钟|(?:timer|counter) counts?\b)/i.test(q.right) ||
      /\bat$/i.test(q.left) && /^,? *count up\b/i.test(q.right) ||
      /(?:定时器|计数器)以$/.test(name) && /^向上计数/.test(q.right))
}

const countRange = /(?:从|自|由|向上数|向上计数|计数器数|计数范围[:为]?|\bfrom|\bcount(?:s)?(?: up)?) *(?:0|零) *(?:开始 *,? *)?(?:向上)?(?:计数|数|递增)? *(?:到|至|~|through|to)$/i
const compared = /(?:计数(?:器)?(?:值)?|计数器的值|\bcnt|\bcount(?:er)?) *(?:小于|<|低于|(?:is )?(?:below|less than))$/i
const highAfter = /^(?:时|则|就|,)* *(?:输出(?:为)?|为|保持)(?:逻辑)?高|^时高|^(?:, *)?(?:the )?output is high/i
const highBefore = /(?:输出(?:为)?高(?:电平)?|高电平条件|\bhigh\b)[^。;!\n]{0,40}$/i
const top = /(?:计数(?:器)?上限|计数最大值|自动重装(?:载)?值|上限(?:值)?|\b(?:top count|auto.reload value))$/i
const threshold = /(?:比较(?:寄存器)?值(?: *C)?|\bcompare(?: value| register| C)?)$/i

export function timerPWM(input: string) {
  const c = new Conditions(input)
  c.reject(otherExample.pwm!, '只支持向上计数且比较输出高有效', 'Needs edge-aligned, active-high up-counting')
  c.reject(/(?:CNT|计数值?|计数器) *(?:>|≥|大于)[^,。;\n]{0,22}(?:高|high)/i,
    '此实验不支持反向比较', 'This experiment cannot invert the comparison')
  c.reject(/(?:≤|<=|不大于|大于等于|小于或等于|高电平无效|低有效|反相输出|反向计数|递减计数|双边沿|互补输出|死区时间|脉冲跳跃|PWM *模式 *2|PWM *mode *2|less than or equal|active[- ]low|counts? down|down counter|inverted output)/i,
    '此实验仅在 CNT < C 时输出高电平', 'The high condition must be CNT < C')
  c.reject(/(?:从|自|由|from) *[1-9]\d* *(?:向上)?(?:计数|数|递增)? *(?:到|至|through|to) *\d/i,
    '此实验从 0 计数', 'This counter starts at zero')
  const channels = new Set(c.text.toLowerCase().match(/\bccr\d+\b/g))
  if (channels.size > 1) c.fail('比较通道不唯一', 'Specify a single compare channel')
  const divider = /预分频|分频系数|\bpsc\b|prescal/i.test(c.text)
  let up = /向上(?:数|计数)|递增计数|\b(?:counts? up|up[- ]count(?:er|ing)?)\b/i.test(c.text)
  const namedC = /\bcnt *(?:<|小于) *c\b/i.test(c.text)
  let active = /\bhigh (?:only )?(?:while|when|if|for) cnt *< *(?:c|ccr\d*)\b/i.test(c.text) ||
    /(?:计数(?:器)?(?:值)?|\bcnt) *(?:小于|<) *(?:c|ccr\d*|比较值) *(?:时)? *(?:输出(?:为)?|为)高/i.test(c.text) ||
    /(?:PWM *模式 *1|PWM *mode *1)/i.test(c.text) && /高(?:电平)?有效|active[- ]high/i.test(c.text)
  for (const q of c.facts) {
    if (countClock(q, divider)) {
      const hz = c.number('clock', 'Hz', q)
      if (hz !== undefined) c.add('clock', hz / 1e6)
    } else if (countRange.test(q.left)) {
      c.take('top', '', q)
      up = true
    } else if (/^(?:top|arr)$/.test(q.symbol) || top.test(q.label)) c.take('top', '', q)
    else if (compared.test(q.left) || /\bhigh (?:only )?(?:below|under)$/i.test(q.left)) {
      if (/^(?:时)? *(?:输出(?:为)?|为)低/.test(q.right) || /\blow (?:only )?(?:when|while|if)/i.test(q.left)) {
        c.fail('比较输出的电平相反', 'Reversed output polarity')
      } else {
        c.take('compare', '', q)
        if (highBefore.test(q.left) || highAfter.test(q.right)) active = true
      }
    } else if (threshold.test(q.label) || ((/^ccr\d*$/.test(q.symbol) || namedC && q.symbol === 'c') && /(?:[=:]|等于|为|是|is)$/i.test(q.left))) {
      c.take('compare', '', q)
    }
  }
  if (c.value('top') !== undefined && !up) c.incomplete('up-count')
  if (c.value('compare') !== undefined && !active) c.incomplete('CNT < C')
  return c.finish({ compare: [0, 65536, true], top: [0, 65535, true], clock: [.1, 10] })
}
