import { expect, it } from 'vitest'
import { bindVisual } from '../../src/model/lecture/visual/bind.js'
import { focAt, vectorfoc } from '../../src/model/lecture/labs/drive-foc.js'
import { examples } from '../../tools/lessons/labs/drives.js'
import { aloudOf } from '../../src/model/lecture/said.js'

function setup(text: string, expected: Record<string, number>) {
  const b = bindVisual('vectorfoc', text)
  expect(b.status, text + ' / ' + b.reason).toBe('ready')
  const p = Object.fromEntries(b.params.map(x => [x.key, x.value]))
  expect(p).toEqual(expected)
  return p
}

const stage = '表贴式永磁同步电机，极对数 p=2，电角频率 50 Hz。'
const ask = '给定 d 轴电流 0 A，q 轴电流 4000 mA。估计电角比真实电角超前 90°。画出 FOC 电流投影，选择 B 相。'
const probe = { pairs: 2, idref: 0, iqref: 4, error: 90, probe: 1 }

it('vectorfoc · binds the command in the estimated frame and projects onto the selected phase', () => {
  for (const text of [stage + ask, aloudOf(stage + ask),
    stage + String.raw`给定 \(i_d^*=0\,A\)，\(i_q^*=4\,A\)，估计角偏差 +90°。选 B 相。`,
    'A four-pole surface PM machine. Commands d, q = 0, 4 A, angle error +90°. Probe B.',
    '表贴永磁机，2 对极，给定 d、q 电流分别为 0、4 A。估计角偏差 90°。求 B 相瞬时电流。']) {
    const p = setup(text, probe)
    const a = focAt(p, .005)
    expect(a).toMatchObject({ theta: 90, d: -4, q: 0, torque: 0 })
    expect(a.current).toBeCloseTo(-2 * Math.sqrt(3), 10)
  }
})

it('vectorfoc · angle feedback can be exact or explicitly lagging and phase A is not inferred from the starting axis', () => {
  const lesson = examples.vectorfoc!
  for (const i of [0, 1] as const) {
    const text = lesson.setup![i] + '\n' + lesson.ask![i]
    const p = setup(text, { ...probe, error: 0, probe: 0 })
    expect(focAt(p, .005)).toMatchObject({ q: 4, d: 0, current: -4, torque: 1.2 })
    expect(bindVisual('vectorfoc', lesson.setup![i]).status).toBe('partial')
    setup(vectorfoc.given!(probe, i === 0), probe)
  }
  const p = setup(stage + 'idref=0 A，iqref=4 A。估计角落后实际角 90 度。选择 C 相。', { ...probe, error: -90, probe: 2 })
  expect(focAt(p, 0).d).toBe(4)
  setup(stage + 'd 轴电流给定 −1 A，q 轴电流给定 2 A。角度估计准确。看 A 相。', { ...probe, idref: -1, iqref: 2, error: 0, probe: 0 })
})

it('vectorfoc · no defaults for a missing reference, probe, angle error, machine or fixed physical constraints', () => {
  for (const line of [stage + ask.replace('给定', '实际'), stage + ask.replace('选择 B 相。', 'A 相正轴为起点。'),
    stage + ask.replace('估计电角比真实电角超前 90°。', 'q 轴超前 d 轴 90°。'), stage + ask.replace('4000 mA', '4000'),
    stage + ask.replace('4000 mA', '6 A'), stage + ask.replace('90°', '200°'), stage.replace('50 Hz', '60 Hz') + ask,
    stage.replace('表贴式', '内置式') + ask, stage + ask + '再改选 C 相。', stage + ask + 'Ld=Lq=12 mH。',
    stage + ask + '实际永磁磁链 80 mWb。', stage + ask + '按功率不变变换计算。', stage + ask + '估计角偏差 −90°。',
    stage + ask.replace('选择 B 相。', '现在 A 相为负 4 A。'), stage + ask.replace('4000 mA', '4 V')]) {
    expect(bindVisual('vectorfoc', line).status, line).not.toBe('ready')
  }
  setup(stage + ask + '实际 d 轴电流为 −4 A，实际 q 轴电流为 0 A，转矩为 0 N·m。', probe)
})

it('vectorfoc · checks the motor constants before using the fixed demonstration clock, flux or torque', () => {
  const withoutClock = stage.replace('电角频率 50 Hz', '')
  for (const text of [withoutClock + ask + '5 ms 后的电流是多少？', stage + ask + '转速 1800 rpm。',
    stage + ask + 'q 轴超前 d 轴 45°。', stage + ask + '并求转矩。', stage + ask + '求磁链。',
    stage + ask + '永磁磁链 0.08 Wb。', stage + ask + 'ψ_m=80 mWb。',
    stage + ask.replace('给定', '实际测得'), stage + ask.replace('选择 B 相', '测得 A 相电流 2 A'),
    stage + ask.replace('给定 d 轴电流', '给定 d 轴电流有效值'), stage + ask.replace('选择 B 相', '选择 A 相和 B 相')]) {
    expect(bindVisual('vectorfoc', text).status, text).not.toBe('ready')
  }
  setup(stage + ask + '转速 1500 rpm，永磁磁链 0.1 Wb，Ld=Lq=0.01 H。求转矩和磁链。', probe)
})
