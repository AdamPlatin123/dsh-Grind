/** 讲法和学法：讲法是导师用什么话讲，学法是新东西由谁先开口。别写成几个极端：讲法不管快慢和铺垫多少，三种都先引出来、都教专业词，三句例子讲同一件事才比得出差在哪；学法三种都有讲、有问、有练。 */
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
  /** 几种的共同点，写在题目下面；也说明白例子只是打个样，学习者学的多半是别的。 */
  readonly note?: string
  readonly samples?: Record<K, string>
  readonly leaveHint: string
  readonly ownPlaceholder: string
}
interface WaysCopy { readonly way: AxisCopy<TeachWay>; readonly learn: AxisCopy<LearnWay>; readonly change: string; readonly leave: string; readonly own: string; readonly ownSend: string; readonly later: string }

const zh: WaysCopy = {
  way: {
    label: '讲法', question: '你想让导师怎么讲？',
    names: { direct: '直接上手', story: '简单上手', book: '按书上的来' },
    note: '三种都会讲清来龙去脉，差别在用什么话讲。下面拿导数打个样。',
    hints: { direct: '该引入的照样引入，直接用专业词讲，每个词都会说清楚。', story: '抽象的地方先用好懂的例子讲通，再教专业词，会比直接上手长一点。', book: '也先说清楚为什么需要它，再按书上的定义、条件和推导一步步讲。' },
    samples: { direct: '平均变化率说的是一段。要知道某一点变得多快，就让这一段缩到 0，取极限，得到的就是导数。', story: '车速表写着 60，可这一瞬间车几乎没动，60 是怎么算的？把时间一点点缩短，看平均速度越来越靠近哪个数。这个数，就叫导数。', book: '设 f 在 x₀ 的某个邻域内有定义。若 Δx 趋于 0 时平均变化率有极限，就称 f 在 x₀ 可导，这个极限叫导数。' },
    leaveHint: '导师看你的基础和用处来定。', ownPlaceholder: '比如：多举工作里的例子，少打比方',
  },
  learn: {
    label: '学法', question: '你想怎么学？',
    note: '三种都有讲、有问、有练，差别在新东西由谁先开口。',
    names: { listen: '听老师讲', try: '先自己试', tell: '自己讲一遍' },
    hints: { listen: '老师先讲明白，边讲边问你几句，关键的地方让你动手做一做。', try: '适合先想的地方，先让你试一下，再接着你的想法讲；试不出来的，老师先讲。', tell: '老师照常讲、照常问，讲完一个完整的意思，换你用自己的话说一遍，再帮你补上漏的。' },
    leaveHint: '导师看讲到哪、你答得怎么样，来定是先讲还是先让你试。', ownPlaceholder: '比如：每讲完一个概念就出一道题',
  },
  change: '换一种', leave: '你看着办', own: '自己说', ownSend: '就这样', later: '随时能换。讲过的和已经备好的不变，再往后就换。',
}
const en: WaysCopy = {
  way: {
    label: 'Teaching', question: 'How should the tutor teach it?',
    names: { direct: 'Straight in', story: 'Easy start', book: 'By the book' },
    note: 'All three explain where things come from and why. They differ in the words they use. The samples are about derivatives.',
    hints: { direct: 'Still leads up to things, but in proper terms from the start, and says what each one means.', story: 'Works through abstract parts on an easy example first, then teaches the proper terms. A little longer than Straight in.', book: 'Also says first why it is needed, then goes through the definitions, conditions and derivations of the textbook step by step.' },
    samples: { direct: 'An average rate covers a stretch. To know how fast it changes at one point, shrink the stretch to 0 and take the limit. That is the derivative.', story: 'The speedometer says 60, but in this very instant the car hardly moves. Where does 60 come from? Take shorter and shorter times and see which number the average speed closes in on. That number is called the derivative.', book: 'Let f be defined on a neighbourhood of x₀. If the average rate of change has a limit as Δx tends to 0, f is differentiable at x₀ and this limit is its derivative.' },
    leaveHint: 'The tutor goes by your level and purpose.', ownPlaceholder: 'e.g. more examples from work, fewer comparisons',
  },
  learn: {
    label: 'Learning', question: 'How do you want to learn it?',
    note: 'All three have explaining, questions and practice. They differ in who goes first when something new comes up.',
    names: { listen: 'Listen', try: 'Try first', tell: 'Explain it back' },
    hints: { listen: 'The tutor explains first, asks you a few things along the way, and lets you do the key parts yourself.', try: 'Where it makes sense to think first, you have a go and the tutor carries on from your idea. What cannot be worked out is explained first.', tell: 'The tutor explains and asks as usual. After each complete idea you say it in your own words, and the tutor fills in what is missing.' },
    leaveHint: 'The tutor decides as you go whether to explain first or let you try first.', ownPlaceholder: 'e.g. one exercise after every concept',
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
export function waysQuestion(axis: Axis, locale: Locale): { tag: string; question: string; note?: string; options: string[]; hints: string[]; samples?: string[] } {
  const { label, question, note, names, hints, samples } = waysCopy(locale)[axis]
  const pick = (list: Record<string, string>): string[] => WAYS[axis].map((id) => list[id] ?? '')
  return { tag: label, question, ...(note ? { note } : {}), options: pick(names), hints: pick(hints), ...(samples ? { samples: pick(samples).map((line) => (locale === 'zh' ? `「${line}」` : `“${line}”`)) } : {}) }
}
/** 选了哪一项就记哪一种；自己写的照原话记。 */
export const wayFrom = (axis: Axis, answer: string, locale: Locale): string => WAYS[axis].find((id) => said(waysCopy(locale)[axis].names, id) === answer) ?? answer
/** 现在选的是什么，写给学习者看。 */
export const wayName = (axis: Axis, id: string | undefined, locale: Locale): string => (id === undefined ? waysCopy(locale).leave : said(waysCopy(locale)[axis].names, id) ?? id)
export const wayHint = (axis: Axis, id: string | undefined, locale: Locale): string => (id === undefined ? waysCopy(locale)[axis].leaveHint : said(waysCopy(locale)[axis].hints, id) ?? `「${id}」`)
