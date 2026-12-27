import { describe, expect, it } from 'vitest'
import { measurements } from '../../src/host/lecture/physics.js'
import { onScale, snapToScale } from '../../src/client/lecture/physics/drag.js'
import { checkModel, modelOf, settings, tuned } from '../../src/model/lecture/physics/registry.js'
import { buoyancyAt, pressureAt } from '../../src/model/lecture/physics/fluids.js'
import { inclineAt, projectileAt, pulleyAt, pendulumPeriod } from '../../src/model/lecture/physics/mechanics.js'
import { balance, push } from '../../src/model/lecture/physics/extra.js'
import type { PhysicsAction } from '../../src/model/lecture/types.js'
import { ActionSchema } from '../../src/model/lecture/schema.js'

function given(model: string, p: Record<string, number>): PhysicsAction {
  const a: PhysicsAction = { type: 'physics', id: 'demo', model, params: Object.entries(p).map(([key, value]) => ({ key, value })) }
  expect(ActionSchema.parse(a)).toEqual(a)
  expect(checkModel(a)).toEqual([])
  return a
}

describe('用题面的条件，滑块只在手动时对齐', () => {
  const nearEarth = ['force', 'lever', 'incline', 'projectile', 'pulley', 'pendulum', 'pressure', 'buoyancy']
  it.each(nearEarth)('%s 默认 9.8，切换 10、9.81，两种写法映射同一控制量', (name) => {
    const spec = modelOf(name)!
    expect(settings(spec, { type: 'physics', id: 'd', model: name }).gravity).toBe(9.8)
    const start = given(name, { g: 10 })
    expect(settings(spec, start).gravity).toBe(10)
    const changed = tuned(start, { type: 'tune', target: 'demo', params: [{ key: 'gravity', value: 9.81 }] })
    expect(changed.params).toHaveLength(1)
    expect(checkModel(changed)).toEqual([])
    expect(settings(spec, changed).gravity).toBe(9.81)
    expect(checkModel({ ...start, params: [...start.params!, ...changed.params!] })[0]).toContain('just once')
  })
  it('重力参与加速度、力矩、周期、张力与抛体落地时刻，不给卫星套常 g', () => {
    expect(push({ mass: 10, force: 60, friction: 0.4, gravity: 10 }, 1)).toMatchObject({ normal: 100, a: 2, friction: 40 })
    expect(balance({ left: 0.2, right: 10, arm: 2, gravity: 10 }, 0)).toMatchObject({ left: 4, right: 200 })
    expect(inclineAt({ angle: 30, friction: 0, mass: 10, gravity: 10 }, 0).a).toBeCloseTo(5)
    expect(pulleyAt({ mass1: 0.2, mass2: 0.2, gravity: 10 }, 0).tension).toBeCloseTo(2)
    expect(pendulumPeriod({ gravity: 10 }) / pendulumPeriod({ gravity: 9.8 })).toBeCloseTo(Math.sqrt(0.98))
    expect(projectileAt({ speed: 0, height: 20, gravity: 10 }, 0).flight).toBe(2)
    expect(checkModel({ type: 'physics', id: 'sat', model: 'orbit', params: [{ key: 'gravity', value: 10 }] })).not.toEqual([])
  })
  it('常见题目里的 10 kg 箱子、0.2 kg 小球和密度原样传进计算和讲稿读数', () => {
    for (const name of ['force', 'spring', 'incline', 'projectile', 'circular']) {
      given(name, { mass: 0.2 })
      given(name, { mass: 10 })
    }
    given('force', { mass: 10, force: 60 })
    given('lever', { left: 0.2, right: 10 })
    for (const name of ['collision', 'pulley']) given(name, { mass1: 0.2, mass2: 10 })
    const sea = given('buoyancy', { density: 725, fluid: 1030, volume: 0.2, gravity: 10 })
    const readings = measurements([
      { say: '海水', do: { ...sea, at: 0 } },
      { say: '酒精', do: { type: 'tune', target: 'demo', at: 0, params: [{ key: 'fluid', value: 790 }] } },
    ])
    expect(readings[0]).toContain('Buoyancy=2.06N')
    expect(readings[1]).toContain('Buoyancy=1.58N')
    expect(readings[1]).toContain('Weight=1.45N')
    const p = { fluid: 13600, depth: 0.76, gravity: 10 }
    given('pressure', p)
    expect(pressureAt(p, 3).gauge).toBeCloseTo(103.36)
    expect(buoyancyAt({ fluid: 13600, gravity: 10 }, 0).lift).toBeCloseTo(136)
    expect(measurements([{ say: '小球', do: given('projectile', { mass: 0.2, g: 10 }) }])[0]).toContain('Weight=2N')
  })
  it('高密度液体与轻物块的极端组合也不会炸开，5 秒时还在运动的物块不硬推到平衡处', () => {
    const p = { density: 100, fluid: 13600, gravity: 25, volume: 0.05 }
    for (const t of [0, .01, .1, .25, 1, 3, 5]) {
      const s = buoyancyAt(p, t)
      expect(s.depth).toBeGreaterThanOrEqual(-.05)
      expect(s.depth).toBeLessThanOrEqual(.1)
      expect(s).toEqual(buoyancyAt(p, t))
    }
    expect(buoyancyAt(p, 5).ratio).toBeCloseTo(100 / 13600, 6)
    expect(buoyancyAt({ density: 999.99 }, 5).speed).toBeLessThan(0)
  })
  it('原题不在整格上时不动原数，滑块一动先去相邻刻度', () => {
    const c = modelOf('pressure')!.controls.find(item => item.key === 'fluid')!
    expect(onScale(c, 1030)).toBe(false)
    expect(onScale(c, 1050)).toBe(true)
    expect(snapToScale(c, 1030 - c.step, -1)).toBe(1000)
    expect(snapToScale(c, 1030 + c.step, 1)).toBe(1050)
    expect(snapToScale(c, 1000 + c.step)).toBe(1050)
    const mass = modelOf('spring')!.controls.find(item => item.key === 'mass')!
    expect(snapToScale(mass, 1.25)).toBe(1.25)
    expect(snapToScale(mass, mass.min)).toBe(mass.min)
    expect(snapToScale(mass, mass.max)).toBe(mass.max)
  })
})
