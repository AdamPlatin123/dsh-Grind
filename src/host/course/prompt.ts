/** 只在有课程的会话里加课程协议、讲课协议和当前进度。两份协议一直都给，免得每换一步开头就变，前面的缓存全作废。 */
import type { SystemPrompt } from '@deepseek-ai/dsh-system-prompt'

import { courseHint, courseSummary } from '../../model/course/guide.js'
import { lessonKey, localDay } from '../../model/course/types.js'
import type { LectureView } from '../../model/lecture/types.js'
import { BOOK_PROTOCOL, EXAM_PROTOCOL } from '../book/protocol.js'
import { LECTURE_PROTOCOL } from '../lecture/protocol.js'
import type { LectureStore } from '../lecture/store.js'
import { COURSE_PROTOCOL } from './protocol.js'
import type { CourseStore } from './store.js'

/** 正开着的那一节在白板上的进度。 */
export function openLecture(store: CourseStore, lectures: LectureStore | undefined, sessionId: string): LectureView | undefined {
  const open = store.view(sessionId)?.course.open
  return open === undefined ? undefined : lectures?.view(lessonKey(sessionId, open))
}
export function hintOf(store: CourseStore, lectures: LectureStore | undefined, sessionId: string): string {
  return courseHint(store.need(sessionId), openLecture(store, lectures, sessionId))
}

export function registerCoursePrompt(
  systemPrompt: Pick<SystemPrompt, 'section' | 'context'>, store: CourseStore, lectures: LectureStore | undefined, isActive: (sessionId: string) => boolean,
): () => void {
  const idOf = (assembly: { agent?: { id?: unknown } | undefined }): string | undefined => {
    const id = String(assembly.agent?.id ?? '')
    return store.has(id) && isActive(id) ? id : undefined
  }
  const disposeSection = systemPrompt.section({
    name: 'learning-course:protocol', order: 655, interpolate: false,
    text: (assembly) => {
      const id = idOf(assembly)
      return id === undefined ? '' : [COURSE_PROTOCOL, ...(store.view(id)?.course.books ? [BOOK_PROTOCOL] : []), ...(store.view(id)?.course.exam ? [EXAM_PROTOCOL] : []), LECTURE_PROTOCOL].join('\n\n')
    },
  })
  const disposeContext = systemPrompt.context({
    name: 'learning-course:state', order: 255, interpolate: false,
    text: (assembly) => {
      const id = idOf(assembly)
      const view = id === undefined ? undefined : store.view(id)
      return id !== undefined && view ? courseSummary(view, openLecture(store, lectures, id), localDay()) : ''
    },
  })
  return () => { disposeContext(); disposeSection() }
}
