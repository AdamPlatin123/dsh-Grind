import type { Element } from '../../model/lecture/elements.js'
import type { LectureView, Step } from '../../model/lecture/types.js'
import { moments } from '../../model/lecture/physics/moments.js'
import { experimentFacts, modelOf, studies, settings, tuned } from '../../model/lecture/physics/registry.js'

import { subjects } from '../../model/lecture/labs/catalog.js'
import { selectModels } from '../../model/lecture/physics/choose.js'
import type { PlanLesson } from '../../model/course/types.js'

export const PHYSICS = 'Use the physics / tune actions for a listed subject demonstration only where a standard board tool cannot show the change.'

/** 只说明当前题目能用的实验。参数、时刻和讲课工具用的是同一份表。 */
export function modelLine(name: string): string {
  const spec = modelOf(name)!
  const p = settings(spec, { type: 'physics', id: 'demo', model: name })
  const stops = moments(name, p, spec.duration(p)).map(m => m.key)
  const controls = spec.controls.map(c => `${c.key}=${c.windowFor?'auto':c.initial}${c.unit}[${c.min}..${c.max}]${c.choices?' ('+c.choices.map(([,word],i)=>i+'='+word).join('/')+')':c.count?' integer':''}`)
  const study = studies[name]
  const focus = [...(spec.focuses ?? []), ...(study?.traces?.length ? ['trace'] : [])]
  const invitation = name === 'spring' ? 'first reversal (compressed), or where speed peaks (equilibrium)'
    : name === 'buoyancy' ? 'block centre when settled (end). Use at:5 only if explicitly asking for 5 seconds'
    : name === 'projectile' ? 'landing position (landing)' : study?.forecast?.en
  return [`${name} (${spec.en})`, study?.whyEn, study?.assumptionEn, controls.join(' '),
    spec.controls.some(c=>c.key==='field') && 'For teslas use fieldT instead of field (mT)',
    name === 'titration' && 'Leave maxVolume out unless a limit was given. It sets the axis in mL, not the equivalence volume',
    name === 'descent' && 'start=0 is already the minimum, so nothing moves. Each update multiplies x by (1-rate): below 1 it closes in from one side, from 1 to 2 it crosses and still settles, above 2 it runs away. Below 0.05 six steps barely move. Pick the rates you ask them to try from these ranges, another loss has other thresholds',
    name === 'motion' && 'Constant acceleration continues past rest. For braking, stop at turn (v=0) when it lies inside the time window', stops.length && `at: ${stops.join('/')}`,
    focus.length && `focus: ${focus.join('/')}`, invitation && `guess: ${invitation}`].filter(Boolean).join(' · ')
}

// 不把整门课的知识点塞进匹配器。插话、指明的知识点和当前段落在前。
// 课程名只用于消歧，例如同样讲「复数」，英语课和数学课用的东西不同。
export function experimentsFor(view?: LectureView, lesson?: PlanLesson, course?: string): string {
  if (lesson?.kind === 'test') return ''
  const lecture = view?.lecture
  const current = view?.segments.find(s => !s.dropped && s.id === lecture?.cursor?.segmentId)
  const point = lecture?.point && lesson?.points[lecture.point - 1]
  const lines = [lecture?.question, point || undefined, current?.title, lesson?.title ?? lecture?.topic, lesson?.ask, lesson?.en]
  const names = selectModels(lines, [course], lesson?.unit)
  if (!names.length) return ''
  return `\nWorking demonstrations for this topic only:
physics {id, model, params?:[{key,value}], at?, focus?, guess?}. Match the example and units already in use. Defaults and [ranges] below. Never change the exercise to fit a demonstration. If its assumptions do not fit, use ordinary board actions in this part. Prefer named moments when valid. Read back the computed values and explain the change, one quantity at a time.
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

// 本来就在讲「站在最低点不会动」，那就是对的。
const SAID = /不动|不会动|不再动|停在|留在原|斜率.{0,4}(?:0|零)|does(?:n['’]t| not) move|stays? (?:put|there|at)|slope is (?:0|zero)/i

/** 这一段的实验从头到尾停在原地，话里却没说为什么：给导师一句提醒。有一步动起来就不提。 */
export function motionless(steps: readonly Step[], onBoard: ReadonlyMap<string, Element> = new Map()): string | undefined {
  if (steps.some(({ say }) => SAID.test(say))) return
  const models = new Map([...onBoard.values()].flatMap((one) => (one.type === 'physics' ? [[one.id, one] as const] : [])))
  const stuck = new Map<string, string>()
  const moved = new Set<string>()
  for (const { do: action } of steps) {
    if (action?.type !== 'physics' && action?.type !== 'tune') continue
    const prev = action.type === 'tune' ? models.get(action.target) : undefined
    const experiment = action.type === 'physics' ? action : prev && tuned(prev, action)
    const spec = experiment && modelOf(experiment.model)
    if (!experiment || !spec) continue
    models.set(experiment.id, experiment)
    const why = subjects[experiment.model]?.still?.(settings(spec, experiment))
    if (why) stuck.set(experiment.id, why)
    else moved.add(experiment.id)
  }
  return [...stuck].find(([id]) => !moved.has(id))?.[1]
}
