/**
 * 把配音设置文件读成能用的样子。
 *
 * 里面有一样认不出来，只跳过那一样，别的照用。以前是整份当没有，下次一存，学习者自己配好的就真的没了。
 */
import { GptSovitsConfigSchema, GptSovitsVoiceSchema, OpenAiTtsEndpointSchema, TtsConfigSchema } from '../../model/tts.js'
import type { TtsConfig } from '../../model/tts.js'

/** 认不出来的几样，原样留着，存的时候放回去：可能是手写错了一个字，也可能是更新的版本写的。 */
export interface Odd { readonly services: readonly unknown[]; readonly voices: readonly unknown[] }
export const NOTHING_ODD: Odd = { services: [], voices: [] }

export interface ReadConfig {
  readonly config: TtsConfig
  readonly odd: Odd
  /** 有的地方只能换成默认的。再存一次它就没了，要先留一份原来的。 */
  readonly lost: boolean
}

interface Checker { safeParse(value: unknown): { readonly success: boolean } }
type Row = Readonly<Record<string, unknown>>
const isRow = (value: unknown): value is Row => Boolean(value) && typeof value === 'object' && !Array.isArray(value)

function sift(value: unknown, schema: Checker, most: number): { readonly good: unknown[]; readonly odd: unknown[] } {
  const all: unknown[] = Array.isArray(value) ? value : []
  const fine = all.filter((one) => schema.safeParse(one).success)
  const good = fine.slice(0, most)
  return { good, odd: all.filter((one) => !good.includes(one)) }
}

/** 不是 JSON 就抛错。 */
export function readConfig(text: string): ReadConfig {
  // 记事本存的文件，开头会多一个看不见的字
  const raw = JSON.parse(text.replace(/^\ufeff/, '')) as unknown
  if (!isRow(raw)) throw new Error('not-a-config')
  const whole = TtsConfigSchema.safeParse(raw)
  if (whole.success) return { config: whole.data, odd: NOTHING_ODD, lost: false }

  const { voices: rawVoices, ...rawFields } = isRow(raw.gptsovits) ? raw.gptsovits : {}
  const fields = Object.entries(rawFields).filter(([name, value]) => GptSovitsConfigSchema.safeParse({ [name]: value }).success)
  const voices = sift(rawVoices, GptSovitsVoiceSchema, 64)
  const services = sift(raw.openai, OpenAiTtsEndpointSchema, 32)
  return {
    config: TtsConfigSchema.parse({ gptsovits: { ...Object.fromEntries(fields), voices: voices.good }, openai: services.good }),
    odd: { services: services.odd, voices: voices.odd },
    lost: fields.length < Object.keys(rawFields).length || (raw.v !== undefined && raw.v !== 1)
      || [raw.openai, rawVoices].some((one) => one !== undefined && !Array.isArray(one)) || (raw.gptsovits !== undefined && !isRow(raw.gptsovits)),
  }
}

/** 存进文件的样子：认得的在前，认不出来的跟在后面。 */
export const withOdd = (config: TtsConfig, { services, voices }: Odd): unknown =>
  ({ ...config, gptsovits: { ...config.gptsovits, voices: [...config.gptsovits.voices, ...voices] }, openai: [...config.openai, ...services] })
