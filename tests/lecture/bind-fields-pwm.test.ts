import { expect, it } from 'vitest'
import { bindVisual } from '../../src/model/lecture/visual/bind.js'
import { pwm, timer } from '../../src/model/lecture/labs/embedded-pwm.js'
import { examples } from '../../tools/lessons/labs/embedded.js'
import { aloudOf } from '../../src/model/lecture/said.js'

const question = '定时器的计数时钟为 2000 kHz，从 0 向上数到 799 后回零。计数值小于 200 时输出高电平，否则输出低电平。画出 PWM 波形，算出周期和占空比。'
function setup(text: string, p: Record<string, number>) {
  const b = bindVisual('pwm', text)
  expect(b.status, text + ' / ' + b.reason).toBe('ready')
  const actual = Object.fromEntries(b.params.map(x => [x.key, x.value]))
  expect(actual, text).toEqual(p)
  return actual
}

it('pwm · reads the count clock, inclusive top and strict compare separately, including the equality tick', () => {
  for (const line of [question, aloudOf(question), '计数时钟 2 MHz，计数器从零递增到 799 再回 0，CNT < 200 时为高。',
    '定时器向上计数，分频后计数频率 2000000 Hz，ARR=799，CCR1=200，CNT<CCR1 时输出高电平。',
    'A 2 MHz timer counts from 0 through 799 then wraps. High only below 200.',
    'PWM up-counter, count clock 2 MHz. TOP=799, C=200. High while CNT < C.',
    '计数时钟 2 MHz，计数器从 0 开始，向上数到 799 回零，比较值为 200，CNT<C 时输出高电平。',
    'The counter clock is 2000 kHz. Count up from 0 to 799. The output is high while CNT < 200.']) {
    const p = setup(line, { clock: 2, top: 799, compare: 200 })
    expect(pwm(p, 99.5)).toMatchObject({ count: 199, level: 1 })
    expect(pwm(p, 100)).toMatchObject({ ticks: 800, count: 200, level: 0, width: 100, duty: 25, period: 400, hz: 2500 })
    expect(pwm(p, 400)).toMatchObject({ count: 0, level: 1 })
  }
})

it('pwm · matches the original classroom, including both timer limits and constant outputs', () => {
  for (const i of [0, 1] as const) {
    const sample = examples.pwm!
    setup(sample.setup![i] + '\n' + sample.ask![i] + '\n' + sample.lecture[0]![i], { clock: 1, top: 999, compare: 250 })
    for (const p of [{ clock: .1, top: 0, compare: 0 }, { clock: 10, top: 65535, compare: 65536 }]) {
      const actual = setup(timer.given!(p, i === 0), p)
      expect(pwm(actual, 100).duty).toBe(p.compare ? 100 : 0)
    }
  }
  setup(question + '输出频率是 2500 Hz，每个周期 800 拍，高电平时间 100 μs。', { clock: 2, top: 799, compare: 200 })
})

it('pwm · refuses missing or conflicting hardware choices, non-counter frequencies and period readouts', () => {
  for (const line of [question.replace('定时器的计数时钟', 'PWM 输出频率'), question.replace('2000 kHz', '2000'),
    question.replace('小于 200', '小于等于 200'), question.replace('小于 200 时输出高', '小于 200 时输出低'),
    question.replace('从 0', '从 1'), question.replace('799', '799.5'), question.replace('799', '65536'),
    question.replace('200 时', '−1 时'), question.replace('200 时', '65537 时'),
    question.replace('2000 kHz', '11 MHz'), question + '比较值改为 100。', question + '中心对齐。',
    'PWM，计数时钟 1 MHz，ARR=999，CCR=250。', '计数时钟 1MHz，循环 1000 拍，输出高电平 250 拍。',
    '向上计数，系统时钟 2 MHz，预分频 PSC=1，ARR=999，CCR=250，CNT<CCR 时输出高。',
    '定时器 1 MHz 向下计数，ARR=799，CCR1=200，CNT<CCR1 时输出高电平。']) {
    expect(bindVisual('pwm', line).status, line).not.toBe('ready')
  }
  expect(bindVisual('pwm', 'PWM 输出频率 2500 Hz，占空比 25%。').status).toBe('none')
})

it('EMB-2 variations · ignores measured output rates and rejects a different timer channel', () => {
  for (const [top, compare] of [[999, 250], [999, 750], [1999, 250]] as const) {
    const p = { clock: 1, top, compare }
    setup(`计数时钟 1 MHz，从 0 数到 ${top} 再回 0。计数值小于 ${compare} 时为高。一轮是 ${top + 1} μs，频率 ${1e6 / (top + 1)} Hz。`, p)
    setup(`A 1 MHz timer counts from 0 through ${top} then wraps. High only below ${compare}. Find the period, frequency and duty cycle.`, p)
  }
  for (const change of ['CCR2=200，CNT<CCR1 时输出高。', 'CNT<CCR1 时输出高。', 'CCR1=200，CNT<=CCR1 时输出高。']) {
    expect(bindVisual('pwm', '计数时钟 2MHz，向上计数，ARR=799，' + change).status, change).not.toBe('ready')
  }
})

it('pwm · a prescaler input is not the counting frequency and a reversed comparison must not be ignored', () => {
  setup('定时器以 2 MHz 向上计数，计数范围为 0 到 799，比较值 C=200，CNT<C 时输出高电平。', { clock: 2, top: 799, compare: 200 })
  for (const extra of ['改成 CNT>200 时输出高。', '改为 CNT≥200 时输出高。', '输出改成低有效。', '计数上限改为 1200。']) {
    expect(bindVisual('pwm', question + extra).status, extra).not.toBe('ready')
  }
})
