// 主题里写着「断开支路」的课给 `circuit-walk.mjs` 用：画一张电路图、断开开关、出两道带图的题和一道不用图的。
const tool = (name, args) => ({ kind: 'tool', name, args })
const write = (id, text) => ({ type: 'write', id, text })
const branch = (closed, find) => ({
  parts: [
    { id: 'E', kind: 'source', a: 'A1', b: 'A3', value: 6 }, { id: 'R1', kind: 'resistor', a: 'A1', b: 'B1', value: 2 }, { id: 'S', kind: 'switch', a: 'C1', b: 'C2', closed },
    { id: 'R2', kind: 'resistor', a: 'C2', b: 'C3', value: 3 }, { id: 'R3', kind: 'resistor', a: 'D1', b: 'D3', value: 6 },
  ],
  wires: ['B1-D1', 'A3-D3'], nodes: [{ at: 'C1', name: 'A' }, { at: 'C3', name: 'B' }], find: { id: find, quantity: 'current' },
})
const PLAN = { note: '先看一张图，再动开关。', lessons: [
  { kind: 'lesson', title: '并联支路断开以后', en: 'Opening a branch', ask: '拔掉一个灯，另一个会更亮吗？', goal: '能说出断开一条支路，另一条的电流怎么变', points: ['并联（parallel）：两头接在同一对点上', '支路电流（branch current）：分到这一条路上的电流'], minutes: 15, day: 1, unit: '直流电路（DC circuits）' },
] }
const LESSON = { kind: 'lesson', title: '断开一条支路', covers: [1, 2], last: true, wonder: ['总电流会变大吗？'],
  notes: { words: [{ word: '并联', en: 'parallel', def: '两头接在同一对点上的接法。' }], learned: ['断开一条支路，另一条的电流会变大'], careful: ['总电流变小，不等于每一条都变小。'] },
  steps: [
    { say: '电源 6 伏。开关合着，电流走到这里分成两路。', do: { type: 'schematic', id: 'net', circuit: branch(true, 'R3'), trace: 'nodes' } },
    { say: '先看 R3 这一路，它分到 0.5 安。', do: { type: 'rewire', target: 'net', trace: 'R3' } },
    { say: '现在断开开关，只剩 R1 和 R3 一条路。', do: { type: 'rewire', target: 'net', change: { id: 'S', closed: false }, trace: 'path' } },
    { say: '总电流变小了，R3 分到的却从 0.5 安变成 0.75 安。', do: write('up', 'R3 的电流：0.5 A → 0.75 A') },
  ] }
const ANSWER = { kind: 'answer', title: '照你改的这张图看', steps: [{ say: '我看到你改过的图了，就照它算。', do: write('yours', '照你改过的接线算') }] }
const QUIZ = { lesson: 'l1', questions: [
  { question: '如图，开关 S 合上时，流过 R3 的电流多大？', circuit: branch(true, 'R3'), options: ['0.5 A', '1.5 A', '0.75 A'], point: 1, answer: '0.5 A', why: 'R3 和 R2 两端的电压相同，都是 3 V。3 V 除以 6 Ω 是 0.5 A。' },
  { question: '如图，断开开关 S，流过 R3 的电流多大？', circuit: branch(false, 'R3'), options: ['0.5 A', '0.75 A', '1 A'], point: 2, answer: '0.75 A', why: '电流只经过 R1 和 R3，6 V 除以 8 Ω 是 0.75 A。' },
  { question: '并联的两条支路，哪个量一定相同？', options: ['两端的电压', '流过的电流'], point: 1, answer: '两端的电压', why: '两头接在同一对点上，电压就相同。' },
] }

export function decideCircuit({ said, state, results, next, open }) {
  if (!state.includes('断开支路')) return undefined
  const done = results.some((text) => text.includes('"ok":true'))
  if (said.startsWith('我打断一下') && !done) return tool('whiteboard_teach', { ...ANSWER, lesson: open })
  if (/course_plan now/.test(next)) return tool('course_plan', PLAN)
  const early = /prepare lesson (l\d+) before/.exec(next)?.[1]
  if (early && !done) return tool('whiteboard_teach', { ...LESSON, lesson: early })
  if (/Call whiteboard_teach (again )?now/.test(next)) return tool('whiteboard_teach', { ...LESSON, lesson: open })
  if (/call course_quiz now for lesson/.test(next)) return tool('course_quiz', QUIZ)
  return undefined
}
