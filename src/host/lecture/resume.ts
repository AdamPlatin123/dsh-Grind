/** 只跟进本次课堂里被打断的请求。没有新请求的日常轮末、翻旧课或重新加载不会自行开课。 */
import { splitKey } from '../../model/course/types.js'
import { listenHint, prepAfter, progressOf, promised } from '../../model/lecture/guide.js'
import type { LectureView } from '../../model/lecture/types.js'
import type { HttpDeps } from './http.js'
import type { WakeResult } from './prompt.js'

interface Request {
  key: string
  from: number
  began: string
  ready: boolean
  after?: number | undefined
  skip?: string | undefined
  until: number
}

export function continueText(view: LectureView): string {
  const zh = view.lecture.locale === 'zh'
  if (view.lecture.raised || progressOf(view).owed) return zh ? '请先回答刚才没答完的问题。' : 'Please answer the outstanding question first.'
  if (promised(view)) return zh ? '请从刚才停下的地方接着说，把答应的下半段讲完。' : 'Please continue the explanation you promised, from where you left off.'
  return zh ? '请接着准备下一段。' : 'Please prepare the next part.'
}

export function followThrough({ store, wake, running, teaching, quizNext }: HttpDeps) {
  const waiting = new Map<string, Request>()
  function track({ lecture, segments }: LectureView, skip?: string): void {
    const key = lecture.sessionId
    const id = splitKey(key).sessionId
    const before = waiting.get(id)
    const same = before?.key === key && before.began === lecture.createdAt && before.from === (lecture.from ?? 1)
    waiting.set(id, {
      key, from: lecture.from ?? 1, began: lecture.createdAt, ready: false, until: segments.at(-1)?.seq ?? 0,
      skip: skip ?? (same ? before.skip : undefined),
      after: running(key) ? lecture.wokenAfter : same ? before.after : undefined,
    })
  }
  const forget = (id: string): void => { waiting.delete(id) }
  function check(id: string): WakeResult | undefined {
    const job = waiting.get(id)
    if (!job?.ready || running(job.key)) return
    const { key } = job
    const view = store.view(key)
    if (!view || (teaching && !teaching(key)) || view.lecture.createdAt !== job.began || (view.lecture.from ?? 1) !== job.from) {
      forget(id)
      return
    }
    const { lecture, segments } = view
    // 仍在等的这次可能在下一轮才开始，尤其是刚取消备课时。
    if (lecture.raised || progressOf(view).owed || listenHint(view)) { job.ready = false; return }
    const more = promised(view)
    if (more && more.seq > job.until) {
      job.until = more.seq
      job.ready = false
      return wake(key, continueText(view), { tool: 'whiteboard_teach', lesson: splitKey(key).lessonId, request: more.id })
    }
    forget(id)
    if (more) return
    if (job.skip && segments.some(s => s.id === job.skip && !s.dropped && s.reply === null && s.last)) {
      const quiz = quizNext?.(key)
      if (quiz) return wake(key, quiz)
    }
    if (job.after === undefined || job.after !== lecture.wokenAfter) return
    if (!segments.some(s => s.kind === 'answer' && !s.instant && !s.dropped && s.seq > job.until)) return
    // 同一段已叫过一次。只在答疑之后、条件没变且后文仍然缺少时补这一次。
    const need = prepAfter({ lecture: { ...lecture, wokenAfter: undefined }, segments })
    if (need === job.after) return wake(key, continueText(view))
  }
  function ended(id: string): void {
    const job = waiting.get(id)
    if (job) { job.ready = true; check(id) }
  }
  function poll(key: string): WakeResult | undefined {
    const id = splitKey(key).sessionId
    return waiting.get(id)?.key === key ? check(id) : undefined
  }
  return { track, poll, ended, forget }
}
