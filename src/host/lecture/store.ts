/**
 * 讲课记录的存储：每个编号一堂课，每段课一条记录。写操作排队执行，不会互相覆盖。
 * 编号一般就是会话编号；一门课里的每一节各有一堂，编号是「会话编号--课号」（`model/course/types.ts` 的 `lessonKey`）。
 */
import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain'
import type { Domain, DomainFacility } from '@deepseek-ai/dsh-storage-domain'

import { LectureSchema, SegmentSchema } from '../../model/lecture/schema.js'
import { splitKey } from '../../model/course/types.js'
import { atEnd, progressOf } from '../../model/lecture/guide.js'
import { guessFits, inviteOf } from '../../model/lecture/guess.js'
import { instantAnswer } from '../../model/lecture/instant.js'
import { KEEP_ROUNDS } from '../../model/lecture/retell.js'
import { bestOf, halfwayOf, startedAgain, tellingsOf } from '../../model/lecture/tellings.js'
import { LESSON_RULES } from '../../model/rules.js'
import type { Circled, Cursor, Guess, HeardBack, Lecture, LectureView, Locale, Retell, Segment, Step, ToldLine } from '../../model/lecture/types.js'

export const DOMAIN_NAME = 'wblecture'
const domainDef = defineDomain({
  name: DOMAIN_NAME,
  version: 1,
  layout: 'per-record',
  invalidRecords: 'backup-and-skip',
  tables: {
    lectures: domainTable<string, Lecture>(LectureSchema),
    segments: domainTable<string, Segment>(SegmentSchema),
  },
})
type LectureDomain = Domain<typeof domainDef>

import { carryRows } from '../carry.js'
import type { Carried } from '../carry.js'

export class LectureError extends Error {
  constructor(readonly code: 'not-found' | 'conflict' | 'invalid-input', message: string) { super(message) }
}
const segmentKey = (sessionId: string, id: string): string => `${sessionId}--${id}`

/** 回头重听不会使听完的段落变回待备课。旧课可能只记了结课时间。 */
export const discardable = (view: LectureView): readonly Segment[] =>
  view.lecture.finishedAt !== undefined ? [] : progressOf(view).ahead.filter(({ seq }) => seq > (view.lecture.heardTo ?? 0))

export class LectureStore {
  #queue: Promise<unknown> = Promise.resolve()
  constructor(private readonly domain: LectureDomain) {}

  close(): Promise<void> { return this.domain.close() }

  #write<T>(task: () => Promise<T>): Promise<T> {
    const run = this.#queue.then(task, task)
    this.#queue = run.catch(() => undefined)
    return run
  }

  has(sessionId: string): boolean { return this.domain.table('lectures').get(sessionId) !== undefined }

  /** 单独的一堂课，不含一门课里的各节。 */
  sessionIds(): string[] { return [...this.domain.table('lectures').entries()].map(([id]) => id).filter((id) => splitKey(id).lessonId === undefined) }

  /** 这个对话里的白板课都真的删掉，一门课里的每一节也算。 */
  erase(sessionId: string): Promise<void> {
    const own = (key: string): boolean => splitKey(key).sessionId === sessionId
    return this.#write(async () => {
      const { segments, lectures } = { segments: this.domain.table('segments'), lectures: this.domain.table('lectures') }
      await segments.deleteMany([...segments.entries()].flatMap(([key, segment]) => (own(segment.sessionId) ? [key] : [])))
      await lectures.deleteMany([...lectures.entries()].flatMap(([key]) => (own(key) ? [key] : [])))
    })
  }

  /** 这个对话里的白板课，连同一门课里的每一节，照抄到另一个对话名下。 */
  carry(from: string, to: string): Promise<Carried> {
    return this.#write(async () => ({ lectures: await carryRows(this.domain.table('lectures'), from, to), segments: await carryRows(this.domain.table('segments'), from, to) }))
  }

  #all(sessionId: string): LectureView | undefined {
    const lecture = this.domain.table('lectures').get(sessionId)
    if (!lecture) return undefined
    const segments: Segment[] = []
    for (const [, segment] of this.domain.table('segments').entries()) if (segment.sessionId === sessionId) segments.push(segment)
    return { lecture, segments: segments.sort((a, b) => a.seq - b.seq) }
  }
  /** 已经用到的最后一个段号。以前几遍的、换掉不用的都算，新的一段不会盖住旧的。 */
  #last(sessionId: string): number { return this.#all(sessionId)?.segments.at(-1)?.seq ?? 0 }

  /** 讲过的每一遍，最后一个是现在这一遍。 */
  tellings(sessionId: string): LectureView[] { const all = this.#all(sessionId); return all ? tellingsOf(all) : [] }
  /** 现在这一遍；写了 `no` 就是第几遍。 */
  view(sessionId: string, no?: number): LectureView | undefined { return this.tellings(sessionId).at(no === undefined ? -1 : no - 1) }
  /** 听完了的最近一遍。 */
  best(sessionId: string): LectureView | undefined { return bestOf(this.tellings(sessionId)) }

  need(sessionId: string): LectureView {
    const view = this.view(sessionId)
    if (!view) throw new LectureError('not-found', 'this conversation has no lecture')
    return view
  }

  /** `early`：学习者还没打开这一节，先请导师备第一段。 */
  start(input: { sessionId: string; topic: string; background?: string | undefined; locale: Locale; early?: boolean }): Promise<LectureView> {
    return this.#write(async () => {
      if (this.has(input.sessionId)) throw new LectureError('conflict', 'this conversation already has a lecture')
      const lecture: Lecture = {
        v: 1, sessionId: input.sessionId, topic: input.topic, locale: input.locale, rules: LESSON_RULES, createdAt: new Date().toISOString(),
        ...(input.background ? { background: input.background } : {}), ...(input.early ? { early: true } : {}),
      }
      await this.domain.table('lectures').put(input.sessionId, lecture)
      return this.need(input.sessionId)
    })
  }

  /** 学习者打开了提前备的那一节：从现在起算开课。 */
  opened(sessionId: string, topic: string): Promise<LectureView> { return this.#patchLecture(sessionId, { early: undefined, topic, createdAt: new Date().toISOString() }) }

  /** 从头重讲。以前那一遍留着，随时能回看。返回改之前的记录，没叫到导师时放得回去。 */
  again(sessionId: string, want?: string): Promise<Lecture> {
    return this.#replace(sessionId, (lecture) => startedAgain(lecture, this.#last(sessionId), LESSON_RULES, want))
  }
  /** 提前备的开头还没人听过，讲课的规则已经改了：旧的不用了，请导师重写。 */
  renew(sessionId: string): Promise<Lecture> {
    return this.#replace(sessionId, (lecture) => ({ ...lecture, from: this.#last(sessionId) + 1, rules: LESSON_RULES }))
  }
  #replace(sessionId: string, change: (lecture: Lecture) => Lecture): Promise<Lecture> {
    return this.#write(async () => {
      const { lecture } = this.need(sessionId)
      await this.domain.table('lectures').put(sessionId, change(lecture))
      return lecture
    })
  }
  /** 上到一半，讲课的规则改过了：听过的留着，后面备好还没听的不用了。返回改之前的记录和不用的那几段，没叫到导师时放得回去。 */
  renewRest(sessionId: string): Promise<{ lecture: Lecture; unheard: readonly Segment[]; part: number }> {
    return this.#write(async () => {
      const view = this.need(sessionId)
      const half = halfwayOf(view)
      if (!half || half.upto.last) throw new LectureError('conflict', 'there is nothing left of this lesson to write again')
      for (const old of half.ahead) await this.domain.table('segments').put(segmentKey(sessionId, old.id), { ...old, dropped: true })
      await this.domain.table('lectures').put(sessionId, { ...view.lecture, rules: LESSON_RULES, renewed: half.upto.seq, wokenAfter: half.upto.seq, kept: undefined })
      return { lecture: view.lecture, unheard: half.ahead, part: half.part }
    })
  }
  /** 上到一半，学习者说照旧接着上：这一版不再问。 */
  keepOld(sessionId: string): Promise<LectureView> { return this.#patchLecture(sessionId, { kept: LESSON_RULES }) }
  /** 没叫到导师：记录放回原来的样子。 */
  restore(lecture: Lecture, unheard: readonly Segment[] = []): Promise<void> {
    return this.#write(async () => {
      for (const old of unheard) await this.domain.table('segments').put(segmentKey(lecture.sessionId, old.id), old)
      await this.domain.table('lectures').put(lecture.sessionId, lecture)
    })
  }

  addSegment(sessionId: string, input: Pick<Segment, 'kind' | 'title' | 'covers' | 'lost' | 'correction' | 'wonder' | 'card' | 'sheet'> & { steps: Step[]; last: boolean; replan: ReadonlySet<string> | undefined }): Promise<{ segment: Segment; view: LectureView; discarded: string[] }> {
    return this.#write(async () => {
      const before = this.need(sessionId)
      const table = this.domain.table('segments')
      // 工具按当时待作废的段落检查了板书编号。等图时可能已开讲，写入前在队列内复核。
      const expected = input.replan
      const discarded = expected ? discardable(before) : []
      if (expected && (expected.size !== discarded.length || discarded.some(({ id }) => !expected.has(id)))) {
        throw new LectureError('conflict', 'rejected: the pending parts changed while preparing this part. Nothing was replaced. Check the current board and replan only what has not been taught.')
      }
      for (const old of discarded) await table.put(segmentKey(sessionId, old.id), { ...old, dropped: true })
      const seq = this.#last(sessionId) + 1
      const { asked, question, point } = input.kind === 'answer' ? before.lecture : {}
      // 补讲的是第几个知识点，由程序记着，不靠导师再标一遍
      const covers = [...new Set([...(input.covers ?? []), ...(point ? [point] : [])])]
      const segment: Segment = {
        v: 1, id: `s${seq}`, sessionId, seq, kind: input.kind, title: input.title, steps: input.steps, createdAt: new Date().toISOString(),
        ...(covers.length ? { covers } : {}), ...(input.lost?.length ? { lost: input.lost } : {}),
        ...(input.correction && input.kind === 'answer' ? { correction: true } : {}),
        ...(input.last && input.kind === 'lesson' ? { last: true } : {}),
        ...(input.kind === 'lesson' && input.wonder?.length ? { wonder: [...new Set(input.wonder)] } : {}), ...(input.kind === 'lesson' && input.card ? { card: input.card } : {}),
        ...(input.last && input.kind === 'lesson' && input.sheet ? { sheet: input.sheet } : {}),
        ...(asked ? { circled: asked } : {}), ...(question ? { question } : {}),
      }
      await table.put(segmentKey(sessionId, segment.id), segment)
      if (asked || question || point) await this.domain.table('lectures').put(sessionId, { ...before.lecture, asked: undefined, question: undefined, point: undefined })
      return { segment, view: this.need(sessionId), discarded: discarded.map(({ id }) => id) }
    })
  }

  #patchLecture(sessionId: string, patch: Partial<Lecture>): Promise<LectureView> {
    return this.#write(async () => {
      const { lecture } = this.need(sessionId)
      await this.domain.table('lectures').put(sessionId, { ...lecture, ...patch })
      return this.need(sessionId)
    })
  }

  #patchSegment(sessionId: string, id: string, patch: (segment: Segment) => Partial<Segment>): Promise<LectureView> {
    return this.#write(async () => {
      const segment = this.need(sessionId).segments.find((s) => s.id === id)
      if (!segment) throw new LectureError('not-found', `no part "${id}"`)
      await this.domain.table('segments').put(segmentKey(sessionId, id), { ...segment, ...patch(segment) })
      return this.need(sessionId)
    })
  }

  setCursor(sessionId: string, cursor: Cursor, rate = 1): Promise<LectureView> {
    return this.#write(async () => {
      const { lecture, segments } = this.need(sessionId)
      const segment = segments.find((s) => s.id === cursor.segmentId)
      if (!segment || cursor.step >= segment.steps.length) throw new LectureError('not-found', 'no such step')
      if (segment.dropped) throw new LectureError('conflict', 'this part has been replaced')
      const end = cursor.step === segment.steps.length - 1
      const heardTo = Math.max(lecture.heardTo ?? 0, segment.kind !== 'lesson' ? 0 : end ? segment.seq : segment.seq - 1)
      // 补讲听到了最后一步才算听过；备好了没播、听一半就走的都不算
      if (segment.kind === 'answer' && segment.covers && !segment.heard && end) {
        await this.domain.table('segments').put(segmentKey(sessionId, segment.id), { ...segment, heard: true })
      }
      const next = { ...lecture, cursor, heardTo, rate: rate === 1 ? undefined : rate }
      if (next.finishedAt === undefined && atEnd({ lecture: next, segments })) next.finishedAt = new Date().toISOString()
      await this.domain.table('lectures').put(sessionId, next)
      return this.need(sessionId)
    })
  }

  markWoken(sessionId: string, seq: number): Promise<LectureView> { return this.#patchLecture(sessionId, { wokenAfter: seq }) }

  /** 学习者刚圈着哪一处、问了什么。没有就清掉，免得把上一个问题的算到这一个头上。 */
  setAsked(sessionId: string, asked: Circled | undefined, question?: string, point?: number): Promise<LectureView> { return this.#patchLecture(sessionId, { asked, question, point }) }

  /** 学习者自己讲了一遍。上一遍导师还没听完，就当是重讲，换成这一遍。 */
  tell(sessionId: string, lines: ToldLine[]): Promise<LectureView> {
    return this.#patchRetells(sessionId, (retells, before) => {
      const last = retells.at(-1)
      const next: Retell = { no: last ? last.no + (last.back ? 1 : 0) : before + 1, lines, toldAt: new Date().toISOString() }
      return [...(last && !last.back ? retells.slice(0, -1) : retells), next].slice(-KEEP_ROUNDS)
    })
  }
  /** 导师听完了，把标注记到那一遍上。 */
  heed(sessionId: string, no: number, back: HeardBack): Promise<LectureView> {
    return this.#patchRetells(sessionId, (retells) => {
      if (!retells.some((one) => one.no === no && !one.back)) throw new LectureError('conflict', 'the learner is not explaining anything right now')
      return retells.map((one) => (one.no === no ? { ...one, back } : one))
    })
  }
  /** `before`：这节课重讲以前，已经自己讲过几遍。编号接着往下编。 */
  #patchRetells(sessionId: string, change: (retells: Retell[], before: number) => Retell[]): Promise<LectureView> {
    return this.#write(async () => {
      const { lecture } = this.need(sessionId)
      const before = Math.max(0, ...(lecture.past ?? []).flatMap(({ retells = [] }) => retells.map(({ no }) => no)))
      await this.domain.table('lectures').put(sessionId, { ...lecture, retells: change(lecture.retells ?? [], before) })
      return this.need(sessionId)
    })
  }

  /** 回答接在哪一步后面，由先看到它的界面定，之后不再改。 */
  setAnchor(sessionId: string, id: string, anchor: string): Promise<LectureView> {
    return this.#patchSegment(sessionId, id, (segment) => {
      if (segment.kind !== 'answer') throw new LectureError('invalid-input', 'only answers have an anchor')
      const host = this.need(sessionId).segments.find((s) => anchor.startsWith(`${s.id}:`))
      // 只能接在更早的段落后面，不会绕成圈
      if (!host || host.seq >= segment.seq) throw new LectureError('invalid-input', 'the anchor must be an earlier step')
      return segment.anchor === undefined ? { anchor } : {}
    })
  }

  /** 先猜的那一笔，或者选了直接听。记过一次就不再改。 */
  setGuess(sessionId: string, id: string, target: string, guess: Guess): Promise<LectureView> {
    return this.#patchSegment(sessionId, id, ({ steps, guesses = {} }) => {
      const action = steps.find(({ do: one }) => one && 'id' in one && one.id === target)?.do
      if (inviteOf(action) === undefined || (guess !== null && !guessFits(action, guess))) throw new LectureError('invalid-input', 'nothing to guess there')
      return target in guesses ? {} : { guesses: { ...guesses, [target]: guess && [...guess] } }
    })
  }

  /** 记下回答。导师备好了回应的，同时接上；`owed`：还得请导师现回。 */
  setReply(sessionId: string, id: string, reply: string | null): Promise<{ view: LectureView; owed: boolean }> {
    return this.#write(async () => {
      const { lecture, segments } = this.need(sessionId)
      const segment = segments.find((one) => one.id === id)
      if (!segment) throw new LectureError('not-found', `no part "${id}"`)
      if (segment.steps.at(-1)?.do?.type !== 'ask') throw new LectureError('invalid-input', 'this part has no question')
      if (segment.reply !== undefined) throw new LectureError('conflict', 'this question is already answered')
      const repliedAfter = Math.max(...segments.map(({ seq }) => seq))
      const instant = instantAnswer(segment, reply, repliedAfter + 1, lecture.locale)
      const owed = reply !== null && !instant
      const table = this.domain.table('segments')
      await table.put(segmentKey(sessionId, id), { ...segment, reply, repliedAfter, ...(owed ? { owed } : {}) })
      if (instant) await table.put(segmentKey(sessionId, instant.id), instant)
      return { view: this.need(sessionId), owed }
    })
  }
}

export async function openLectureStore(facility: DomainFacility): Promise<LectureStore> {
  return new LectureStore(await facility.open(domainDef))
}
