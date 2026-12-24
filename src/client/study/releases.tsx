/** DeepSeek 发布过的模型：一张能一个个翻的卡片，下面是按日子排开的时间线。 */
import type { KeyboardEvent, ReactNode } from 'react'
import { useState } from 'react'

import { useLocale } from '../text.js'
import { Icon } from '../ui/icons.js'
import { useStudyText } from './text.js'

/** `line`：0 是 V4 一代，1 是 V2，2 是 V3，3 是会思考的 R1。只管颜色。 */
interface Release { readonly name: string; readonly on: string; readonly line: 0 | 1 | 2 | 3; readonly zh: string; readonly en: string }
/**
 * 照官方更新日志一条条抄的日期，说明是自己写的一句话：https://api-docs.deepseek.com/zh-cn/updates （2026-12-24 核对）。
 * 插件不联网去查，出了新模型要在这里补一行，最新的放最前面。
 */
export const RELEASES: readonly Release[] = [
  { name: 'V4.1-Flash-1214', on: '2026-12-14', line: 0, zh: '英伟达显卡和昇腾一起训练，更会自己操作电脑', en: 'Trained on NVIDIA and Ascend chips together; better at using a computer by itself' },
  { name: 'V4.1-Flash-1017', on: '2026-10-17', line: 0, zh: '做事更快，话更短，花的钱也更少', en: 'Quicker, shorter and cheaper to run' },
  { name: 'V4.1-Flash', on: '2026-09-10', line: 0, zh: '全新结构里最小的一个，天生就会看图', en: 'The smallest of a new architecture, and it sees images natively' },
  { name: 'V4-Flash-Vision-Exp', on: '2026-08-21', line: 0, zh: '一个会看图的实验模型', en: 'An experimental model that can see' },
  { name: 'V4-Pro', on: '2026-08-13', line: 0, zh: '正式版来了，自己动手做事的能力大涨', en: 'The final release, far better at getting things done by itself' },
  { name: 'V4-Flash', on: '2026-07-31', line: 0, zh: '正式版开始公测，结构没变，重新练了一遍', en: 'The final release in public beta: same architecture, trained again' },
  { name: 'V4', on: '2026-04-24', line: 0, zh: 'V4-Pro 和 V4-Flash 一起登场', en: 'V4-Pro and V4-Flash arrive together' },
  { name: 'V3.2', on: '2025-12-01', line: 2, zh: '同一天还有只会深度思考的 V3.2-Speciale', en: 'Came with V3.2-Speciale, which only thinks deeply' },
  { name: 'V3.2-Exp', on: '2025-09-29', line: 2, zh: 'V3.2 的实验版，先拿出来给大家试', en: 'An experimental step towards V3.2' },
  { name: 'V3.1-Terminus', on: '2025-09-22', line: 2, zh: '改掉了中英文混着说的毛病', en: 'Fewer replies that mix Chinese and English' },
  { name: 'V3.1', on: '2025-08-21', line: 2, zh: '一个模型，可以先想再答，也可以直接答', en: 'One model that can think first or answer right away' },
  { name: 'R1-0528', on: '2025-05-28', line: 3, zh: '推理更强，瞎编的更少', en: 'Stronger reasoning, fewer made-up answers' },
  { name: 'V3-0324', on: '2025-03-24', line: 2, zh: '网页写得更好看，中文文章也更好', en: 'Better-looking web pages and better Chinese writing' },
  { name: 'R1', on: '2025-01-20', line: 3, zh: '会先想清楚、再回答的推理模型', en: 'A reasoning model that thinks before it answers' },
  { name: 'V3', on: '2024-12-26', line: 2, zh: '聊天模型换代，从 V2.5 到 V3', en: 'The chat model moves on from V2.5' },
  { name: 'V2.5-1210', on: '2024-12-10', line: 1, zh: '数学、代码和中文写作都有进步', en: 'Better at math, code and Chinese writing' },
  { name: 'V2.5', on: '2024-09-05', line: 1, zh: '聊天的和写代码的，两个模型合成了一个', en: 'The chat model and the code model become one' },
  { name: 'Coder-V2-0724', on: '2024-07-24', line: 1, zh: '写代码的那个又更新了一版', en: 'Another update for the code model' },
  { name: 'V2-0628', on: '2024-06-28', line: 1, zh: '推理更好，也更会扮演角色', en: 'Better reasoning, and better at playing a role' },
  { name: 'Coder-V2-0614', on: '2024-06-14', line: 1, zh: '写代码、看代码、补代码都更强', en: 'Better at writing, reading and completing code' },
  { name: 'V2-0517', on: '2024-05-17', line: 1, zh: '更听得懂要求，JSON 也写得更对', en: 'Follows instructions better and writes cleaner JSON' },
]

const DAY_MS = 86_400_000
/** 日期之间差几天，按日历算，不看钟点。 */
export const serial = (date: string): number => Math.round(Date.parse(`${date}T00:00:00Z`) / DAY_MS)

export function Releases({ today }: { readonly today: string }): ReactNode {
  const copy = useStudyText()
  const locale = useLocale()
  /** 电脑的日期比最新的模型还早时，不说「发布了负几天」。 */
  const known = RELEASES.filter(({ on }) => on <= today)
  const list = known.length > 0 ? known : RELEASES.slice(-1)
  const [{ at, from }, setPlace] = useState({ at: 0, from: 0 })
  const now = list[Math.min(at, list.length - 1)]!
  const before = list[at + 1]
  const go = (to: number): void => { if (to >= 0 && to < list.length && to !== at) setPlace({ at: to, from: at }) }
  const date = new Date(`${now.on}T00:00`).toLocaleDateString(locale === 'zh' ? 'zh-CN' : 'en', { year: 'numeric', month: 'long', day: 'numeric' })
  const onKeyDown = (event: KeyboardEvent): void => {
    const to = { ArrowLeft: at + 1, ArrowRight: at - 1, Home: list.length - 1, End: 0 }[event.key]
    if (to === undefined) return
    event.preventDefault()
    go(to)
  }
  // 时间线从最早那次的前一个月，到今天
  const start = serial(list.at(-1)!.on) - 24
  const end = Math.max(serial(today), serial(list[0]!.on))
  const place = (day: string): string => `${((serial(day) - start) / (end - start)) * 100}%`
  const years = [...new Set(list.map(({ on }) => on.slice(0, 4)))].filter((year) => serial(`${year}-01-01`) > start)
  return (
    <section className={`dt2-releases dt2-line-${now.line}`} aria-label={copy.models}>
      <div className="dt2-release" data-way={at > from ? 'older' : at < from ? 'newer' : undefined} aria-live="polite">
        <div key={`a${at}`} className="dt2-release-name">
          <p>{copy.models}</p>
          <h2>{now.name}</h2>
          <p>{now[locale]}</p>
        </div>
        <div key={`b${at}`} className="dt2-release-age">
          <p className="dt2-today-big">{Math.max(0, serial(today) - serial(now.on))}<small>{copy.daysAgoUnit}</small></p>
          <p>{copy.releasedOn(date)}</p>
          <p>{before ? copy.releaseGap(serial(now.on) - serial(before.on)) : copy.releaseFirst}</p>
        </div>
      </div>
      <div className="dt2-release-bar">
        <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" data-dt2-action="older-model" aria-label={copy.olderModel} title={copy.olderModel} disabled={at >= list.length - 1} onClick={() => go(at + 1)}><Icon name="back" /></button>
        <div className="dt2-release-line" role="slider" tabIndex={0} aria-label={copy.models} aria-valuemin={1} aria-valuemax={list.length} aria-valuenow={list.length - at} aria-valuetext={`${now.name}, ${date}`} onKeyDown={onKeyDown}>
          {years.map((year) => <span key={year} className="dt2-release-year" style={{ left: place(`${year}-01-01`) }}>{year}</span>)}
          {list.map(({ name, on, line }, i) => <i key={name} className={`dt2-line-${line}`} data-now={i === at ? '' : undefined} title={name} style={{ left: place(on) }} onClick={() => go(i)} />)}
        </div>
        <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" data-dt2-action="newer-model" aria-label={copy.newerModel} title={copy.newerModel} disabled={at === 0} onClick={() => go(at - 1)}><Icon name="forward" /></button>
      </div>
    </section>
  )
}
