import type { Element } from '../../model/lecture/elements.js'
import type { LectureView, Step } from '../../model/lecture/types.js'
import { moments } from '../../model/lecture/physics/moments.js'
import { experimentFacts, modelOf, studies, settings, tuned } from '../../model/lecture/physics/registry.js'

import { matches } from '../../model/lecture/physics/choose.js'
import { subjects } from '../../model/lecture/labs/catalog.js'

export const PHYSICS = 'Use the physics / tune actions for a listed subject demonstration only where a standard board tool cannot show the change.'

/** 只说明当前题目能用的实验。参数、时刻和讲课工具用的是同一份表。 */
export function modelLine(name: string): string {
  const spec = modelOf(name)!
  const p = settings(spec, { type: 'physics', id: 'demo', model: name })
  const stops = moments(name, p, spec.duration(p)).map(m => m.key)
  const controls = spec.controls.map(c => `${c.key}=${c.initial}${c.unit}[${c.min}..${c.max}]${c.choices?' ('+c.choices.map(([,word],i)=>i+'='+word).join('/')+')':c.count?' integer':''}`)
  const study = studies[name]
  const focus = [...(spec.focuses ?? []), ...(study?.traces?.length ? ['trace'] : [])]
  const invitation = name === 'spring' ? 'first reversal (compressed), or where speed peaks (equilibrium)'
    : name === 'buoyancy' ? 'block centre when settled (end). Use at:5 only if explicitly asking for 5 seconds'
    : name === 'projectile' ? 'landing position (landing)' : study?.forecast?.en
  return [`${name} (${spec.en})`, study?.whyEn, Object.hasOwn(subjects,name) && study?.assumptionEn, controls.join(' '), stops.length && `at: ${stops.join('/')}`,
    focus.length && `focus: ${focus.join('/')}`, invitation && `guess: ${invitation}`].filter(Boolean).join(' · ')
}

export function experimentsFor({ lecture, segments }: LectureView): string {
  const current = segments.find(s => !s.dropped && s.id === lecture.cursor?.segmentId)
  const names = matches(lecture.question, current?.title, lecture.topic)
  if (!names.length) return ''
  return `\nWorking demonstrations for this topic only:
physics {id, model, params?:[{key,value}], at?, focus?, guess?}. Match the example and units already in use. Defaults and [ranges] below. No silent substitutions. Prefer named moments when valid. Read back the computed values and explain the change, one quantity at a time.
Use guess only for the listed prediction when genuinely useful. It may ask for a point or a reading. Give the conditions first. Keep the answer out of earlier speech, writing and guess. Put the explanation in say. They can skip the mark.
tune {target, params?, at?, focus?}: change one condition, or advance at the same settings. It also works in a later part or a reply: the program puts a copy of the experiment, as it stands now, next to your words. Start a fresh physics id only for a different set-up.
${names.map(modelLine).join('\n')}`
}

/** 给正在备课的导师逐步回报计算结果，跟学生插话时的当前板面分开。 */
export function measurements(steps: readonly Step[], onBoard: ReadonlyMap<string, Element> = new Map()): string[] {
  const models = new Map([...onBoard.values()].flatMap((one) => (one.type === 'physics' ? [[one.id, one] as const] : [])))
  const out: string[] = []
  steps.forEach(({ do: action }, i) => {
    if (action?.type !== 'physics' && action?.type !== 'tune') return
    const prev = action.type === 'tune' ? models.get(action.target) : undefined
    const experiment = action.type === 'physics' ? action : prev && tuned(prev, action)
    if (!experiment) return
    models.set(experiment.id, experiment)
    out.push(`step ${i + 1}, ${experiment.id}: ${experimentFacts(experiment)}`)
  })
  return out
}
