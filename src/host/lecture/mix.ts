/**
 * 课堂提问的选项换个顺序再上板。模型爱把对的写在第一个：真课里十五道有十二道是 A，学习者不看题也选得对。
 * 备好的回应跟着自己的选项走，多出来给跳过的人的那一句还在最后。
 */
import { keepsOrder } from '../../model/options.js'
import { salvageFixes } from '../../model/lecture/ask.js'
import type { AskAction, AskFollow, Step } from '../../model/lecture/types.js'
import { shuffled } from '../course/asked.js'

type Choices = { options: string[]; replies?: string[] | undefined }
/** 同一套规则：位置有含义的保持原序，否则选项和逐项回应一起搬。 */
function remix<T extends Choices>(item: T, question: string, mix: (options: readonly string[]) => string[]): T {
  const given = item.options
  if (keepsOrder({ question, options: given, why: (item.replies ?? []).join('\n') })) return item
  const options = mix(given)
  return {
    ...item,
    options,
    ...(item.replies ? { replies: [...options.map((option) => item.replies![given.indexOf(option)] ?? ''), ...item.replies.slice(given.length)] } : {}),
  }
}

/** 话里拿「第一个」「选 B」指选项的，照导师给的顺序放。 */
export function mixedAsk(steps: Step[], mix: (options: readonly string[]) => string[] = shuffled): Step[] {
  const last = steps.at(-1)
  const ask = last?.do
  if (!last || ask?.type !== 'ask' || !ask.options) return steps
  const own = remix(ask as AskAction & { options: string[] }, `${last.say}\n${ask.question}`, mix) as AskAction
  // 追问题是新的一题，位置指代也只看它自己的题面与回应，不继承原题的打乱豁免。
  const fixes = salvageFixes(ask, ask.fixes)?.map((fix) => ({
    ...fix,
    follow: remix(fix.follow, fix.follow.question, mix) as AskFollow,
  }))
  const next: AskAction = { ...own, ...(fixes ? { fixes } : {}) }
  if (own === ask && !ask.fixes) return steps
  return [...steps.slice(0, -1), { ...last, do: next }]
}
