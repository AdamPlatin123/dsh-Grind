/**
 * 每个对话现在处在哪种模式：一门课，或者更早版本留下的教学（白板讲课）、复习考试（诊断）。
 *
 * - 几套规则互相矛盾，所以导师同一时间只拿到一套规则和工具，由 `active()` 决定。
 * - 切换时导师可能正忙。那一轮还按原来的规则做完，下一轮才换，免得备了一半的课或判了一半的题作废。
 * - 哪边都没有记录的对话没有模式，就是普通对话。
 */
import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain'
import type { Domain, DomainFacility } from '@deepseek-ai/dsh-storage-domain'

import { isDone } from '../model/done.js'
import { arranged, StudyRecordSchema, summarizeTopic } from '../model/study.js'
import type { ActivityDay, Arrange, StudyMode, StudyRecord, StudyTopic } from '../model/study.js'
import type { Activity } from './activity.js'
import type { CourseStore } from './course/store.js'
import type { LectureStore } from './lecture/store.js'
import type { DtutorStore } from './store.js'

/** 宿主自带的提问工具会绕开学习记录，这两种模式里不让用，告诉导师该用什么。 */
export const ASK_INSTEAD: { readonly [mode in StudyMode]?: string } = {
  course: 'Use course_ask before planning and course_quiz after a lesson.',
  review: 'Use ordinary chat for background and tutor_ask for diagnostic questions in this learning session.',
}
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
  readonly course?: CourseStore | undefined
  readonly activity?: Activity | undefined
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
    if (mode === 'course') return this.sides.course?.has(sessionId) === true
    return mode === 'teach' ? this.sides.lecture?.has(sessionId) === true : this.sides.tutor.getSessionLink(sessionId) !== undefined
  }

  /** 学习者选的模式。合并以前的旧记录没有选过，有哪边就是哪边。 */
  mode(sessionId: string): StudyMode | undefined {
    const chosen = this.#records.get(sessionId)?.mode
    if (chosen && this.has(sessionId, chosen)) return chosen
    return (['course', 'teach', 'review'] as const).find((mode) => this.has(sessionId, mode))
  }

  /** 导师这一轮用的模式。 */
  active(sessionId: string): StudyMode | undefined {
    return this.#busyWith.get(sessionId) ?? this.mode(sessionId)
  }

  /** 进入某种模式，顺便记下这个主题刚学过。那一边得先建好。学完的打开看看不算又学了一次，时间不动。 */
  async enter(sessionId: string, mode: StudyMode): Promise<void> {
    const before = this.active(sessionId)
    const topic = this.topic(sessionId)
    const openedAt = topic?.mode === mode && isDone(topic) ? this.#records.get(sessionId)?.openedAt ?? topic.lastAt : new Date().toISOString()
    // 又打开来学，就不再算收起来的
    const { away: _, ...kept } = this.#records.get(sessionId) ?? {}
    const record: StudyRecord = { ...kept, v: 1, sessionId, mode, openedAt }
    this.#records.set(sessionId, record)
    if (before === mode) this.#busyWith.delete(sessionId)
    else if (before !== undefined && this.sides.running(sessionId)) this.#busyWith.set(sessionId, before)
    await this.#save(record)
  }

  async #save(record: StudyRecord): Promise<void> {
    try {
      await this.domain.table('sessions').put(record.sessionId, record)
    } catch (error) {
      this.sides.onSaveError?.(error)
    }
  }

  /** 置顶、改名、收起来。不算学过一次，排在哪里不变。 */
  async arrange(sessionId: string, { title, pinned, away }: Arrange): Promise<void> {
    const topic = this.topic(sessionId)
    if (!topic) return
    const before: StudyRecord = this.#records.get(sessionId) ?? { v: 1, sessionId, mode: topic.mode, openedAt: topic.lastAt }
    const next = { title: title === null ? undefined : title ?? before.title, pinned: pinned ?? before.pinned, away: away ?? before.away }
    const record: StudyRecord = {
      v: 1, sessionId, mode: before.mode, openedAt: before.openedAt,
      ...(next.title === undefined ? {} : { title: next.title }), ...(next.pinned ? { pinned: true } : {}), ...(next.away ? { away: true } : {}),
    }
    this.#records.set(sessionId, record)
    await this.#save(record)
  }

  turnEnded(sessionId: string): void { this.#busyWith.delete(sessionId) }

  topic(sessionId: string): StudyTopic | undefined {
    const mode = this.mode(sessionId)
    const record = this.#records.get(sessionId)
    const topic = mode && summarizeTopic({
      sessionId, mode, record,
      lecture: this.sides.lecture?.view(sessionId), goal: this.sides.tutor.goalViewForSession(sessionId),
      course: this.sides.course?.view(sessionId),
    })
    return topic && arranged(topic, record)
  }

  /** 学过的全部主题，最近的在前。 */
  topics(): StudyTopic[] {
    const ids = new Set([...(this.sides.lecture?.sessionIds() ?? []), ...this.sides.tutor.linkedSessionIds(), ...(this.sides.course?.sessionIds() ?? [])])
    return [...ids].flatMap((id) => this.topic(id) ?? []).sort((a, b) => b.lastAt.localeCompare(a.lastAt))
  }

  /** 每天学了多少，还有第一次来学是什么时候。 */
  activity(): { days: ActivityDay[]; firstAt: string | null } {
    const { tutor, lecture, course, activity } = this.sides
    const past: { at: string; what: 'steps' | 'answers'; count: number }[] = []
    const starts: string[] = []
    for (const id of lecture?.sessionIds() ?? []) {
      const view = lecture?.view(id)
      if (!view) continue
      starts.push(view.lecture.createdAt)
      const heard = view.segments.findIndex((segment) => segment.id === view.lecture.cursor?.segmentId)
      for (const { createdAt, steps, reply } of view.segments.slice(0, heard + 1)) {
        past.push({ at: createdAt, what: 'steps', count: steps.length })
        if (typeof reply === 'string') past.push({ at: createdAt, what: 'answers', count: 1 })
      }
    }
    for (const id of tutor.linkedSessionIds()) {
      const goal = tutor.goalViewForSession(id)
      if (!goal) continue
      starts.push(goal.goal.createdAt)
      for (const { answer } of goal.probes) if (answer) past.push({ at: answer.at, what: 'answers', count: 1 })
    }
    for (const id of course?.sessionIds() ?? []) starts.push(course!.need(id).course.createdAt)
    return { days: activity?.days(past) ?? [], firstAt: starts.sort()[0] ?? null }
  }
}

export async function openStudy(facility: DomainFacility, sides: StudySides): Promise<Study> {
  return new Study(await facility.open(studyDomain), sides)
}
