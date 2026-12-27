/** 开课时选教材的几个接口：记下选到一半的、联网搜一次、定下来用哪本。 */
import { z } from 'zod'

import { DraftBooks } from '../../model/book/textbook.js'
import type { CourseBook, Span } from '../../model/book/types.js'
import type { CourseView } from '../../model/course/types.js'
import { SAFE_KEY } from '../../model/schema.js'
import { PicksSchema } from '../../model/course/schema.js'
import { findOnline, searchFor } from '../textbooks/search.js'
import type { Search } from '../textbooks/search.js'
import { topics } from '../textbooks/topics.js'
import { CourseError } from './store.js'
import type { CourseStore } from './store.js'

const Session = z.object({ sessionId: z.string().regex(SAFE_KEY) })
const Draft = Session.extend({ draft: DraftBooks })
const Choose = Session.extend({ topic: z.string().max(60).optional(), choice: z.enum(['own', 'find', 'skip', 'use', 'revise']), books: PicksSchema.optional() })
/** 搜一次最多等这么久。 */
const PATIENCE = 22_000

export interface TextbookDeps {
  readonly store: CourseStore
  readonly search: Search | undefined
  readonly running: (sessionId: string) => boolean
  readonly books: ((wanted: readonly { readonly id: string; readonly picks: readonly Readonly<Span>[]; readonly article?: true | undefined }[]) => Promise<CourseBook[] | undefined>) | undefined
  readonly reply: (sessionId: string) => Record<string, unknown>
  /** 选好了，或者说不用书，接着往下走。`own`：带了书的。 */
  readonly chosen: (view: CourseView, own: boolean) => Record<string, unknown>
}

export function textbookRoutes({ store, search, running, books, reply, chosen }: TextbookDeps) {
  const jobs = new Map<string, AbortController>()
  return {
    /** 选书那一屏还要的几样：能搜什么、主题认不出来时让他自己挑、是不是正在搜。 */
    offer(view: CourseView | undefined): { query?: string | undefined; choices?: (string | undefined)[][] | undefined; searching: boolean } {
      if (!view) return { searching: false }
      const { sessionId, textbooks, locale } = view.course
      const choosing = view.phase === 'textbooks' && textbooks?.step === 'find'
      return {
        query: choosing ? searchFor(view.course)?.query : undefined,
        choices: choosing && !textbooks?.topic ? Object.entries(topics).map(([key, terms]) => [key, terms[locale === 'zh' ? 0 : 1]]) : undefined,
        searching: jobs.has(sessionId),
      }
    },
    routes: {
      '/textbooks/draft': async (body: unknown) => {
        const { sessionId, draft } = Draft.parse(body)
        await store.saveDraft(sessionId, draft)
        return { ok: true }
      },
      '/textbooks/search': async (body: unknown) => {
        const { sessionId } = Session.parse(body)
        const { course } = await store.searchBooks(sessionId)
        const controller = new AbortController()
        jobs.set(sessionId, controller)
        const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(PATIENCE)])
        void findOnline(course, search, signal).then((result) => store.searchBooks(sessionId, result))
          .catch(() => undefined).finally(() => jobs.delete(sessionId))
        return reply(sessionId)
      },
      '/textbooks': async (body: unknown) => {
        const { sessionId, choice, books: wanted, topic } = Choose.parse(body)
        if (choice === 'revise' && running(sessionId)) throw new CourseError('conflict', 'the tutor is still reading')
        if (choice === 'use' && (!wanted || wanted.some(({ article }) => article) || new Set(wanted.map(({ id }) => id)).size !== wanted.length)) throw new CourseError('invalid-input', 'choose a textbook and its chapters')
        const own = choice === 'use' && wanted ? await books?.(wanted) : undefined
        if (choice === 'use' && !own) throw new CourseError('not-found', 'a material is no longer on this computer')
        const view = await store.chooseBooks(sessionId, choice, own, topic)
        if (choice === 'use' || choice === 'skip') jobs.get(sessionId)?.abort()
        return chosen(view, own !== undefined)
      },
    },
  }
}
