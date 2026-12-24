/**
 * 每个对话现在处在哪种模式：教学（白板讲课）还是复习考试（诊断）。
 *
 * - 两套规则互相矛盾，所以导师同一时间只拿到一套规则和工具，由 `active()` 决定。
 * - 切换时导师可能正忙。那一轮还按原来的规则做完，下一轮才换，免得备了一半的课或判了一半的题作废。
 * - 两边都没有记录的对话没有模式，就是普通对话。
 */
import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain'
import type { Domain, DomainFacility } from '@deepseek-ai/dsh-storage-domain'

import { StudyRecordSchema, summarizeTopic } from '../model/study.js'
import type { StudyMode, StudyRecord, StudyTopic } from '../model/study.js'
import type { LectureStore } from './lecture/store.js'
import type { DtutorStore } from './store.js'

export const STUDY_DOMAIN_NAME = 'dtstudy'
const studyDomain = defineDomain({
  name: STUDY_DOMAIN_NAME,
  version: 1,
  layout: 'per-record',
  invalidRecords: 'backup-and-skip',
  tables: { sessions: domainTable<string, StudyRecord>(StudyRecordSchema) },
})

export interface StudySides {
  readonly tutor: DtutorStore
  /** 讲课记录打不开时没有这一边，诊断照常能用。 */
  readonly lecture: LectureStore | undefined
  readonly running: (sessionId: string) => boolean
  readonly onSaveError?: (error: unknown) => void
}

export class Study {
  /** 已经切换、还没写进磁盘的记录也要马上算数。 */
  readonly #records = new Map<string, StudyRecord>()
  /** 切换时导师正忙的对话：这一轮结束前仍按这里的模式。 */
  readonly #busyWith = new Map<string, StudyMode>()

  constructor(private readonly domain: Domain<typeof studyDomain>, private readonly sides: StudySides) {
    for (const [id, record] of domain.table('sessions').entries()) this.#records.set(id, record)
  }

  close(): Promise<void> { return this.domain.close() }

  has(sessionId: string, mode: StudyMode): boolean {
    return mode === 'teach' ? this.sides.lecture?.has(sessionId) === true : this.sides.tutor.getSessionLink(sessionId) !== undefined
  }

  /** 学习者选的模式。合并以前的旧记录没有选过，有哪边就是哪边。 */
  mode(sessionId: string): StudyMode | undefined {
    const chosen = this.#records.get(sessionId)?.mode
    if (chosen && this.has(sessionId, chosen)) return chosen
    return this.has(sessionId, 'teach') ? 'teach' : this.has(sessionId, 'review') ? 'review' : undefined
  }

  /** 导师这一轮用的模式。 */
  active(sessionId: string): StudyMode | undefined {
    return this.#busyWith.get(sessionId) ?? this.mode(sessionId)
  }

  /** 进入某种模式，顺便记下这个主题刚学过。那一边得先建好。 */
  async enter(sessionId: string, mode: StudyMode): Promise<void> {
    const before = this.active(sessionId)
    const record: StudyRecord = { v: 1, sessionId, mode, openedAt: new Date().toISOString() }
    this.#records.set(sessionId, record)
    if (before === mode) this.#busyWith.delete(sessionId)
    else if (before !== undefined && this.sides.running(sessionId)) this.#busyWith.set(sessionId, before)
    try {
      await this.domain.table('sessions').put(sessionId, record)
    } catch (error) {
      this.sides.onSaveError?.(error)
    }
  }

  turnEnded(sessionId: string): void { this.#busyWith.delete(sessionId) }

  topic(sessionId: string): StudyTopic | undefined {
    const mode = this.mode(sessionId)
    return mode && summarizeTopic({
      sessionId, mode, record: this.#records.get(sessionId),
      lecture: this.sides.lecture?.view(sessionId), goal: this.sides.tutor.goalViewForSession(sessionId),
    })
  }

  /** 学过的全部主题，最近的在前。 */
  topics(): StudyTopic[] {
    const ids = new Set([...(this.sides.lecture?.sessionIds() ?? []), ...this.sides.tutor.linkedSessionIds()])
    return [...ids].flatMap((id) => this.topic(id) ?? []).sort((a, b) => b.lastAt.localeCompare(a.lastAt))
  }
}

export async function openStudy(facility: DomainFacility, sides: StudySides): Promise<Study> {
  return new Study(await facility.open(studyDomain), sides)
}
