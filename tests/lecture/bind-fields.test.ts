import { expect, it } from 'vitest'
import { bindVisual } from '../../src/model/lecture/visual/bind.js'
import { phaseFrame, models } from '../../src/model/lecture/labs/machines.js'
import { motorAt, slipmotor } from '../../src/model/lecture/labs/waves-motor.js'
import { examples as machines } from '../../tools/lessons/labs/machines.js'
import { examples as waves } from '../../tools/lessons/labs/waves.js'
import { aloudOf } from '../../src/model/lecture/said.js'

function ready(key: string, text: string, expected: Record<string, number>) {
  const b = bindVisual(key, text)
  expect(b.status, text + ' / ' + b.reason).toBe('ready')
  const p = Object.fromEntries(b.params.map(x => [x.key, x.value]))
  expect(p, text).toEqual(expected)
  return p
}

const field = '三相对称绕组，电源频率为 60 Hz，电机有 6 极，采用 ACB 相序。画出旋转磁场，经过四分之一个电周期，磁极转过多少机械角？'
const slip = '四极三相异步电机接 50 Hz 电源。空载转差率为 0.2%，额定转差率为 4.2%，按负载转矩线性插值。现在带半载，画出磁场和转子，求稳态转速。'

it('rotatingfield · converts pole count to pole pairs and keeps the sign of the sequence', () => {
  for (const line of [field, aloudOf(field), '定子供电频率 0.06 kHz，极对数 p=3，负相序。求旋转磁场的同步转速。',
    'A six-pole machine, 60 Hz, phase sequence A-C-B. Show its rotating field.',
    '三相旋转磁场，60 赫兹，三对磁极，ACB。同步转速 1200 r/min。']) {
    const p = ready('rotatingfield', line, { hz: 60, pairs: 3, reverse: 1 })
    expect(phaseFrame(p, 1 / 240)).toMatchObject({ theta: -90, mechanical: -30, rpm: 1200 })
  }
  ready('rotatingfield', '三相绕组，50Hz，四极，正相序。', { hz: 50, pairs: 2, reverse: 0 })
  ready('rotatingfield', '20000 Hz，十六极，ABC。', { hz: 20000, pairs: 8, reverse: 0 })
})

it('motor conditions · keeps both original languages consistent with the labs and supplied questions', () => {
  for (const [key, sample, spec, p] of [
    ['rotatingfield', machines.rotatingfield!, models.rotatingfield!, { hz: 50, pairs: 2, reverse: 0 }],
    ['slipmotor', waves.slipmotor!, slipmotor, { hz: 50, pairs: 2, load: 50, rated: 4, idle: 0 }],
  ] as const) {
    for (const i of [0, 1] as const) {
      const base = sample.setup![i] + '\n' + sample.ask![i]
      ready(key, base, p)
      ready(key, base + '\n' + sample.lecture[0]![i], p)
      ready(key, spec.given!(p, i === 0), p)
    }
  }
})

it('rotatingfield · does not borrow the phase order, frequency or pole count', () => {
  for (const line of ['三相绕组，电源 50 Hz，4 极。', 'ABC 相序，4 极，转子频率 50 Hz。',
    '三相，50 Hz，ABC，4 个线圈。', '4 极，ABC，f=50。', '4 极，ABC，图上读到频率 50 Hz。']) {
    expect(bindVisual('rotatingfield', line).status, line).toBe('partial')
  }
  for (const line of ['5 极', '3.5 对极', '18 极', '0 Hz', 'ABC 和 ACB', '相序改为 ABC',
    '再把频率改为 50 Hz', '4 极', '单相电机', '三相不平衡', '起点 A 相过零', '以顺时针为正']) {
    expect(bindVisual('rotatingfield', field + line).status, line).toBe('conflict')
  }
  expect(bindVisual('rotatingfield', '现在开始第 3 章，第 4 行的图说明什么？').status).toBe('none')
})

it('slipmotor · interpolates only known steady torque points, percentages are not fractions of rpm', () => {
  for (const text of [slip,
    'A four-pole 50 Hz induction motor. No-load slip 0.2%, rated slip 4.2%. Use linear interpolation at 50% of rated torque.',
    '电源 f=0.05 kHz，2 对极。转差率从空载 0.2% 到额定 4.2% 线性变化。负载转矩占额定值的 50%。']) {
    const p = ready('slipmotor', text, { hz: 50, pairs: 2, idle: .2, rated: 4.2, load: 50 })
    const a = motorAt(p, .04)
    expect(a).toMatchObject({ sync: 1500, rpm: 1467, turn: .04 })
    expect(a.delta).toBeCloseTo(33, 10)
    expect(a.slip).toBeCloseTo(2.2)
    expect(a.gap).toBeCloseTo(7.92)
  }
})

it('slipmotor · a measured speed and one slip value cannot determine the entire load curve', () => {
  for (const line of ['50Hz 四极异步电机，额定转差率4%，半载。转子转速 1470 rpm。',
    '50 Hz，4 极，负载转矩 50%，当前转差率 2%。', slip.replace('半载', '负载'),
    slip.replace('按负载转矩线性插值。', ''), slip.replace('4.2%', '4.2 A'),
    slip.replace('0.2%', '1.2%'), slip + '计算启动转矩。', slip + '反相序 ACB。',
    slip + '再把负载转矩改为 75%。', slip + '堵转时会怎样？']) {
    expect(bindVisual('slipmotor', line).status, line).not.toBe('ready')
  }
})

it('EE-3 variations · bilingual pole counts, swapped sequence and stated axis angles', () => {
  for (const [poles, order] of [[2, 'ABC'], [2, 'ACB'], [4, 'ACB']] as const) {
    const p = { hz: 50, pairs: poles / 2, reverse: Number(order === 'ACB') }
    for (const line of [`50 Hz，${poles} 极，${order}。逆时针为正。绕组轴取 0°、120°、240° 电角，A 在 0 ms 达峰。`,
      `50 Hz, ${poles} poles, ${order}. View from the same end. Positive winding axes at 0°, 120°, 240° electrical, counterclockwise. A peaks at zero.`]) {
      ready('rotatingfield', line, p)
    }
  }
  ready('rotatingfield', '定子三相绕组，0.05 kHz，2 对极，相序为 A、C、B。', { hz: 50, pairs: 2, reverse: 1 })
  for (const line of ['三相绕组 ABC 的空间夹角为 120°，50 Hz，4 极。', '50 Hz，4 极，A、B、C 三相绕组。',
    '三相绕组，50 Hz，2 或 4 极，ABC 相序。', '三相绕组，50 Hz，4 极，默认相序 ABC。',
    '三相绕组，50 Hz，4 极，ABC 相序。再交换 B 和 C。', slip + '相序 A-C-B。']) {
    expect(bindVisual(line.startsWith(slip) ? 'slipmotor' : 'rotatingfield', line).status, line).not.toBe('ready')
  }
})

it('motor conditions · ordinal poles and slip or switching frequencies are not a supply setup', () => {
  const p = { pairs: 2, reverse: 0, hz: 50 }
  for (const text of ['ABC 相序的 50 Hz 四极电机。画出三相旋转磁场。', '50 Hz、4 极、ABC。', '三相绕组\n50 Hz\nABC\n4 极',
    '三相绕组，频率 50 Hz，磁极数 2p=4，正序。']) ready('rotatingfield', text, p)
  for (const line of ['三相电源 50 Hz，ABC 相序，观察第 4 极。', '50 Hz 转差频率，4 极，ABC。',
    '定子 4 极，ABC 相序，开关频率 50 Hz。', 'A twenty-four pole motor, 50 Hz, ABC.',
    '三相绕组，4 极，ABC，角频率 50 Hz。', '相序 ABC，50Hz，2 极或 4 极。',
    '默认用 ABC 相序。电源 50 Hz，定子 4 极。']) {
    expect(bindVisual('rotatingfield', line).status, line).not.toBe('ready')
  }
  ready('slipmotor', '50 Hz 四极异步电机，空载时转差率 0.2%，额定负载时转差率 4.2%，负载为额定转矩的 50%，按线性关系插值。',
    { pairs: 2, hz: 50, idle: .2, rated: 4.2, load: 50 })
})
