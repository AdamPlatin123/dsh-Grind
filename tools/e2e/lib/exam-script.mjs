// 学习者带着往年卷子来备考时，假导师怎么做：一份份翻完、按考点分好、照学习者挑的排课、把真题剪下来摆上白板讲、照着真题出小测。
// 故意犯三个错，看插件退不退回：漏了两题、少排一个考点、圈了题里没有的字。
import { EXAMS, topicsIn } from './heat-exam.mjs'

const tool = (name, args) => ({ kind: 'tool', name, args })
const PAPERS = EXAMS.flatMap(({ papers }) => papers)
/** 照状态里列的卷子，认出是哪一张，一题一题对上考点。 */
function sortAll(state) {
  const topics = new Map()
  for (const [, key, name, count] of state.matchAll(/^- paper ([a-z]) ("(?:[^"\\]|\\.)*"): .*questions [a-z]1 to [a-z](\d+)$/gm)) {
    const year = /20\d\d/.exec(JSON.parse(name))?.[0]
    const own = topicsIn(PAPERS.find(({ title }) => title.startsWith(year)))
    if (own.length !== Number(count)) throw new Error(`${name} 认出 ${count} 题，印了 ${own.length} 题`)
    own.forEach((topic, i) => topics.set(topic, [...topics.get(topic) ?? [], `${key}${i + 1}`]))
  }
  return [...topics].map(([name, questions]) => ({ name, questions }))
}
/** 状态里写着的几摞：编号、名字、有没有挑。 */
const pilesIn = (state) => [...state.matchAll(/^- (t\d+) ("(?:[^"\\]|\\.)*"): \d+ questions? in [^\n]*\(([^)]*)\)([^\n]*)$/gm)].map(([, id, name, ids, rest]) => ({ id, name: JSON.parse(name), ids: ids.split(' '), out: rest.includes('left this one out') }))
/** 超过 4 节要分单元，这里不分：第 4 摞往后并成一节。 */
const plan = (piles) => ({
  note: '照你挑的排：考得最多的先讲，讲完马上拿真题练。',
  lessons: (piles.length > 4 ? [...piles.slice(0, 3).map((one) => [one]), piles.slice(3)] : piles.map((one) => [one])).map((own) => ({ name: own.map((one) => one.name).join('和'), ids: own.map(({ id }) => id) })).map(({ ids, name }, i) => ({ kind: 'lesson', depth: 'rusty', blocks: ids.map((id) => id.replace('t', 'b')), title: name.replace(/温度是什么/, '温度的定义'), en: 'Newton\'s law of cooling', goal: `碰到考「${name}」的题，知道从哪下手`, points: ['题里哪几个字告诉你该用它', '一步步写出来'], minutes: 15, day: 1 + Math.floor(i / 2), exam: ids })),
})
/** 印着图的那道曲线题：2022 年的第 10 题。照片认出来的字，度数的写法不一定一样，再退一次就只圈后半句。 */
const curve = (state) => `${/^- paper ([a-z]) "2022/m.exec(state)?.[1] ?? 'a'}10`
/** 哪一题。 */
const part = (q, snippet) => ({
  kind: 'lesson', title: '这道题在问什么', covers: [1, 2], last: true,
  card: { want: '看到这道题，知道从哪下手', stuck: '一看到曲线就想背公式；先看哪一段陡', because: '陡就是同样的时间里变得多，变凉快是因为和屋里差得多', words: [], try: '把室温换成 5 度，这条线会怎样？' },
  wonder: ['学这个有什么用？', '题目里哪几个字最要紧？'],
  notes: { words: [{ word: '冷却曲线', en: 'cooling curve', def: '物体温度随时间变化的曲线，越接近室温越平。' }], learned: ['能从曲线的陡和平说出凉得快还是慢'] },
  steps: [
    { say: '先看一道真题，是二零二二年考的。', do: { type: 'exam', id: 'real', q } },
    { say: '看到这几个字，就知道考的是变凉有多快。', do: { type: 'mark', target: 'real', snippet, style: 'highlight' } },
    { say: '前面陡，是因为差得多。', do: { type: 'write', id: 'steep', text: '- 刚倒出来：差 **70 度**，凉得快\n- 快到室温：差得少，凉得慢' } },
    { say: '第二问，问它停在哪里。', do: { type: 'mark', target: 'real', snippet: '最后停在哪里', style: 'circle' } },
    { say: '停在室温，因为没有温差就不再凉了。', do: { type: 'write', id: 'stop', style: 'key', text: '没有温差，就停在**室温**' } },
  ],
})
const answer = (seq) => ({ kind: 'answer', title: '曲线的形状说的是快慢', steps: [
  { say: '你圈的这里，说的是曲线有多陡。', do: { type: 'write', id: `why${seq}`, text: '越陡，说明这时候凉得越快' } },
  { say: '题里也写着，前面陡，后面平。', do: { type: 'mark', target: 'real', snippet: '后面平', style: 'underline' } },
] })
const quiz = (lesson, [first, second]) => ({ lesson, questions: [
  { question: '一碗 90 ℃ 的面放在 20 ℃ 的房间里，什么时候凉得最快？', options: ['刚端出来时', '放了一半时间时', '快到室温时'], point: 1, answer: '刚端出来时', why: '这时候和房间差得最多。', like: first },
  { question: '一壶水从 80 ℃ 凉到 50 ℃ 用了 10 分钟，房间 20 ℃。再凉到 35 ℃，大约还要多久？', options: ['5 分钟', '10 分钟', '20 分钟'], point: 2, answer: '10 分钟', why: '温差每 10 分钟少一半：60、30、15。', like: second },
] })

/** 这一步该做什么；没带往年卷子就没有。`results`：这一轮工具都回了什么。 */
export function decideExam({ said, state, results, next, open, seq }) {
  if (!state.includes('Past exam papers the learner brought')) return undefined
  const files = [...new Set([...state.matchAll(/^- paper [a-z] .* of (b[0-9a-f]{10}),/gm)].map(([, id]) => id))]
  const piles = pilesIn(state)
  if (said.startsWith('我打断一下') || said.startsWith('我在白板上圈')) return results.some((text) => text.includes('"ok":true')) ? { kind: 'text', text: '好了，回到白板上看吧。' } : tool('whiteboard_teach', { ...answer(seq), lesson: open })
  if (next.includes('call course_topics once')) {
    const unread = files[results.filter((text) => text.includes('--- sheet')).length]
    if (unread) return tool('book_read', { book: unread, from: 1, to: 1 })
    const all = sortAll(state)
    const again = results.some((text) => text.includes('not sorted yet'))
    return tool('course_topics', { topics: again ? all : all.map((one, i) => (i === 0 ? { ...one, questions: one.questions.slice(0, -2) } : one)) })
  }
  if (next.includes('Call course_gauge now')) return tool('course_gauge', { blocks: piles.map(({ id, name }) => ({ topic: id, name, question: `卷子上考「${name}」的题，第一步做什么？`, options: ['先看差了多少度', '先套公式', '先画表格'], answer: '先看差了多少度', why: '题里给的都是温度，差得多少决定快慢。' })) })
  if (/course_plan now/.test(next)) {
    const own = piles.filter(({ out }) => !out)
    return tool('course_plan', plan(results.some((text) => /no lesson (?:covers|goes over)/.test(text)) ? own : own.slice(0, -1)))
  }
  const test = /call course_quiz now for lesson (l\d+)/.exec(next)?.[1]
  if (test) return tool('course_quiz', quiz(test, piles[0].ids))
  if (said.includes('再出一道') && !results.some((text) => text.includes('"ok":true'))) return tool('course_quiz', quiz(open, piles[0].ids))
  // 学习者还没打开的那一节，第一段也照样先读、先写好
  const early = results.some((text) => text.includes('"ok":true') && text.includes('"part"')) ? undefined : /prepare lesson (l\d+) before/.exec(next)?.[1]
  if (early || /Call whiteboard_teach (again )?now/.test(next)) return tool('whiteboard_teach', { ...part(curve(state), ['变凉的快慢', '在 20 ℃ 的房间里变凉'][results.length] ?? '的房间里变凉'), lesson: early ?? open })
  return undefined
}
