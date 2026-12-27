/** 跟讲课共用一只钟。自己试时暂停讲课；继续听、退回或换一步，不把学生的实验值写回讲稿。 */
import type { ReactNode } from 'react'
import { useEffect, useId, useState } from 'react'
import { moments } from '../../../model/lecture/physics/moments.js'
import { checkModel, decimal, modelOf, reading, settings, stopTime, tuned } from '../../../model/lecture/physics/registry.js'
import { fluids } from '../../../model/lecture/physics/fluids.js'
import { mechanics } from '../../../model/lecture/physics/mechanics.js'
import { waves } from '../../../model/lecture/physics/waves.js'
import type { Params, PhysicsSpec, SceneProps } from '../../../model/lecture/physics/types.js'
import type { PhysicsAction } from '../../../model/lecture/types.js'
import type { Item } from '../fold.js'
import type { LecturePlayer } from '../player.js'
import { spot } from '../circle/spots.js'
import { useLocale } from '../text.js'
import { useProgress } from '../views/progress.js'
import { FluidsScene } from './fluids.js'
import { MechanicsScene } from './mechanics.js'
import { WavesScene } from './waves.js'
import { ExtraScene } from './extra.js'

export function LabScene(props: SceneProps): ReactNode {
  const Scene = Object.hasOwn(fluids, props.name) ? FluidsScene : Object.hasOwn(mechanics, props.name) ? MechanicsScene : Object.hasOwn(waves, props.name) ? WavesScene : ExtraScene
  return <Scene {...props} />
}

type LabItem = Extract<Item, { kind: 'physics' }>
export function PhysicsCard({ item, player, playing }: { item: LabItem; player: LecturePlayer; playing: boolean }): ReactNode {
  const zh = useLocale() === 'zh'
  const { action, moves } = item
  const last = moves.at(-1)
  const before = moves.slice(0, -1).reduce<PhysicsAction>((state, move) => tuned(state, move.action), action)
  const now = last ? tuned(before, last.action) : action
  const progress = useProgress(player, last?.beat ?? item.beat)
  const spec = modelOf(now.model)
  if (!spec || checkModel(now).length) return <p className="dt2-wb-muted">{zh ? '实验条件无法还原。' : 'Experiment settings unavailable.'}</p>
  const init = settings(spec, now)
  const end = stopTime(now, init, spec)
  const start = last && !last.action.params?.length ? stopTime(before, init, spec) : 0
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const clock = reduced || progress === 1 ? end : start + (end - start) * progress
  return <Experiment key={`${now.id}-${moves.length}`} name={now.model} spec={spec} initial={init} zh={zh}
    clock={clock} following={playing} moving={playing && !reduced && progress < 1 && start !== end} onPause={() => player.pause()} />
}

interface ExperimentProps {
  name: string
  spec: PhysicsSpec
  initial: Params
  zh: boolean
  clock: number
  following?: boolean
  moving?: boolean
  onPause?: () => void
  autoplay?: boolean
}
interface Trial { p: Params; t: number; running: boolean }
const clockText = (t: number, end: number): string => {
  const [factor, unit] = end < 0.001 ? [1e6, 'μs'] : end < 1 ? [1000, 'ms'] : [1, 's']
  return `${(factor * t).toFixed(2)} ${unit}`
}

export function Experiment({ name, spec, initial, zh, clock, following = false, moving = false, onPause, autoplay }: ExperimentProps): ReactNode {
  const uid = useId().replace(/:/g, '')
  const [own, setOwn] = useState<Trial | null>(() => autoplay ? { p: initial, t: 0, running: true } : null)
  const [slow, setSlow] = useState(false)
  const trial = following ? null : own
  const p = trial?.p ?? initial
  const t = trial?.t ?? clock
  const running = trial?.running ?? false
  const duration = spec.duration(p)
  const { metrics, formula, note } = spec.sample(p, t, zh)
  const title = zh ? spec.title : spec.en
  const stops = moments(name, p, duration)
  const tick = spec.illustrative ? `${Math.round(100 * t / duration)}%` : clockText(t, duration)
  const caption = `${title} · ${tick} · ${spec.controls.map((c) => `${zh ? c.label : c.en} ${p[c.key]} ${c.unit}`).join(', ')}`
  useEffect(() => { if (following) setOwn(null) }, [following])
  useEffect(() => {
    if (!running) return
    let id = 0, prev = performance.now()
    const rate = (spec.speed ?? 1) * (slow ? 0.25 : 1)
    const frame = (stamp: number): void => {
      const dt = Math.min(100, Math.max(0, stamp - prev)) * rate / 1000
      prev = stamp
      setOwn((state) => {
        if (!state?.running) return state
        const time = state.t + dt
        return { ...state, t: spec.loop ? time % duration : Math.min(duration, time), running: !!spec.loop || time < duration }
      })
      id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(id)
  }, [running, duration, spec, slow])

  function change(next: Trial): void {
    if (following) onPause?.()
    setOwn(next)
  }
  const playLabel = running || moving ? (zh ? '暂停' : 'Pause') : t >= duration ? (zh ? '重播' : 'Replay') : (zh ? '播放' : 'Play')
  return <section className="dt2-lab" data-model={name} aria-label={title}>
    <header>
      <div><strong {...spot('lab-title', title)}>{title}</strong>{zh && <small lang="en">{spec.en}</small>}</div>
      <button type="button" disabled={!trial && !slow} onClick={() => { setOwn(null); setSlow(false) }}>{onPause ? (zh ? '回到板书' : 'Restore lesson') : (zh ? '重置' : 'Reset')}</button>
    </header>
    <div className="dt2-lab-stage">
      <svg viewBox="0 0 640 320" role="img" aria-label={caption} fill="var(--lab-ink)" fontSize={18} {...spot('lab-view', caption, 'weak')}>
        <LabScene name={name} p={p} t={t} zh={zh} uid={uid} />
      </svg>
      <div className="dt2-lab-time">
        <button type="button" aria-label={playLabel} title={playLabel} onClick={() => {
          if (moving) { onPause?.(); return }
          change({ p, t: t >= duration ? 0 : t, running: !running })
        }}><svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true">
          {moving || running ? <path d="M5 4h3v12H5zm7 0h3v12h-3z" /> : t >= duration ? <path d="M4 6a7 7 0 1 1-1 7l2-1a5 5 0 1 0 1-5l3 2H2V2Z" /> : <path d="M5 3l12 7-12 7Z" />}
        </svg></button>
        <input type="range" aria-label={spec.illustrative ? (zh ? '示意进度' : 'Illustration progress') : (zh ? '实验时间' : 'Experiment time')} aria-valuetext={tick} min={0} max={duration} step="any" value={t}
          onChange={(e) => change({ p, t: +e.currentTarget.value, running: false })} />
        <span>{tick}</span>
        <button type="button" aria-pressed={slow} title={zh ? '自己播放时放慢到四分之一' : 'Quarter speed in replay'}
          onClick={() => { setSlow(!slow); if (!running) change({ p, t: t >= duration ? 0 : t, running: true }) }}>{zh ? '慢放' : 'Slow'}</button>
      </div>
    </div>
    {stops.length > 0 && <div className="dt2-lab-moments" role="group" aria-label={zh ? '关键时刻' : 'Key moments'}>
      {stops.map((m) => <button key={m.key} type="button" title={clockText(m.t, duration)}
        aria-pressed={!running && !moving && t === m.t} onClick={() => change({ p, t: m.t, running: false })}>{zh ? m.zh : m.en}</button>)}
    </div>}
    <div className="dt2-lab-metrics">{metrics.map((m, i) => {
      const label = zh ? m.label : m.en
      return <div key={i} {...spot(`lab-m${i}`, `${caption} · ${label} ${reading(m)} ${m.unit}`)}>
        <small>{label}</small><b>{reading(m)}</b> <span>{m.unit}</span>
      </div>
    })}</div>
    <div className="dt2-lab-controls">{spec.controls.map(({ key, label, en, min, max, step, unit }) => {
      const text = zh ? label : en
      const amount = `${decimal(p[key]!, 5)} ${unit}`
      return <label key={key}>
        <span {...spot(`lab-${key}`, `${text} ${amount}`)}>{text}<b>{amount}</b></span>
        <input type="range" aria-label={text} min={min} max={max} step={step} value={p[key]} aria-valuetext={amount}
          onChange={(e) => {
            const next = { ...p, [key]: +e.currentTarget.value }
            const again = t >= duration && !running && !spec.loop && typeof matchMedia === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches
            change({ p: next, t: again ? 0 : Math.min(t, spec.duration(next)), running: running || again })
          }} />
      </label>
    })}</div>
    <footer><b {...spot('lab-formula', formula)}>{formula}</b><span {...spot('lab-note', note)}>{note}</span></footer>
  </section>
}
