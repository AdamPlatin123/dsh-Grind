// 学习者复习备考时，假导师怎么做：每一块出一道「第一步做什么」、照评估结果排课、带着过、说快点就收尾、点了「来一道」才出一题。
// 故意犯一个错，看插件退不退回：头一次排课漏了一块。题目写的是高数上，讲「导数」「极限」这类主题时也照用。
const tool = (name, args) => ({ kind: 'tool', name, args })
const block = (name, question, options, why, needs) => ({ name, question, options, answer: options[0], why, ...(needs ? { needs } : {}) })
const BLOCKS = [
  block('极限（Limit）', '求 $\\lim_{x\\to 0}\\frac{\\tan x-\\sin x}{x^3}$，第一步做什么？', ['提出 $\\tan x$，剩下的 $1-\\cos x$ 换成 $\\frac{x^2}{2}$', '把 $\\tan x$ 和 $\\sin x$ 都换成 $x$，相减', '分子分母同时除以 $x^3$'], '加减里的每一项不能单独换成等价的，先变成乘积才能换。'),
  block('隐函数求导（Implicit differentiation）', '$y$ 由 $e^y+xy=e$ 确定，求 $y\'(0)$，第一步做什么？', ['两边对 $x$ 求导，把 $y$ 看成 $x$ 的函数', '先把 $y$ 单独解出来，再求导', '两边对 $y$ 求导'], '$y$ 解不出来，所以带着它一起求导，$y$ 后面都要跟一个 $y\'$。'),
  block('不定积分（Indefinite integral）', '求 $\\int x e^{2x}\\,dx$，第一步做什么？', ['分部积分，把 $x$ 留下来求导', '令 $t=2x$，换元就能做完', '拆成 $x$ 的积分乘 $e^{2x}$ 的积分'], '一个多项式乘一个指数，多项式求导会变简单，所以用分部积分。'),
  block('定积分换元（Substitution）', '求 $\\int_0^4\\frac{dx}{1+\\sqrt x}$，第一步做什么？', ['令 $t=\\sqrt x$，上下限一起换成 0 和 2', '令 $t=\\sqrt x$，上下限还是 0 和 4', '把分母拆成 $1$ 和 $\\sqrt x$ 分开积'], '根号挡路就把它整个换掉；换了变量，上下限也要跟着换。', [3]),
  block('旋转体体积（Volume of revolution）', '$y=x$ 和 $y=x^2$ 围成的图形绕 $x$ 轴转一圈，求体积，第一步做什么？', ['求出交点，看清哪条在外面', '直接积 $\\pi(x-x^2)^2$', '先求图形的面积，再乘 $2\\pi$'], '体积是外圈减内圈，先要知道从哪到哪、谁在外面。', [4]),
  block('单调性和极值（Extrema）', '求 $f(x)=x^3-3x^2-9x+5$ 的极值，第一步做什么？', ['求导，找 $f\'(x)=0$ 的点', '令 $f(x)=0$，解出 $x$', '求二阶导，找它等于 0 的点'], '极值只可能出现在导数等于 0 或者导数不存在的地方。'),
  block('一阶线性微分方程（Linear equation）', '解 $y\'+\\frac{y}{x}=\\frac{\\sin x}{x}$，第一步做什么？', ['认出是一阶线性，乘上积分因子 $x$', '把 $x$ 和 $y$ 分到两边', '两边直接积分'], '$y\'$ 和 $y$ 都是一次，右边只有 $x$：乘上 $x$，左边正好是 $(xy)\'$。'),
]
/** 每一块大概占几分。 */
const MARKS = [15, 10, 15, 20, 15, 10, 15]
/** 状态里写着的评估结果：编号、名字、哪一堆。 */
const heapsIn = (state) => [...state.matchAll(/^- (b\d+) ("(?:[^"\\]|\\.)*")(?:, topic t\d+)?: (kept|rusty|lost)/gm)].map(([, id, name, heap]) => ({ id, name: JSON.parse(name), heap }))
const bare = (name) => name.replace(/（.*$/, '')
/** 还记得的并成一节，有点忘的两块一节，忘光了的一块一节。`short`：故意漏掉最后一块。 */
export const walksOf = (heaps, short = false) => {
  const own = short ? heaps.slice(0, -1) : heaps
  const cut = (list, by) => Array.from({ length: Math.ceil(list.length / by) }, (_, i) => list.slice(i * by, i * by + by))
  const of = (heap, by) => cut(own.filter((one) => one.heap === heap), by).map((blocks) => ({ depth: heap, blocks }))
  return [...of('lost', 1), ...of('rusty', 2), ...of('kept', 4)]
}
const plan = (state, short) => ({
  note: state.includes('Kind of review: sprint') ? '先过分多的几块。时间不够，剩下的先放下，考前那一页会写上它们的第一步。' : '忘光了的先从头讲，后面几块要靠它；还记得的放在最后，一起看一眼。',
  // 速通照给的先后，一块一节
  lessons: (state.includes('Kind of review: sprint') ? heapsIn(state).slice(0, short ? -1 : undefined).map((one) => ({ depth: one.heap, blocks: [one] })) : walksOf(heapsIn(state), short)).map(({ depth, blocks }, i, all) => ({
    kind: 'lesson', title: blocks.map(({ name }) => bare(name)).join('、').slice(0, 58), en: /（(.*)）/.exec(blocks[0].name)?.[1] ?? 'Review', day: 1, ...(all.length > 4 ? { unit: depth === 'kept' ? '看一眼（Quick look）' : '带着过（Walk through）' } : {}),
    goal: '看到这种题，知道第一步做什么', points: blocks.map(({ name }) => `${bare(name)}：怎么认出来、第一步做什么`), minutes: Math.max(5, blocks.length * { kept: 2, rusty: 6, lost: 12 }[depth]), depth, blocks: blocks.map(({ id }) => id),
  })),
})
const NOTES = { words: [{ word: '分部积分', en: 'integration by parts', def: '两个函数相乘的积分，把一个求导、一个积分。', tex: '\\int u\\,dv = uv-\\int v\\,du' }], learned: ['看到多项式乘指数，知道先用分部积分'], careful: ['换元换不掉前面的 $x$。'] }
/** 带着走一道 $\int x e^{2x}dx$，分两段。`n` 让编号不重。 */
const parts = (n) => [
  { kind: 'lesson', title: '看到什么，就想到分部积分', covers: [1], last: false,
    card: { want: '看到 $\\int xe^{2x}dx$，知道从哪下手', stuck: '想换元，可是换掉了 $2x$，前面的 $x$ 还在', because: '一个多项式乘一个指数，多项式求导会越来越简单', words: [], try: '把 $x$ 换成 $x^2$，还是同一个办法吗？' },
    wonder: ['为什么不能直接换元？', '哪个求导、哪个积分？'],
    steps: [
      { say: '先看这道题，考卷上很常见。', do: { type: 'write', id: `q${n}`, text: '## 求这个积分\n$$\\int x e^{2x}\\,dx$$' } },
      { say: '一个多项式，乘一个指数。看到这样两样东西乘在一起，就想到分部积分。', do: { type: 'mark', target: `q${n}`, snippet: '求这个积分', style: 'highlight' } },
      { say: '分部积分是这样一个公式。', do: { type: 'write', id: `f${n}`, style: 'key', text: '$$\\int u\\,dv = uv - \\int v\\,du$$' } },
      { say: '那你说，哪一个留下来求导？', do: { type: 'ask', question: '$\\int x e^{2x}dx$ 里，哪一个留下来求导？', options: ['$x$', '$e^{2x}$'], answer: '$x$', replies: ['对，$x$ 求导就变成 1，后面就简单了。', '$e^{2x}$ 求导还是它自己，越做越长。留 $x$，它求导变成 1。', '留 $x$，它求导变成 1，后面就简单了。'] } },
    ] },
  { kind: 'lesson', title: '走到底，再看错在哪', covers: [1], last: true, notes: NOTES,
    steps: [
      { say: '代进公式，一步一步写。', do: { type: 'write', id: `w${n}`, text: '1. $u=x$，$dv=e^{2x}dx$\n2. $du=dx$，$v=\\frac12 e^{2x}$\n3. 原式 $=\\frac12 xe^{2x}-\\frac12\\int e^{2x}dx$' } },
      { say: '最后剩下的这个积分，一步就出来。', do: { type: 'write', id: `e${n}`, style: 'key', text: '$$\\frac12 xe^{2x}-\\frac14 e^{2x}+C$$' } },
      { say: '丢分多半丢在这里：二分之一忘了写，或者忘了加 C。', do: { type: 'mark', target: `e${n}`, snippet: 'C', style: 'circle' } },
    ] },
]
/** 说了「快点」：剩下的并成一段。 */
const short = (n) => ({ ...parts(n)[1], title: '只留第一步和容易错的地方', steps: [{ say: '那就只说两样。第一步，把 x 留下来求导。', do: { type: 'write', id: `s${n}`, style: 'key', text: '第一步：$u=x$，$dv=e^{2x}dx$' } }, { say: '容易错的，是二分之一忘了写，还有忘了加 C。' }] })
const slower = (n) => ({ kind: 'answer', title: '拆小一点再走一遍', steps: [{ say: '好，慢一点。先只看 u 和 dv 各是谁。', do: { type: 'write', id: `sl${n}`, text: '$u$ 是要求导的那个：$x$\n\n$dv$ 是要积分的那个：$e^{2x}dx$' } }, { say: 'x 求导是 1，这就是为什么留它。', do: { type: 'write', id: `sm${n}`, text: '$du = 1\\cdot dx$' } }] })
const alone = (lesson) => ({ lesson, questions: [{ question: '$\\int x\\cos x\\,dx$ 等于哪个？', options: ['$x\\sin x+\\cos x+C$', '$x\\sin x-\\cos x+C$', '$\\frac{x^2}{2}\\sin x+C$'], point: 1, answer: '$x\\sin x+\\cos x+C$', why: '$x$ 求导，$\\cos x$ 积分成 $\\sin x$，剩下 $-\\int\\sin x\\,dx=\\cos x$。' }] })

/** 复习的课，这一步该做什么；不是复习就没有。带了往年卷子的，考点和讲法在 `exam-script.mjs`。 */
export function decideReview({ said, state, results, next, open, seq }) {
  if (next.includes('Call course_gauge now')) return tool('course_gauge', { blocks: next.includes('"marks"') ? BLOCKS.map((one, i) => ({ ...one, marks: MARKS[i] })) : BLOCKS })
  if (!/^- b\d+ .*: (?:kept|rusty|lost)/m.test(state) && !/; go over as (?:kept|rusty|lost)/.test(state)) return undefined
  const done = results.some((text) => text.includes('"ok":true'))
  if (/course_plan now/.test(next)) return tool('course_plan', plan(state, results.length === 0))
  if (said.startsWith('我打断一下') && !done) return tool('whiteboard_teach', { ...slower(seq), lesson: open })
  if (said.includes('再出一道') && !done) return tool('course_quiz', alone(open))
  const early = done ? undefined : /prepare lesson (l\d+) before/.exec(next)?.[1]
  if (early) return tool('whiteboard_teach', { ...parts(seq)[0], lesson: early })
  if (/Call whiteboard_teach (again )?now/.test(next)) {
    if (said.includes('讲快点') && !done) return tool('whiteboard_teach', { ...short(seq), lesson: open })
    const later = /- s\d+ \[lesson\]/.test(state) || results.some((text) => text.includes('"part"'))
    return tool('whiteboard_teach', { ...parts(seq)[later ? 1 : 0], lesson: open })
  }
  return undefined
}
