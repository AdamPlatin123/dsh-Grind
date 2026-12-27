import type { Context } from '@deepseek-ai/cordis'
import type { Title } from '../../model/book/textbook.js'
import type { Course } from '../../model/course/types.js'
import { catalog, profile } from './catalog.js'
import { topics } from './topics.js'
import { candidate, verify } from './verify.js'
import { raceAbort } from './timeout.js'

type Result = { sources: { url: string }[] }
interface Web {
  searchReady?(provider?: string): Promise<boolean>
  search(request: { query: string; maxResults: number; llmProvider?: string }, signal: AbortSignal): Promise<Result>
}
export type Search = (sessionId: string, query: string, signal: AbortSignal) => Promise<Result | undefined>

/** 和当前导师同一预设、同一个搜索服务。不能在导师回合里搜，DSH 会把原问题放进 ori_question。 */
export function hostSearch(ctx: Context): Search {
  return async (id, query, signal) => {
    const agents = ctx.get('agents')
    const agent = agents?.get(id as never)
    const web = (ctx.get as (name: string) => unknown)('web') as Web | undefined
    if (!agents || !agent || !web?.search || !ctx.get('tools')?.get('web_search', agent) ||
        !agents.withoutInitiator || agents.currentInitiator()) return
    const session = agent.session as unknown as { requestContext?(): { provider?: string } | undefined }
    const provider = session.requestContext?.()?.provider
    return agents.withoutInitiator(async () => {
      if (web.searchReady && !await web.searchReady(provider)) return
      signal.throwIfAborted()
      if (agents.currentInitiator()) return
      return web.search({ query, maxResults: 6, ...(provider ? { llmProvider: provider } : {}) }, signal)
    })
  }
}

const fallback: Record<string, Title['subject']> = {
  topology: 'math', diffgeom: 'math', numberTheory: 'math', pde: 'math',
  fluids: 'physics', electronics: 'physics', materials: 'chem', engineering: 'physics',
  atmospheric: 'earth', soil: 'earth', gis: 'earth', botany: 'bio', zoology: 'bio', anatomy: 'bio', immunology: 'bio',
  compilers: 'cs', software: 'cs', graphics: 'cs',
}
const subjects = { math: 'Mathematics', physics: 'Physics', chem: 'Chemistry', bio: 'Biology', cs: 'Computer science', stats: 'Statistics', earth: 'Earth science' }
const levels = { middle: 'middle school', high: 'high school', college: 'undergraduate', advanced: 'advanced undergraduate', unspecified: '' }

/** 查询不拼接原话、文件名或任意模型输出。所有可发送的词都来自固定词表。 */
export function searchFor(course: Course) {
  const choice = course.textbooks
  const topic = choice?.topic
  if (!topic || !Object.hasOwn(topics, topic) || choice?.step !== 'find' || (choice.cards?.length ?? 0) >= 2) return
  const subject = catalog.find((book) => book.chapters[topic])?.subject ?? fallback[topic]
  if (!subject) return
  const { level, language } = profile(course)
  const query = [subjects[subject], topics[topic]![1], levels[level], language === 'zh' ? '中文 教材' : 'English textbook'].join(' ')
  return { topic, subject, query }
}

export type Outcome = { status: 'done' | 'unavailable' | 'empty' | 'failed'; books: Title[] }
export async function findOnline(course: Course, search: Search | undefined, signal: AbortSignal, check = verify): Promise<Outcome> {
  const request = searchFor(course)
  if (!request || !search) return { status: 'unavailable', books: [] }
  const { query, topic, subject } = request
  try {
    const result = await raceAbort(search(course.sessionId, query, signal), signal)
    if (!result) return { status: 'unavailable', books: [] }
    const found: Title[] = []
    const seen = new Set(course.textbooks?.cards?.map((book) => book.url))
    let attempts = 0
    let failed = false
    for (const source of result.sources.slice(0, 6)) {
      const url = candidate(source.url)
      if (!url || seen.has(url.href)) continue
      seen.add(url.href)
      if (++attempts > 3 || signal.aborted) break
      try {
        const book = await raceAbort(check(url, topic, subject, signal), signal)
        if (book && ![...found, ...course.textbooks?.cards ?? []].some((other) => other.url === book.url || other.title === book.title)) found.push(book)
      } catch { failed = true }
      if (found.length >= 2) break
    }
    return { status: found.length ? 'done' : failed ? 'failed' : 'empty', books: found }
  } catch { return { status: 'failed', books: [] } }
}
