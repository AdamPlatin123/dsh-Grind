/** 把资料接到课程和白板上：哪门课带着哪几份、要用的页先读到手边、上板的书页写明是哪本书第几页。 */
import type { Context } from '@deepseek-ai/cordis'

import type { CheckInput } from '../../model/lecture/check.js'
import type { Element } from '../../model/lecture/check.js'
import type { Step } from '../../model/lecture/types.js'
import { mergeSpans, pageName, shortName, within } from '../../model/book/types.js'
import type { BookPage, CourseBook, Span } from '../../model/book/types.js'
import type { CourseStore } from '../course/store.js'
import { hostOffice } from './office.js'
import { Books } from './shelf.js'

export interface BookSide {
  readonly books: Books
  readonly onTable: (sessionId: string) => readonly CourseBook[]
  /** 有没有哪门课还带着这一份。 */
  readonly used: (id: string) => boolean
}
export const bookSide = (ctx: Context, courses: CourseStore, books = new Books(hostOffice(ctx))): BookSide => ({
  books,
  onTable: (sessionId) => courses.view(sessionId)?.course.books ?? [],
  used: (id) => courses.sessionIds().some((sessionId) => courses.view(sessionId)?.course.books?.some((book) => book.id === id)),
})

/** 开课时照编号把书找出来，记下名字、目录和勾好的范围。有一本找不到就是 undefined。 */
export async function broughtBooks({ books }: BookSide, wanted: readonly { readonly id: string; readonly picks: readonly Readonly<Span>[] }[]): Promise<CourseBook[] | undefined> {
  const out: CourseBook[] = []
  for (const { id, picks } of wanted) {
    const book = await books.get(id)
    const own = book && mergeSpans(picks).filter(([from]) => from <= book.pages).map(([from, to]): Span => [from, Math.min(to, book.pages)])
    if (!book || !own || own.length === 0) return undefined
    const { name, kind, pages, shift, chapters } = book
    out.push({ id, name, kind, pages, ...(shift === undefined ? {} : { shift }), chapters, picks: own })
  }
  return out
}

type PageOf = NonNullable<CheckInput['pageOf']>
/** 这几步要用到的书页，一次读到手边，好查「要圈的字书上有没有」。 */
export async function pagesFor({ books, onTable }: BookSide, sessionId: string, steps: readonly Step[], onBoard: ReadonlyMap<string, Element>): Promise<PageOf | undefined> {
  const own = onTable(sessionId)
  if (own.length === 0) return undefined
  const shown = steps.flatMap(({ do: action }) => {
    const sheet = action?.type === 'page' ? action : action?.type === 'mark' ? onBoard.get(action.target) : undefined
    return sheet?.type === 'page' ? [sheet] : []
  })
  const ready = new Map<string, BookPage | undefined>()
  await Promise.all(shown.map(async ({ book, page }) => { ready.set(`${book}:${page}`, await books.page(book, page)) }))
  return (id, no) => {
    const book = own.find((one) => one.id === id)
    if (!book) return `no material "${id}"; available: ${own.map((one) => one.id).join(', ')}`
    if (!within(book.picks, no)) return `sheet ${no} of "${id}" is not among the pages the learner chose`
    return ready.get(`${id}:${no}`) ?? `sheet ${no} of "${id}" cannot be opened any more; draw instead`
  }
}
/** 书页上写明是哪本书、印的第几页，顺手把图先画好。 */
export function nameSheets({ books, onTable }: BookSide, sessionId: string, steps: readonly Step[], locale: 'zh' | 'en'): Step[] {
  const own = onTable(sessionId)
  return steps.map((step) => {
    const book = step.do?.type === 'page' ? own.find(({ id }) => id === (step.do as { book: string }).book) : undefined
    if (step.do?.type !== 'page' || !book) return step
    void books.draw(book.id, [step.do.page])
    const name = shortName(book.name)
    return { ...step, do: { ...step.do, label: `${locale === 'zh' ? `《${name}》` : `${name}, `}${pageName(book, step.do.page, undefined, locale)}` } }
  })
}
