/** 四种听法怎么叫、各是什么样。大人小孩都要看得懂，不哄人，也不端着。 */
import { isTeachWay, TEACH_WAYS } from '../../model/lecture/types.js'
import type { TeachWay } from '../../model/lecture/types.js'
import type { Locale } from '../../model/schema.js'

const zh = {
  question: '你想怎么听？', label: '怎么讲', change: '换一种',
  names: { story: '从一件具体的事讲起', direct: '直接讲重点', try: '先让我试', book: '按书上的来' } satisfies Record<TeachWay, string>,
  hints: { story: '先有件事要办，卡住了，再讲道理', direct: '是什么、为什么，一次说清，少铺垫', try: '先给我题，卡住了你再讲', book: '定义和推导一步不省，用正式的说法' } satisfies Record<TeachWay, string>,
  leave: '你看着办', leaveHint: '导师按你的基础和用处来定', own: '自己说', ownPlaceholder: '比如：多举工作里的例子，少打比方', ownSend: '就这样讲',
  later: '随时能换。讲过的和已经备好的那一段不变，再往后就换。',
}
type WayCopy = typeof zh
const en: WayCopy = {
  question: 'How would you like it taught?', label: 'Teaching style', change: 'Change',
  names: { story: 'Start from something real', direct: 'Get to the point', try: 'Let me try first', book: 'By the book' },
  hints: { story: 'Something to get done, it gets stuck, then the idea', direct: 'What it is and why, with little build-up', try: 'Give me the problem, explain when I am stuck', book: 'Definitions and every step, in the proper terms' },
  leave: 'You decide', leaveHint: 'The tutor goes by your level and purpose', own: 'In my words', ownPlaceholder: 'e.g. more examples from work, fewer comparisons', ownSend: 'Teach it this way',
  later: 'Change it any time. Parts already taught or prepared stay; later ones follow.',
}
export const waysCopy = (locale: Locale): WayCopy => (locale === 'zh' ? zh : en)

/** 摸底里的那一题。选项的顺序跟 `TEACH_WAYS` 一样。 */
export function wayQuestion(locale: Locale): { question: string; options: string[]; hints: string[] } {
  const copy = waysCopy(locale)
  return { question: copy.question, options: TEACH_WAYS.map((way) => copy.names[way]), hints: TEACH_WAYS.map((way) => copy.hints[way]) }
}
/** 选了哪一项就记哪一种；自己写的照原话记。 */
export const wayFrom = (answer: string, locale: Locale): string => TEACH_WAYS.find((way) => waysCopy(locale).names[way] === answer) ?? answer
/** 现在是怎么讲的，写给学习者看。 */
export const wayName = (way: string | undefined, locale: Locale): string => (isTeachWay(way) ? waysCopy(locale).names[way] : way ?? waysCopy(locale).leave)
