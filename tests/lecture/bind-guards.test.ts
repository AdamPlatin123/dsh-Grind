import { expect, it } from 'vitest'
import { bindVisual } from '../../src/model/lecture/visual/bind.js'

// Same numbers, same units, wrong roles. A full condition set must not be
// reconstructed by borrowing e.g. the peak at the load or the final height.
const cases: Record<string, Record<string, [given: string, distractor: string]>> = {
  bjtload: {
    vcc: ['VCC=5V', 'VCE=5V'], rc: ['RC=1kΩ', 'R1=1kΩ'], beta: ['β=100', 'Av=100'], ib: ['IB=80µA', 'IC=80µA'],
  },
  cescope: {
    vcc: ['VCC=6V', 'VCE=6V'], rc: ['RC=2kΩ', 'Rin=2kΩ'], beta: ['β=125', 'Av=125'],
    bias: ['IBQ=30µA', 'ICQ=30µA'], amp: ['幅值 28µA', '输出幅值 28µA'],
  },
  ceequiv: {
    ic: ['ICQ=2mA', 'IEQ=2mA'], beta: ['β=110', 'Av=110'], vt: ['VT=25mV', 'Vin=25mV'], rc: ['RC=3kΩ', 'Rin=3kΩ'],
  },
  emfollower: {
    ic: ['ICQ=1mA', 'IEQ=1mA'], beta: ['β=80', 'Av=80'], vt: ['VT=26mV', 'Vin=26mV'], re: ['RE=2kΩ', 'Rin=2kΩ'],
  },
  diffpair: {
    it: ['IT=2mA', 'IC1=2mA'], vd: ['vd=20mV', 'Vcm=20mV'], vt: ['VT=25mV', 'VBE=25mV'],
  },
  opamp: {
    vin: ['Vin=3V', 'Vout=3V'], rf: ['Rf=20kΩ', 'R2=20kΩ'], rg: ['Rg=10kΩ', 'R1=10kΩ'],
    limit: ['输出限幅±6V', '双电源±6V'],
  },
  invamp: {
    vin: ['Vin=1V', 'Vout=1V'], rf: ['Rf=30kΩ', 'R2=30kΩ'], rin: ['Rin=10kΩ', 'R1=10kΩ'],
  },
  diodeload: {
    supply: ['Vs=2V', 'Vd=2V'], r: ['R=2kΩ', 'Rload=2kΩ'], isat: ['Is=12pA', 'Id=12pA'],
  },
  rectcap: {
    vp: ['输入峰值 10V', '输出峰值 10V'], drop: ['每管压降 0.7V', '两管总压降 0.7V'], hz: ['f=50Hz', '纹波频率 50Hz'],
    rl: ['RL=1kΩ', 'R2=1kΩ'], c: ['C=47µF', 'C2=47µF'],
  },
  halfrect: { vp: ['Vp=12V', '输出峰值 12V'], drop: ['VD=0.7V', '两管总压降 0.7V'] },
  motion: { speed: ['v0=5m/s', '末速度 5m/s'], acceleration: ['a=2m/s²', '重力加速度 2m/s²'] },
  projectile: {
    speed: ['v0=12m/s', '末速度 12m/s'], angle: ['仰角 35°', '落地角 35°'], height: ['初始高度 5m', '最高点高度 5m'],
    mass: ['m=1kg', 'm2=1kg'],
  },
  spring: { mass: ['m=1kg', 'm2=1kg'], stiffness: ['k=32N/m', 'k2=32N/m'], amplitude: ['A=0.1m', '位移 0.1m'] },
  buoyancy: {
    density: ['ρ物=800kg/m³', 'ρ甲=800kg/m³'], fluid: ['ρ液=1200kg/m³', 'ρ乙=1200kg/m³'],
    volume: ['V=1L', '排液体积 1L'], centre: ['松手高度 -5cm', '最后中心高度 -5cm'],
  },
}

it('removing any required input blocks auto-completion despite a numerically matching distractor', () => {
  for (const [model, spec] of Object.entries(cases)) {
    const sentence = (omit?: string) => Object.entries(spec).map(([key, pair]) => pair[key === omit ? 1 : 0]).join('，')
    expect(bindVisual(model, sentence()).status, model).toBe('ready')
    for (const key of Object.keys(spec)) {
      const text = sentence(key), b = bindVisual(model, text)
      expect(b.status, `${model}.${key} ${text}`).toBe('partial')
      expect(b.params.some(x => x.key === key), text).toBe(false)
    }
  }
})

it('will not silently fill a missing problem input with a proposed default or a term in a calculation', () => {
  const stage = 'VCC=5 V，β=100，RC=1 kΩ。'
  for (const ending of ['先沿用默认值 IB=80μA。', 'Use default IB = 80 μA.', '2IB=80μA。', 'IC=β IB=80μA。', '选项 A 里 IB=80μA。']) {
    expect(bindVisual('bjtload', stage + ending).status, ending).not.toBe('ready')
  }
  expect(bindVisual('invamp', 'Vin=5V, Rin=1kΩ, Rf=10kΩ，双电源±12 V。').status).toBe('partial')
})

it('flags unsupported shifts, oscillating inputs and fixed-drop approximations', () => {
  expect(bindVisual('halfrect', '理想管，u_i(t)=10sin(100πt) V + 2 V').status).toBe('conflict')
  expect(bindVisual('bjtload', 'VCC=5 V，β=100，RC=1 kΩ，IB=25μA，改为50μA。').status).toBe('conflict')
  expect(bindVisual('diodeload', 'Vs=1 V，R=1kΩ，Is=1pA，设二极管导通压降为0.7V。').status).toBe('conflict')
})

it('uses the correct electrode, waveform measure and explicitly fixed assumptions', () => {
  const stage = 'VCC=5V，RC=1kΩ，β=100，基极偏置 20 μA。'
  expect(bindVisual('cescope', stage + 'collector amplitude 16 microamps').status).toBe('partial')
  expect(bindVisual('cescope', stage + '幅值 16 μA，f=500。').status).toBe('partial')
  expect(bindVisual('bjtload', 'VCC=5 volts, RC=1 kilohm, β=120, IB=40 microamps.').status).toBe('ready')
  expect(bindVisual('cescope', '**VCC**=5V，RC=1kΩ，β=100，基极电流为20μA+10μA sin(2000πt)').status).toBe('ready')
  expect(bindVisual('diodeload', 'Vs=1V,R=1kΩ,Is=2pA,T=350').status).toBe('partial')
  expect(bindVisual('invamp', 'Vin=2Vpp, Rin=10kΩ, Rf=20kΩ').status).toBe('conflict')
  expect(bindVisual('halfrect', '二极管理想，最大反向峰值 10 V。').status).toBe('partial')
  expect(bindVisual('halfrect', '理想管，输入峰值 12 Vrms').status).toBe('conflict')
})

it('a chart reading is not a missing input, even when it spells the exact symbol and units', () => {
  for (const [model, spec] of Object.entries(cases)) {
    for (const [key, [value]] of Object.entries(spec)) {
      const rest = Object.entries(spec).filter(([k]) => k !== key).map(([, v]) => v[0]).join('，')
      for (const label of ['图上读到 ', '计算得到 ', 'The display reads ']) {
        const text = rest + '。\n' + label + value + '。'
        const b = bindVisual(model, text)
        expect(b.status, model + '.' + key + ' ' + text).toBe('partial')
        expect(b.params.some(p => p.key === key), text).toBe(false)
      }
    }
  }
})

it('explicit results cannot replace conditions or hide a subsequent change of conditions', () => {
  const given = 'VCC=5 V，RC=1 kΩ，β=100，IB=80 µA。'
  const expected = bindVisual('bjtload', given)
  for (const line of ['此时 IB=20 μA。', '读数：IB=20 μA，VCC=4 V。', '由图可得 IB=20 μA。', 'The meter shows IB=20 µA.',
    't=0.25 s 时，IB=20 μA。']) {
    expect(bindVisual('bjtload', given + line), line).toEqual(expected)
  }
  for (const line of ['改用 IB=20 μA。', '现在 IB=20 μA。', '读数：IC=2mA，再设 IB=20 μA。',
    '图上读到 IB=20 μA。题设改为 IB=50 μA。', 'The display reads IC=2 mA. Set IB=20 μA.']) {
    expect(bindVisual('bjtload', given + line).status, line).toBe('conflict')
  }
  expect(bindVisual('bjtload', '读数：' + given).status).not.toBe('ready')
  expect(bindVisual('bjtload', '上图读数：IB=20 μA。\n已知 ' + given)).toEqual(expected)
})
