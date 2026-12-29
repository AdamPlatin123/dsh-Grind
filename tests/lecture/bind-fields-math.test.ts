import { expect, it } from 'vitest'
import { bindVisual } from '../../src/model/lecture/visual/bind.js'
import { models, sinePoint, sums } from '../../src/model/lecture/labs/math.js'
import { examples } from '../../tools/lessons/labs/math.js'
import { aloudOf } from '../../src/model/lecture/said.js'

function setup(model: string, text: string, expected: Record<string, number>) {
  const b = bindVisual(model, text)
  expect(b.status, text + ' / ' + b.reason).toBe('ready')
  const p = Object.fromEntries(b.params.map(x => [x.key, x.value]))
  expect(p).toEqual(expected)
  return p
}

const right = '请画出 y=x² 在 [0,2] 上的黎曼和，把区间等分成 4 份，每个小区间取右端点。'
const turn = '单位圆上从最右端开始，顺时针转 150°，画出正弦曲线和终点的高度。'

it('riemann · reads the square, actual interval, equal partition and sampling rule together', () => {
  for (const line of [right, aloudOf(right), '在区间 [0, 2] 上将平方函数四等分，用右端点作高，画出黎曼和。',
    '画出 f(x)=x^2 从 0 到 2 的右端点黎曼和，把区间分成 4 个等宽矩形。',
    String.raw`用 4 等分的右端点黎曼和估计 \(\int_{0}^{2} x^2\,dx\)。`,
    'Plot a right-endpoint Riemann sum of y=x² on [0, 2] using 4 equal subintervals.']) {
    const p = setup('riemann', line, { parts: 4, endX: 2, sample: 1 })
    const a = sums(p, models.riemann!.spec.duration(p))
    expect(a).toMatchObject({ left: 1.75, right: 3.75, total: 3.75, n: 4, dx: .5 })
    expect(a.exact).toBeCloseTo(8 / 3)
  }
  const mid = setup('riemann', right.replace('右端点', '中点'), { parts: 4, endX: 2, sample: .5 })
  expect(sums(mid, 5).total).toBe(2.625)
  setup('riemann', '把 [0,1.5] 分为 8 个等长小区间，对 y=x² 取左端点估算面积。', { parts: 8, endX: 1.5, sample: 0 })
})

it('riemann · refuses an unknown function or sampling rule, incompatible lower bound and nonuniform cuts', () => {
  for (const line of [right.replace('y=x²', '函数'), right.replace('x²', '2x²'), right.replace('x²', 'x^2.5'),
    right.replace('x²', '−x²'), right.replace('x²', 'x²+1'), right.replace('x²', 'x³'), right.replace('[0,2]', '[1,2]'),
    right.replace('[0,2]', '[-1,2]'), right.replace('[0,2]', '[0,-2]'), right.replace('[0,2]', '区间'),
    right.replace('等分成 4 份', '分成 4 个不等宽区间'), right.replace('4 份', '4.5 份'), right.replace('4 份', '10001 份'),
    right.replace('4 份', '4 或 8 份'), right.replace('取右端点', '选择一点'), right + '也取左端点。',
    right + '改成 y=x³。', right + '再改成 8 等分。', '在 [0,2] 上用矩形画 y=x²，区间右端点是 2，等分为 4 份。']) {
    expect(bindVisual('riemann', line).status, line).not.toBe('ready')
  }
  expect(bindVisual('riemann', '黎曼和的几何意义是什么？').status).toBe('none')
})

it('sine · clockwise, signed radians and explicit full turns preserve total angle', () => {
  for (const line of [turn, aloudOf(turn), '在单位圆上画出 sin(−150°)。', '单位圆上 θ=−5π/6，标出正弦值。',
    String.raw`单位圆上取 \(\theta=-\frac{5\pi}{6}\)，看看正弦和纵坐标。`,
    'Rotate 150 degrees clockwise on the unit circle. Draw the sine curve.']) {
    const p = setup('sine', line, { angle: -150 })
    const a = sinePoint(p, 6)
    expect(a.y).toBeCloseTo(-.5)
    expect(a.x).toBeCloseTo(-Math.sqrt(3) / 2)
  }
  setup('sine', '单位圆从 0° 逆时针转到 450°，画出对应正弦。', { angle: 450 })
  setup('sine', 'Mark the sine at θ = 1.5707963267948966 rad on the unit circle.', { angle: 90 })
})

it('sine · both classroom languages and chart limits', () => {
  const sample = examples.sine!
  for (const i of [0, 1] as const) {
    setup('sine', sample.setup![i] + '\n' + sample.ask![i] + '\n' + sample.lecture[0]![i], { angle: 150 })
    for (const angle of [-1440, 0, 1440]) setup('sine', models.sine!.given!({ angle }, i === 0), { angle })
  }
})

it('sine · does not substitute unrelated geometry, multiple targets or shifted sine waves', () => {
  for (const text of [turn.replace('最右端', '最高点'), turn.replace('150°', '150'), turn.replace('150°', '1500°'),
    turn.replace('150°', '150° 或 120°'), turn.replace('150°', '+150°'), '单位圆上 θ=30°，画 y=2sinθ。',
    '画出 sin(2x) 对应的图像，转角为 30°。', '单位圆从 30° 转到 90°。', '从最右端转 20°，再改为 50°。',
    '直角三角形 ∠A=30°，求正弦。', '单位圆上图中读到 θ=60°。', '单位圆上的纵坐标为 0.5，画正弦。']) {
    expect(bindVisual('sine', text).status, text).not.toBe('ready')
  }
})

it('riemann · respects whole Chinese counts, model limits, and protects against partial expressions', () => {
  for (const [count, parts] of [['一', 1], ['十六', 16], ['二十四', 24], ['10000', 10000]] as const) {
    setup('riemann', `把 [0,2] ${count}等分，画 y=x² 的右端点黎曼和。`, { parts, endX: 2, sample: 1 })
  }
  for (const line of [right.replace('等分成 4 份', '按 4/2 等分'), right.replace('右端点', '右端点或左端点'),
    right.replace('2]', '101]'), right.replace('2]', '0.001]'), right.replace('2]', '2+1]'),
    right.replace('x²', 'x²−1'), right + '改用 x³。', right.replace('4 份', '4.25 份')]) {
    expect(bindVisual('riemann', line).status, line).not.toBe('ready')
  }
})

it('sine · keeps the radius, rightmost origin, angle dimension and unscaled function explicit', () => {
  for (const line of ['斜面倾角 θ=30°。', '抛射角度为 30°，画出物体轨迹。', '单位圆从 (0,1) 开始，转 30°。',
    '单位圆上，θ=30°，画 y=sin(θ)+1。', '单位圆上，θ=30°，画 y=sin(2*x)。', '单位圆上，θ=30°，画 y=sin²θ。',
    '单位圆上，θ=30°，画 y=cos θ。', '单位圆上，θ=π/2°。', '单位圆上，θ=π/0。', '单位圆从最右端转 30°，继续转 30°。']) {
    expect(bindVisual('sine', line).status, line).not.toBe('ready')
  }
  setup('sine', '单位圆从 (1,0) 开始，逆时针转 3π/2 弧度。', { angle: 270 })
  setup('sine', '单位圆上 θ=π/2.5，求正弦值。', { angle: 72 })
})
