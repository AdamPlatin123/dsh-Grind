/** 开口讲的时候：开麦克风、停下来、一段段等字出来。麦克风只在学习者点了以后才开；收起面板、切走窗口就停。 */
import type { MutableRefObject } from 'react'
import { useEffect, useRef, useState } from 'react'

import { EarError } from '../hear/ear.js'
import type { Ear, EarKind, EarOffer, EarTrouble, Hearing } from '../hear/ear.js'

/** 这么久没出声，就给一句提示。 */
const STUCK_MS = 7000

export interface Talk {
  /** 能怎么听。还没问到时是空的。 */
  readonly offer: EarOffer | null
  readonly ear: Ear | undefined
  readonly state: 'off' | 'opening' | 'on' | 'closing'
  readonly speaking: boolean
  readonly stuck: boolean
  /** 还有几段没变成字。 */
  readonly pending: number
  readonly trouble: EarTrouble | null
  /** 刚才那一段没听出字来。 */
  readonly unheard: boolean
  /** 音量写在这个元素的 `--level` 上，一秒十几次，不惊动别的界面。 */
  readonly meter: MutableRefObject<HTMLElement | null>
  readonly choose: (kind: EarKind) => void
  readonly open: () => void
  readonly stop: () => Promise<boolean>
  readonly retry: () => void
}
export interface TalkInside extends Talk {
  /** 从现在起说的话记在哪一处名下。 */
  readonly mark: (tag: number) => void
  readonly drop: () => void
}

/** 开一次麦克风攒下的几段。`left`：还有几段没变成字。 */
interface Batch { hearing?: Hearing; left: number }
const NONE: EarOffer = { ears: [] }

export function useTalk({ ears, wanted, onText }: { readonly ears: (() => Promise<EarOffer>) | undefined; readonly wanted: boolean; readonly onText: (text: string, tag: number) => void }): TalkInside {
  const [offer, setOffer] = useState<EarOffer | null>(null)
  const [kind, setKind] = useState<EarKind | null>(null)
  const [state, setState] = useState<Talk['state']>('off')
  const [speaking, setSpeaking] = useState(false)
  const [stuck, setStuck] = useState(false)
  const [pending, setPending] = useState(0)
  const [trouble, setTrouble] = useState<EarTrouble | null>(null)
  const [unheard, setUnheard] = useState(false)
  const meter = useRef<HTMLElement | null>(null)
  const tag = useRef(0)
  /** 正在用的那一次；和所有还有字没转完的几次。 */
  const live = useRef<Hearing | null>(null)
  const batches = useRef<Batch[]>([])
  const turn = useRef(0)
  const text = useRef(onText)
  text.current = onText

  const total = (): number => batches.current.reduce((sum, { left }) => sum + left, 0)
  const reset = (): void => { setSpeaking(false); setStuck(false); meter.current?.style.setProperty('--level', '0') }
  const drop = (): void => {
    turn.current += 1
    for (const { hearing } of batches.current) hearing?.drop()
    live.current = null
    batches.current = []
    setPending(0); setTrouble(null); setUnheard(false); setState('off'); reset()
  }
  useEffect(() => () => { turn.current += 1; for (const { hearing } of batches.current) hearing?.drop() }, [])

  useEffect(() => {
    if (!wanted || !ears) return undefined
    let on = true
    setOffer(null)
    ears().then((next) => { if (on) setOffer(next) }, () => { if (on) setOffer({ ears: [], lack: 'unknown' }) })
    return () => { on = false }
  }, [wanted, ears])

  // 安静了一阵：给一句提示
  useEffect(() => {
    setStuck(false)
    if (state !== 'on' || speaking) return undefined
    const timer = setTimeout(() => setStuck(true), STUCK_MS)
    return () => clearTimeout(timer)
  }, [state, speaking])
  useEffect(() => {
    if (!unheard) return undefined
    const timer = setTimeout(() => setUnheard(false), 5000)
    return () => clearTimeout(timer)
  }, [unheard])

  const ear = offer?.ears.find((one) => one.kind === kind) ?? offer?.ears[0]
  /** 停下来，等说过的都变成字。全都好了才是 true。 */
  const stop = async (): Promise<boolean> => {
    const own = live.current
    if (!own) { turn.current += 1; setState('off'); return total() === 0 }
    live.current = null
    setState('closing')
    reset()
    await own.stop()
    if (!live.current) setState('off')
    return total() === 0
  }
  const open = async (): Promise<void> => {
    if (!ear || live.current || state === 'opening') return
    const mine = (turn.current += 1)
    setTrouble(null); setUnheard(false); setState('opening')
    const batch: Batch = { left: 0 }
    batches.current = [...batches.current.filter(({ left }) => left > 0), batch]
    let loud = false
    try {
      const got = await ear.open(tag.current, {
        onLevel: (level, now) => {
          if (mine !== turn.current) return
          meter.current?.style.setProperty('--level', level.toFixed(2))
          if (now !== loud) { loud = now; setSpeaking(now); if (now) setUnheard(false) }
        },
        onText: (words, at) => { if (words) text.current(words, at); else setUnheard(true) },
        onPending: (count) => { batch.left = count; setPending(total()) },
        onTrouble: (what) => { setTrouble(what); if (mine === turn.current) void stop() },
      })
      // 等麦克风的时候学习者已经不要了
      if (mine !== turn.current) { got.drop(); return }
      batch.hearing = got
      live.current = got
      got.mark(tag.current)
      setState('on')
    } catch (error) {
      if (mine !== turn.current) return
      setTrouble(error instanceof EarError ? error.trouble : 'failed')
      setState('off')
    }
  }
  const retry = (): void => { setTrouble(null); for (const { hearing, left } of batches.current) if (left > 0) hearing?.retry() }

  // 切到别的窗口、最小化了：不在后台偷偷听
  const quiet = useRef(stop)
  quiet.current = stop
  useEffect(() => {
    if (state !== 'on') return undefined
    const hide = (): void => { if (document.hidden) void quiet.current() }
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [state])

  return {
    offer: ears ? offer : NONE, ear, state, speaking, stuck, pending, trouble, unheard, meter,
    choose: setKind, open: () => { retry(); void open() }, stop, retry, drop,
    mark: (next) => { tag.current = next; live.current?.mark(next) },
  }
}
