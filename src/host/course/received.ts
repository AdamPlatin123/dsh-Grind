/** 别人发来的课落成一条课程记录；缺的资料找到了，把页码接回去。只算不存，由 `store.ts` 写。 */
import { unpackCourse } from '../../model/course/shared.js'
import type { SharedCourse } from '../../model/course/shared.js'
import type { Course } from '../../model/course/types.js'
import type { CourseBook } from '../../model/book/types.js'
import { ROUTE_RULES } from '../../model/rules.js'

import { CourseError } from './guards.js'

/** 缺的那份资料找到了：是学习者的哪一本，页数差几张。 */
export interface Placed { readonly lack: string; readonly book: CourseBook; readonly apart: number }

/** 路线那句话写给收到的人看，不带原来那位学习者的情况。 */
const NOTE = {
  zh: '这门课是别人排好发给你的，每一节都照原样。我会按你的底子来讲，哪里不合适可以改。',
  en: 'Someone else planned this course and sent it to you. Every lesson is as they made it. I will teach it to fit you, and you can change it.',
} as const

export function received(sessionId: string, file: SharedCourse): Course {
  const now = new Date().toISOString()
  const { lessons, ...rest } = unpackCourse(file, now)
  return { v: 1, sessionId, ...rest, createdAt: now, rounds: [], plan: { rev: 1, note: NOTE[file.locale], lessons, rules: ROUTE_RULES, by: 'learner' } }
}

export function withPlaced({ fromOther, books = [], plan }: Course, placed: readonly Placed[]): Partial<Course> {
  if (!fromOther || !plan) throw new CourseError('conflict', 'this course came with no material to place')
  const found = placed.flatMap(({ lack: id, book, apart }) => {
    const lack = fromOther.lacks.find((one) => one.id === id)
    return lack && !books.some((one) => one.id === book.id) ? [{ lack, book, apart }] : []
  })
  const pages = new Map(found.flatMap(({ lack, book, apart }) => lack.lessons.map(({ id, from, to }) => [id, { book: book.id, from: from + apart, to: to + apart }] as const)))
  return {
    books: [...books, ...found.map(({ book }) => book)],
    fromOther: { ...fromOther, lacks: fromOther.lacks.filter((one) => !found.some(({ lack }) => lack === one)) },
    plan: { ...plan, lessons: plan.lessons.map((lesson) => (!lesson.pages && pages.has(lesson.id) ? { ...lesson, pages: pages.get(lesson.id)! } : lesson)) },
  }
}
