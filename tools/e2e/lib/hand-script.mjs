// 导师正在写很长的一段，学习者举手时怎么做：主题里写着「先举手」的课给 `hand-walk.mjs` 用。
// `slow` 是这一份要写多少毫秒，照真导师的快慢来：备一段要几十秒，一句准话两秒。
import { LESSON } from './lecture-script.mjs'

const tool = (name, args, slow) => ({ kind: 'tool', name, args, slow })
const write = (id, text) => ({ type: 'write', id, text })
const PLAN = { note: '先弄清一个平均数能差多少。', lessons: [
  { kind: 'lesson', title: '标准误', en: 'Standard error', ask: '只抽了一次样，怎么知道平均数差多少？', goal: '能说出样本变大时，平均数的波动怎么变', points: ['标准误（standard error）：样本平均数自己的波动', '抽样分布（sampling distribution）：重复抽样，平均数落在哪'], minutes: 5, day: 1 },
] }
const FIRST = {
  kind: 'lesson', title: '两次调查，两个平均数', covers: [1],
  card: { ...LESSON[0].card, want: '想知道一次调查的平均数靠不靠得住', words: [{ word: '标准误', en: 'standard error', plain: '同样大小的样本反复抽，平均数会上下差多少' }], see: [{ what: '反复抽样时，平均数一个个落下来，越来越挤在中间', with: 'sampling' }] },
  wonder: ['学这个有什么用？', '为什么不多抽几次？'],
  steps: [
    { say: '两位同学各找了 25 个人，问每天睡几小时。一位算出来平均 7.1，另一位是 6.6。', do: write('two', '25 个人：平均 7.1\n另外 25 个人：平均 6.6') },
    { say: '两个人都没算错。换一批人，平均数就跟着变。', do: write('vary', '换一批人，平均数就变') },
    { say: '那手里只有一次调查的时候，这个平均数能信到什么程度？', do: write('ask', '只有 7.1 这一个数，它离真的平均有多远？') },
  ],
}
const SHORT = { kind: 'answer', title: '为什么除以根号 n', more: true, steps: [{ say: '因为 25 个人的高低会互相抵消，抵消以后剩下的，正好是原来的根号 25 分之一。', do: write('sq', '$\\frac{\\sigma}{\\sqrt{25}}=\\frac{\\sigma}{5}$') }] }
const REST = { kind: 'answer', title: '算给你看', steps: [
  { say: '一个人的方差是 σ²。25 个人加起来，方差是 25σ²。', do: write('sum', '和的方差：$25\\sigma^2$') },
  { say: '再除以 25 求平均，方差要除以 25²，剩下 σ²/25。开平方就是 σ/5。', do: write('mean', '平均数的方差：$\\frac{25\\sigma^2}{25^2}=\\frac{\\sigma^2}{25}$') },
] }
const SECOND = (ready) => ({
  kind: 'lesson', title: '真的反复抽', covers: [1, 2], last: true,
  notes: { words: [{ word: '标准误', en: 'standard error', def: '样本平均数的标准差，等于 σ/√n。' }], learned: ['样本越大，平均数越不乱跳'], careful: ['变挤的是平均数，不是一个个人。'] },
  steps: [
    { say: '真的反复抽一遍看看。每抽一批，就把平均数放下来。', do: ready ? { type: 'physics', id: 'draw', model: 'sampling' } : write('no', '（没拿到实验的参数）') },
    { say: '平均数挤在中间，这个挤的程度就叫标准误。', do: write('se', '标准误（standard error）：$\\frac{\\sigma}{\\sqrt{n}}$') },
    { say: '换你讲：样本从 25 个人加到 100 个人，平均数会怎么变？为什么？', do: { type: 'ask', question: '样本从 25 加到 100，平均数的波动会怎么变？为什么？' } },
  ],
})
const REACT = { kind: 'answer', title: '变成一半', steps: [{ say: '你说到了关键：会更稳。从 σ/5 变成 σ/10，正好一半。', do: write('half', '$\\frac{\\sigma}{5}\\to\\frac{\\sigma}{10}$') }] }
const QUIZ = { lesson: 'l1', questions: [
  { question: '样本从 25 加到 100，标准误变成原来的多少？', options: ['一半', '四分之一'], point: 1, answer: '一半', why: '标准误是 σ/√n，n 变成 4 倍，它变成一半。' },
  { question: '反复抽样时，挤到中间去的是什么？', options: ['每批的平均数', '每一个人的数'], point: 2, answer: '每批的平均数', why: '一个人的数还是一样散，挤的是平均数。' },
] }

export function decideHand({ state, next, open }) {
  if (!state.includes('先举手')) return undefined
  const early = /prepare lesson (l\d+) before/.exec(next)?.[1]
  const part = (args, slow) => tool('whiteboard_teach', { ...args, lesson: early ?? open }, slow)
  if (next.includes('Call course_ask now')) return tool('course_ask', { questions: [{ question: '学它是想用来做什么？', options: ['看懂调查报告', '考试'], newcomer: true }] })
  if (/course_plan now/.test(next)) return tool('course_plan', PLAN)
  if (next.includes('The learner raised a hand')) return part(SHORT, 2000)
  if (next.includes('You said more was coming')) return part(REST, 5000)
  if (/Respond to what the learner wrote/.test(next)) return part(REACT, 1500)
  if (/call course_quiz now for lesson/i.test(next)) return tool('course_quiz', QUIZ)
  if (early) return part(FIRST, 8000)
  if (/Call whiteboard_teach (again )?now/.test(next)) {
    if (!/- s\d+ \[lesson\]/.test(state) && !next.includes('again')) return part(FIRST, 8000)
    // 头一回写后面这一段要 45 秒，学习者就在这时举手；答完回来再写就快了
    return part(SECOND(/\nsampling \(.*at: /.test(state)), /- s\d+ \[answer\]/.test(state) ? 3000 : 45_000)
  }
  return { kind: 'text', text: '好了，去白板上看吧。' }
}
