import type { PhysicsAction, TuneAction } from '../types.js'
import { moments } from './moments.js'
import { fluids } from './fluids.js'
import { mechanics } from './mechanics.js'
import { waves } from './waves.js'
import { extra } from './extra.js'
import type { Metric, Params, PhysicsSpec } from './types.js'

/** 一份模型同时供工具检查、导师读数、课堂和离线回放用。只接收表中的名字和有限数值。 */
export const MODELS: Readonly<Record<string, PhysicsSpec>> = { ...fluids, ...mechanics, ...waves, ...extra }
export const modelOf = (name: string): PhysicsSpec | undefined => Object.hasOwn(MODELS, name) ? MODELS[name] : undefined
export const settings = (spec: PhysicsSpec, action: PhysicsAction): Params =>
  Object.fromEntries(spec.controls.map(({ key, initial }) => [key, action.params?.find((entry) => entry.key === key)?.value ?? initial]))

/** 换条件就从头演。只给一个时间则沿用刚才的条件。 */
export function tuned(action: PhysicsAction, step: TuneAction): PhysicsAction {
  const all = [...(action.params ?? []), ...(step.params ?? [])]
  return { ...action, params: [...new Map(all.map((item) => [item.key, item])).values()], at: step.at }
}

export function stopTime(action: PhysicsAction, p: Params, spec: PhysicsSpec): number {
  const end = spec.duration(p)
  return typeof action.at === 'string' ? moments(action.model, p, end).find((m) => m.key === action.at)?.t ?? NaN : action.at ?? end
}

export function checkModel(action: PhysicsAction, change?: TuneAction): string[] {
  const spec = modelOf(action.model)
  if (!spec) return [`unknown physics model, use one of ${Object.keys(MODELS).join(', ')}`]
  if (change && !change.params?.length && change.at === undefined) return ['tune needs params or an instant in seconds (at)']
  const problems: string[] = []
  const valid = new Set<string>()
  for (const { key, value } of (change ?? action).params ?? []) {
    const control = spec.controls.find((one) => one.key === key)
    if (!control) problems.push(`${action.model} has no ${key}. Use ${spec.controls.map((one) => one.key).join(', ')}`)
    else if (!Number.isFinite(value) || value < control.min || value > control.max) {
      problems.push(`${key} must be ${control.min} to ${control.max} ${control.unit}. Keep the question's values. If outside the model, work them out on the board separately`)
    } else if (Math.abs((value - control.min) / control.step - Math.round((value - control.min) / control.step)) > 1e-7) {
      problems.push(`${key} moves in steps of ${control.step} ${control.unit} from ${control.min}. Do not silently round the problem's data`)
    } else if (valid.has(key)) problems.push(`give ${key} just once`)
    valid.add(key)
  }
  if (problems.length) return problems
  const next = change ? tuned(action, change) : action
  if (spec.illustrative && next.at) return ['motion is illustrative here. Omit at or give 0 for the starting view']
  if (next.at !== undefined) {
    const p = settings(spec, next)
    const end = spec.duration(p)
    const at = stopTime(next, p, spec)
    if (typeof next.at === 'string' && !Number.isFinite(at)) {
      const keys = moments(next.model, p, end).map((m) => m.key).join(', ')
      return [`No such moment for these conditions. Use ${keys ? keys + ' or ' : ''}a time in seconds from 0 to ${end}`]
    }
    if (!Number.isFinite(at) || at < 0 || at > end) problems.push(`at is physical time, from 0 to ${end} s. Omit it to play the whole experiment`)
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

export function experimentFacts(action: PhysicsAction): string {
  const spec = modelOf(action.model)
  if (!spec || checkModel(action).length) return action.model
  const p = settings(spec, action)
  const t = stopTime(action, p, spec)
  const { metrics, formula } = spec.sample(p, t, false)
  const phase = spec.illustrative ? 'schematic motion' : `t=${decimal(t, 6)}s`
  return `${action.model} (${spec.controls.map(({ key, unit }) => key + '=' + p[key] + unit).join(', ')}), ${formula}, ${phase}, ${metrics.map((m) => m.en + '=' + reading(m) + m.unit).join(', ')}`
}
