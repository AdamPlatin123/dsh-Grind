import type { PhysicsAction, Step } from '../../model/lecture/types.js'
import { modelFor } from '../../model/lecture/physics/choose.js'
import { moments } from '../../model/lecture/physics/moments.js'
import { experimentFacts, MODELS, settings, tuned } from '../../model/lecture/physics/registry.js'

/** 直接从计算模型生成，不另抄一份参数范围。 */
const menu = Object.entries(MODELS).map(([name, spec]) => {
  const p = settings(spec, { type: 'physics', id: 'demo', model: name })
  const stops = moments(name, p, spec.duration(p)).map((m) => m.key)
  const controls = spec.controls.map((c) => `${c.key}=${c.initial}${c.unit}`).join(' ')
  return `${name} (${spec.en}) ${controls}${stops.length ? ' at: ' + stops.join('/') : ''}`
}).join('\n  ')

export const PHYSICS = `- physics {id, model, params?, at?}: for a physical question or interruption, put the working model on the board as you first explain the phenomenon. A flowchart cannot show how the object moves. Use the actual data and units, name the object, predict a visible change, then read it off together. A matching experiment takes priority over diagram or scene. For bulbs use circuit, for refraction use ray.
  Prefer a named moment when listed, e.g. {"type":"physics","id":"ball","model":"projectile","at":"apex"}. It is calculated for these parameters. On success, readings give each step’s computed endpoint. For a transverse wave, compare the red knot at 2 m at crest, quarter and trough. Students can drag objects or use Try it. Never infer their trial values from the scripted endpoint.\n  Assumptions: buoyancy uses a wide tank and permeable bottom, heat uses two water samples separated by a conducting partition in an insulated container (cold side 200 g), phase starts with ice at −20 °C at 1 atm, magnetic uses a proton, pulley uses an ideal fixed pulley with two masses.\n  Defaults below. params is an array of {key,value} numbers without units. Change only what's needed. Omit at to play the full run or give seconds to stop there (0 = initial state). For lens, field, gas and photoelectric, motion is illustrative (omit at). Free fall: projectile with speed 0 and positive height. Gravity 9.8 m/s² unless adjustable. Never substitute defaults for incompatible data: say what assumption fails and use a faithful scene, plot, or derivation instead.
  ${menu}
- tune {target, params?, at?}: same part only. Set one condition and replay, or advance to a time while retaining conditions. For a new part or interruption, start a fresh physics id so the original result stays.
  {"say":"把密度 600 千克每立方米、体积 1 升的木块按进水里。刚松手时它全部浸没，浮力是 9.8 牛。","do":{"type":"physics","id":"tank","model":"buoyancy","at":0}}
  {"say":"松手后看蓝箭头。木块一露出水面，排开的水变少，浮力就跟着减小。","do":{"type":"tune","target":"tank","at":0.25}}
  {"say":"浮稳后排水体积是 0.6 升，浮力和重力都是 5.88 牛。","do":{"type":"tune","target":"tank","at":5}}
  {"say":"体积不变，换成密度 1400 千克每立方米的物块。它会沉到底，看看向上的力还多了哪一个。","do":{"type":"tune","target":"tank","params":[{"key":"density","value":1400}]}}`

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

/**
 * 明确讲单个现象，提醒后仍只有流程框时，保留原图，另举一个标明条件的实验。
 * 只给没有指定数值的开场补例子。不覆盖习题、材料、猜测、插话和已有的实验。
 */
export function illustrativeStep(topic: string, steps: readonly Step[], zh: boolean, title = ''): Step | undefined {
  if (!steps.some(({ do: a }) => a?.type === 'diagram')) return
  if (steps.some(({ do: a }) => a && !['diagram', 'send', 'set', 'write', 'mark'].includes(a.type))) return
  const text = [topic, title, ...steps.flatMap(({ say, do: a }) => [say, a?.type === 'write' ? a.text : a?.type === 'diagram' ? a.nodes.map((n) => n.label + (n.value ?? '')).join(' ') : ''])].join(' ')
  if (/\d|[零一二两三四五六七八九十百千]+(?:斤|克|牛|米|升|度|秒)|不(?:想|用|要)|别画|不适用|超出|不支持|no (?:model|animation)|without|unsupported|cannot/i.test(text)) return
  const model = modelFor(topic)
  if (!model || modelFor(steps.map(({ say }) => say).join(' ')) !== model) return
  const examples: Record<string, [string, string]> = {
    buoyancy: ['再看一个例子。把 1 升、重 5.88 牛的木块按入水中再松手，看它露出水面时，蓝色的浮力箭头怎么变。', 'Try a separate example. Release this 1 L block weighing 5.88 N under water and watch the blue buoyancy arrow as the block emerges.'],
    spring: ['再用一根水平弹簧试一下。把 1 千克的物块向右拉开 0.7 米再松手，看它经过中点时有没有停。', 'Try a separate example. Release a 1 kg block 0.7 m to the right on this horizontal spring and watch it cross the centre.'],
    heat: ['再用两份等量的水试一下。一边 80 摄氏度，一边 20 摄氏度，隔着导热板，看两边的温度怎样变化。', 'Try a separate example. Separate equal amounts of water at 80 °C and 20 °C with a conducting wall and watch both temperatures.'],
    pendulum: ['再看一个摆长 1.5 米的例子。把摆球从 35 度的位置松开，对照右边的图看它什么时候经过最低点。', 'Try a separate example. Release a 1.5 m pendulum at 35 degrees and watch the graph as it passes the bottom.'],
    motion: ['再看一辆向左开、加速度向右的小车。看速度图上的点经过零以后，小车往哪边走。', 'Try a separate example. The cart starts moving left and accelerates to the right. Watch what happens as the velocity crosses zero.'],
  }
  const lines = examples[model]
  return lines ? { say: lines[zh ? 0 : 1], do: { type: 'physics', id: 'grindLab', model } } : undefined
}
