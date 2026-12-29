import { expect, it } from 'vitest'
import { bindVisual } from '../../src/model/lecture/visual/bind.js'
import { examples as silicon } from '../../tools/lessons/labs/silicon.js'
import { examples as bench } from '../../tools/lessons/labs/benchwork.js'
import { examples as devices } from '../../tools/lessons/labs/devices.js'
import { examples as math } from '../../tools/lessons/labs/math.js'
import { examples as physics } from '../../tools/lessons/labs/physics.js'

// Replay the original problem with one step of explanation. The listed
// zero-based steps explicitly set up a different run. A replacement must
// neither reuse the old setup for those nor infer new settings from readouts.
const changed: Record<string, number[]> = {
  bjtload: [1, 2, 3, 5, 6, 7],
  cescope: [5, 7],
  rectcap: [6, 7],
  diodeload: [1, 3, 4, 6],
  opamp: [1, 3, 5, 6],
  secant: [],
}

it('preserves the original bilingual problem across readings, but stops on explicit changes', () => {
  const errors: string[] = []
  for (const [model, edits] of Object.entries(changed)) {
    const sample = (silicon[model] ?? bench[model] ?? devices[model] ?? math[model])!
    for (const i of [0, 1] as const) {
      const problem = sample.setup![i] + '\n' + sample.ask![i]
      const given = bindVisual(model, problem)
      expect(given.status, problem).toBe('ready')
      sample.lecture.forEach((line, step) => {
        const b = bindVisual(model, problem + '\n' + line[i])
        const ok = edits.includes(step) ? b.status !== 'ready' : b.status === 'ready' &&
          JSON.stringify(b.params) === JSON.stringify(given.params)
        if (!ok) errors.push(`${model} ${step} ${line[i].slice(0, 25)} … ${b.reason ?? b.status}`)
      })
    }
  }
  expect(errors).toEqual([])
})

it('does not rebuild missing mechanics inputs from the commentary in the demonstration', () => {
  for (const model of ['spring', 'projectile', 'buoyancy', 'motion']) {
    const sample = physics[model]!
    for (const i of [0, 1] as const) {
      const problem = [sample.setup![i], sample.ask![i], ...sample.lecture.map(line => line[i])].join('\n')
      expect(bindVisual(model, problem).status, problem).not.toBe('ready')
    }
  }
})
