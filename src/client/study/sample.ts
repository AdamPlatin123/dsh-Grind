/**
 * 试听课：提前写好的一小节，不用模型、不建对话，点开就讲。
 * 用的是正式上课的同一块白板，所以顺便就教会了怎么举手、怎么答题。只存在内存里，关掉就没了。
 */
import type { Locale } from '../../model/schema.js'
import type { LectureView, Segment, Step } from '../../model/lecture/types.js'
import type { LectureApi, StateReply } from '../lecture/api.js'

export const SAMPLE_SESSION = 'sample'
/** 讲到这两步时，底栏上说到的那个按钮亮一下。一步只说一个，眼睛知道往哪看。 */
export const HINT_STEPS = { circle: `${SAMPLE_SESSION}-1:6`, hand: `${SAMPLE_SESSION}-1:7` }

interface Script {
  readonly topic: string
  readonly title: string
  readonly steps: readonly Step[]
  readonly closing: { readonly title: string; readonly steps: readonly Step[] }
  /** 对三个选项、自己写的回答、跳过，各自先接一句。 */
  readonly react: { readonly picked: readonly string[]; readonly own: string; readonly skipped: string }
  readonly answer: { readonly title: string; readonly steps: (circled: string | undefined) => Step[] }
}

const zh: Script = {
  topic: '学过的东西，怎么才记得住',
  title: '学过的东西，去哪了？',
  steps: [
    { say: '你好，我是你的导师。我一边讲，一边写在这块白板上。', do: { type: 'write', id: 'ask', text: '- 今天记住 **100 个**单词\n- 之后一次也不复习' } },
    { say: '刚学完那一阵忘得最快，后面就慢下来了。', do: { type: 'plot', id: 'memory', fn: '25 + 75 * e^(-0.9 * x)', xMin: 0, xMax: 6, label: '示意图', xLabel: '过了几天', yLabel: '还记得几个单词', guess: '往后六天，你觉得还能记得几个？先画画看。' } },
    { say: '看这里，不到一天，就忘掉了一大截。', do: { type: 'point', target: 'memory', x: 0.8, label: '掉得最快' } },
    { say: '要是隔几天就考自己一次，这条线会掉得慢很多。', do: { type: 'curve', target: 'memory', fn: '55 + 45 * e^(-0.5 * x)', label: '隔几天考自己一次' } },
    { say: '所以光听还不够，听完还得考一考。', do: { type: 'diagram', id: 'loop', nodes: [{ id: 'listen', label: '听讲', row: 0, col: 0 }, { id: 'quiz', label: '考一考', row: 0, col: 1 }, { id: 'fix', label: '补上', row: 0, col: 2 }], edges: [{ from: 'listen', to: 'quiz' }, { from: 'quiz', to: 'fix' }] } },
    { say: '考一考，才知道哪些是真会，哪些只是眼熟。不会的，再补上。', do: { type: 'send', target: 'loop', from: 'quiz', to: 'fix', label: '不会的' } },
    { say: '哪里不明白，就点下面的「圈一下」，把它圈出来，我就讲那里。', do: { type: 'write', id: 'how', text: '## 上课的时候\n- 没听懂：点**圈一下**，圈住哪里就问哪里' } },
    { say: '想打字问，就点「举手提问」，我会停下来回答你。', do: { type: 'write', id: 'hand', text: '- 想打字问：点**举手提问**\n- 想慢一点：点它右边的小按钮，选**一步一停**' } },
    { say: '轮到你了。想记得更久，听完一课以后，先做哪件事最管用？', do: { type: 'ask', question: '想记得更久，听完一课以后，先做哪件事最管用？', options: ['马上再听一遍', '合上书，考考自己', '接着学下一课'], answer: '合上书，考考自己' } },
  ],
  react: {
    picked: ['再听一遍会觉得更熟，可是眼熟不等于会。更管用的，是考考自己。', '对，就是考考自己。', '先别急着往下学。先考考自己，看看刚才的留下了多少。'],
    own: '收到。这节课是提前写好的，我没法细看你写的。正式上课时，导师会接着你的话往下讲。这一题，最管用的是考考自己。',
    skipped: '跳过也没关系。答案是，考考自己。',
  },
  closing: {
    title: '正式上课是这样走的',
    steps: [
      { say: '', do: { type: 'write', id: 'sum', style: 'key', text: '1. **开课前**：答几道选择题，导师照着给你排课\n2. **上课**：边画边讲，中间停下来问你\n3. **课后**：做几道小测，过几天再拿出来问你' } },
      { say: '自己想起来一遍，比再看一遍记得牢。', do: { type: 'mark', target: 'sum', snippet: '过几天再拿出来问你', style: 'highlight' } },
      { say: '好，试听就到这里。换你说一个想弄懂的东西吧。' },
    ],
  },
  answer: {
    title: '举手以后是这样的',
    steps: (circled) => [
      circled
        ? { say: '你圈的这一处，我看到了。正式上课时，导师会就着它讲给你听。', do: { type: 'write', id: 'q', text: `- 正式上课时，导师会就着${circled}这一处展开讲\n- 答完点下面的按钮，回到刚才停下的地方` } }
        : { say: '我停下来了。正式上课时，导师会照着你的问题，在白板上写给你看。', do: { type: 'write', id: 'q', text: '- 正式上课时，导师会照着你的问题现场写板书\n- 答完点下面的按钮，回到刚才停下的地方' } },
      { say: '这节试听课是提前写好的，所以这一题我先答不了。点下面的按钮，回到刚才讲到的地方。' },
    ],
  },
}

const en: Script = {
  topic: 'How to remember what you learn',
  title: 'Where does it all go?',
  steps: [
    { say: 'Hi, I am your tutor. I talk while I write on this board.', do: { type: 'write', id: 'ask', text: '- You learn **100 words** today\n- You never review them' } },
    { say: 'Most of the forgetting happens right after you learn. Then it slows down.', do: { type: 'plot', id: 'memory', fn: '25 + 75 * e^(-0.9 * x)', xMin: 0, xMax: 6, label: 'Sketch', xLabel: 'Days later', yLabel: 'Words you still know', guess: 'How many will you still know over the next six days? Try drawing it.' } },
    { say: 'Look here. Less than a day later, a good part is already gone.', do: { type: 'point', target: 'memory', x: 0.8, label: 'Fastest drop' } },
    { say: 'If you quiz yourself every few days, it drops much more slowly.', do: { type: 'curve', target: 'memory', fn: '55 + 45 * e^(-0.5 * x)', label: 'With a quiz every few days' } },
    { say: 'So listening is not enough. You also need a quick quiz.', do: { type: 'diagram', id: 'loop', nodes: [{ id: 'listen', label: 'Listen', row: 0, col: 0 }, { id: 'quiz', label: 'Quiz', row: 0, col: 1 }, { id: 'fix', label: 'Fix', row: 0, col: 2 }], edges: [{ from: 'listen', to: 'quiz' }, { from: 'quiz', to: 'fix' }] } },
    { say: 'A quiz separates what you know from what only looks familiar. Then you fix the gaps.', do: { type: 'send', target: 'loop', from: 'quiz', to: 'fix', label: 'gaps' } },
    { say: 'If something is unclear, press Circle it below and draw around it. I will explain that part.', do: { type: 'write', id: 'how', text: '## During a lesson\n- Lost? Press **Circle it** and circle the part you mean' } },
    { say: 'Rather type? Press Raise hand, and I will stop and answer.', do: { type: 'write', id: 'hand', text: '- Rather type? Press **Raise hand**\n- Too fast? Open the small button next to it and pick **Step by step**' } },
    { say: 'Your turn. To remember for longer, what helps most right after a lesson?', do: { type: 'ask', question: 'To remember for longer, what helps most right after a lesson?', options: ['Listen to it again', 'Close the book and quiz yourself', 'Move on to the next lesson'], answer: 'Close the book and quiz yourself' } },
  ],
  react: {
    picked: ['Listening again makes it feel familiar, but familiar is not the same as knowing. Quizzing yourself helps more.', 'Yes, quiz yourself.', 'Not so fast. Quiz yourself first and see what stayed.'],
    own: 'Got it. This lesson was written in advance, so I cannot read your answer closely. In a real lesson the tutor builds on what you say. Here, quizzing yourself helps most.',
    skipped: 'No problem. The answer is to quiz yourself.',
  },
  closing: {
    title: 'How a real lesson goes',
    steps: [
      { say: '', do: { type: 'write', id: 'sum', style: 'key', text: '1. **Before**: answer a few questions, and the tutor plans the course around them\n2. **In class**: the tutor draws, explains, and stops to ask you\n3. **After**: take a short quiz, then see it again days later' } },
      { say: 'Recalling it yourself sticks better than reading it again.', do: { type: 'mark', target: 'sum', snippet: 'see it again days later', style: 'highlight' } },
      { say: 'That is the end of the sample. Now name something you want to understand.' },
    ],
  },
  answer: {
    title: 'This is what happens when you raise your hand',
    steps: (circled) => [
      circled
        ? { say: 'I see what you circled. In a real lesson the tutor explains that very spot.', do: { type: 'write', id: 'q', text: `- In a real lesson, the tutor explains ${circled} right here\n- When done, press the button below to return to where you stopped` } }
        : { say: 'I stopped. In a real lesson the tutor writes an answer to your question on the board.', do: { type: 'write', id: 'q', text: '- In a real lesson, the tutor writes an explanation for your question here\n- When done, press the button below to return to where you stopped' } },
      { say: 'This sample was written in advance, so I cannot answer this one. Press the button below to go back to where we stopped.' },
    ],
  },
}
const scriptOf = (locale: Locale): Script => (locale === 'zh' ? zh : en)

const at = '2026-01-01T00:00:00.000Z'
const segment = (seq: number, kind: Segment['kind'], title: string, steps: readonly Step[], extra: Partial<Segment> = {}): Segment =>
  ({ v: 1, id: `${SAMPLE_SESSION}-${seq}`, sessionId: SAMPLE_SESSION, seq, kind, title, steps: [...steps], createdAt: at, ...extra })

/** 主页小窗里循环放的那几步：从那条线开始，不带提问。 */
export function samplePreview(locale: Locale): Segment[] {
  const { title, steps } = scriptOf(locale)
  return [segment(1, 'lesson', title, steps.slice(1, 6), { last: true })]
}

/** 学习者自己打的字要写上白板：去掉会被当成格式的记号，太长就截断。 */
const quoted = (text: string): string => {
  const plain = text.replace(/[*`$#\n]/g, ' ').replace(/\s+/g, ' ').trim()
  return plain.length > 60 ? `${plain.slice(0, 60)}…` : plain
}

export function sampleApi(locale: Locale, thinkMs = 700): LectureApi {
  const script = scriptOf(locale)
  let view: LectureView = { lecture: { v: 1, sessionId: SAMPLE_SESSION, topic: script.topic, locale, createdAt: at }, segments: [segment(1, 'lesson', script.title, script.steps)] }
  const now = (): StateReply => ({ view, tutorRunning: false })
  const think = (): Promise<void> => new Promise((resolve) => { setTimeout(resolve, thinkMs) })
  const change = (id: string, part: Partial<Segment>): void => { view = { ...view, segments: view.segments.map((s) => (s.id === id ? { ...s, ...part } : s)) } }
  const add = (next: Segment): void => { view = { ...view, segments: [...view.segments, next] } }
  const options = script.steps.flatMap(({ do: action }) => (action?.type === 'ask' ? (action.options ?? []) : []))
  return {
    state: async () => now(),
    start: async () => now(),
    more: async () => now(),
    guess: async (id, target, guess) => {
      const guesses = view.segments.find((s) => s.id === id)?.guesses ?? {}
      if (!(target in guesses)) change(id, { guesses: { ...guesses, [target]: guess && [...guess] } })
      return now()
    },
    cursor: async (cursor) => { view = { ...view, lecture: { ...view.lecture, cursor } }; return now() },
    anchor: async (id, anchor) => { change(id, { anchor }); return now() },
    question: async (text, circled) => {
      await think()
      const seq = view.segments.length + 1
      const steps = script.answer.steps(circled?.words).map((step) => (step.do?.type === 'write' ? { ...step, do: { ...step.do, id: `q${seq}` } } : step))
      add(segment(seq, 'answer', script.answer.title, steps, { question: quoted(text), ...(circled ? { circled } : {}) }))
      return now()
    },
    reply: async (id, text) => {
      await think()
      const picked = text === null ? -1 : options.indexOf(text)
      const [first, ...rest] = script.closing.steps
      const say = text === null ? script.react.skipped : (script.react.picked[picked] ?? script.react.own)
      change(id, { reply: text, repliedAfter: view.segments.length })
      add(segment(view.segments.length + 1, 'lesson', script.closing.title, [{ ...first, say }, ...rest], { last: true }))
      return now()
    },
  }
}
