import { expect, it } from 'vitest'
import { trialFacts } from '../../src/host/lecture/trial.js'
import { snapToScale } from '../../src/client/lecture/physics/drag.js'
import { rulerFor } from '../../src/model/lecture/physics/controls.js'
import { checkModel, experimentFacts, modelOf, settings, stopTime } from '../../src/model/lecture/physics/registry.js'
import type { LectureView, PhysicsAction } from '../../src/model/lecture/types.js'

const model = (name: string, values: Record<string, number>): PhysicsAction => ({
  type: 'physics', model: name, id: 'diagram', params: Object.entries(values).map(([key, value]) => ({ key, value })),
})

it('单程 2000 km，20 Mb/s，数字终点和到达按钮是同一帧，真正越界仍拒绝', () => {
  const a = model('roundtrip', { request: 1500, reply: 500, distance: 2000, rate: 20 })
  const spec = modelOf(a.model)!, p = settings(spec, a)
  const at = { ...a, at: 10.4 }
  expect(checkModel(at)).toEqual([])
  expect(stopTime(at, p, spec)).toBe(spec.duration(p))
  expect(experimentFacts(at)).toEqual(experimentFacts({ ...a, at: 'end' }))
  expect(experimentFacts(at)).toContain('20.8')
  expect(checkModel({ ...a, at: 10.400000001 })).not.toEqual([])
})

it('无焦是状态，有限焦距才有厘米。过焦点前后与中途的一帧也一致', () => {
  const fact = (spacing: number, time = 6) => experimentFacts(model('aberration', { kind: 1, spacing }), time)
  for (const f of [fact(20), fact(40, 3)]) {
    expect(f.match(/Parallel output/g)).toHaveLength(2)
    expect(f).not.toContain('Parallel outputcm')
  }
  expect(fact(19.5)).toContain('Effective focal length=200cm')
  expect(fact(20.5)).toContain('Effective focal length=-200cm')
})

it('不同起点都能精确调到焦距，也能从焦点向任意一边挪一格', () => {
  const [distance] = modelOf('lens')!.controls
  for (const n of [30, 10, 5]) for (let i = 0; i <= 60; i++) {
    const focal = 5 + i * .25
    const ruler = rulerFor(distance!, n, { distance: n, focal })
    expect(snapToScale(ruler, focal)).toBe(focal)
    for (const dir of [-1, 1]) {
      const side = snapToScale(ruler, focal + dir * ruler.step, dir)
      expect(dir * (side - focal)).toBeGreaterThan(0)
      expect(snapToScale(ruler, side - dir * ruler.step, -dir)).toBe(focal)
    }
  }
})

it('改窄出口导致算不通时，举手仍带实参、另一组读数和失效原因，不把坏值发给导师算', () => {
  const action = model('bernoulli', {})
  const spec = modelOf(action.model)!, p = settings(spec, action)
  const view = { lecture: { locale: 'zh' }, segments: [{ id: 's1', steps: [{ do: action }] }] } as LectureView
  const a = spec.controls.map(c => p[c.key]!)
  const b = [...a]
  b[1] = .5
  const ask = (v: number[]) => trialFacts(view, { at: 's1:0', setups: [{ values: a, time: 0 }, { values: v, time: 0 }] })
  const got = ask(b)
  expect(got).toContain('A · bernoulli')
  expect(got).toContain('B · bernoulli')
  expect(got).toContain('0.5cm²')
  expect(got).toContain('not applicable')
  expect(got.split('B · ')[1]).not.toContain('Pressure=')
  expect(ask(b.slice(1))).toBe('')
  expect(ask([-1, ...a.slice(1)])).toBe('')
})
