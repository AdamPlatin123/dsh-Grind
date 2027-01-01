/**
 * 把配音设置文件读成能用的样子。
 *
 * 一家服务、一个声音里有一小处写得不对，补好照用；整个都认不出来的，只跳过它，别的照用。
 * 以前是整份当没有，下次一存，学习者自己配好的就真的没了。
 */
import { GptSovitsVoiceSchema, OpenAiTtsEndpointSchema, readTtsConfig } from '../../model/tts.js'
import type { TtsConfig } from '../../model/tts.js'

/** 认不出来的几样，原样留着，存的时候放回去：可能是手写漏了一样，也可能是更新的版本写的。 */
export interface Odd { readonly services: readonly unknown[]; readonly voices: readonly unknown[] }
export const NOTHING_ODD: Odd = { services: [], voices: [] }

export interface ReadConfig {
  readonly config: TtsConfig
  readonly odd: Odd
  /** 有的地方去掉了，或者换成默认的了。再存一次它就没了，要先留一份原来的。 */
  readonly lost: boolean
}

interface Checker { safeParse(value: unknown): { readonly success: boolean } }
type Row = Readonly<Record<string, unknown>>
const isRow = (value: unknown): value is Row => Boolean(value) && typeof value === 'object' && !Array.isArray(value)

/** `mend`：只有一小处不对的，补好了给回来；补不了就是空的。 */
function sift(value: unknown, schema: Checker, most: number, mend: (one: unknown) => unknown): { readonly good: unknown[]; readonly odd: unknown[]; readonly lost: boolean } {
  const [good, odd]: [unknown[], unknown[]] = [[], []]
  let lost = value !== undefined && !Array.isArray(value)
  for (const one of Array.isArray(value) ? value as unknown[] : []) {
    const fine = schema.safeParse(one).success
    const use = fine ? one : mend(structuredClone(one))
    if (use === undefined || good.length >= most) { odd.push(one); continue }
    good.push(use)
    if (!fine) lost = true
  }
  return { good, odd, lost }
}

/** 不是 JSON 就抛错。 */
export function readConfig(text: string): ReadConfig {
  // 记事本存的文件，开头会多一个看不见的字
  const raw = JSON.parse(text.replace(/^\ufeff/, '')) as unknown
  if (!isRow(raw)) throw new Error('not-a-config')
  const { voices: rawVoices, ...fields } = isRow(raw.gptsovits) ? raw.gptsovits : {}
  const voices = sift(rawVoices, GptSovitsVoiceSchema, 64, (one) => readTtsConfig({ gptsovits: { voices: [one] } }).config.gptsovits.voices[0])
  const services = sift(raw.openai, OpenAiTtsEndpointSchema, 32, (one) => readTtsConfig({ openai: [one] }).config.openai[0])
  const { config, flawed } = readTtsConfig({ ...raw, gptsovits: { ...fields, voices: voices.good }, openai: services.good })
  return {
    config,
    odd: { services: services.odd, voices: voices.odd },
    lost: flawed || voices.lost || services.lost || (raw.gptsovits !== undefined && !isRow(raw.gptsovits)),
  }
}

/** 存进文件的样子：认得的在前，认不出来的跟在后面。 */
export const withOdd = (config: TtsConfig, { services, voices }: Odd): unknown =>
  ({ ...config, gptsovits: { ...config.gptsovits, voices: [...config.gptsovits.voices, ...voices] }, openai: [...config.openai, ...services] })
