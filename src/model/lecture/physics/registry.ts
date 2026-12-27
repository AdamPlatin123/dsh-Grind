import type { PhysicsAction, TuneAction } from '../types.js'
import { subjects } from '../labs/catalog.js'
import { quantities } from './guide.js'
import { studies } from './study.js'
export { studies }
import { keyOf } from './controls.js'
import { moments } from './moments.js'
import { fluids } from './fluids.js'
import { mechanics } from './mechanics.js'
import { waves } from './waves.js'
import { extra } from './extra.js'
import type { Metric, Params, PhysicsSpec } from './types.js'

/** 一份模型同时供工具检查、导师读数、课堂和离线回放用。只接收表中的名字和有限数值。 */
const physical = { ...fluids, ...mechanics, ...waves, ...extra }
export const MODELS: Readonly<Record<string, PhysicsSpec>> = Object.fromEntries(Object.entries(physical)
  .map(([name, spec]) => [name, quantities[name] ? { ...spec, focuses: quantities[name] } : spec]))
export const modelOf = (name: string): PhysicsSpec | undefined => Object.hasOwn(MODELS, name) ? MODELS[name] : Object.hasOwn(subjects, name) ? subjects[name]?.spec : undefined
export const settings = (spec: PhysicsSpec, action: PhysicsAction): Params =>
  Object.fromEntries(spec.controls.map(({ key, initial }) => [key, action.params?.find((entry) => keyOf(entry.key) === key)?.value ?? initial]))

/** 换条件就从头演。只给一个时间则沿用刚才的条件。 */
export function tuned(action: PhysicsAction, step: TuneAction): PhysicsAction {
  const all = [...(action.params ?? []), ...(step.params ?? [])]
  // 续讲只继承实验条件。上一句的邀请和重点到这里结束。
  const keep = !step.params?.length && step.at === undefined
  const at = keep ? action.at ?? (action.guess ? modelOf(action.model)?.predictAt : undefined) : step.at
  return { type: 'physics', id: action.id, model: action.model, params: [...new Map(all.map((item) => [keyOf(item.key), item])).values()], at, focus: step.focus }
}

export function stopTime(action: PhysicsAction, p: Params, spec: PhysicsSpec): number {
  const end = spec.duration(p)
  const at = action.at ?? (action.guess ? spec.predictAt : undefined)
  return typeof at === 'string' ? moments(action.model, p, end).find((m) => m.key === at)?.t ?? NaN : at ?? end
}

export function checkModel(action: PhysicsAction, change?: TuneAction): string[] {
  const spec = modelOf(action.model)
  if (!spec) return ['Unknown model. Use a name from this lesson’s demonstrations or a standard board action.']
  if (change && !change.params?.length && change.at === undefined && !change.focus) return ['tune needs params, focus or an instant in seconds (at)']
  const problems: string[] = []
  const focus = (change ?? action).focus
  if (focus !== undefined && !spec.focuses?.includes(focus) && !(focus === 'trace' && studies[action.model]?.traces?.length)) {
    problems.push(spec.focuses ? `Use focus: ${spec.focuses.join(', ')} for ${action.model}` : `Omit focus for ${action.model}`)
  }
  const valid = new Set<string>()
  for (const item of (change ?? action).params ?? []) {
    const key = keyOf(item.key), value = item.value
    const control = spec.controls.find((one) => one.key === key)
    if (!control) problems.push(`${action.model} has no ${key}. Use ${spec.controls.map((one) => one.key).join(', ')}`)
    else if (!Number.isFinite(value) || value < control.min || value > control.max) {
      problems.push(`${key} must be ${control.min} to ${control.max} ${control.unit}. Keep the question's values. If outside the model, work them out on the board separately`)
    } else if (control.count && !Number.isInteger(value)) {
      problems.push(`${key} is a count. Use an integer; do not round the learner’s data`)
    } else if (valid.has(key)) problems.push(`give ${key} just once`)
    valid.add(key)
  }
  if (problems.length) return problems
  const next = change ? tuned(action, change) : action
  if (spec.illustrative && next.at) return ['motion is illustrative here. Omit at or give 0 for the starting view']
  if (next.at !== undefined) {
    const p = settings(spec, next)
    // 旧讲稿中 0–5 s 的任意时间仍可回看。没有指定时间时，浮沉按题设算到稳定。
    const end = Math.max(spec.duration(p), next.model === 'buoyancy' && typeof next.at === 'number' ? 5 : 0)
    const at = stopTime(next, p, spec)
    if (typeof next.at === 'string' && !Number.isFinite(at)) {
      const keys = moments(next.model, p, end).map((m) => m.key).join(', ')
      return [`No such moment for these conditions. Use ${keys ? keys + ' or ' : ''}a playback time in seconds from 0 to ${end}`]
    }
    if (!Number.isFinite(at) || at < 0 || at > end) problems.push(`at is playback time, from 0 to ${end} s. Omit it to play the whole experiment`)
  }
  return problems
}

/** 消掉负零，极短的时间保留有效数字。 */
export function decimal(value: number, digits = 2): string {
  if (Math.abs(value) < 1e-10) return '0'
  if (Math.abs(value) < 10 ** -digits) return Number(value.toPrecision(2)).toString()
  return String(Number(value.toFixed(digits)))
}
export const reading = ({ value, digits }: Metric): string => typeof value === 'number' ? decimal(value, digits) : value

export function experimentFacts(action: PhysicsAction, sampledAt?: number): string {
  const spec = modelOf(action.model)
  if (!spec || checkModel(action).length) return action.model
  const p = settings(spec, action)
  const t = sampledAt ?? stopTime(action, p, spec)
  const { metrics, formula } = spec.sample(p, t, false)
  const phase = studies[action.model]?.frame?.(p, t, false) ?? (spec.illustrative ? `schematic motion ${decimal(100 * t / spec.duration(p))}%` : `t=${decimal(t, 6)}s`)
  return `${action.model} (${spec.controls.map(({ key, unit }) => key + '=' + p[key] + unit).join(', ')}), ${formula}, ${phase}, ${metrics.map((m) => m.en + '=' + reading(m) + m.unit).join(', ')}`
}
