/** 跟讲课共用一只钟。自己试时暂停讲课；继续听、退回或换一步，不把学生的实验值写回讲稿。 */
import type { ReactNode } from 'react'
import { useEffect, useId, useState } from 'react'
import { Position, PositionTrial } from '../experiment/position.js'
import type { Comparison } from '../experiment/position.js'
import type { Turn } from '../views/guess.js'
import { focusOf, givens, markPrompt } from './focus.js'
import { positionText, scaleOf } from '../../../model/lecture/physics/prediction.js'
import { handleHint, observation } from './observe.js'
import { TutorFace } from '../../ui/tutor.js'
import { Icon } from '../../ui/icons.js'
import { useLabRoom } from './room.js'
import { Hand, onScale, snapToScale } from './drag.js'
import type { Hands } from './drag.js'
import { moments } from '../../../model/lecture/physics/moments.js'
import { checkModel, decimal, modelOf, reading, settings, stopTime, tuned } from '../../../model/lecture/physics/registry.js'
import { fluids } from '../../../model/lecture/physics/fluids.js'
import { mechanics } from '../../../model/lecture/physics/mechanics.js'
import { waves } from '../../../model/lecture/physics/waves.js'
import type { Control, Params, PhysicsSpec, SceneProps } from '../../../model/lecture/physics/types.js'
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
export function PhysicsCard({ item, player, playing, frozen, turn, follow }: { follow: boolean; item: LabItem; player: LecturePlayer; playing: boolean; frozen: boolean; turn: Turn }): ReactNode {
  const zh = useLocale() === 'zh'
  const { action, moves } = item
  const last = moves.at(-1)
  const before = moves.slice(0, -1).reduce<PhysicsAction>((state, move) => tuned(state, move.action), action)
  const now = last ? tuned(before, last.action) : action
  const beat = last?.beat ?? item.beat
  const progress = useProgress(player, beat)
  const paused = frozen || !!player.parkedAt(beat)
  const spec = modelOf(now.model)
  if (!spec || checkModel(now).length) return <p className="dt2-wb-muted">{zh ? '实验条件无法还原。' : 'Experiment settings unavailable.'}</p>
  const init = settings(spec, now)
  const end = stopTime(now, init, spec)
  // 回到较早一刻就重演到那里。倒着放会让速度箭头与运动方向相反。
  const prior = last && !last.action.params?.length ? stopTime(before, init, spec) : 0
  const start = prior <= end ? prior : 0
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const arrived = reduced || progress === 1 || player.durationOf(beat) === 0
  // 先猜时强制使用初态。即使系统选择了减弱动态，也不能先显示最后一帧。
  const clock = turn.waiting ? 0 : arrived ? end : start + (end - start) * progress
  const focus = focusOf(now, player.getView().beats[beat]?.step.say ?? '')
  const render = (comparison?: Comparison): ReactNode => <Experiment key={`${now.id}-${moves.length}`} name={now.model}
    spec={spec} initial={init} zh={zh} clock={clock} focus={focus} comparison={comparison} following={playing && !paused}
    inView={follow && player.getView().active === beat && !!focus} frozen={paused} moving={playing && !paused && !arrived && start !== end} onPause={() => player.pause()} />
  const axis = now.guess && scaleOf(now.model, init)
  if (!axis || (!turn.waiting && !turn.guess)) return render()
  return <PositionTrial action={now} turn={turn} axis={axis} arrived={arrived} frozen={paused} timed={now.at === 5 || now.at === 'five'}
    {...markPrompt(now.model, zh, now.at === 5 || now.at === 'five')} tag={zh ? '对照' : 'Compare'}
    describe={v => (zh ? '你标在 ' : 'Your mark · ') + positionText(now.model, v, zh, init.fluid)}>{render}</PositionTrial>
}

interface ExperimentProps {
  name: string
  spec: PhysicsSpec
  initial: Params
  zh: boolean
  clock: number
  inView?: boolean
  following?: boolean
  moving?: boolean
  frozen?: boolean
  onPause?: () => void
  autoplay?: boolean
  prompt?: string
  focus?: string | undefined
  comparison?: Comparison | undefined
}
interface Trial { p: Params; t: number; running: boolean; goal?: number }
const clockText = (t: number, end: number): string => {
  const [factor, unit] = end < 0.001 ? [1e6, 'μs'] : end < 1 ? [1000, 'ms'] : [1, 's']
  return `${(factor * t).toFixed(2)} ${unit}`
}

/** 第一次只拿出跟这次观察最有关的一把尺；其余条件不改值。 */
const first: Record<string, string> = {
  heat: 'mass', gas: 'volume', phase: 'power', spring: 'amplitude', collision: 'restitution',
  lever: 'arm', interference: 'phase', field: 'probe', magnetic: 'field', induction: 'frequency',
}
type Drawer = 'time' | 'values'
const lessMotion = (): boolean => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (n: number, max: number): number => Math.min(max, Math.max(0, n))
const rail = (fraction: number) => ({ '--dt2-lab-progress': `${100 * fraction}%` }) as React.CSSProperties

function Ruler({ c, n, zh, visible, onSlide }: { c: Control; n: number; zh: boolean; visible: boolean; onSlide: (n: number) => void }): ReactNode {
  const label = zh ? c.label : c.en
  const amount = amountOf(c, n)
  // 给最长读数留出位置。从 950 调到 1000 时，尺子不能在指尖下突然变短。
  const places = Math.max(...[c.step, c.min, c.max].map((v) => String(v).split('.')[1]?.length ?? 0))
  const width = Math.max(Math.abs(c.min), Math.abs(c.max)).toFixed(places)
  const reserve = `${c.min < 0 ? '-' : ''}${width} ${c.unit}`.trim()
  return <div className="dt2-lab-ruler" hidden={!visible}>
    {/* 原生 range 会偷偷把 1030 改成 1050。题面不在格上时保留原数，只有人动尺子才吸附。 */}
    <input type="range" aria-label={label} min={c.min} max={c.max} step={onScale(c, n) ? c.step : 'any'} value={n} aria-valuetext={amount}
      style={rail((n - c.min) / (c.max - c.min))} onChange={(e) => onSlide(snapToScale(c, +e.currentTarget.value))}
      onKeyDown={(e) => {
        const dx = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : 0
        if (!dx) return
        e.preventDefault()
        e.stopPropagation()
        onSlide(snapToScale(c, n + dx * c.step, dx))
      }} />
    <b data-reserve={reserve} {...spot(`lab-${c.key}`, `${label} ${amount}`)}>{amount}</b>
  </div>
}

function amountOf(c: Control, n: number): string {
  return `${decimal(n, 5)}${c.unit === '°' || !c.unit ? '' : ' '}${c.unit}`
}

// 细窄白板上别把数值和单位拆到两行。保留原文本给圈选和朗读。
const withUnits = (line: string): ReactNode => line.split(/([-+−]?\d+(?:\.\d+)? (?:kg\/m³|m\/s²|m\/s|km\/s|N\/C|N·m|kg·m\/s|cm|°C|Hz|kg|km|kPa|mWb|mV|mA|eV|mT|nm|ms|min|m|g|L|s|N|J|V|K)(?![A-Za-z]))/g)
  .map((text, i) => i % 2 ? <span className="dt2-lab-number" key={i}>{text}</span> : text)

export function Experiment({ name, spec, initial, zh, clock, inView = false, following = false, frozen = false, moving = false, onPause, autoplay, prompt, focus: topic, comparison }: ExperimentProps): ReactNode {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const [own, setOwn] = useState<Trial | null>(() => autoplay && !lessMotion() ? { p: initial, t: clock, running: true } : null)
  const [slow, setSlow] = useState(false)
  const [drawer, open] = useState<Drawer | null>(null)
  const [touched, touch] = useState(false)
  const [opening, defer] = useState(false)
  const [selected, choose] = useState(first[name] ?? spec.controls[0]!.key)
  const locked = comparison !== undefined && comparison.marker.phase !== 'done'
  const trial = following || locked ? null : own
  const p = trial?.p ?? initial
  const t = trial?.t ?? clock
  const running = !frozen && (trial?.running ?? false)
  const stepping = running && trial?.goal !== undefined
  const exploring = (!!trial && !opening) || !onPause
  const comparing = exploring ? undefined : comparison
  const { frame, compact } = useLabRoom(inView || exploring || !!comparing, frozen)
  const duration = Math.max(spec.duration(p), name === 'buoyancy' && initial === p ? clock : 0)
  const { metrics, formula, note } = spec.sample(p, t, zh)
  const title = zh ? spec.title : spec.en
  const stops = moments(name, p, duration)
  const tick = spec.illustrative ? `${Math.round(100 * t / duration)}%` : clockText(t, duration)
  const caption = `${title} · ${tick} · ${spec.controls.map((c) => `${zh ? c.label : c.en} ${p[c.key]} ${c.unit}`).join(', ')}`
  const main = spec.controls.find((c) => c.key === selected) ?? spec.controls[0]!
  useEffect(() => {
    if (frozen) setOwn((state) => state?.running ? { p: state.p, t: state.t, running: false } : state)
  }, [frozen])
  useEffect(() => { if (following) { setOwn(null); open(null); setSlow(false); touch(false); defer(false) } }, [following])
  useEffect(() => {
    if (!running) return
    let id = 0, prev = performance.now()
    const rate = Math.max(spec.speed ?? 1, name === 'buoyancy' ? duration / 10 : 0) * (slow || stepping ? 0.25 : 1)
    const frame = (stamp: number): void => {
      const dt = Math.min(100, Math.max(0, stamp - prev)) * rate / 1000
      prev = stamp
      setOwn((state) => {
        if (!state?.running) return state
        const time = state.t + dt
        if (state.goal !== undefined && time >= state.goal) return { p: state.p, t: state.goal, running: false }
        return { ...state, t: spec.loop ? time % duration : Math.min(duration, time), running: !!spec.loop || time < duration }
      })
      id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(id)
  }, [running, name, duration, spec, slow, stepping])

  function change(next: Trial): void {
    if (frozen) return
    if (following) onPause?.()
    setOwn(next)
  }
  const stop = (time: number): void => change({ p, t: clamp(time, duration), running: false })
  const hands: Hands = { zh, controls: spec.controls, p, t, duration, tick, change(key, n, at, gesture) {
    if (!Number.isFinite(n)) return
    // 按住器材的过程中不展开工具栏，否则手指还没动，纸面就挪了位置。
    if (gesture === 'hold') { if (!exploring) defer(true); stop(t); return }
    if (gesture !== 'move') defer(false)
    if (gesture === 'cancel') { stop(t); return }
    if (gesture === 'drop') touch(true)
    if (key === 'time') { stop(n); return }
    const c = spec.controls.find((c) => c.key === key)
    if (!c) return
    const next = { ...p, [key]: n === p[key] ? n : snapToScale(c, n) }
    if (gesture === 'drop') choose(key)
    const end = spec.duration(next)
    const release = (at === 'release' || at === 'opposite') && gesture === 'drop'
    const time = at === 'end' ? end : at === 'keep' ? Math.min(t, end) : at === 'opposite' ? end / 2 : 0
    change({ p: next, t: time, running: release && !lessMotion() })
  } }
  const ruler = (c: Control): ReactNode => <Ruler key={c.key} visible={main === c} c={c} n={p[c.key]!} zh={zh} onSlide={(n) => {
    touch(true)
    const next = { ...p, [c.key]: n }
    // 定格在末尾时，调完条件仍看新条件的末尾，方便直接比较两次结果。
    const end = spec.duration(next)
    change({ p: next, t: t === duration ? end : Math.min(t, end), running })
  }} />
  const restore = !exploring ? (zh ? '自己试试' : 'Try it') : onPause ? (zh ? '回到板书' : 'Restore lesson') : (zh ? '重置' : 'Reset')
  const playLabel = running || moving ? (zh ? '暂停' : 'Pause') : t >= duration ? (zh ? '重播' : 'Replay') : (zh ? '播放' : 'Play')
  const view = following ? null : drawer
  const feedback = stepping ? (zh ? '看蓝箭头往右移。红绳结也往右走了吗？' : 'The blue arrow moves right. Does the knot follow it?')
    : touched ? observation(name, p, t, metrics, running, zh) : prompt ?? (exploring ? handleHint(name, p, zh) : undefined)
  const seek = (time: number): void => { touch(true); stop(time) }
  const focus = stops.findIndex((m) => !running && Math.abs(m.t - t) < 1e-10)
  const cue = name === 'wave' ? stops[(focus + 1) % 3] : undefined
  const advance = (): void => {
    if (!cue) return
    if (trial?.goal !== undefined) { seek(trial.goal); return }
    if (cue.key === 'crest' || lessMotion()) { seek(cue.t); return }
    touch(true)
    // 真正放慢同一只钟，任意一帧都可以暂停或圈出来。终点按原值精确停住。
    change({ p, t, goal: cue.t, running: true })
  }
  const toggle = (key: Drawer, label: string, icon: 'clock' | 'book'): ReactNode =>
    <button type="button" className="dt2-btn dt2-btn-quiet dt2-lab-switch" title={label} aria-label={label}
      aria-expanded={view === key} aria-controls={`${uid}-${key}`}
      onClick={() => { if (following) stop(t); open(view === key ? null : key) }}>
      <Icon name={icon} /><span>{label}</span>
    </button>
  return <section className="dt2-lab" data-model={name} aria-label={title} data-following={following || undefined}
    data-prediction={comparing?.marker.phase} data-lesson={onPause ? (exploring ? 'try' : 'watch') : undefined}
    onKeyDown={(e) => { if (e.key === 'Escape' && view) { e.stopPropagation(); open(null) } }}>
    <header>
      <div {...spot('lab-title', title)}><strong>{title}</strong>{zh && <small lang="en">{spec.en}</small>}</div>
      {!locked && <button type="button" className="dt2-btn dt2-btn-quiet" aria-label={restore} title={restore} disabled={frozen || (exploring && !trial && !slow)}
        onClick={() => {
          if (!exploring) { stop(t); return }
          setOwn(null); setSlow(false); open(null); touch(false); choose(first[name] ?? spec.controls[0]!.key)
        }}><Icon name={exploring ? 'refresh' : 'hand'} size={17} /><span>{restore}</span></button>}
    </header>
    {comparing && <div className="dt2-lab-givens">{withUnits(givens(name, initial, zh, name === 'buoyancy' && comparison?.marker.timed === true))}</div>}
    <div className="dt2-lab-stage" ref={frame}>
      <svg viewBox={compact ? '0 0 400 400' : '0 0 640 320'} role="group" aria-label={caption} fill="var(--lab-ink)"
        strokeLinecap="round" strokeLinejoin="round" fontSize={18} {...spot('lab-view', caption, 'weak')}>
        <Position.Provider value={comparing?.marker ?? null}>
          <Hand.Provider value={frozen || locked ? null : hands}>
            <LabScene name={name} p={p} t={t} zh={zh} uid={uid} compact={compact} still={!running && !moving} focus={exploring ? undefined : topic} />
          </Hand.Provider>
        </Position.Provider>
      </svg>
    </div>
    <div className="dt2-lab-below">
    {comparing ? <div className="dt2-lab-compare">{comparing.panel}</div> :
    <div className="dt2-lab-tools" hidden={!exploring}>
      <div className="dt2-lab-time">
        <input type="range" aria-label={spec.illustrative ? (zh ? '示意进度' : 'Illustration progress') : (zh ? '实验时间' : 'Experiment time')}
          title={tick} aria-valuetext={tick} min={0} max={duration} step="any" value={t} style={rail(t / duration)}
          onChange={(e) => seek(+e.currentTarget.value)} />
      </div>
      {feedback && <div className="dt2-lab-observation" data-guide={prompt ? '' : undefined}>
        {prompt && <TutorFace size={40} />}
        <span {...spot('lab-observation', feedback)}>{withUnits(feedback)}</span>
      </div>}
      <div className="dt2-lab-controls">
        <button type="button" className="dt2-btn dt2-lab-play" aria-label={playLabel} title={playLabel} onClick={() => {
          if (moving) { stop(t); return }
          change({ p, t: !running && t >= duration ? 0 : t, running: !running })
        }}><Icon name={moving || running ? 'pause' : t >= duration ? 'refresh' : 'play'} size={21} /></button>
        <div className="dt2-lab-settings">
          <label className="dt2-lab-pick">
            <span>{zh ? main.label : main.en}</span>
            {spec.controls.length > 1 && <><Icon name="forward" size={15} />
              <select value={main.key} aria-label={zh ? '选择实验条件' : 'Choose a variable'} onChange={(e) => choose(e.currentTarget.value)}>
                {spec.controls.map((c) => <option key={c.key} value={c.key}>{zh ? c.label : c.en}　{amountOf(c, p[c.key]!)}</option>)}
              </select>
            </>}
          </label>
          {spec.controls.map(ruler)}
        </div>
        <div className="dt2-lab-switches">
          {cue && <button type="button" className="dt2-btn dt2-btn-quiet dt2-lab-step" onClick={advance}>
            {stepping ? (zh ? '直接看结果' : 'Skip ahead') : cue.key === 'crest' ? (zh ? '停在波峰' : 'To crest') : (zh ? '走 ¼ 周期' : 'Step ¼ cycle')}<Icon name="forward" size={15} />
          </button>}
          {toggle('time', zh ? '回看' : 'Replay controls', 'clock')}
          {toggle('values', zh ? '读数' : 'Readings', 'book')}
        </div>
      </div>
      <div className="dt2-lab-drawer dt2-lab-moments" id={`${uid}-time`} hidden={view !== 'time'}>
        <span>{tick}</span>
        <button type="button" className="dt2-btn dt2-btn-quiet" aria-pressed={stepping || slow} disabled={stepping} title={zh ? '自己播放时放慢到四分之一' : 'Quarter speed in replay'}
          onClick={() => { setSlow(!slow); if (!running) change({ p, t: t >= duration ? 0 : t, running: true }) }}>{zh ? '慢放' : 'Slow'} ¼×</button>
        {stops.map((m) => <button key={m.key} type="button" className="dt2-btn dt2-btn-quiet" title={clockText(m.t, duration)}
          aria-pressed={!running && !moving && Math.abs(t - m.t) < 1e-10} onClick={() => seek(m.t)}>{zh ? m.zh : m.en}</button>)}
      </div>
      {exploring && view === 'values' && <div className="dt2-lab-drawer dt2-lab-notes" id={`${uid}-values`} hidden={view !== 'values'}>
        <div className="dt2-lab-metrics">{metrics.map((m, i) => {
          const label = zh ? m.label : m.en
          return <span key={i} {...spot(`lab-m${i}`, `${caption} · ${label} ${reading(m)} ${m.unit}`)}>
            {label} <b>{reading(m)} {m.value !== '—' && m.unit}</b>
          </span>
        })}</div>
        <b {...spot('lab-formula', formula)}>{formula}</b><div {...spot('lab-note', note)}>{withUnits(note)}</div>
      </div>}
    </div>}
    </div>
  </section>
}
