/**
 * 「存下我的笔记」：整块讲完的白板，连同学习者自己写的画的，存成一个网页给自己看。
 *
 * 和发给别人的那种（`share.ts`）不一样：自己的回答、举手问的、圈过的都在，用到的书页也带上，因为是自己的书。
 * 对话编号、学习者开课时写的情况、听课记录还是不带，看笔记用不着。
 */
import type { Jot } from '../../model/lecture/jots.js'
import type { BookPage } from '../../model/book/types.js'
import type { BoardLook, LectureView, Picture, SavedNotes, Segment } from '../../model/lecture/types.js'
import { illustrations } from './art.js'
import type { Pictures } from './pictures.js'
import { lessonModels } from './player.js'

/** 从书架上翻一页：字在哪，和画出来的那张图。 */
export interface Pages {
  page(id: string, no: number): Promise<BookPage | undefined>
  picture(id: string, no: number): Promise<Buffer | undefined>
}
const OWN = 'notes'

/** 板上摆过的书页，卷子和论文上剪下来的也算。 */
function pagesIn(segments: readonly Segment[]): Map<string, readonly [string, number]> {
  const all = segments.flatMap(({ steps }) => steps.flatMap(({ do: action }): [string, number][] => {
    if (action?.type === 'page') return [[action.book, action.page]]
    if (action?.type !== 'exam' && action?.type !== 'clip') return []
    const { book, cuts = [] } = action
    return book === undefined ? [] : cuts.map(({ page }) => [book, page])
  }))
  return new Map(all.map(([book, no]) => [`${book}:${no}`, [book, no]]))
}

export async function notesOf({ lecture, segments }: LectureView, { jots, look, points, pictures, pages }: {
  readonly jots: readonly Jot[]
  readonly look: BoardLook
  readonly points?: readonly string[] | undefined
  readonly pictures: Pick<Pictures, 'read'>
  readonly pages?: Pages | undefined
}): Promise<SavedNotes> {
  const kept = segments.filter(({ dropped }) => !dropped).map((segment): Segment => ({ ...segment, sessionId: OWN }))
  const photos: Record<string, Picture> = {}
  for (const pick of new Set(kept.flatMap(({ steps }) => steps.flatMap(({ do: action }) => (action?.type === 'picture' ? [action.pick] : []))))) { const picture = await pictures.read(pick); if (picture) photos[pick] = picture }
  const sheets: Record<string, SavedNotes['sheets'][string]> = {}
  for (const [key, [book, no]] of pagesIn(kept)) {
    // 书删掉了、这一页翻不出来，就留着上面写的是哪本书第几页
    const page = await pages?.page(book, no).catch(() => undefined)
    if (!page) continue
    const png = await pages?.picture(book, no).catch(() => undefined)
    sheets[key] = { page, src: png ? `data:image/png;base64,${png.toString('base64')}` : null }
  }
  const art = await illustrations(lessonModels(kept))
  return {
    v: 1, jots, look, ...(points ? { points } : {}), pictures: photos, sheets, ...(Object.keys(art).length > 0 ? { art } : {}),
    view: { lecture: { v: 1, sessionId: OWN, topic: lecture.topic, locale: lecture.locale, createdAt: lecture.createdAt, ...(lecture.finishedAt ? { finishedAt: lecture.finishedAt } : {}) }, segments: kept },
  }
}
