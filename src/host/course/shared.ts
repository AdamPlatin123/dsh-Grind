/**
 * 把课存成文件发给别人，和放进别人发来的课（格式和核对在 `model/course/shared.ts`）。
 *
 * - 存文件不叫导师，不联网：把路线照抄一份给界面，由浏览器存下来。
 * - 放进来先是一张草稿，学习者点头才开始，也才叫导师。
 * - 缺的书由学习者放自己的那份：先在他放过的资料里找，再认他刚放的几份。不是同一本就不用，说清楚是哪一份。
 */
import { z } from 'zod'

import { packCourse, sheetsApart, shifted } from '../../model/course/shared.js'
import type { Lack, SharedCourse } from '../../model/course/shared.js'
import { SharedCourseSchema } from '../../model/course/schema.js'
import type { CourseView } from '../../model/course/types.js'
import { BOOK_ID, MAX_BOOKS, within } from '../../model/book/types.js'
import type { Book, CourseBook, Span } from '../../model/book/types.js'
import { SAFE_KEY } from '../../model/schema.js'
import { CourseError } from './store.js'
import type { CourseStore } from './store.js'
import { withLevel, withPlaced } from './received.js'
import type { Placed } from './received.js'

const Session = z.object({ sessionId: z.string().regex(SAFE_KEY) })
const Import = Session.extend({ file: SharedCourseSchema })
const Books = Session.extend({ ids: z.array(z.string().regex(BOOK_ID)).max(MAX_BOOKS).optional() })
const Level = Session.extend({ question: z.string().trim().min(1).max(200), answer: z.string().trim().min(1).max(300) })

/** 刚放的一份没用上：不是同一本；要讲的那几页还没认字；还在读。 */
export interface Unused { readonly name: string; readonly why: 'other' | 'unread' | 'reading' }

export interface SharedDeps {
  readonly store: CourseStore
  readonly reply: (sessionId: string, extra?: Record<string, unknown>) => Record<string, unknown>
  readonly name: (sessionId: string, topic: string) => void
  /** 学习者给这门课改的名字。 */
  readonly title?: ((sessionId: string) => string | undefined) | undefined
  readonly shelf?: (() => Promise<readonly Book[]>) | undefined
  readonly books?: ((wanted: readonly { readonly id: string; readonly picks: readonly Readonly<Span>[]; readonly article?: true | undefined }[]) => Promise<CourseBook[] | undefined>) | undefined
}

/** 要用的那几页有字可读。扫描的书没认过字，导师翻开也是空的。 */
const readable = ({ scan }: Book, picks: readonly Readonly<Span>[]): boolean => !scan?.todo.some((no) => within(picks, no, no))

export function sharedRoutes({ store, reply, name, title, shelf, books }: SharedDeps): Record<string, (body: unknown) => Promise<Record<string, unknown>>> {
  /** 缺的资料里，哪些在这台电脑上找得到。`ids` 是他刚放的那几份。 */
  const find = async (lacks: readonly Lack[], ids: readonly string[] = []): Promise<{ placed: Placed[]; unused: Unused[] }> => {
    const all = lacks.length > 0 ? await shelf?.() ?? [] : []
    const [placed, taken]: [Placed[], Set<string>] = [[], new Set()]
    const blind = new Set<string>()
    for (const lack of lacks) {
      // 同一个文件最可靠，再看他刚放的，最后才翻以前放过的
      const order = [...all].sort((a, b) => Number(b.id === lack.id) - Number(a.id === lack.id) || Number(ids.includes(b.id)) - Number(ids.includes(a.id)))
      for (const book of order) {
        const apart = taken.has(book.id) ? undefined : sheetsApart(lack, book, ids.includes(book.id))
        if (apart === undefined) continue
        const picks = shifted(lack.picks, apart)
        if (!readable(book, picks)) { blind.add(book.id); continue }
        const own = (await books?.([{ id: book.id, picks, ...(lack.article ? { article: true as const } : {}) }]))?.[0]
        if (!own) continue
        placed.push({ lack: lack.id, book: own, apart })
        taken.add(book.id)
        break
      }
    }
    const unused = all.flatMap(({ id, name: called, index }): Unused[] => (ids.includes(id) && !taken.has(id) ? [{ name: called, why: blind.has(id) ? 'unread' : index?.state === 'reading' ? 'reading' : 'other' }] : []))
    return { placed, unused }
  }
  const fill = async ({ course: { sessionId, fromOther } }: CourseView, ids?: readonly string[]): Promise<readonly Unused[]> => {
    const { placed, unused } = await find(fromOther?.lacks ?? [], ids)
    if (placed.length > 0) await store.change(sessionId, ({ course }) => withPlaced(course, placed))
    return unused
  }

  return {
    '/share': async (body) => {
      const { sessionId } = Session.parse(body)
      const { course } = store.need(sessionId)
      if (!course.plan) throw new CourseError('conflict', 'there is no route yet')
      const file: SharedCourse = packCourse(course, title?.(sessionId))
      return { ok: true, file }
    },
    '/import': async (body) => {
      const { sessionId, file } = Import.parse(body)
      const view = await store.receive(sessionId, file)
      name(sessionId, file.topic)
      await fill(view)
      return reply(sessionId)
    },
    '/import/books': async (body) => {
      const { sessionId, ids } = Books.parse(body)
      return reply(sessionId, { unused: await fill(store.need(sessionId), ids) })
    },
    /** 收到的课不走摸底，只问一句底子。点头之前能改。 */
    '/import/level': async (body) => {
      const { sessionId, question, answer } = Level.parse(body)
      await store.change(sessionId, (view) => withLevel(view, { question, answer }))
      return reply(sessionId)
    },
  }
}
