import { conditionsOnly, normalise, quantities, type Quantity, type Unit } from './bind-quantity.js'

export type Binding = {
  status: 'ready' | 'partial' | 'conflict' | 'none'
  params: { key: string; value: number }[]
  reason?: string
}
type Domain = Record<string, readonly [min: number, max: number, integer?: boolean]>
type Message = readonly [zh: string, en: string]
export const none = (): Binding => ({ status: 'none', params: [] })

/** One condition set, not a last-value-wins dictionary. If a later explanation
 * changes an input, the host cannot decide which experiment to put on the board. */
export class Conditions {
  readonly text: string
  readonly facts: Quantity[]
  private readonly values = new Map<string, number>()
  private readonly unclear = new Set<string>()
  private readonly optional = new Map<string, number>()
  private error?: string
  private readonly zh: boolean

  constructor(input: string) {
    this.text = conditionsOnly(normalise(input))
    this.facts = quantities(this.text)
    this.zh = /[\u3400-\u9fff]/.test(input)
  }

  fail(zh: string, en: string) { this.error ??= this.zh ? zh : en }
  reject(pattern: RegExp, ...message: Message) {
    if (pattern.test(this.text)) this.fail(...message)
  }
  incomplete(key: string) { this.unclear.add(key) }

  value(key: string) { return this.values.get(key) }
  add(key: string, value: number) {
    const prior = this.values.get(key)
    if (!Number.isFinite(value)) this.fail(`${key} 不是有限数`, `${key} is not finite`)
    else if (prior !== undefined && prior !== value) {
      this.fail(`${key} 前后数值不一致`, `Conflicting values for ${key}`)
    } else this.values.set(key, value === 0 ? 0 : value)
  }

  number(key: string, unit: Unit, q: Quantity, symmetric = false): number | undefined {
    if (/(?:默认(?:值|参数)?|随便取|任意填|选项\s*[A-D]|\b(?:default|preset|option [a-d])\b)[^,;。\n]{0,24}$/i.test(q.left)) {
      this.fail(`不能用默认值或选项代替题设 ${key}`, `A default or answer option cannot establish ${key}`)
      return
    }
    if (q.ambiguous || q.symmetric !== symmetric) {
      this.fail(`${key} 没有唯一值`, `No unique value for ${key}`)
      return
    }
    // Explicit zero is scale independent. A present but incompatible unit
    // still fails, and an unlabelled nonzero number is never an SI guess.
    const zero = !q.rawUnit && /^[+-]?(?:0+\.?0*|\.0+)$/.test(q.digits) && !/^[a-zA-ZμΩ]/.test(q.right)
    const n = zero ? 0 : q.as(unit)
    if (n === undefined) {
      if (!q.rawUnit) this.incomplete(key)
      else this.fail(`${key} 的单位与模型不符`, `Incompatible unit for ${key}`)
      return
    }
    return n
  }

  take(key: string, unit: Unit, q: Quantity, factor = 1) {
    const n = this.number(key, unit, q)
    if (n !== undefined) this.add(key, n * factor)
  }

  fixed(key: string, unit: Unit, q: Quantity, expected: number) {
    const n = this.number(key, unit, q)
    if (n !== undefined && n !== expected) {
      this.fail(`此实验固定 ${key} = ${expected} ${unit}`, `This experiment fixes ${key} = ${expected} ${unit}`)
    }
  }

  /** Only for an explicit model convention (e.g. halfrect's phase-only mode).
   * A malformed or ambiguous condition is never a request for this convention. */
  convention(key: string, value: number) {
    this.optional.set(key, value)
  }

  finish(domain: Domain): Binding {
    const params: Binding['params'] = []
    const missing = new Set(this.unclear)
    const complete = !missing.size && Object.keys(domain).every(key => this.values.has(key) || this.optional.has(key))
    for (const [key, [min, max, integer]] of Object.entries(domain)) {
      const value = this.value(key) ?? (complete ? this.optional.get(key) : undefined)
      if (value === undefined && this.optional.has(key)) continue
      if (value === undefined || this.unclear.has(key)) missing.add(key)
      else if (value < min || value > max || (integer && !Number.isInteger(value))) {
        this.fail(`${key} 超出实验范围或精度`, `Unsupported range or precision for ${key}`)
      } else params.push({ key, value })
    }
    if (this.error) return { status: 'conflict', params: [], reason: this.error }
    if (!this.values.size && !this.unclear.size) return none()
    if (!missing.size) return { status: 'ready', params }
    const keys = [...missing].join(', ')
    return { status: 'partial', params, reason: this.zh ? `还需确认 ${keys}` : `Missing or ambiguous: ${keys}` }
  }
}
