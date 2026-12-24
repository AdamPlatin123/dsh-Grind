/**
 * 每天学了多少，给主页的格子图用。
 *
 * - 记两样真做过的事：白板上听了几步，答了几题。没做事的日子就是空的，不补、不催。
 * - 装上这一版以前的日子没有记过，从旧记录里的时间倒推一个大概（只多不少的那种不要，取两边较大的）。
 */
import { defineDomain, domainTable } from '@deepseek-ai/dsh-storage-domain'
import type { Domain, DomainFacility } from '@deepseek-ai/dsh-storage-domain'
import { z } from 'zod'

import { DaySchema } from '../model/course/schema.js'
import { localDay } from '../model/course/types.js'
import type { ActivityDay } from '../model/study.js'

export const ACTIVITY_DOMAIN = 'dtdays'
const DayRecord = z.object({ v: z.literal(1), date: DaySchema, steps: z.number().int().nonnegative(), answers: z.number().int().nonnegative() })
type DayRecord = z.infer<typeof DayRecord>
const domainDef = defineDomain({
  name: ACTIVITY_DOMAIN, version: 1, layout: 'per-record', invalidRecords: 'backup-and-skip',
  tables: { days: domainTable<string, DayRecord>(DayRecord) },
})

export class Activity {
  #queue: Promise<unknown> = Promise.resolve()
  constructor(private readonly domain: Domain<typeof domainDef>, private readonly onSaveError: (error: unknown) => void = () => {}) {}

  close(): Promise<void> { return this.domain.close() }

  add(what: 'steps' | 'answers', count = 1): void {
    const date = localDay()
    this.#queue = this.#queue.then(async () => {
      const table = this.domain.table('days')
      const before = table.get(date) ?? { v: 1 as const, date, steps: 0, answers: 0 }
      await table.put(date, { ...before, [what]: before[what] + count })
    }).catch(this.onSaveError)
  }

  /** `past` 是旧记录里留下的时间：哪天听过、答过。 */
  days(past: readonly { readonly at: string; readonly what: 'steps' | 'answers'; readonly count: number }[]): ActivityDay[] {
    const old = new Map<string, { steps: number; answers: number }>()
    for (const { at, what, count } of past) {
      const date = localDay(new Date(at))
      const day = old.get(date) ?? { steps: 0, answers: 0 }
      old.set(date, { ...day, [what]: day[what] + count })
    }
    const live = new Map([...this.domain.table('days').entries()])
    return [...new Set([...old.keys(), ...live.keys()])].sort().map((date) => ({
      date, steps: Math.max(old.get(date)?.steps ?? 0, live.get(date)?.steps ?? 0), answers: Math.max(old.get(date)?.answers ?? 0, live.get(date)?.answers ?? 0),
    }))
  }
}

export async function openActivity(facility: DomainFacility, onSaveError?: (error: unknown) => void): Promise<Activity> {
  return new Activity(await facility.open(domainDef), onSaveError)
}
