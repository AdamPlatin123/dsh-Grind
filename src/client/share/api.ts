/** 一堂存下来的课，当成一块只读的白板。进度和回答只在这一页里，关掉就没了。 */
import { instantAnswer } from '../../model/lecture/instant.js'
import type { LectureView, Segment, SharedLesson } from '../../model/lecture/types.js'
import type { LectureApi, StateReply } from '../lecture/api.js'

export function sharedApi({ topic, locale, parts }: SharedLesson): LectureApi {
  const at = '1970-01-01T00:00:00.000Z'
  let view: LectureView = {
    lecture: { v: 1, sessionId: 'shared', topic, locale, createdAt: at },
    // 存的时候课可能还没讲完，到最后一段就算到头，不会停在那儿等下一段
    segments: [
      ...parts.map(({ title, steps, sheet }, i): Segment => ({ ...(sheet ? { sheet } : {}), v: 1, id: `shared-${i + 1}`, sessionId: 'shared', seq: i + 1, kind: 'lesson', title, steps, createdAt: at, ...(i === parts.length - 1 ? { last: true } : {}) })),
      // 更正插在它更正的那一步后面，讲到那里就接着讲
      ...parts.flatMap(({ fixes = [] }, i) => fixes.map(({ step, ...fix }, n): Segment => ({ v: 1, id: `fix-${i + 1}-${n + 1}`, sessionId: 'shared', seq: parts.length + 1 + i * 100 + n, kind: 'answer', correction: true, anchor: `shared-${i + 1}:${step}`, createdAt: at, ...fix }))),
    ],
  }
  const now = async (): Promise<StateReply> => ({ view, tutorRunning: false })
  return {
    state: now, start: now, more: now, anchor: now, question: now, guess: now,
    cursor: async (cursor) => { view = { ...view, lecture: { ...view.lecture, cursor } }; return now() },
    reply: async (id, text) => {
      const asked = view.segments.find((segment) => segment.id === id)
      const seq = Math.max(...view.segments.map((segment) => segment.seq)) + 1
      const said = asked && asked.reply === undefined ? instantAnswer(asked, text, seq, locale) : undefined
      view = { ...view, segments: [...view.segments.map((segment) => (segment.id === id ? { ...segment, reply: text, repliedAfter: view.segments.length } : segment)), ...(said ? [{ ...said, id: `said-${seq}` }] : [])] }
      return now()
    },
  }
}
