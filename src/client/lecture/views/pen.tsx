/**
 * 圈一下就问：板上盖一层看不见的玻璃，手在玻璃上画；松手认出圈住了什么，圈就收紧，描在那样东西身上。
 * 圈是照编号现找位置画的，窗口变了、字号换了、图自己动了，它都跟着走。
 */
import type { ReactNode, RefObject } from 'react'
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

import type { Circled, LectureView } from '../../../model/lecture/types.js'
import { Icon } from '../../ui/icons.js'
import { TutorFace } from '../../ui/tutor.js'
import { Line } from '../../ui/words.js'
import { boxesOf } from '../circle/read.js'
import { between, inkPath, loopAround, loopsAround, matched } from '../circle/shape.js'
import type { Box, Dot } from '../circle/shape.js'
import { rectOf } from '../circle/spots.js'
import type { PlayerView } from '../player.js'
import { useText } from '../text.js'
import { ease } from './progress.js'

/** 刚圈好、还没问出去的那一处。`raw` 是手画的那一笔，用来从它收紧成整齐的圈。 */
export interface Picked { readonly circled: Circled; readonly raw: readonly Dot[]; /** 不是圈的，是直接选中的字。 */ readonly quoted?: boolean }
/** 板上的一个圈。`answer`：回答它的是哪一段。换学习者来讲时：`tag` 是第几句，`tone` 是导师标的对错，`note` 写在圈旁边。 */
export interface Ring { readonly id: string; readonly circled: Circled; readonly raw?: readonly Dot[] | undefined; readonly thinking: boolean; readonly answer?: string | undefined; readonly tone?: 'right' | 'wrong' | undefined; readonly tag?: string | undefined; readonly note?: string | undefined; /** 学习者现在正指着它讲。 */ readonly now?: boolean | undefined; /** 大圈里另外的那几样。 */ readonly extra?: boolean | undefined }
/** 描在这一样板书上的圈。一个大圈圈住了好几样，每一样上各描一个；问号和小头像只跟着主要的那个。 */
export const ringsOn = (rings: readonly Ring[], at: string | undefined): Ring[] => rings.flatMap((ring) => {
  if (ring.circled.at === at) return [ring]
  const part = ring.circled.more?.find((one) => one.at === at)
  return part ? [{ ...ring, circled: { ...ring.circled, ...part }, raw: undefined, tag: undefined, note: undefined, extra: true }] : []
})

export const ringIdOf = ({ at, spots, more = [] }: Circled): string => [at, ...spots, ...more.flatMap((one) => [one.at, ...one.spots])].join('|')
/**
 * 该画哪几个圈：刚圈的、问出去还在等的、已经在板上回答过的。同一处只画一个，从圈好到答完都是它。
 * `running`：导师还在忙。它停下来却没在板上回答，圈就不再装作有人在看。
 */
export function ringsOf({ lecture, segments }: LectureView, view: PlayerView, picked: Picked | null, sent: boolean, running: boolean): Ring[] {
  const shown = new Set(view.beats.map(({ segment }) => segment.id))
  const rings = new Map<string, Ring>()
  for (const { id, circled, answeredHands } of segments) {
    if (!shown.has(id) && view.phase !== 'interrupted') continue
    const spots = answeredHands?.length ? answeredHands.flatMap(({ asked }) => (asked ? [asked] : [])) : circled ? [circled] : []
    for (const spot of spots) rings.set(ringIdOf(spot), { id: ringIdOf(spot), circled: spot, thinking: false, answer: shown.has(id) ? id : undefined })
  }
  if (lecture.asked && running) rings.set(ringIdOf(lecture.asked), { id: ringIdOf(lecture.asked), circled: lecture.asked, thinking: true })
  if (picked) rings.set(ringIdOf(picked.circled), { id: ringIdOf(picked.circled), circled: picked.circled, raw: picked.raw, thinking: sent })
  return [...rings.values()]
}

/** 收着笔的玻璃。画在滚动区上，所以滚轮照样能滚；两根手指是滚动，不是画。 */
export function Glass({ scroller, onStroke }: { readonly scroller: RefObject<HTMLElement | null>; readonly onStroke: (dots: readonly Dot[]) => boolean }): ReactNode {
  const ink = useRef<SVGPathElement | null>(null)
  const done = useRef(onStroke)
  done.current = onStroke
  useEffect(() => {
    const el = scroller.current
    if (!el) return undefined
    const fingers = new Map<number, Dot>()
    let dots: Dot[] = []
    let drawing: number | undefined
    const show = (): void => {
      const { left, top } = el.getBoundingClientRect()
      ink.current?.setAttribute('d', inkPath(dots.map(({ x, y }) => ({ x: x - left, y: y - top }))))
    }
    // 复述时允许抓住器材、播放或定格，空白和文字依然可以圈。普通插话保持整面冻结。
    const trying = (event: Event) => el.hasAttribute('data-retell') && event.target instanceof Element &&
      event.target.closest('.dt2-lab :is(.dt2-lab-drag,button,input,select,option,label)')
    const down = (event: PointerEvent): void => {
      if (trying(event)) return
      const at = { x: event.clientX, y: event.clientY }
      if (event.button !== 0 || at.x - el.getBoundingClientRect().left > el.clientWidth) return
      event.preventDefault()
      event.stopPropagation()
      fingers.set(event.pointerId, at)
      ink.current?.removeAttribute('data-lost')
      drawing = fingers.size > 1 ? undefined : event.pointerId
      dots = drawing === undefined ? [] : [at]
      if (drawing !== undefined) el.setPointerCapture?.(event.pointerId)
      show()
    }
    const move = (event: PointerEvent): void => {
      const last = fingers.get(event.pointerId)
      if (!last) return
      event.stopPropagation()
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      if (fingers.size > 1) el.scrollBy(0, (last.y - event.clientY) / fingers.size)
      if (drawing !== event.pointerId) return
      const all = event.getCoalescedEvents?.() ?? []
      for (const { clientX: x, clientY: y } of all.length > 0 ? all : [event]) {
        const end = dots.at(-1)
        if (!end || Math.hypot(x - end.x, y - end.y) > 1.5) dots.push({ x, y })
      }
      show()
    }
    const up = (event: PointerEvent): void => {
      if (!fingers.delete(event.pointerId)) return
      event.stopPropagation()
      if (drawing !== event.pointerId) return
      drawing = undefined
      // 没圈到东西，这一笔留一下再淡掉，看得出自己画了哪
      if (event.type === 'pointercancel' || done.current(dots)) { dots = []; show() } else ink.current?.setAttribute('data-lost', '')
    }
    // 圈的时候，板上的按钮、链接和能拖的图都先不响应
    const still = (event: Event): void => { if (trying(event)) return; event.preventDefault(); event.stopPropagation() }
    const on = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['click', still]] as unknown as [string, EventListener][]
    for (const [type, listener] of on) el.addEventListener(type, listener, true)
    return () => { for (const [type, listener] of on) el.removeEventListener(type, listener, true) }
  }, [scroller])
  return <svg className="dt2-wb-ink" aria-hidden="true"><path ref={ink} className="dt2-wb-loop" /></svg>
}

const still = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches
const SETTLE = 340

function Loop({ box, raw }: { readonly box: Box; readonly raw: readonly Dot[] | undefined }): ReactNode {
  const path = useRef<SVGPathElement | null>(null)
  const { x, y, w, h } = box
  const tidy = useMemo(() => loopAround({ x, y, w, h }), [x, y, w, h])
  // 收紧的时候那样东西也可能在动，总是朝它现在的位置收
  const goal = useRef(tidy)
  goal.current = tidy
  // 松手那一下：从手画的样子收成整齐的圈
  useLayoutEffect(() => {
    if (!raw?.length || still()) return undefined
    const from = matched(raw, tidy)
    const start = performance.now()
    let frame = 0
    const step = (now: number): void => {
      const part = Math.min(1, Math.max(0, (now - start) / SETTLE))
      path.current?.setAttribute('d', inkPath(between(from, goal.current, ease(part))))
      if (part < 1) frame = requestAnimationFrame(step)
    }
    step(start)
    return () => cancelAnimationFrame(frame)
  }, [])
  return <path ref={path} className="dt2-wb-loop" data-small={h < 34 ? '' : undefined} d={inkPath(tidy)} />
}

interface Shot { readonly w: number; readonly h: number; readonly rings: ReadonlyMap<string, { readonly boxes: readonly Box[]; readonly raw: readonly Dot[] | undefined }> }
const round = (value: number): number => Math.round(value * 2) / 2

/** 描在一样板书上的几个圈。放在那样板书里面，图停在边上不动时，圈也不动。 */
export function Rings({ rings, flash, onAnswer }: { readonly rings: readonly Ring[]; readonly flash: { readonly id: string; readonly n: number } | null; readonly onAnswer: (segmentId: string) => void }): ReactNode {
  const copy = useText()
  const svg = useRef<SVGSVGElement | null>(null)
  const [shot, setShot] = useState<Shot | null>(null)
  const ids = rings.map(({ id }) => id).join('\n')
  useLayoutEffect(() => {
    const el = svg.current
    const item = el?.parentElement
    if (!el || !item) return undefined
    let last = ''
    const measure = (): void => {
      const own = rectOf(item)
      const inside = ({ x, y, w, h }: Box): Box => ({ x: round(x - own.x), y: round(y - own.y), w: round(w), h: round(h) })
      const next: Shot = { w: round(own.w), h: round(own.h), rings: new Map(rings.map(({ id, circled, raw }) => [id, { boxes: loopsAround(boxesOf(item, circled.spots)).map(inside), raw: raw?.map(({ x, y }) => ({ x: x - own.x, y: y - own.y })) }])) }
      const key = JSON.stringify([next.w, next.h, [...next.rings.values()].map(({ boxes }) => boxes)])
      if (key === last) return
      last = key
      setShot(next)
    }
    measure()
    let frame = 0
    const later = (): void => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure) }
    const resized = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(later)
    resized?.observe(item)
    // 图上的东西会动（学习者拖了原子、换了接法），圈跟着它
    const changed = new MutationObserver((records) => { if (records.some(({ target }) => !el.contains(target))) later() })
    changed.observe(item, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['d', 'cx', 'cy', 'x', 'y', 'transform', 'class', 'style', 'width', 'height'] })
    return () => { cancelAnimationFrame(frame); resized?.disconnect(); changed.disconnect() }
  }, [ids])
  const share = (value: number, all = 1): string => `${(value / (all || 1)) * 100}%`
  return (
    <>
      <svg ref={svg} className="dt2-wb-rings" viewBox={shot ? `0 0 ${shot.w || 1} ${shot.h || 1}` : undefined} preserveAspectRatio="none" aria-hidden="true">
        {/* 照编号找位置：刚换了一处圈、还没量好的那一下，不画，免得圈落在上一处 */}
        {rings.map(({ id, thinking, answer, tone, now }) => (
          <g key={id} data-now={now ? '' : undefined} data-dt2-wb-ring={tone ?? (thinking ? 'thinking' : answer ? 'answered' : 'new')}>
            <g key={flash?.id === id ? flash.n : 0} data-flash={flash?.id === id ? '' : undefined}>{shot?.rings.get(id)?.boxes.map((box, n) => <Loop key={n} box={box} raw={n === 0 ? shot.rings.get(id)!.raw : undefined} />)}</g>
          </g>
        ))}
      </svg>
      {rings.map(({ id, tone, tag, note }) => {
        const box = shot?.rings.get(id)?.boxes.at(-1)
        if (!box || !shot || (!tone && !tag)) return null
        return (
          <Fragment key={id}>
            <span className="dt2-wb-ring-tag" data-tone={tone} style={{ left: share(box.x, shot.w), top: share(box.y, shot.h) }} aria-hidden="true">{tag ?? <Icon name={tone === 'right' ? 'check' : 'edit'} size={12} />}</span>
            {/* 圈靠右边时，字条往左让，不伸到白板外面去 */}
            {note && <span className="dt2-wb-ring-note" data-dt2-wb-note="" data-side={box.x > shot.w / 2 ? 'right' : 'left'} style={{ top: share(box.y + box.h + 12, shot.h), ...(box.x > shot.w / 2 ? { right: share(Math.max(0, shot.w - box.x - box.w), shot.w) } : { left: share(Math.max(0, box.x), shot.w) }) }}><Line text={note} /></span>}
          </Fragment>
        )
      })}
      {rings.map(({ id, thinking, answer, extra }) => {
        const box = shot?.rings.get(id)?.boxes[0]
        if (!box || extra || (!thinking && !answer)) return null
        // 右下角：公式的指数、旁边的标签多半在上面，不挡着
        const style = { left: share(box.x + box.w + 5, shot.w), top: share(box.y + box.h + 4, shot.h) }
        // 等回答时，导师凑过来看着那一处；答完留一个小问号，点它就翻到回答
        return thinking
          ? <span key={id} className="dt2-wb-ring-look" style={style}><TutorFace size={26} mood="think" /></span>
          : <button key={id} type="button" className="dt2-wb-ring-mark" style={style} data-dt2-wb-act="ring-answer" aria-label={copy.circleAnswer} title={copy.circleAnswer} onClick={() => onAnswer(answer!)}>?</button>
      })}
    </>
  )
}
