import { expect, it } from 'vitest'
import { bindVisual } from '../../src/model/lecture/visual/bind.js'
import { motionAt, projectileAt, springAt } from '../../src/model/lecture/physics/mechanics.js'
import { buoyancyAt } from '../../src/model/lecture/physics/fluids.js'

function ready(model: string, text: string, p: Record<string, number>) {
  const result = bindVisual(model, text)
  expect(result.status, text + ' / ' + result.reason).toBe('ready')
  const actual = Object.fromEntries(result.params.map(x => [x.key, x.value]))
  expect(actual, text).toEqual(p)
  return actual
}

it('motion · signed right-positive initial data, braking and spoken rest', () => {
  const p = ready('motion', '向右为正，小车初速度向左 4 m/s，加速度向右 2 m/s²。第 6 秒末速度 8 m/s。',
    { speed: -4, acceleration: 2 })
  expect(motionAt(p, 6).x).toBe(12)
  ready('motion', '小车以 72 km/h 行驶，刹车的减速度为 5 m/s^2。', { speed: 20, acceleration: -5 })
  ready('motion', 'The train starts from rest. Acceleration is 1.5 m/s² for 8 s.', { speed: 0, acceleration: 1.5 })
  ready('motion', 'v₀=−10m/s, a=+0.25m·s⁻²', { speed: -10, acceleration: .25 })
  ready('motion', 'v_0=0，a=-3 m/s²。', { speed: 0, acceleration: -3 })
  expect(bindVisual('motion', '加速度是 2 m/s²，5 秒末速度是 30 m/s。')).toMatchObject({
    status: 'partial', params: [{ key: 'acceleration', value: 2 }],
  })
})

it('motion · rejects incompatible origin, signs, changed conditions and unsupported units', () => {
  for (const item of ['向左为正', '初速度改为 8 m/s', 'x0=10m', '加速度随时间改变', '刹车']) {
    expect(bindVisual('motion', 'v0=4 m/s，a=2 m/s²。' + item).status, item).toBe('conflict')
  }
  expect(bindVisual('motion', 'v0=4 m/s，a=2 m/s').status).toBe('conflict')
  expect(bindVisual('motion', '第 4 问，在第 2 秒看到小车跑了 20 m。').status).toBe('none')
})

it('projectile · the plotted launch and the visible weight must both be determined', () => {
  const given = '平抛\n出发点高 20 m\n水平初速 20 m/s\ng = 10 m/s²\n忽略空气阻力'
  const partial = bindVisual('projectile', given)
  expect(partial.status).toBe('partial')
  expect(partial.params.map(x => x.key)).not.toContain('mass')
  const p = ready('projectile', given + '。小球质量 200 g。落地时速度为 28.28 m/s。',
    { speed: 20, angle: 0, height: 20, mass: .2, gravity: 10 })
  expect(projectileAt(p, 0).range).toBe(40)
  ready('projectile', 'A 500 g ball is launched from the ground. Launch speed 12 m/s, angle 30° above the horizontal.',
    { speed: 12, angle: 30, height: 0, mass: .5, gravity: 9.8 })
  ready('projectile', String.raw`m=1.5 kg, v_0=8 m/s, \theta=60^\circ, h=3 m, g=9.81 N/kg`,
    { speed: 8, angle: 60, height: 3, mass: 1.5, gravity: 9.81 })
  ready('projectile', '小球质量 0.8 kg，从 5 m 高处由静止释放，不考虑空气阻力。',
    { speed: 0, angle: 0, height: 5, mass: .8, gravity: 9.8 })
})

it('projectile · distinguishes vector components, maximum height, non-Earth gravity and free fall', () => {
  const first = 'v0x=3 m/s，v0y=4 m/s，m=1 kg。'
  const p = ready('projectile', first + 'h=0 m，g取10。', { speed: 5, angle: Math.atan2(4, 3) * 180 / Math.PI, height: 0, gravity: 10, mass: 1 })
  expect(projectileAt(p, 0).peak).toBeCloseTo(.8)
  expect(bindVisual('projectile', first + '最高点高度 3m').status).toBe('partial')
  expect(bindVisual('projectile', first + 'h=0。在月球发射。').status).toBe('partial')
  expect(bindVisual('projectile', first + 'h=1m，平抛。').status).toBe('conflict')
  expect(bindVisual('projectile', first + 'h=1m，考虑空气阻力。').status).toBe('conflict')
})

it('spring · a displacement at release is not a displacement during the cycle', () => {
  const original = '水平弹簧\n从右边 0.6 m 处松手\n初速度为 0，水平面无摩擦\nm = 0.2 kg，k = 20 N/m'
  const p = ready('spring', original, { stiffness: 20, mass: .2, amplitude: .6 })
  expect(springAt(p, 0).potential).toBeCloseTo(3.6)
  ready('spring', '劲度系数 2 N/cm，物块质量 500 g，振幅 25 mm。此时位移 1.5 cm。',
    { stiffness: 200, mass: .5, amplitude: .025 })
  ready('spring', 'A 1.5 kg block. Spring constant 60 N/m. Amplitude 5 cm.', { mass: 1.5, stiffness: 60, amplitude: .05 })
  expect(bindVisual('spring', 'm=0.5 kg，k=20N/m。位移 0.3 m 时动能多少？').status).toBe('partial')
  for (const error of ['有阻尼', '初速度为 2 m/s', '竖直弹簧', '从右边 7 cm 处松手', '向左拉再释放']) {
    expect(bindVisual('spring', 'm=0.5 kg，k=20 N/m，A=5 cm。' + error).status, error).toBe('conflict')
  }
})

it('buoyancy · total volume, displaced water, density roles and signed release height', () => {
  const given = '物块高 10 cm，体积 1 L\n物块密度 600 kg/m³\n水的密度 1000 kg/m³\ng = 10 N/kg'
  expect(bindVisual('buoyancy', given + '。把物块完全按进水里。').status).toBe('partial')
  const p = ready('buoyancy', given + '。松手时物块中心位于液面下 10 cm。最后排液体积 0.6 L。',
    { density: 600, fluid: 1000, volume: 1, gravity: 10, centre: -10 })
  expect(buoyancyAt(p, 0).lift).toBe(10)
  ready('buoyancy', 'ρ物=0.85 g/cm³，ρ液=1.2 g/cm³，V=500 cm³，初始中心高度 −0.06 m。',
    { density: 850, fluid: 1200, volume: .5, gravity: 9.8, centre: -6 })
  ready('buoyancy', '木块质量 0.3 kg，体积 500 mL。放入水中，松手高度 -8 cm。',
    { density: 600, fluid: 1000, volume: .5, gravity: 9.8, centre: -8 })
  ready('buoyancy', 'Block density 800 kg/m^3, fluid density 900 kg/m³. Volume 0.002 m³. Release height -5 cm.',
    { density: 800, fluid: 900, volume: 2, gravity: 9.8, centre: -5 })
})

it('buoyancy · unsupported geometry, missing fluid or total volume and conflicting mass', () => {
  const given = '物体密度 600 kg/m³，松手高度 -12 cm。'
  expect(bindVisual('buoyancy', given + '体积 1 L，浸入盐水中。').status).toBe('partial')
  expect(bindVisual('buoyancy', given + '放入水中，排开水的体积 0.6 L。').status).toBe('partial')
  for (const item of ['木块高 20 cm', '物体质量为 1 kg', '松手高度为 -19 cm']) {
    expect(bindVisual('buoyancy', given + '放入水中，体积1 L。' + item).status, item).toBe('conflict')
  }
})

it('does not turn a horizontal component into total launch speed or the apex into the release height', () => {
  const intro = '质量 0.4 kg，初始高度 2 m，水平初速度 3 m/s。'
  expect(bindVisual('projectile', intro).status).toBe('partial')
  ready('projectile', intro + '竖直初速度 4 m/s。', { speed: 5, angle: Math.atan2(4, 3) * 180 / Math.PI, height: 2, mass: .4, gravity: 9.8 })
  expect(bindVisual('projectile', 'm=0.2 kg，初速20m/s，仰角30°，到达最高点时离地面 7 m。').status).toBe('partial')
  expect(bindVisual('motion', '初速度 3m/s，加速度大小为 2m/s²。').status).toBe('partial')
  ready('motion', '初速度 3 m/s，向左的加速度为2 m/s²。', { speed: 3, acceleration: -2 })
})

it('an initial displacement needs a turning point before it can become the amplitude', () => {
  const p = 'k=20 N/m，m=500 g，x0=0.3 m。'
  expect(bindVisual('spring', p).status).toBe('partial')
  ready('spring', p + 'v0=0。', { stiffness: 20, mass: .5, amplitude: .3 })
  ready('spring', p + '由静止释放。', { stiffness: 20, mass: .5, amplitude: .3 })
  expect(bindVisual('spring', p + 'v0=0，μ=0.2。').status).toBe('conflict')
  expect(bindVisual('spring', p + 'v0=0，A=0.4m。').status).toBe('conflict')
})
