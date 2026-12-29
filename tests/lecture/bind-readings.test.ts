import { expect, it } from 'vitest'
import { bindVisual } from '../../src/model/lecture/visual/bind.js'

// Every distractor has the right magnitude and units. The measured quantity,
// component or instant belongs to a different role from the missing setting.
const traps = [
  ['bjtload', 'VCC=5V，RC=1kΩ，IB=80µA。', '强迫电流增益 β=100。', 'beta'],
  ['bjtload', 'VCC=5V，RC=1kΩ，β=100。', '正峰时 IB=80µA。', 'ib'],
  ['cescope', 'VCC=6V，RC=2kΩ，β=125，IBQ=30µA。', '集电极电流峰值幅度 28µA。', 'amp'],
  ['ceequiv', 'β=110，VT=25mV，RC=3kΩ。', '集电极电流瞬时值 IC=2mA。', 'ic'],
  ['emfollower', 'β=80，VT=26mV，RE=2kΩ。', '峰值时集电极电流 1mA。', 'ic'],
  ['diffpair', 'IT=2mA，VT=25mV。', '输出差模电压 20mV。', 'vd'],
  ['opamp', 'Rf=20kΩ，Rg=10kΩ，输出限幅±6V。', '此刻输入电压 3V。', 'vin'],
  ['invamp', 'Vin=1V，Rf=30kΩ。', '等效输入电阻 10kΩ。', 'rin'],
  ['diodeload', 'Vs=2V，Is=12pA。', '二极管微分电阻 2kΩ。', 'r'],
  ['rectcap', '每管压降 0.7V，f=50Hz，RL=1kΩ，C=47µF。', '电容两端电压峰值 10V。', 'vp'],
  ['halfrect', 'Vp=12V。', '负载电阻压降 0.7V。', 'drop'],
  ['motion', '匀减速，a=−5m/s²。', '停车前 2 秒时车速 20m/s。', 'speed'],
  ['projectile', 'h=5 m，仰角 30°，m=1kg。', '小球以 12m/s 落地。', 'speed'],
  ['spring', 'm=1kg，k=32N/m。', '振子的瞬时位移 0.1m。', 'amplitude'],
  ['buoyancy', 'ρ物=800kg/m³，ρ液=1200kg/m³，松手高度 -5cm。', '物块露出水面的体积 1L。', 'volume'],
] as const

it.each(traps)('%s does not borrow the value in “%s %s” for %s', (model, setup, reading, key) => {
  const b = bindVisual(model, setup + reading)
  expect(b.status).not.toBe('ready')
  expect(b.params.map(item => item.key)).not.toContain(key)
})

it('an observed input curve or a displayed range is not a source or clipping specification', () => {
  for (const [model, text] of [
    ['cescope', 'VCC=7V，RC=1.5kΩ，β=110。图上读出 iB=(30+15sin(2000πt))μA。'],
    ['halfrect', '理想二极管。计算结果：ui(t)=10sin(100πt) V。'],
    ['opamp', 'Vin=3V，Rf=20kΩ，Rg=10kΩ。图中读到输出范围 -6 V 至 +6 V。'],
  ] as const) expect(bindVisual(model, text).status, model).not.toBe('ready')
})

it('handles a readout label after the value without dropping earlier givens', () => {
  const given = 'VCC=5V，RC=1kΩ，β=100，'
  for (const reading of ['IB=20 μA 只是仪表读数。', 'IB=20 μA 是计算结果。', 'IB=20 μA（图上读数）。',
    'IB=20 μA，只是图中读到的。', 'IB=20 μA is the meter reading.']) {
    const b = bindVisual('bjtload', given + reading)
    expect(b.status, reading).toBe('partial')
    expect(b.params.map(p => p.key).sort(), reading).toEqual(['beta', 'rc', 'vcc'])
    expect(bindVisual('bjtload', given + 'IB=80 μA，' + reading)).toEqual(bindVisual('bjtload', given + 'IB=80 μA。'))
  }
})

it('never promotes a unit on the left of an equivalent conversion to a new quantity symbol', () => {
  for (const [model, original, conversion] of [
    ['spring', 'k=20 N/m，m=500 g，A=0.1 m', '10 cm'],
    ['projectile', '平抛，初速度 10 m/s，起点高 5 m，g = 10 m/s²，质量 200 g', '0.2 kg'],
  ] as const) {
    const baseline = bindVisual(model, original)
    expect(baseline.status, original).toBe('ready')
    expect(bindVisual(model, original + ' = ' + conversion)).toEqual(baseline)
    expect(bindVisual(model, original + ' = 2 kg').status).toBe('conflict')
  }
})
