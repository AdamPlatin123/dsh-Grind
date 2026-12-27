import { expect, it } from 'vitest'
import { subjects } from '../../src/model/lecture/labs/catalog.js'
import { comparePosition, positionText } from '../../src/model/lecture/physics/prediction.js'
import { experimentFacts, modelOf, reading, settings, stopTime, studies } from '../../src/model/lecture/physics/registry.js'
import type { PhysicsAction } from '../../src/model/lecture/types.js'

const wave = (phase: number): PhysicsAction => ({
  type: 'physics', id: 'waves', model: 'interference', guess: '标出合波的振幅。',
  params: [{ key: 'a', value: 2.5 }, { key: 'b', value: 2.5 }, { key: 'phase', value: phase }],
})

it('振幅按面板的精度比较。显示成相同的数时，不能再说还差 0.004 cm', () => {
  const a = wave(90)
  expect(experimentFacts(a)).toContain('Amplitude=3.54cm')
  expect(positionText(a.model, Math.sqrt(12.5), true)).toBe('3.54 cm')
  expect(comparePosition(a, [3.54], 'zh')).toMatchObject({ close: true, text: '合波振幅是 3.54 cm，与你的标记重合。' })
  expect(comparePosition(a, [3.5], 'en').text).toContain('0.04 cm above your mark')
})

it('相差不到 0.001 cm，也按图示有效数字区分零和接近零', () => {
  const atZero = comparePosition(wave(180), [0], 'zh').text
  expect(atZero).toContain('合波振幅是 0 cm，与你的标记重合')
  const near = comparePosition(wave(179.99), [0], 'zh').text
  expect(near).toContain('0.00044 cm')
  expect(near).not.toContain('重合')
})

it('在揭晓帧，预测、板上读数和导师看到的数字相同', () => {
  const quantity: Record<string, number> = { pressure: 1, force: 2 }
  for (const model of ['heat', 'pressure', 'phase', 'motion', 'force', 'collision', 'interference', ...Object.keys(subjects)]) {
    const forecast = studies[model]?.forecast
    if (!forecast) continue
    const spec = modelOf(model)!
    const action: PhysicsAction = { type: 'physics', id: 'cue', model, guess: '请标一下。' }
    const p = settings(spec, action)
    const t = stopTime(action, p, spec)
    const answer = forecast.read(p, t)
    const primary = spec.sample(p, t, true).metrics[quantity[model] ?? 0]!
    // 热平衡是极限，有限时间的两杯水只要求在显示精度上相同。
    if (model !== 'heat') expect(primary.value, model).toBeCloseTo(answer, 8)
    expect(positionText(model, answer, true).split(/[% ]/)[0], model).toBe(reading(primary))
    expect(experimentFacts(action), model).toContain(primary.en + '=' + reading(primary) + primary.unit)
    expect(comparePosition(action, [answer], 'zh').text, model).toContain('重合')
  }
})

it('学生在图上看见的中心、阻力、速度和能量也须报给导师', () => {
  const a = { type: 'physics', id: 'cue', model: 'buoyancy' } as const
  expect(experimentFacts(a)).toContain('Centre above surface=-1cm')
  expect(experimentFacts(a, 0.25)).toContain('Drag (up positive)=-2.91N')
  expect(experimentFacts({ ...a, model: 'projectile', params: [
    { key: 'speed', value: 10 }, { key: 'angle', value: 60 },
  ] })).toContain('Horizontal v=5m/s')
  const atCentre = experimentFacts({ ...a, model: 'spring', at: 'equilibrium' })
  expect(atCentre).toContain('Velocity=-2.8m/s')
  expect(atCentre).toContain('Kinetic energy=3.92J')
  expect(atCentre).toContain('Spring energy=0J')
})
