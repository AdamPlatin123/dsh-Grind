/** 没有导师在的白板：听到哪、答了什么都只在这一页里，关掉就没了。存成文件的课，和以前讲过的那一遍，都用它。 */
import { instantAnswer } from '../../model/lecture/instant.js'
import type { LectureView } from '../../model/lecture/types.js'
import { request } from '../request.js'
import type { LectureApi, StateReply } from './api.js'
import { jotsOf } from './jot/load.js'

export function localApi(load: () => LectureView | Promise<LectureView>): LectureApi {
  let view: LectureView | undefined
  let loading: Promise<LectureView> | undefined
  // 只在第一次读课时等。拿到最新的课就改完再交出去，免得进度和作答各改一份旧的。
  const access = async (change?: (current: LectureView) => LectureView): Promise<StateReply> => {
    if (!view) {
      const pending = (loading ??= Promise.resolve().then(load))
      try {
        const initial = await pending
        view ??= initial
      } finally { if (loading === pending) loading = undefined }
    }
    if (change) view = change(view)
    return { view, tutorRunning: false }
  }
  const now = () => access()
  return {
    state: now, start: now, more: now, anchor: now, question: now, guess: now,
    cursor: (cursor) => access((was) => ({ ...was, lecture: { ...was.lecture, cursor } })),
    reply: (id, text) => access((was) => {
      const asked = was.segments.find((segment) => segment.id === id)
      const seq = Math.max(...was.segments.map((segment) => segment.seq)) + 1
      const said = asked && asked.reply === undefined ? instantAnswer(asked, text, seq, was.lecture.locale) : undefined
      return { ...was, segments: [...was.segments.map((segment) => (segment.id === id ? { ...segment, reply: text, repliedAfter: was.segments.length } : segment)), ...(said ? [{ ...said, id: `said-${seq}` }] : [])] }
    }),
  }
}

/** 重讲以前的第几遍，只能回看。 */
export const pastApi = (key: string, no: number): LectureApi => ({ jots: { load: () => jotsOf(key) }, ...localApi(async () => {
  const { view } = await request<StateReply>(`/state?sessionId=${encodeURIComponent(key)}&telling=${no}`, undefined, 'lecture')
  if (!view) throw new Error('no such telling')
  // 那一遍可能没讲完就重讲了：讲到最后一段就算到头，不会停在那儿等下一段
  const end = view.segments.findLast(({ kind, dropped }) => kind === 'lesson' && !dropped)
  return { ...view, segments: view.segments.map((segment) => (segment === end ? { ...segment, last: true } : segment)) }
}) })
