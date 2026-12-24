/** 预览用的一门课：假的接口照着真规则记账，点下去会真的往前走。`kind` 是从哪一步开始看。 */
import { courseView } from '../../src/model/course/guide.js'
import { lessonKey, localDay } from '../../src/model/course/types.js'
import type { Course, CourseKind, CourseView, PlanLesson, Quiz } from '../../src/model/course/types.js'
import type { LectureView } from '../../src/model/lecture/types.js'

const now = new Date().toISOString()
const at = (days: number): string => localDay(new Date(Date.now() + days * 86_400_000))
const lesson = (id: string, title: string, goal: string, points: string[], day: number, minutes = 20, kind: PlanLesson['kind'] = 'lesson'): PlanLesson => ({ id, kind, title, goal, points, day, minutes })
const LESSONS = [
  lesson('l1', '先看看哪里会丢分', '知道自己最该补哪几块', ['极限', '求导', '应用题各两三道'], 1, 15, 'test'),
  lesson('l2', '极限到底在问什么', '能说清楚「无限接近」是什么意思，会判断左右极限', ['左极限和右极限', '无穷小比大小', '什么时候不存在'], 1, 25),
  lesson('l3', '平均速度', '能用两点算出平均变化率，知道它在图上是哪条线', ['割线', '时间间隔越来越小', '和瞬时速度的差别'], 1, 20),
  lesson('l4', '求导的几条规则', '看到常见函数能直接写出导数', ['乘法法则', '链式法则', '最容易漏的那一步'], 2, 30),
  lesson('l5', '用导数找最大最小值', '能把应用题写成函数再求最值', ['列式子', '找驻点', '检查端点'], 2, 30),
  lesson('l6', '模拟考', '按真题的样子走一遍', ['全部内容'], 3, 40, 'test'),
]
const quiz = (lessonId: string, no: number, answers: (number | null)[]): Quiz => ({
  v: 1, sessionId: 's-now', lessonId, no, createdAt: now, answers,
  questions: [
    { question: '一辆车 2 小时走了 100 公里，中间堵了半小时。它的平均速度是多少？', options: ['50 公里/小时', '40 公里/小时', '说不出来，因为中间停过', '66 公里/小时'], right: 0, why: '平均速度只看总路程和总时间，中间停没停都算在里面。常见的错是把堵车的半小时扣掉。' },
    { question: '函数 $f(x) = x^2$ 从 $x = 1$ 到 $x = 3$ 的平均变化率是？', options: ['2', '4', '8', '$\\frac{9}{2}$'], right: 1, why: '$\\frac{9 - 1}{3 - 1} = 4$。只算 9 − 1 就停下，会得到 8。' },
    { question: '把两个时间点越靠越近，割线会变成什么？', options: ['水平线', '还是割线，不会变', '那一点的切线', '曲线本身'], right: 2, why: '割线的斜率是平均速度，极限位置就是切线，斜率是瞬时速度。' },
    { question: '下面哪种情况里，平均速度等于每一刻的速度？', options: ['一直加速', '匀速', '先快后慢', '来回跑一圈'], right: 1, why: '匀速时每一刻都一样快，平均下来还是它。' },
  ],
})

export function fakeCourse(kind: string, sessionId: string, topic: string, board: LectureView): { view: () => CourseView; call: (path: string, body: Record<string, unknown>) => void } {
  const from = ['basics', 'asked', 'planning', 'draft', 'route', 'lesson', 'quiz', 'marked', 'result', 'done'].indexOf(kind)
  const way: CourseKind = 'review'
  let course: Course = { v: 1, sessionId, kind: way, topic, locale: 'zh', createdAt: now, rounds: [], lastLesson: 6 }
  const asked = { id: 'r-1', askedAt: now, questions: [
    { question: '下面哪一步你能自己做完？', options: ['算 lim(x→2) (x² − 4)/(x − 2)', '求 f(x) = 3x² 的导数', '写出 y = x³ 在 x = 1 处的切线', '都还不行'], multi: true },
    { question: '卷子上最怕哪种题？', options: ['求极限的计算题', '用定义证明', '应用题', '画图和看图'] },
  ] }
  if (from >= 1) course = { ...course, basics: [{ question: '什么时候考？', answer: '明天' }, { question: '现在是什么感觉？', answer: '听过课，但一做题就错' }, { question: '想考到什么程度？', answer: '稳稳八十分' }], rounds: [asked] }
  if (from >= 2) course = { ...course, rounds: [{ ...asked, answers: ['求 f(x) = 3x² 的导数', '应用题'], answeredAt: now }] }
  if (from >= 3) course = { ...course, plan: { rev: 1, note: '你说应用题最怕，所以把找最大最小值放在第二天，先补极限和平均速度这两块地基。', by: 'tutor', lessons: LESSONS } }
  if (from >= 4) course = { ...course, confirmedAt: now, startOn: at(0), open: from === 9 ? 'l6' : 'l3' }
  let quizzes: Quiz[] = from >= 4 ? [quiz('l1', 1, [0, 2, 2, null]), quiz('l2', 1, [0, 1, 2, 1])] : []
  const taught = new Set(from === 9 ? ['l2', 'l3', 'l4', 'l5'] : from >= 6 ? ['l2', 'l3'] : from >= 4 ? ['l2'] : [])
  const started = new Set([...taught, ...(from >= 5 ? ['l3'] : [])])
  if (kind === 'quiz') quizzes.push(quiz('l3', 1, []))
  if (kind === 'marked') quizzes.push(quiz('l3', 1, [0]))
  if (kind === 'result') quizzes.push(quiz('l3', 1, [0, 2, 2, null]))
  if (from === 9) quizzes = ['l1', 'l2', 'l3', 'l4', 'l5', 'l6'].map((id) => quiz(id, 1, [0, 1, 2, id === 'l1' ? null : 1]))
  const lectureOf = (id: string): LectureView | undefined => started.has(id)
    ? { ...board, lecture: { ...board.lecture, sessionId: lessonKey(sessionId, id), topic: LESSONS.find((one) => one.id === id)!.title, ...(taught.has(id) ? { finishedAt: now } : {}) } } : undefined
  const change = (next: Partial<Course>): void => { course = { ...course, ...next } }
  return {
    view: () => courseView({ course, quizzes, lectureOf }),
    call: (path, body) => {
      if (path === '/basics') change({ basics: body.answers as Course['basics'] & {}, rounds: [asked] })
      if (path === '/answers') { change({ rounds: [{ ...asked, answers: body.answers as (string | null)[], answeredAt: now }] }); setTimeout(() => change({ plan: { rev: 1, note: '先补地基，再练应用题。', by: 'tutor', lessons: LESSONS } }), 4000) }
      if (path === '/plan/edit') change({ plan: { ...course.plan!, rev: course.plan!.rev + 1, by: 'learner', lessons: (body.lessons as (PlanLesson & { id?: string })[]).map((one, i) => ({ ...one, id: one.id ?? `l${20 + i}` })) } })
      if (path === '/plan/confirm') change({ confirmedAt: now, startOn: at(0) })
      if (path === '/lesson') { change({ open: body.lessonId as string }); started.add(body.lessonId as string) }
      if (path === '/quiz' || (path === '/lesson' && LESSONS.find(({ id }) => id === body.lessonId)?.kind === 'test')) {
        const no = Math.max(0, ...quizzes.filter((one) => one.lessonId === body.lessonId).map((one) => one.no))
        if (path === '/quiz' || no === 0) setTimeout(() => quizzes.push(quiz(body.lessonId as string, no + 1, [])), 3000)
      }
      if (path === '/quiz/answer') quizzes = quizzes.map((one) => (one.lessonId === body.lessonId && one.no === body.no ? { ...one, answers: [...one.answers, body.choice as number | null] } : one))
    },
  }
}
