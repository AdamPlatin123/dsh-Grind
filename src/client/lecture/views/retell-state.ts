/** 「换你来讲」走到哪了：正在讲、等导师听、看导师标的。讲到一半收起来，写好的几句还在。 */
import { useEffect, useMemo, useRef, useState } from 'react'

import { gapsOf, lastHeard, openRetell, TELL_LINES } from '../../../model/lecture/retell.js'
import type { Gap, HeardRetell } from '../../../model/lecture/retell.js'
import { stepKey } from '../../../model/lecture/types.js'
import type { Circled, LectureView, Retell, ToldLine } from '../../../model/lecture/types.js'
import type { LectureApi, StateReply } from '../api.js'
import type { Picked, Ring } from './pen.js'

/** 要白板翻到哪、哪个圈闪一下。`n` 变了就再翻一次。 */
export interface Goto { readonly at: string; readonly ring?: string | undefined; readonly n: number }
export interface Draft { readonly text: string; readonly spot?: Picked | undefined; /** 正在改第几句，没有就是新的一句。 */ readonly at?: number | undefined }
/** 重放导师当时讲这一处的话。`saying` 是正在说的那一句。 */
export interface Hearing { readonly id: string; readonly saying: string }

export interface RetellSide {
  /** 面板打开着。 */
  readonly on: boolean
  readonly stage: 'tell' | 'wait' | 'heard'
  readonly busy: boolean
  readonly lines: readonly ToldLine[]
  readonly draft: Draft
  readonly missed: boolean
  readonly covered: boolean
  readonly open: Retell | undefined
  readonly last: HeardRetell | undefined
  /** 上一次听过的，用来比这一遍少了几处。 */
  readonly before: HeardRetell | undefined
  readonly gaps: readonly Gap[]
  readonly picked: string | null
  readonly hearing: Hearing | null
  readonly rings: readonly Ring[]
  readonly goto: Goto | null
  /** 导师停下了，却没有标。 */
  readonly lost: boolean
  readonly declined: boolean
  readonly rounds: number
  readonly start: () => void
  readonly show: () => void
  readonly close: () => void
  readonly decline: () => void
  readonly again: () => void
  readonly point: (picked: Picked | null) => void
  readonly write: (text: string) => void
  readonly unpoint: () => void
  readonly add: () => void
  readonly change: (at: number) => void
  readonly drop: (at: number) => void
  readonly peek: () => void
  readonly finish: () => void
  readonly retry: () => void
  readonly pick: (gap: Gap) => void
  readonly hear: (gap: Gap) => void
}

/** 导师讲这样东西时说过的话：画它的那一步，和后来在它身上动的几步。 */
export function saysAbout({ segments }: LectureView, at: string): string[] {
  const [id, step] = at.split(':')
  const segment = segments.find((one) => one.id === id)
  const made = segment?.steps[Number(step)]
  if (!segment || !made) return []
  const target = made.do && 'id' in made.do ? made.do.id : undefined
  const more = target === undefined ? [] : segment.steps.slice(Number(step) + 1).filter(({ do: action }) => action && 'target' in action && action.target === target)
  return [made, ...more].map(({ say }) => say).filter(Boolean).slice(0, 4)
}
/** 换他来讲时，白板先翻到第一张图那里：指着图讲最好讲。导师讲错了、整张划掉的不算。 */
function firstPicture({ segments }: LectureView): string | undefined {
  const crossed = new Set(segments.flatMap(({ steps, dropped }) => (dropped ? [] : steps.flatMap(({ do: action }) => (action?.type === 'cross' && action.snippet === undefined ? [action.target] : [])))))
  const all = segments.filter(({ kind, dropped }) => kind === 'lesson' && !dropped).flatMap(({ id, steps }) => steps.flatMap(({ do: action }, i) => (action && 'id' in action && !crossed.has(action.id) ? [{ key: stepKey(id, i), picture: action.type !== 'write' && action.type !== 'derive' }] : [])))
  return (all.find(({ picture }) => picture) ?? all[0])?.key
}

/** 说的是整张图。圈太大，只在看它的时候画。 */
const whole = ({ spots }: Circled): boolean => spots.length === 1 && spots[0] === 'r0,0,1,1'
const EMPTY: Draft = { text: '' }
const ringId = (circled: Circled, n: number | string): string => [n, circled.at, ...circled.spots].join('|')

export function useRetell({ api, act, lecture, running, speak }: {
  readonly api: LectureApi
  readonly act: (task: () => Promise<StateReply>) => Promise<boolean>
  readonly lecture: LectureView | null | undefined
  readonly running: boolean
  /** 念一句话，念完叫一声。返回停止函数。 */
  readonly speak: (text: string, onEnd: () => void) => () => void
}): RetellSide | undefined {
  const [on, setOn] = useState(false)
  const [telling, setTelling] = useState(false)
  const [lines, setLines] = useState<readonly ToldLine[]>([])
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [missed, setMissed] = useState(false)
  const [covered, setCovered] = useState(true)
  const [busy, setBusy] = useState(false)
  const [declined, setDeclined] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)
  const [hearing, setHearing] = useState<Hearing | null>(null)
  const [goto, setGoto] = useState<Goto | null>(null)
  const [lost, setLost] = useState(false)
  const quiet = useRef<() => void>(() => undefined)

  const open = lecture ? openRetell(lecture.lecture) : undefined
  const last = lecture ? lastHeard(lecture.lecture) : undefined
  const before = lecture && last ? lastHeard(lecture.lecture, last.no) : undefined
  const gaps = useMemo(() => (last ? gapsOf(last) : []), [last])
  const stage = telling ? 'tell' : open ? 'wait' : last ? 'heard' : 'tell'

  const turn = (at: string | undefined, ring?: string): void => { if (at !== undefined) setGoto((was) => ({ at, ring, n: (was?.n ?? 0) + 1 })) }
  const hush = (): void => { quiet.current(); quiet.current = () => undefined; setHearing(null) }
  useEffect(() => () => quiet.current(), [])

  // 导师停下来却没有标：说一声，别让人干等
  const waiting = on && stage === 'wait'
  useEffect(() => {
    setLost(false)
    if (!waiting || running) return undefined
    const timer = setTimeout(() => setLost(true), 2500)
    return () => clearTimeout(timer)
  }, [waiting, running, open?.toldAt])

  const ringOf = (gap: Gap): string | undefined => gap.shown && ringId(gap.shown, gap.id)
  const pick = (gap: Gap): void => { setPicked(gap.id); turn(gap.shown?.at, ringOf(gap)) }
  // 标好了：把听完的感想念出来，先翻到第一处没讲清的
  const heardNo = on && stage === 'heard' ? last?.no : undefined
  const seen = useRef<number | undefined>(undefined)
  useEffect(() => {
    if (heardNo === undefined || !last || seen.current === heardNo) return
    seen.current = heardNo
    hush()
    if (gaps[0]) pick(gaps[0])
    quiet.current = speak(last.back.say, () => undefined)
  }, [heardNo])

  if (!api.retell || !lecture) return undefined
  const tell = api.retell

  /** `at`：先翻到哪。再讲一遍时，从没讲清的那一处开始。 */
  const begin = (from: readonly ToldLine[], at = firstPicture(lecture)): void => { hush(); setLines(from); setDraft(EMPTY); setMissed(false); setCovered(true); setPicked(null); setTelling(true); setOn(true); turn(at) }
  const send = async (all: readonly ToldLine[]): Promise<void> => {
    setBusy(true)
    try { if (await act(() => tell(all))) { setTelling(false); setDraft(EMPTY); setPicked(null) } } finally { setBusy(false) }
  }
  /** 写好的这一句放进去：新的排最后，改的还在原来的位置。 */
  const settled = (): readonly ToldLine[] => {
    const text = draft.text.trim()
    if (!text) return lines
    const next: ToldLine = { text, ...(draft.spot ? { circled: draft.spot.circled } : {}) }
    return draft.at === undefined ? [...lines, next].slice(0, TELL_LINES) : lines.map((line, i) => (i === draft.at ? next : line))
  }

  const right = last && stage === 'heard' ? last.back.marks.flatMap(({ line, heard }, i): Ring[] => {
    const circled = last.lines[line - 1]?.circled
    // 同一句里有没讲对的，那一处就只画没讲对的圈
    const mixed = last.back.marks.some((mark) => mark.line === line && mark.heard !== 'right')
    return heard === 'right' && circled && !mixed ? [{ id: ringId(circled, `ok${i}`), circled, thinking: false, tone: 'right' }] : []
  }) : []
  const rings: Ring[] = !on ? [] : stage === 'heard'
    ? [...right, ...gaps.flatMap((gap): Ring[] => (gap.shown && (gap.id === picked || !whole(gap.shown)) ? [{ id: ringOf(gap)!, circled: gap.shown, thinking: false, tone: 'wrong', ...(gap.id === picked ? { note: gap.note } : {}) }] : []))]
    : [
      ...(stage === 'wait' ? open!.lines : lines).flatMap(({ circled }, i): Ring[] => (circled && !(stage === 'tell' && draft.at === i) ? [{ id: ringId(circled, i), circled, thinking: false, tag: String(i + 1) }] : [])),
      ...(stage === 'tell' && draft.spot ? [{ id: ringId(draft.spot.circled, 'now'), circled: draft.spot.circled, raw: draft.spot.raw, thinking: false }] : []),
    ]

  return {
    on, stage, busy, lines, draft, missed, covered: on && stage === 'tell' && covered, open, last, before, gaps, picked, hearing, rings, goto, lost, declined, rounds: last?.no ?? 0,
    start: () => { setDeclined(false); if (lines.length > 0 && telling) { setOn(true); turn(firstPicture(lecture)) } else begin([]) },
    show: () => { setOn(true); if (gaps[0]) pick(gaps[0]) },
    close: () => { hush(); setOn(false); if (stage !== 'tell') setTelling(false) },
    decline: () => setDeclined(true),
    again: () => begin(last?.lines ?? [], gaps.find(({ shown }) => shown)?.shown?.at),
    point: (next) => { setMissed(next === null); if (next) setDraft((was) => ({ ...was, spot: next })) },
    write: (text) => setDraft((was) => ({ ...was, text })),
    unpoint: () => setDraft((was) => ({ ...was, spot: undefined })),
    add: () => { setLines(settled()); setDraft(EMPTY); setMissed(false) },
    // 手上写到一半的先放好，再去改别的
    change: (at) => { const kept = settled(); const line = kept[at]; if (line && draft.at !== at) { setLines(kept); setDraft({ text: line.text, at, ...(line.circled ? { spot: { circled: line.circled, raw: [] } } : {}) }); turn(line.circled?.at) } },
    drop: (at) => { setLines(lines.filter((_, i) => i !== at)); if (draft.at === at) setDraft(EMPTY); else if (draft.at !== undefined && draft.at > at) setDraft({ ...draft, at: draft.at - 1 }) },
    peek: () => setCovered(!covered),
    finish: () => { const all = settled(); if (all.length > 0) void send(all) },
    retry: () => { if (open) void send(open.lines) },
    pick,
    hear: (gap) => {
      hush()
      pick(gap)
      const says = gap.shown ? saysAbout(lecture, gap.shown.at) : []
      const next = (i: number): void => {
        const saying = says[i]
        if (saying === undefined) { hush(); return }
        setHearing({ id: gap.id, saying })
        quiet.current = speak(saying, () => next(i + 1))
      }
      next(0)
    },
  }
}
