import { expect, it } from 'vitest'
import { bindVisual } from '../../src/model/lecture/visual/bind.js'
import { bjtload } from '../../src/model/lecture/labs/silicon-bjtload.js'
import { cescope } from '../../src/model/lecture/labs/benchwork-cescope.js'
import { rectcap } from '../../src/model/lecture/labs/benchwork-rectcap.js'
import { diodeload } from '../../src/model/lecture/labs/devices-diode.js'
import { opamp } from '../../src/model/lecture/labs/devices-opamp.js'
import { examples as silicon } from '../../tools/lessons/labs/silicon.js'
import { examples as bench } from '../../tools/lessons/labs/benchwork.js'
import { examples as devices } from '../../tools/lessons/labs/devices.js'

function ready(model: string, text: string, p: Record<string, number>) {
  const result = bindVisual(model, text)
  expect(result.status, text + ' / ' + result.reason).toBe('ready')
  expect(Object.fromEntries(result.params.map(x => [x.key, x.value])), text).toEqual(p)
}

for (const [model, spec] of Object.entries({ bjtload, cescope, rectcap, diodeload, opamp })) {
  it(model + ' · bilingual classroom setup and both ends of every supported input', () => {
    const sample = (silicon[model] ?? bench[model] ?? devices[model])!
    const p = (field: 'initial' | 'min' | 'max') => Object.fromEntries(spec.spec.controls.map(c => [c.key, c[field]]))
    for (const i of [0, 1] as const) {
      const problem = sample.setup![i] + '\n' + sample.ask![i]
      ready(model, problem, p('initial'))
      ready(model, problem + '\n' + sample.lecture[0]![i], p('initial'))
      for (const field of ['min', 'max'] as const) {
        ready(model, spec.given!(p(field), i === 0), p(field))
      }
    }
  })
}

it('converts attached quantities, not coincidental numbers or an output equation', () => {
  const setup = String.raw`共射极，\(V_{CC}=6200\,\mathrm{mV}\)，\(R_C=1500\,\Omega\)，\(\beta=120\)，I_B=0.025 mA。`
  ready('bjtload', setup + 'I_C=β I_B=3 mA，VCE=1.7 V。另写 IB=25 µA。', { ib: 25, rc: 1.5, vcc: 6.2, beta: 120 })
  expect(bindVisual('bjtload', setup + '现在 IB 为 80 μA。')).toMatchObject({ status: 'conflict', params: [] })
  expect(bindVisual('bjtload', '第100问，VCE=5V，I_C=80µA，R1=1kΩ，IC/IB=100。').status).toBe('none')
  expect(bindVisual('bjtload', '基极电流是 25μA，集电极电流 3mA，Vce 2V')).toMatchObject({
    status: 'partial', params: [{ key: 'ib', value: 25 }],
  })
})

it('does not clamp out-of-range settings or borrow a different topology or VCE floor', () => {
  const setup = 'IB = 80 µA，RC = 1 千欧，β = 100，VCC = '
  ready('bjtload', setup + '12V', { ib: 80, rc: 1, beta: 100, vcc: 12 })
  for (const part of ['25V', '5V，VCE(sat) = 0.3 V', '5 V，RE=100 Ω', '5V，改接 PNP', '3 到 5 V']) {
    expect(bindVisual('bjtload', setup + part).status, part).toBe('conflict')
  }
  expect(bindVisual('bjtload', setup + '5').status).toBe('partial')
})

it('keeps a base sine distinct from a DC clamp and a collector reading', () => {
  const stage = 'VCC=7 V, RC=1.5kΩ, beta=110, '
  const wanted = { vcc: 7, rc: 1.5, beta: 110, amp: 15, bias: 30 }
  ready('cescope', stage + 'IBQ=0.03 mA，幅值 15 微安，IC=3.3 mA', wanted)
  ready('cescope', stage + 'i_B(t)=(30 + 15 sin(2000πt)) µA', wanted)
  ready('cescope', stage + 'i_B=30uA + 15uA sin(2π·1000t)', wanted)
  expect(bindVisual('cescope', stage + 'IBQ = 30 µA，输出幅值 15 mV').status).toBe('partial')
  expect(bindVisual('cescope', stage + 'IBQ = 30 µA，幅值 15 µA，2 kHz').status).toBe('conflict')
})

it('distinguishes op-amp feedback legs, symmetric clipping and supply rails', () => {
  const setup = '同相比例运放，Vin = −250 mV，Rf = 22 kΩ，Rg = 8.2 kΩ。'
  const want = { vin: -.25, rf: 22, rg: 8.2, limit: 9 }
  ready('opamp', setup + '输出限于 ±9 V，增益 3.68，Vout = -0.92 V', want)
  ready('opamp', setup + '输出范围 -9 V 至 +9 V', want)
  expect(bindVisual('opamp', setup + '±9 V 供电').status).toBe('partial')
  expect(bindVisual('opamp', setup + '输出限于 -8 V 到 +9 V').status).toBe('conflict')
  expect(bindVisual('invamp', setup).status).toBe('conflict')
  ready('invamp', '理想反相运放，输入 -0.2 V，输入电阻 2 kΩ，反馈电阻 15 kΩ',
    { vin: -.2, rin: 2, rf: 15, limit: 0 })
  expect(bindVisual('invamp', 'Vin=2V，Rf/Rin=5，Vout=-10V，供电±12V').status).toBe('partial')
})

it('preserves Shockley conditions, pA counts and scientific notation', () => {
  const series = 'Vs = 2.4 V, R = 470 Ω, '
  ready('diodeload', series + 'I_S=2×10⁻¹¹ A，n=1，300 K', { supply: 2.4, r: .47, isat: 20 })
  for (const extra of ['Is=1.5 pA', 'Is=1 nA', 'Is=3 pA, n=2', 'Is=10 pA，温度为350K', '恒定压降0.7 V']) {
    expect(bindVisual('diodeload', series + extra).status, extra).toBe('conflict')
  }
})

it('separates per-diode drop, line frequency, ripple and explicit capacitor removal', () => {
  const bridge = '桥式整流，输入峰值 12 V，f=60 Hz，每只二极管压降 650 mV，RL=2200Ω。'
  const p = { vp: 12, hz: 60, drop: .65, rl: 2.2 }
  ready('rectcap', bridge + '并联电容 22000 nF。纹波频率 120 Hz，输出峰值 10.7 V。', { ...p, c: 22 })
  ready('rectcap', bridge + '不接滤波电容', { ...p, c: 0 })
  expect(bindVisual('rectcap', bridge).status).toBe('partial')
  expect(bindVisual('rectcap', '桥式整流，输入峰值10V，纹波频率100Hz，两管总压降1.4V，RL=1kΩ，C=47µF').status).toBe('partial')
})

it('uses only the explicit no-data markers defined by the half-wave model', () => {
  ready('halfrect', '半波整流，理想二极管，输入正弦峰峰值 16 V', { vp: 8, drop: 0, rl: 0, hz: 0 })
  ready('halfrect', '正弦输入有效值 10 V，二极管压降 0.6 V，负载 2 kΩ，频率 0.05 kHz',
    { vp: 10 * Math.SQRT2, drop: .6, rl: 2, hz: 50 })
  const setup = '半波，u_i(t) = 15 sin(100πt) V，V_D=0.7 V'
  ready('halfrect', setup, { vp: 15, drop: .7, rl: 0, hz: 50 })
  expect(bindVisual('halfrect', setup + '，RL=0Ω').status).toBe('conflict')
  expect(bindVisual('halfrect', '理想正弦源，峰值 10 V').status).toBe('partial')
  expect(bindVisual('halfrect', '理想管，输出峰值 10 V').status).toBe('partial')
  expect(bindVisual('signalguide', '输入正弦峰值 12 V').status).toBe('none')
})

it('binds the effective AC leg once, never an arbitrary sample VT or emitter resistor', () => {
  const bias = '静态集电极电流 800 μA，β=150，热电压=0.026 V。'
  const p = { ic: .8, beta: 150, vt: 26 }
  ready('ceequiv', bias + '发射极交流接地，RC=3 kΩ，RL=6 kΩ，并联。', { ...p, rc: 2 })
  ready('ceequiv', bias + 'RC∥RL=3.6 kΩ，gm≈31mS。', { ...p, rc: 3.6 })
  ready('emfollower', bias + '共集，RE=2.2 kΩ，输入电阻333 kΩ。', { ...p, re: 2.2 })
  expect(bindVisual('ceequiv', bias + 'RC=2kΩ, RE=120Ω').status).toBe('conflict')
  expect(bindVisual('ceequiv', bias + 'RC=2kΩ, RL=2kΩ').status).toBe('partial')
  expect(bindVisual('emfollower', 'ICQ=1mA,β=100,RE=2kΩ,VBE=0.7 V').status).toBe('partial')
})

it('binds only a signed differential input, not common mode or a branch reading', () => {
  const stage = '匹配差分对，I_T=2000 μA，V_T=25 mV。'
  const p = { it: 2, vt: 25 }
  ready('diffpair', stage + 'v_B1=0.67 V，v_B2=0.70 V', { ...p, vd: -30 })
  ready('diffpair', stage + 'v_B2−v_B1 = 12 mV', { ...p, vd: -12 })
  ready('diffpair', stage + 'v_d = +0.05 V，I_C1=1.76mA，I_C2=0.24mA。', { ...p, vd: 50 })
  ready('diffpair', stage + '两输入端电压相等。', { ...p, vd: 0 })
  expect(bindVisual('diffpair', stage + '共模电压 25 mV，I_C1=1 mA').status).toBe('partial')
  expect(bindVisual('diffpair', stage + 'vd=+10mV，VB1=0.7V，VB2=0.71V').status).toBe('conflict')
})

// New lab packages need not be present for the binder to work. Exercise the
// classroom wording, including input/output routing without a named Rf or Rin.
it('binds both language versions of the half-wave and inverting classroom examples', () => {
  const half = { vp: 1.4, drop: .7, rl: 1, hz: 50 }, inv = { vin: 1, rin: 10, rf: 30, limit: 6 }
  ready('halfrect', '正弦源峰值 1.4 V，频率 50 Hz。一只二极管正向串接 1 kΩ 电阻，无滤波。导通时管压降固定为 0.7 V。', half)
  ready('halfrect', 'A 50 Hz sine source peaks at 1.4 V. A forward diode with a fixed 0.7 V drop feeds a 1 kΩ load. There is no filter.', half)
  ready('invamp', '理想运放的同相端接地。1 V 输入经 10 kΩ 接反相端，输出经 30 kΩ 反馈到反相端。输出限幅 ±6 V。', inv)
  ready('invamp', 'Ground the + input. Feed 1 V through 10 kΩ to the − input. Connect 30 kΩ from the output back to −. The ideal op-amp clips at ±6 V.', inv)
  ready('invamp', 'Inverting stage, + input grounded. Vin = 1 V, Rin = 10 kΩ, Rf = 30 kΩ. Output limited to ±6 V.', inv)
  ready('halfrect', 'A positive half-wave rectifier has a 1.4 V peak sine source, a resistive load and no filter. Fixed forward drop 0.7 V. R = 1 kΩ. f = 50 Hz.', half)
})

it('keeps voltage notation distinct from unrelated peaks, alternatives and power rails', () => {
  const half = { vp: 8, drop: 0, rl: 0, hz: 0 }
  ready('halfrect', '理想二极管，正弦源 Vin = 16 Vpp。', half)
  ready('halfrect', '理想二极管，V_{pp}=16 V。', half)
  ready('halfrect', '理想二极管，正弦源 Vin=8 Vrms。', { ...half, vp: 8 * Math.SQRT2 })
  expect(bindVisual('halfrect', '理想二极管，V_p=8 V，Rs=200 Ω').status).toBe('conflict')
  expect(bindVisual('halfrect', '理想二极管，V_p=8 V，f=0').status).toBe('conflict')
  expect(bindVisual('halfrect', '输入峰值 8V。')).toMatchObject({ status: 'partial', params: [{ key: 'vp', value: 8 }] })
  expect(bindVisual('invamp', 'Vin=1 V、2 V、3 V。Rin=10kΩ，Rf=30kΩ。').status).toBe('conflict')
  expect(bindVisual('invamp', '理想反相放大器。Rin=10kΩ，Rf=30kΩ。输出为3V。')).toMatchObject({
    status: 'partial', params: [{ key: 'rin', value: 10 }, { key: 'rf', value: 30 }],
  })
  ready('opamp', String.raw`Vin=0, R_f=20 k\Omega, R_g=10 k\Omega, 输出限幅 \pm6\,V`,
    { vin: 0, rf: 20, rg: 10, limit: 6 })
})

it('normalises SI prefixes without silently ignoring an incompatible unit', () => {
  ready('bjtload', String.raw`U_{CC}=7V, I_B=2.5\times10^{-5} A, \beta=122, R_C=1.3\,\mathrm{k}\Omega`,
    { ib: 25, rc: 1.3, vcc: 7, beta: 122 })
  for (const suffix of ['1.3 MΩ', '1.3 mΩ', '1.3 kΩ ±5%', '1.3 kΩ / 2']) {
    expect(bindVisual('bjtload', 'U_CC=7 V, I_B=25 µA, β=122, RC=' + suffix).status, suffix).toBe('conflict')
  }
})

it('respects the AC references of both bilingual BJT examples, including a precomputed load', () => {
  const p = { ic: 1, beta: 100, vt: 25 }
  for (const [model, lead, en, resistor] of [
    ['ceequiv', '共射 NPN 在放大区，发射极交流接地。', 'Active NPN, emitter at AC ground.', 'RC'],
    ['emfollower', '共集 NPN 在放大区，集电极交流接地。', 'Active NPN, collector at AC ground.', 'RE'],
  ] as const) {
    const expected = { ...p, [resistor.toLowerCase()]: 2 }
    ready(model, lead + `IC = 1 mA，β = 100，VT = 25 mV，交流负载 ${resistor} = 2 kΩ。忽略 ro 和结电容。`, expected)
    ready(model, en + ` IC = 1 mA, β = 100, VT = 25 mV, AC load ${resistor} = 2 kΩ. Ignore ro and junction capacitances.`, expected)
    ready(model, en + ` IC = 1 mA, β = 100, VT = 25 mV, ${resistor} = 2 kΩ (effective AC load).`, expected)
  }
  const stage = 'ICQ=1mA, β=100, VT=25mV, '
  ready('ceequiv', stage + 'RC=3 kΩ, RL=6 kΩ, RC∥RL=2 kΩ', { ...p, rc: 2 })
  expect(bindVisual('ceequiv', stage + 'RC=3 kΩ, RL=6 kΩ, RC∥RL=3 kΩ').status).toBe('conflict')
  expect(bindVisual('ceequiv', stage + 'RC=3 kΩ，发射极电阻未旁路。').status).toBe('conflict')
  expect(bindVisual('cescope', 'VCC=6V, RC=2kΩ, β=100, 幅值 20 µA。正峰时 IB=40μA').status).toBe('partial')
  expect(bindVisual('diffpair', 'IT=2 mA, VT=25 mV, vd=vB2−vB1=25 mV').status).toBe('conflict')
})

it('binds the differential classroom polarity and refuses finite-tail and MOS cases', () => {
  const p = { it: 2, vt: 25, vd: 25 }
  const problem = '匹配 NPN 差分对，均在放大区，两只 RC 相等。忽略基流和 Early 效应。IT = 2 mA，VT = 25 mV，vB₁ − vB₂ = 25 mV。'
  ready('diffpair', problem + '左、右两管集电极电流相差多少？标出 IC₁ − IC₂，保留正负号。', p)
  ready('diffpair', 'Matched active NPNs, equal RC. Neglect base currents and Early effect. IT = 2 mA, VT = 25 mV, vB₁ − vB₂ = 25 mV.', p)
  ready('diffpair', 'Matched active NPNs, equal RC. Find IC₁−IC₂. IT = 2 mA, VT=25mV, vd = vB₁−vB₂ = −25 mV.', { ...p, vd: -25 })
  for (const extra of ['尾电阻 R_T=10kΩ', '换作 MOS 差分对', 'RC₁=2kΩ，RC₂=5kΩ', '求单端绝对输出电压']) {
    expect(bindVisual('diffpair', problem + extra).status, extra).toBe('conflict')
  }
})

it('分开实际输出限幅和供电，反相级的两侧可以不对称',()=>{
  const given='输入 1 V，Rin = 1 kΩ，Rf = 5 kΩ，'
  for(const ends of ['输出限幅为 +3 V 和 −2 V','输出范围 -2 V 至 +3 V','输出上限 +3000 mV，下限 −2 V','output limits +3 and -2 V']){
    ready('invamp',given+ends,{vin:1,rin:1,rf:5,limit:3,neg:2})
  }
  for(const ends of ['供电 +3 V 和 −2 V','负向下限 −2 V','输出限幅 0 V 到 3 V','输出上限 3 V，下限 −2 V，正向上限 4 V','参考电压 0.25 V，输出限幅 +3 V 和 −2 V']){
    expect(bindVisual('invamp',given+ends).status, ends).not.toBe('ready')
  }
})
