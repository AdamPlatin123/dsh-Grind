import type { PhysicsAction, Step } from '../../model/lecture/types.js'
import { moments } from '../../model/lecture/physics/moments.js'
import { experimentFacts, MODELS, settings, tuned } from '../../model/lecture/physics/registry.js'

/** 直接从计算模型生成，不另抄一份参数范围。 */
const menu = Object.entries(MODELS).map(([name, spec]) => {
  const p = settings(spec, { type: 'physics', id: 'demo', model: name })
  const stops = moments(name, p, spec.duration(p)).map((m) => m.key)
  const controls = spec.controls.map((c) => `${c.key}=${c.initial}${c.unit}`).join(' ')
  return `${name} (${spec.en}) ${controls}${stops.length ? ' at: ' + stops.join('/') : ''}${spec.focuses ? ' focus: ' + spec.focuses.join('/') : ''}`
}).join('\n  ')

export const PHYSICS = `- physics {id, model, params?, at?, focus?, guess?}: for a physical question or interruption, put the working model on the board as you first explain the phenomenon. A flowchart cannot show how the object moves. Use the actual data and units, name the object, predict a visible change, then read it off together. A matching experiment takes priority over diagram or scene. For bulbs use circuit, for refraction use ray.
  Prefer a named moment when listed, e.g. {"type":"physics","id":"ball","model":"projectile","at":"apex"}. It is calculated for these parameters. On success, readings give each step’s computed endpoint. For a transverse wave, compare the red knot at 2 m at crest, quarter and trough. Students can drag objects or use Try it. Never infer their trial values from the scripted endpoint.\n  Assumptions: buoyancy uses a wide tank and permeable bottom, heat uses two water samples separated by a conducting partition in an insulated container (cold side 200 g), phase starts with ice at −20 °C at 1 atm, magnetic uses a proton, pulley uses an ideal fixed pulley with two masses.\n  Defaults below. params is an array of {key,value} numbers without units. Change only what's needed. Omit at to play the full run or give seconds to stop there (0 = initial state). For lens, field, gas and photoelectric, motion is illustrative (omit at). Free fall: projectile with speed 0 and positive height. Use gravity (g) in m/s² or N/kg, default 9.8, wherever listed. Keep in-range values exactly, including decimals off the slider grid. Projectile mass changes weight but not the path. Never substitute defaults for incompatible data: say what assumption fails and use a faithful scene, plot, or derivation instead.
  Only three models take guess. Set up the givens first, without the result. Invite a position on the picture, omit at or use the target below. Buoyancy: block centre once settled (end). Only for a timed observation, ask for 5 seconds explicitly and set at:5. A block may still be moving then. Projectile: first landing (landing). Spring: first reversal (compressed), or ask where speed peaks with at: equilibrium. Use focus: trace to follow the quantities over time after the prediction. The learner can skip. The mark stays while it runs. Explain why it ends there in say without assuming they tried. Keep answers out of the invitation and earlier writing.
  Optional focus picks the one reading to show in this step. x/y = position, vx/vy = velocity components, v = velocity. Choose it to match say.
  ${menu}
- tune {target, params?, at?, focus?}: same part only. Set one condition and replay, or advance to a time while retaining conditions. For a new part or interruption, start a fresh physics id so the original result stays.
  {"say":"把密度 600 千克每立方米、体积 1 升的木块按进水里。刚松手时它全部浸没，浮力是 9.8 牛。","do":{"type":"physics","id":"tank","model":"buoyancy","at":0,"focus":"lift"}}
  {"say":"松手后看蓝箭头。木块一露出水面，排开的水变少，浮力就跟着减小。","do":{"type":"tune","target":"tank","at":0.25,"focus":"displaced"}}
  {"say":"浮稳后排水体积是 0.6 升，浮力和重力都是 5.88 牛。","do":{"type":"tune","target":"tank","at":"end","focus":"balance"}}
  {"say":"体积不变，换成密度 1400 千克每立方米的物块。它会沉到底，看看向上的力还多了哪一个。","do":{"type":"tune","target":"tank","focus":"support","params":[{"key":"density","value":1400}]}}`

/** 给正在备课的导师逐步回报计算结果，跟学生插话时的当前板面分开。 */
export function measurements(steps: readonly Step[]): string[] {
  const models = new Map<string, PhysicsAction>()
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
