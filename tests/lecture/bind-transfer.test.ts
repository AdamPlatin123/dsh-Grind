import { expect, it } from 'vitest'
import { bindVisual } from '../../src/model/lecture/visual/bind.js'
import { aloudOf } from '../../src/model/lecture/said.js'
import { chord, models } from '../../src/model/lecture/labs/math.js'
import { motionAt, projectileAt } from '../../src/model/lecture/physics/mechanics.js'

function setup(model: string, text: string) {
  const b = bindVisual(model, text)
  expect(b.status, text + ' / ' + b.reason).toBe('ready')
  return Object.fromEntries(b.params.map(x => [x.key, x.value]))
}

const ball = '从高 5 m 的平台以 10 m/s 水平抛出小球，g 取 10 m/s²，画出小球的轨迹和落点。'
const stop = '画出初速度 20 m/s，加速度 −5 m/s² 的速度时间图，刹车到停止。'
const tangent = '在 y=x² 上，标出点 (1,1)，让割线逼近这个点的切线。'

it('2 · a horizontal launch determines the trajectory with no invented mass', () => {
  for (const text of [ball, '高中物理\n平抛运动\n' + ball, '平抛运动\n平台高度 500 cm，初速度 36 km/h，g = 10 N/kg。看落点。',
    'A ball is thrown horizontally at 10 m/s from a height of 5 m. g = 10 m/s². Plot the trajectory.']) {
    const p = setup('projectile', text)
    expect(p).toEqual({ height: 5, speed: 10, angle: 0, gravity: 10 })
    expect(projectileAt(p, 1)).toMatchObject({ range: 10, flight: 1, x: 10, y: 0, vx: 10, vy: -10 })
    expect(projectileAt(p, .5)).toEqual(projectileAt({ ...p, mass: 3 }, .5))
  }
})

it('8 · secant through Q approaches the tangent at the actual anchor', () => {
  const p = setup('secant', '数学\n导数的几何意义\n' + tangent)
  expect(p).toEqual({ point: 1, stepX: 1 })
  const end = models.secant!.spec.duration(p)
  expect(chord(p, 0)).toMatchObject({ a: 1, b: 2, slope: 3, rise: 3 })
  expect(chord(p, end / 2)).toMatchObject({ b: 1.25, slope: 2.25 })
  expect(chord(p, end)).toMatchObject({ b: 1, slope: 2, limit: 2, h: 0 })
})

it('28 · braking in the same context reaches the turn before the demonstration ends', () => {
  for (const line of [stop, '小车初速度是 20 米每秒，加速度为负 5 米每二次方秒，画出 v-t 图直到刹停。',
    '初速度 72 km/h，以 5 m/s² 的减速度刹车至静止，看速度—时间图。',
    '小车速度从 20 m/s 开始，以 5 m/s² 匀减速刹停。',
    '初始速度 v₀=+20 m/s，a=−5 m/s²。4 s 后速度降到 0 m/s，停车距离为 40 m。']) {
    const p = setup('motion', '力学\n匀减速\n' + line)
    expect(p).toEqual({ speed: 20, acceleration: -5 })
    expect(motionAt(p, 4)).toMatchObject({ v: 0, x: 40, turn: 4 })
  }
})

it('2 · does not turn an unspecified direction, a final height or an unsupported setup into a trajectory', () => {
  for (const text of [ball.replace('水平', ''), ball.replace('水平', '斜向'),
    ball.replace('从高 5 m 的平台', '从平台') + '落地时离地面 0 m。',
    ball + '同时求动能。', ball + '还要标出重力。', ball.replace('10 m/s 水平', '10 m/s 向左水平'),
    ball.replace('水平抛出', '斜抛') + '不是水平抛出。', ball + '实际抛出角 θ = 30°。', ball + '抛出角度改为 15°。',
    ball.replace('高 5 m', '高 0 m') + '质量 0.2 kg。',
    ball + '计入空气阻力。', ball.replace('10 m/s 水平', '−10 m/s 水平')]) {
    expect(bindVisual('projectile', text).status, text).not.toBe('ready')
  }
  expect(setup('projectile', ball + '质量 200 g，标出重力。')).toEqual({
    height: 5, speed: 10, angle: 0, gravity: 10, mass: .2,
  })
})

it('28 · deceleration magnitude follows the sign of v₀ without rewriting a conflicting signed acceleration', () => {
  const line = '匀减速，初速度向左 20 m/s。'
  for (const ending of ['减速度 5m/s²。', '加速度大小是 5m/s²。', '加速度向右 5m/s²。', 'a=+5 m/s²。']) {
    expect(setup('motion', line + ending)).toEqual({ speed: -20, acceleration: 5 })
  }
  expect(setup('motion', 'Initial speed 20 m/s, acceleration negative 5 m/s². Show braking.')).toEqual({
    speed: 20, acceleration: -5,
  })
  for (const text of [stop.replace('−', '+'), stop.replace('−', '正 '), stop.replace('−', '正负'), line + '加速度为负 5 m/s²。',
    stop + '再改用 a=−2 m/s²。', '匀减速，4 s 后车速 20 m/s，加速度 −5 m/s²。',
    '匀减速，初速度 20 m/s，4 s 后刹停，位移 40 m。']) {
    expect(bindVisual('motion', text).status, text).not.toBe('ready')
  }
})

it('preserves the original transfer exercises through the host’s spoken rendering', () => {
  const failures: unknown[] = []
  for (const [model, chapter, line] of [
    ['projectile', '高中物理\n平抛运动', ball],
    ['secant', '数学\n导数的几何意义', tangent],
    ['motion', '力学\n匀减速', stop],
    ['motion', '力学\n匀减速', '初速度 v₀=20 m/s，加速度 a=−5 m/s²，刹车到停止时，画出速度时间图。'],
    ['motion', '力学\n匀减速', '小车初速度 20 m/s，加速度为 −5 m/s²。把 v-t 图画到刚好停车。'],
    ['secant', '数学', '在 y=x² 上，标出点 (−2,4)，从左侧让割线趋近切线。'],
    ['secant', '数学', '求 f(x)=x² 在 x=−2 处的导数。'],
    ['secant', 'Math', 'Draw the secant for y=x² at the point (1,1).'],
    ['secant', 'Calculus', 'Find the tangent to $y=x^2$ at $x=-2$.'],
  ] as const) {
    const expected = bindVisual(model, chapter + '\n' + line)
    expect(expected.status, line).toBe('ready')
    const spoken = aloudOf(line)
    for (const s of [spoken, line + '\n' + spoken]) {
      const actual = bindVisual(model, chapter + '\n' + s)
      if (JSON.stringify(actual) !== JSON.stringify(expected)) failures.push({ model, s, actual })
    }
  }
  expect(failures).toEqual([])
})
