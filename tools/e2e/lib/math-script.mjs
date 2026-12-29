// 主题里写着「公式怎么显示」的课给 `math-walk.mjs` 用：导师故意不写 $，每种卡片都放上式子。
const tool = (name, args) => ({ kind: 'tool', name, args })
const PLAN = { note: '每种卡片都放上公式。', lessons: [
  { kind: 'lesson', title: '导数 nx^(n−1) 和极限', en: 'Derivatives', ask: '(1+1/x)^x 会不会一直变大？', goal: '能用 x_{k+1}=Ax_k 往后推', points: ['重要极限（second important limit）：(1+1/x)^x 在 x 趋近无穷大时极限为 e', '通解公式（solution formula）：y=e^(−∫P dx)(∫Q e^(∫P dx) dx+C)'], minutes: 15, day: 1, unit: '微积分（calculus）' },
] }
const LESSON = { kind: 'lesson', title: '式子 x^(n−1) 怎么写', covers: [1, 2], last: true, wonder: ['e^(−x) 会变成 0 吗？'],
  notes: { words: [{ word: '导数', en: 'derivative', def: '变化的快慢，(x^n)′ = nx^(n−1)。' }], learned: ['会写 a_1x_1+a_2x_2=b'], careful: ['(a+b)^2 不等于 a^2+b^2。'] },
  steps: [
    { say: '先看几条式子，极限 (1+1/x)^x 等于 e，样本均值写成 x̄。', do: { type: 'write', id: 'raw', text: '极限：(1+1/x)^x → e\n导数：nx^(n−1)\n通解：y=e^(−∫P dx)(∫Q e^(∫P dx) dx+C)\n差模输入：v_id/2，R_tail 不变\n水是 H_2O，硫酸根是 SO_4^2-\n加速度 9.8 m/s^2' } },
    { say: '表里也有。', do: { type: 'table', id: 'tab', rows: [['量', '写法'], ['方差', 'σ^2=E[(X−μ)^2]'], ['迭代', 'x_{k+1}=Ax_k'], ['分段', '\\begin{cases}1 & x>0\\\\0 & x\\le 0\\end{cases}']], label: '第 k 步用 x_k 和 λ_k^(i)' } },
    { say: '画成图，纵轴是输出电压。', do: { type: 'plot', id: 'fig', fn: 'exp(-x)', xMin: 0, xMax: 4, label: 'v_out=V_CC e^(−t/RC)', xLabel: 't/τ_{RC}', yLabel: '$V_{\\text{out}}$' } },
    { say: '这一点上，电压降到三分之一左右。', do: { type: 'point', target: 'fig', x: 1, label: '$t_{\\mathrm{half}}$' } },
    { say: '电路里每一块的名字也带下标。', do: { type: 'diagram', id: 'net', nodes: [{ id: 'vcc', label: '电源 $V_{CC}$', row: 0, col: 0, value: '12 V' }, { id: 'rc', label: 'R_C', row: 0, col: 1, value: '$I_{C}R_{C}$' }, { id: 'out', label: 'V_out', row: 0, col: 2 }], edges: [{ from: 'vcc', to: 'rc', label: '$I_{CQ}$' }, { from: 'rc', to: 'out', label: 'v_id' }] } },
    { say: '再比一比大小。', do: { type: 'bars', id: 'bar', items: [{ label: '$\\sigma_{\\text{x}}^2$', value: 4 }, { label: 'V_GS', value: 2 }], label: '方差 σ_x^2 和 V_GS' } },
    { say: '这个词记一下。', do: { type: 'term', id: 'word', word: '梯度下降', en: 'gradient descent', def: '每一步都更新：w ← w − η·(1/N)∑∇L_i(w)。', tex: 'w_{t+1}=w_t-\\eta\\nabla L(w_t)' } },
    { say: '图上写力的名字。', do: { type: 'scene', id: 'pic', parts: [{ id: 'a', is: 'box', x: 30, y: 30, text: '$F_{\\text{net}}$=ma', note: 'a_max 时最大' }, { id: 'b', is: 'box', x: 70, y: 30, text: 'E=mc^2' }] } },
  ] }
const QUIZ = { lesson: 'l1', questions: [
  { question: 'x^n 的导数是哪一个？', options: ['nx^(n−1)', '(n−1)x^n', '$\\frac{x^{n+1}}{n+1}$'], point: 1, answer: 'nx^(n−1)', why: '指数 n 拿到前面，次数减一，所以是 nx^(n−1)。' },
  { question: '(1+1/x)^x 在 x 趋近无穷大时趋近什么？', options: ['1', 'e', '∞'], point: 1, answer: 'e', why: '这就是重要极限，lim_(x→∞)(1+1/x)^x=e。' },
  { question: 'y′+Py=Q 的通解里，积分因子是哪一个？', options: ['e^(∫P dx)', 'e^(−∫Q dx)'], point: 2, answer: 'e^(∫P dx)', why: '两边同乘 e^(∫P dx)，左边就是 (y·e^(∫P dx))′。' },
] }

export function decideMath({ state, results, next, open }) {
  if (!state.includes('公式怎么显示')) return undefined
  const done = results.some((text) => text.includes('"ok":true'))
  if (/course_plan now/.test(next)) return tool('course_plan', PLAN)
  const early = /prepare lesson (l\d+) before/.exec(next)?.[1]
  if (early && !done) return tool('whiteboard_teach', { ...LESSON, lesson: early })
  if (/Call whiteboard_teach (again )?now/.test(next)) return tool('whiteboard_teach', { ...LESSON, lesson: open })
  if (/call course_quiz now for (this )?lesson/i.test(next)) return tool('course_quiz', QUIZ)
  return undefined
}
