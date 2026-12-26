/** 讲法和学法：讲法是导师怎么讲，学法是学习者自己做多少。每一种都写清楚会怎样、适合谁，讲法再配一句真话，听一句就知道差在哪。 */
import { isLearnWay, isTeachWay, LEARN_WAYS, TEACH_WAYS } from '../../model/lecture/types.js'
import type { LearnWay, TeachWay } from '../../model/lecture/types.js'
import type { Locale } from '../../model/schema.js'

/** `way` 是讲法，`learn` 是学法。 */
export type Axis = 'way' | 'learn'
interface AxisCopy<K extends string> {
  readonly label: string
  readonly question: string
  readonly names: Record<K, string>
  readonly hints: Record<K, string>
  readonly samples?: Record<K, string>
  readonly leaveHint: string
  readonly ownPlaceholder: string
}
interface WaysCopy { readonly way: AxisCopy<TeachWay>; readonly learn: AxisCopy<LearnWay>; readonly change: string; readonly leave: string; readonly own: string; readonly ownSend: string; readonly later: string }

const zh: WaysCopy = {
  way: {
    label: '讲法', question: '你想让导师怎么讲？',
    names: { direct: '直接上手', story: '简单上手', book: '按书上的来' },
    hints: { direct: '讲得快，专业词直接用，少铺垫。有点基础、赶时间，选这个。', story: '从眼前的事讲起，慢慢来，专业词一个一个教。零基础选这个。', book: '定义、条件、推导一步不省。要考试、要严谨，选这个。' },
    samples: { direct: '导数就是函数在一点的瞬时变化率，先看定义式。', story: '车上的时速表，怎么知道你这一秒有多快？', book: '设 f 在 x₀ 的某个邻域内有定义，若下面的极限存在……' },
    leaveHint: '导师看你的基础和用处来定。', ownPlaceholder: '比如：多举工作里的例子，少打比方',
  },
  learn: {
    label: '学法', question: '你想怎么学？',
    names: { listen: '听老师讲', try: '先自己试', tell: '自己讲一遍' },
    hints: { listen: '一路听下去，很少停下来问你。', try: '先给你一道题，自己想一想，再听讲解。', tell: '每讲完一段，换你用自己的话说一遍，导师告诉你漏了什么。' },
    leaveHint: '值得动手的地方请你试，没有就一直讲下去。', ownPlaceholder: '比如：每讲完一个概念就出一道题',
  },
  change: '换一种', leave: '你看着办', own: '自己说', ownSend: '就这样', later: '随时能换。讲过的和已经备好的不变，再往后就换。',
}
const en: WaysCopy = {
  way: {
    label: 'Teaching', question: 'How should the tutor teach it?',
    names: { direct: 'Straight in', story: 'Easy start', book: 'By the book' },
    hints: { direct: 'Fast, proper terms from the start, little build-up. For when you know a bit or have little time.', story: 'Starts from something familiar, unhurried, one new term at a time. For when it is all new.', book: 'Definitions, conditions and every step. For exams and rigour.' },
    samples: { direct: 'A derivative is the instantaneous rate of change at a point. Here is the definition.', story: 'How does a speedometer know how fast you are going this very second?', book: 'Let f be defined on a neighbourhood of x₀. If the following limit exists …' },
    leaveHint: 'The tutor goes by your level and purpose.', ownPlaceholder: 'e.g. more examples from work, fewer comparisons',
  },
  learn: {
    label: 'Learning', question: 'How do you want to learn it?',
    names: { listen: 'Listen', try: 'Try first', tell: 'Explain it back' },
    hints: { listen: 'It keeps going and rarely stops to ask you anything.', try: 'You get a problem first, think about it, then hear the explanation.', tell: 'After each part you say it in your own words, and the tutor tells you what is missing.' },
    leaveHint: 'You get something to do where trying helps. Otherwise it keeps going.', ownPlaceholder: 'e.g. one exercise after every concept',
  },
  change: 'Change', leave: 'You decide', own: 'In my words', ownSend: 'Do it this way', later: 'Change it any time. Parts already taught or prepared stay; later ones follow.',
}
export const waysCopy = (locale: Locale): WaysCopy => (locale === 'zh' ? zh : en)
export const WAYS: { readonly [K in Axis]: readonly string[] } = { way: TEACH_WAYS, learn: LEARN_WAYS }
export const AXES: readonly Axis[] = ['way', 'learn']
/** 按编号取那几种的说法。 */
const said = (list: Record<string, string> | undefined, id: string): string | undefined => list?.[id]
export const isKnown = (axis: Axis, id: string | undefined): boolean => (axis === 'way' ? isTeachWay(id) : isLearnWay(id))

/** 摸底里的那两题。选项的顺序跟 `WAYS` 一样。 */
export function waysQuestion(axis: Axis, locale: Locale): { tag: string; question: string; options: string[]; hints: string[]; samples?: string[] } {
  const { label, question, names, hints, samples } = waysCopy(locale)[axis]
  const pick = (list: Record<string, string>): string[] => WAYS[axis].map((id) => list[id] ?? '')
  return { tag: label, question, options: pick(names), hints: pick(hints), ...(samples ? { samples: pick(samples) } : {}) }
}
/** 选了哪一项就记哪一种；自己写的照原话记。 */
export const wayFrom = (axis: Axis, answer: string, locale: Locale): string => WAYS[axis].find((id) => said(waysCopy(locale)[axis].names, id) === answer) ?? answer
/** 现在选的是什么，写给学习者看。 */
export const wayName = (axis: Axis, id: string | undefined, locale: Locale): string => (id === undefined ? waysCopy(locale).leave : said(waysCopy(locale)[axis].names, id) ?? id)
export const wayHint = (axis: Axis, id: string | undefined, locale: Locale): string => (id === undefined ? waysCopy(locale)[axis].leaveHint : said(waysCopy(locale)[axis].hints, id) ?? `「${id}」`)
