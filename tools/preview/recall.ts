/** 预览用的今日回顾和小抄。题目是编的，日子怎么排用真的规则。 */
import { notesMarkdown, notesOf } from '../../src/model/course/notes.js'
import { dayDate, localDay } from '../../src/model/course/types.js'
import type { CourseView } from '../../src/model/course/types.js'
import type { LectureView } from '../../src/model/lecture/types.js'
import type { RecallCard, RecallReply, RecallView } from '../../src/model/recall.js'
import { turnAfter } from '../../src/model/recall.js'

const today = localDay()
const QUESTIONS: readonly (Omit<RecallCard, 'id' | 'sessionId' | 'lessonId'> & { right: number; why: string })[] = [
  { topic: '高等数学：极限和导数', lesson: '割线和切线', question: '函数 $f(x) = x^2$ 从 $x = 1$ 到 $x = 3$ 的平均变化率是？', options: ['2', '4', '8', '$\\frac{9}{2}$'], right: 1, why: '$\\frac{9 - 1}{3 - 1} = 4$。只算 9 − 1 就停下，会得到 8。' },
  { topic: 'Python 列表', lesson: '两个名字，一个列表', question: '执行 `b = a` 之后改 `b[0]`，`a` 会变吗？', options: ['会变', '不会变', '会报错'], right: 0, why: '`b = a` 只是多了一个名字，指的还是同一个列表。' },
  { topic: '高等数学：极限和导数', lesson: '极限是什么', question: '把两个时间点越靠越近，割线会变成什么？', options: ['水平线', '还是割线，不会变', '那一点的切线', '曲线本身'], right: 2, why: '割线的斜率是平均速度，极限位置就是切线。' },
]
const answered = new Set<string>()
export function recall(kind: string): RecallView {
  const none = kind === 'empty' || kind === 'one'
  return {
    today,
    cards: none || kind === 'later' ? [] : QUESTIONS.map(({ right: _, why: __, ...card }, i) => ({ ...card, id: `q${i}`, sessionId: `s-${i}`, lessonId: 'l1' })).filter(({ id }) => !answered.has(id)),
    coming: none ? [] : [2, 3, 5, 8].map((day, i) => ({ sessionId: 's-0', date: dayDate(today, day), count: [3, 1, 6, 2][i]! })),
  }
}
export function recallAnswer(id: string, choice: number | null): RecallReply {
  answered.add(id)
  const { right, why } = QUESTIONS[Number(id.slice(1))]!
  return { right, why, correct: choice === right, due: turnAfter(1, choice === right, today).due }
}
export function notes(view: CourseView, lecture: LectureView): { notes: ReturnType<typeof notesOf>; markdown: string } {
  const list = notesOf(view, (id) => (view.lessons.find((lesson) => lesson.id === id)?.started ? lecture : undefined))
  return { notes: list, markdown: notesMarkdown(view.course.topic, list, 'zh', today) }
}
