// 学习者在同一处反复错时，假导师怎么做：主题里写着「反复错」的课给 `often-walk.mjs` 用。
// 故意带几样真导师犯过的毛病：回应里算错一次；小测的解析用字母指选项；摸底拿没学过的词考人。
import { LESSON } from './lecture-script.mjs'

const tool = (name, args) => ({ kind: 'tool', name, args })
const ASK = { questions: [
  { question: '下面哪些概念你能自己讲清楚？', options: ['机会成本', '边际成本', '沉没成本'], multi: true },
  { question: '要算几笔小账，下面哪些你算得来？', options: ['几个数里挑最大的', '算百分数'], multi: true, before: true },
  { question: '学它是想用来做什么？', options: ['自己花钱的时候想清楚', '看懂新闻'], newcomer: true },
] }
const PLAN = { note: '先弄清一样东西的代价怎么算，再看多做一份值不值。', lessons: [
  { kind: 'lesson', title: '机会成本', en: 'Opportunity cost', ask: '免费的东西，真的不花钱吗？', goal: '能算出一次选择的机会成本', points: ['机会成本（opportunity cost）：放掉的里面最好的那一样', '选择（choice）：选了一样，就去不了别的'], minutes: 5, day: 1 },
  { kind: 'lesson', title: '边际成本', en: 'Marginal cost', ask: '多做一份，多花多少？', goal: '能算出多做一份多花多少', points: ['边际成本（marginal cost）：再多做一份，多花的钱'], minutes: 5, day: 1 },
] }
const ask = (say, question, options, answer, replies, more = {}) => ({ say, do: { type: 'ask', question, options, answer, replies, ...more } })
const first = (fixed) => ({
  kind: 'lesson', title: '免费的演唱会', covers: [1, 2], card: { ...LESSON[0].card, want: '想知道去看一场免费的演唱会，到底花掉了什么', words: [{ word: '机会成本', plain: '放掉的里面最好的那一样' }] },
  wonder: ['学这个有什么用？', '没花钱也算代价吗？'],
  steps: [
    { say: '星期六下午，朋友送你一张免费的票。同一个时间，你本来能去打工，挣 200 元；也能去遛狗，挣 80 元。', do: { type: 'bars', id: 'offers', label: '同一个下午能挣多少', items: [{ label: '打工', value: 200 }, { label: '遛狗', value: 80 }] } },
    { say: '三样只能做一样。', do: { type: 'write', id: 'one', text: '一个下午，只能选**一样**' } },
    ask('你去看了演唱会。这一趟的代价是多少？', '去看免费的演唱会，代价是多少？', ['280 元', '200 元', '0 元'], '200 元',
      [`把两样加在一起，得到 $200+80=${fixed ? 280 : 300}$。可是一个下午只能去一个地方，去了打工就遛不了狗。代价是 200 元。`, '只能放掉一样，放掉的就是最好的那一样。', '票是免费的，时间不是。这个下午本来能挣 200 元。', '代价是 200 元：放掉的里面最好的那一样。'], { point: 1 }),
  ],
})
const SECOND = {
  kind: 'lesson', title: '再换一个下午', covers: [1], last: true, notes: { words: [{ word: '机会成本', en: 'opportunity cost', def: '选了一样以后，放掉的里面最好的那一样。' }], learned: ['能算出一次选择的机会成本'], careful: ['放掉的只有一样，不要加起来。'] },
  steps: [
    { say: '换一个下午。这回能做家教，挣 150 元；也能送外卖，挣 120 元。你在家睡了一觉。', do: { type: 'write', id: 'nap', text: '家教 150 元，送外卖 120 元\n选了：**睡觉**' } },
    ask('睡这一觉，代价是多少？', '睡一下午的代价是多少？', ['270 元', '150 元'], '150 元', ['一个下午做不了两份工，代价是 150 元。', '最好的那一样，就是家教的 150 元。', '代价是 150 元。']),
  ],
}
const MEND = (seq) => ({
  kind: 'answer', title: '放掉的只有一样', steps: [
    { say: '这一处上次在演唱会那道题也绊过你。两回你都把能做的事加在了一起。', do: { type: 'write', id: `m${seq}`, text: '上次：200 + 80\n这次：150 + 120' } },
    { say: '加在一起很自然，因为两样都没做成。可是就算不睡觉，你也只能做成一样。', do: { type: 'versus', id: `v${seq}`, left: { title: '加起来', points: ['好像两份工都能做', '270 元'] }, right: { title: '只看最好的一样', points: ['不睡觉，会去做家教', '150 元'] } } },
    { say: '以后每次都问自己一句：要是不选这个，我会去做哪一样？', do: { type: 'write', id: `q${seq}`, style: 'key', text: '要是不选这个，我会去做**哪一样**？' } },
  ],
})
const quiz = (id) => ({ lesson: id, questions: [
  { question: '一块地能种小麦，挣 5 万；能种玉米，挣 4 万；也能租出去，挣 3 万。拿来种小麦，机会成本是多少？', options: ['7 万', '4 万', '5 万'], point: 1, answer: '4 万', why: 'A 是把玉米和租金加在了一起；C 是种小麦自己挣的。放掉的里面最好的是玉米。' },
  { question: '下面哪一件事，说的是「选了一样，就去不了别的」？', options: ['周末只够看一场电影', '电影票打了折'], point: 2, answer: '周末只够看一场电影', why: '时间只有一份，用在这里就用不到别处。' },
] })

export function decideOften({ said, state, results, next, open, seq }) {
  if (!state.includes('反复错')) return undefined
  const early = /prepare lesson (l\d+) before/.exec(next)?.[1]
  const target = early ?? open
  const part = (args) => tool('whiteboard_teach', { ...args, lesson: target })
  if (next.includes('Call course_ask now')) return tool('course_ask', ASK)
  if (/course_plan now/.test(next)) return tool('course_plan', PLAN)
  if (/chose a wrong option in|请专门帮我把这一处补一补/.test(next + (results.length ? '' : said))) return part(MEND(seq))
  const test = /call course_quiz now for lesson (l\d+)/.exec(next)?.[1]
  if (test) return tool('course_quiz', quiz(test))
  if (early || /Call whiteboard_teach (again )?now/.test(next)) {
    if (target === 'l2') return part({ ...SECOND, title: '多做一份', steps: SECOND.steps.slice(0, 1).concat([{ say: '先看到这里。', do: { type: 'write', id: 'more', text: '多做一份，多花多少？' } }]) })
    const begun = /- s\d+ \[lesson\]/.test(state) || results.some((text) => text.includes('"part"'))
    // 头一次交的那份算错了；退回来才改对
    return part(begun ? SECOND : first(results.some((text) => text.includes('200+80'))))
  }
  return { kind: 'text', text: '好了，去白板上看吧。' }
}
