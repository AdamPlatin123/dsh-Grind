/**
 * 导师出题时就把每个选项的回应备好了：学习者一选完，程序马上接着说，不用等导师现想。
 * 另写了一句话的，备好的对不上，照旧由导师回。不带 zod，存成文件的课在浏览器里也用这一份。
 */
import { stepKey } from './types.js'
import type { Locale, Segment } from './types.js'

/** 选了这一项（null 是跳过）该说的话。 */
export function preparedReply({ steps }: Pick<Segment, 'steps'>, reply: string | null): string | undefined {
  const ask = steps.at(-1)?.do
  if (ask?.type !== 'ask' || !ask.replies || !ask.options) return undefined
  const at = reply === null ? ask.options.length : ask.options.indexOf(reply)
  return at < 0 ? undefined : ask.replies[at]
}

/** 接在提问那一步后面的一小段。 */
export function instantAnswer(segment: Segment, reply: string | null, seq: number, locale: Locale): Segment | undefined {
  const say = preparedReply(segment, reply)
  if (say === undefined) return undefined
  const zh = locale === 'zh'
  return {
    v: 1, id: `s${seq}`, sessionId: segment.sessionId, seq, kind: 'answer', instant: true, title: reply === null ? (zh ? '这道题' : 'About this question') : zh ? '你选的这一项' : 'What you chose',
    steps: [{ say }], anchor: stepKey(segment.id, segment.steps.length - 1), createdAt: new Date().toISOString(),
  }
}
