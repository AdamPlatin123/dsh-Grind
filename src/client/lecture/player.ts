/**
 * 白板播放器：决定现在讲哪一步、动作演到哪、什么时候停。不碰 DOM，时间由外面的 `tick` 推进，所以能直接测。
 *
 * 几条规则：
 * - 话开口了才动笔；语音 1.5 秒没开口就先画，不干等。
 * - 圈字等说到那几个字才圈。
 * - 话说完、画也画完，才算这一步结束。
 * - 每一段讲完都停下，由学习者点「接着讲」。
 * - 插话时记住停在哪一句；答完由学习者点一下，从那一句的开头接着讲。听回答时又插话，就一层层退回来。
 * - 问题发出去以后才等回答，而且只认新来的那一份：还在打字时，别的回答到了也不抢话。
 */
import { actionMs, sentencesOf, speechMs } from '../../model/lecture/timing.js'
import type { Cursor, Segment } from '../../model/lecture/types.js'
import { orderBeats } from './order.js'
import type { Beat } from './order.js'
import { silentVoice } from './voice.js'
import type { Voice } from './voice.js'

export type Phase =
  | 'empty' | 'ready' | 'playing' | 'paused' | 'asking'
  | 'interrupted' | 'answered' | 'part-end' | 'done'
export type Pace = 'flow' | 'step'

export interface PlayerView {
  readonly phase: Phase
  /** 已经上板的步子。 */
  readonly beats: readonly Beat[]
  /** 正在讲（或刚讲完）的那一步。 */
  readonly active: number
  readonly caption: string
  /** 下一段课已经备好。 */
  readonly hasNext: boolean
  /** 接下来是一份还没讲的回应：离开的时候导师回好了。 */
  readonly answerNext: boolean
  readonly pace: Pace
  readonly rate: number
  readonly silent: boolean
}

export interface PlayerHooks {
  /** 开始讲新的一步，用来告诉导师讲到哪了。 */
  readonly onCursor?: (cursor: Cursor) => void
  readonly onAnchor?: (segmentId: string, anchor: string) => void
  /** 语音引擎用不了，已经换成无声。 */
  readonly onVoiceFail?: () => void
}

const GAP_MS = 450
const GATE_MS = 1500

interface Breakpoint { readonly key: string; readonly sentence: number; readonly finished: boolean; readonly phase: Phase }

export class LecturePlayer {
  #segments: readonly Segment[] = []
  #anchors = new Map<string, string>()
  #order: Beat[] = []
  #shown = 0
  #active = -1
  #phase: Phase = 'empty'
  #pace: Pace = 'flow'
  #rate = 1
  #voice: Voice = silentVoice
  #instant = false
  #hooks: PlayerHooks
  #breaks: Breakpoint[] = []
  /** 问题或者答案发出去时，板上已经有哪些段落。没有就是不在等回应。 */
  #sent: ReadonlySet<string> | undefined

  // 当前这一步的进度
  #sentences: string[] = []
  #sentence = 0
  #sentenceMs = 0
  #heard = 0
  #speechDone = true
  #finished = true
  #live = false
  #drawing = false
  #waited = 0
  #rest = 0
  #elapsed = Infinity
  #duration = 0
  #stopVoice: () => void = () => {}

  #view: PlayerView
  #listeners = new Set<() => void>()
  #frames = new Set<() => void>()

  constructor(hooks: PlayerHooks = {}) {
    this.#hooks = hooks
    this.#view = this.#snapshot()
  }

  readonly subscribe = (fn: () => void): (() => void) => { this.#listeners.add(fn); return () => { this.#listeners.delete(fn) } }
  readonly getView = (): PlayerView => this.#view
  /** 每一帧通知一次，画面按 `elapsedOf` 取进度。 */
  readonly onFrame = (fn: () => void): (() => void) => { this.#frames.add(fn); return () => { this.#frames.delete(fn) } }
  /** 某一步的动作演了多少毫秒。已经演完的是 Infinity，还没轮到的是 0。 */
  readonly elapsedOf = (beat: number): number =>
    beat < this.#active ? Infinity : beat > this.#active ? (beat < this.#shown ? Infinity : 0) : this.#elapsed
  readonly durationOf = (beat: number): number => (beat === this.#active ? this.#duration : 0)

  /** 服务端的段落有变化时调用。第一次带上 `cursor`，恢复到上次讲到的地方。 */
  load(segments: readonly Segment[], cursor?: Cursor): void {
    const first = this.#segments.length === 0
    const before = new Set(this.#segments.map(({ id }) => id))
    this.#segments = segments
    const activeKey = this.#order[this.#active]?.key
    const shownKeys = new Set(this.#order.slice(0, this.#shown).map(({ key }) => key))
    if (first && cursor) shownKeys.add(`${cursor.segmentId}:0`)
    for (const segment of segments) {
      if (segment.kind !== 'answer' || segment.anchor !== undefined || this.#anchors.has(segment.id)) continue
      // 插话的回答接在正在讲的那一步后面；还没开讲就先等等
      const anchor = activeKey ?? (cursor && `${cursor.segmentId}:${cursor.step}`)
      if (anchor === undefined) continue
      this.#anchors.set(segment.id, anchor)
      this.#hooks.onAnchor?.(segment.id, anchor)
    }
    this.#order = orderBeats(segments, this.#anchors, shownKeys)
    if (first && cursor) {
      const at = this.#order.findIndex(({ key }) => key === `${cursor.segmentId}:${cursor.step}`)
      this.#active = at
      this.#shown = at + 1
      if (at >= 0) this.#settle(at)
    } else {
      this.#active = this.#order.findIndex(({ key }) => key === activeKey)
      this.#shown = this.#order.reduce((last, { key }, index) => (shownKeys.has(key) ? index + 1 : last), 0)
    }
    if (this.#phase === 'empty' && this.#order.length > 0) this.#phase = this.#restPhase()
    // 刚答完导师的题，跟举手提问一样是在等回应：点评一到就讲
    else if (this.#phase === 'asking' && this.#answered()) { this.#sent = before; this.#phase = this.#restPhase() }
    else if (this.#phase === 'part-end' || this.#phase === 'done') this.#phase = this.#restPhase()
    if ((this.#phase === 'interrupted' || this.#phase === 'paused') && this.#replied()) this.#begin(this.#shown)
    this.#emit()
  }

  setVoice(voice: Voice): void {
    this.#voice = voice
    if (this.#phase === 'playing' && !this.#speechDone) this.#say(this.#sentence)
    this.#emit()
  }
  /** 系统设置了「减少动态效果」时，动作直接显示结果。 */
  setInstant(instant: boolean): void { this.#instant = instant }
  setPace(pace: Pace): void { this.#pace = pace; this.#emit() }
  setRate(rate: number): void {
    this.#rate = rate
    if (this.#phase === 'playing' && !this.#speechDone) this.#say(this.#sentence)
    this.#emit()
  }

  play(): void {
    if (this.#phase === 'answered' || this.#phase === 'interrupted') return this.resume()
    if (this.#phase === 'playing' || this.#phase === 'asking' || this.#phase === 'empty') return
    if (this.#finished) this.#next()
    else { this.#phase = 'playing'; this.#say(this.#sentence) }
    this.#emit()
  }

  pause(): void {
    if (this.#phase !== 'playing') return
    this.#hush()
    this.#phase = 'paused'
    this.#emit()
  }

  /** 学习者要插话：停下来，记住断点。手上正画的东西直接画完，免得留个半截。 */
  interrupt(): void {
    if (this.#active < 0 || this.#phase === 'interrupted') return
    this.#hush()
    // 回答已经听完了才又插话，就没有新的断点，直接回到上一个
    if (this.#phase !== 'answered') this.#breaks.push({ key: this.#order[this.#active]?.key ?? '', sentence: this.#sentence, finished: this.#finished, phase: this.#phase })
    this.#elapsed = Infinity
    this.#phase = 'interrupted'
    this.#sent = undefined
    this.#emit()
  }
  /** 问题发出去了，等导师回答。没发成就 `asked(false)`。 */
  asked(sent = true): void { this.#sent = sent ? new Set(this.#segments.map(({ id }) => id)) : undefined }

  /** 回到断点，从被打断的那一句开头接着讲。不想问了也走这里。 */
  resume(): void {
    this.#sent = undefined
    const at = this.#breaks.pop()
    const index = at ? this.#order.findIndex(({ key }) => key === at.key) : -1
    if (!at || index < 0) { this.#next(); this.#emit(); return }
    this.#settle(index)
    if (at.finished) {
      this.#phase = at.phase === 'asking' ? 'asking' : this.#restPhase()
    } else {
      this.#finished = false
      this.#phase = 'playing'
      this.#say(at.sentence)
    }
    this.#emit()
  }

  /** 重讲这一步；正好刚开始讲，或者已经停下，就退回上一步。 */
  back(): void {
    if (this.#active < 0) return
    const fresh = this.#phase !== 'playing' || (this.#sentence === 0 && this.#sentenceMs < 1500)
    this.#breaks = []
    this.#begin(fresh ? Math.max(0, this.#active - 1) : this.#active)
    this.#emit()
  }

  /** 讲完以后从头再听一遍：板书一步步重新写出来。 */
  restart(): void {
    if (this.#order.length === 0) return
    this.#breaks = []
    this.#begin(0)
    this.#emit()
  }

  /** 从这一段的开头重新讲。后面讲过的先收起来，跟着重新写出来。 */
  replayFrom(segmentId: string): void {
    const index = this.#order.findIndex(({ segment }) => segment.id === segmentId)
    if (index < 0 || index >= this.#shown) return
    this.#breaks = []
    this.#begin(index)
    this.#emit()
  }

  /** 不等了，直接进下一步。 */
  skip(): void {
    if (this.#phase !== 'playing' && this.#phase !== 'paused') return
    this.#hush()
    this.#finish(true)
    this.#emit()
  }

  tick(dt: number): void {
    if (this.#phase !== 'playing') return
    this.#sentenceMs += dt
    if (!this.#live) { this.#waited += dt; if (this.#waited > GATE_MS) this.#live = true }
    if (this.#live && !this.#drawing) this.#drawing = this.#speechDone || this.#spoken() >= this.#cue()
    if (this.#drawing) this.#elapsed += dt
    if (this.#speechDone && this.#elapsed >= this.#duration) {
      this.#rest += dt
      if (this.#rest >= GAP_MS) { this.#finish(false); this.#emit() }
    }
    for (const fn of this.#frames) fn()
  }

  dispose(): void { this.#hush(); this.#listeners.clear(); this.#frames.clear() }

  /* ------------------------------------------------------------ 内部 */

  #begin(index: number): void {
    this.#sent = undefined
    const beat = this.#order[index]
    if (!beat) return
    this.#hush()
    this.#active = index
    this.#shown = index + 1
    this.#sentences = sentencesOf(beat.step.say)
    this.#duration = this.#instant ? 0 : actionMs(beat.step.do, speechMs(beat.step.say, this.#rate))
    this.#elapsed = 0
    this.#drawing = false
    this.#finished = false
    this.#phase = 'playing'
    this.#hooks.onCursor?.({ segmentId: beat.segment.id, step: beat.index })
    this.#say(0)
  }

  /** 把某一步摆成「已经演完」的样子。 */
  #settle(index: number): void {
    const beat = this.#order[index]
    this.#hush()
    this.#active = index
    this.#sentences = beat ? sentencesOf(beat.step.say) : []
    this.#sentence = Math.max(0, this.#sentences.length - 1)
    this.#duration = 0
    this.#elapsed = Infinity
    this.#drawing = true
    this.#finished = true
    this.#speechDone = true
  }

  #say(index: number): void {
    this.#hush()
    this.#sentence = index
    this.#sentenceMs = 0
    this.#heard = 0
    this.#rest = 0
    this.#waited = 0
    this.#live = false
    this.#speechDone = false
    const text = this.#sentences[index]
    if (text === undefined) { this.#speechDone = true; this.#live = true; return }
    this.#voice.prepare?.(this.#coming(index))
    this.#stopVoice = this.#voice.speak(text, {
      rate: this.#rate,
      onStart: () => { this.#live = true; this.#sentenceMs = 0 },
      onProgress: (at) => { this.#heard = Math.max(this.#heard, at) },
      onEnd: () => {
        if (index + 1 < this.#sentences.length) { this.#say(index + 1); this.#emit() }
        else { this.#speechDone = true; this.#live = true }
      },
      onFail: () => {
        this.#voice = silentVoice
        this.#hooks.onVoiceFail?.()
        this.#say(index)
        this.#emit()
      },
    })
  }

  /** 紧跟着要说的两句。停在提问或者一段末尾的，后面那句不一定会说，就不备。 */
  #coming(index: number): string[] {
    const next = this.#order[this.#shown]
    const flows = next !== undefined && next.part === this.#order[this.#active]?.part
    return [...this.#sentences.slice(index + 1), ...(flows ? sentencesOf(next.step.say) : [])].slice(0, 2)
  }

  #hush(): void { this.#stopVoice(); this.#stopVoice = () => {} }

  #finish(forced: boolean): void {
    const beat = this.#order[this.#active]
    this.#elapsed = Infinity
    this.#finished = true
    this.#speechDone = true
    if (!beat) return
    const next = this.#order[this.#shown]
    if (beat.step.do?.type === 'ask' && !this.#answered()) this.#phase = 'asking'
    else if (this.#breaks.length > 0 && next?.segment.id !== beat.segment.id && !this.#goesOn(next)) this.#phase = 'answered'
    else if (next?.part !== beat.part) this.#phase = this.#restPhase()
    else if (this.#pace === 'step' && !forced) this.#phase = 'paused'
    else this.#next()
  }

  /** 等的那份回答来了。它总是排在正在讲的这一步后面；前面要是还有没讲的回答，从那一份讲起。 */
  #replied(): boolean {
    return this.#segments.some(({ id, kind }) => kind === 'answer' && this.#sent?.has(id) === false) && this.#order[this.#shown]?.segment.kind === 'answer'
  }
  /** 一份回答讲完，后面还是回答：另一份从头讲起，或者没有断点停在里面，就不用停下。 */
  #goesOn(next: Beat | undefined): boolean {
    return next?.segment.kind === 'answer' && (next.index === 0 || !this.#breaks.at(-1)?.key.startsWith(`${next.segment.id}:`))
  }

  #next(): void {
    if (this.#shown < this.#order.length) this.#begin(this.#shown)
    else this.#phase = this.#restPhase()
  }

  #answered(): boolean {
    return this.#order[this.#active]?.segment.reply !== undefined
  }

  /** 停下来时该显示什么。 */
  #restPhase(): Phase {
    const beat = this.#order[this.#active]
    if (!beat) return this.#order.length > 0 ? 'ready' : 'empty'
    if (beat.step.do?.type === 'ask' && !this.#answered()) return 'asking'
    const next = this.#order[this.#shown]
    if (next) return next.part === beat.part ? 'paused' : 'part-end'
    return this.#segments.some((s) => s.kind === 'lesson' && s.last && !s.dropped) ? 'done' : 'part-end'
  }

  /** 这一步已经说到第几个字。引擎报的位置优先，没报就按时间估。 */
  #spoken(): number {
    const before = this.#sentences.slice(0, this.#sentence).join('').length
    const text = this.#sentences[this.#sentence] ?? ''
    const guess = text.length * Math.min(1, this.#sentenceMs / speechMs(text, this.#rate))
    return before + (this.#heard > 0 ? this.#heard : guess)
  }

  /** 动作该在说到第几个字时开始。圈字等说到那几个字，稍微提前一点；其他动作一开口就动。 */
  #cue(): number {
    const action = this.#order[this.#active]?.step.do
    if (!action || !('snippet' in action) || action.snippet === undefined) return 0
    const said = this.#sentences.join('').toLowerCase()
    const at = said.indexOf(action.snippet.trim().toLowerCase())
    return at < 0 ? Math.floor(said.length * 0.25) : Math.max(0, at - 2)
  }

  #snapshot(): PlayerView {
    const next = this.#order[this.#shown]
    const caption = this.#active < 0 ? '' : (this.#sentences[this.#sentence] ?? '')
    return {
      phase: this.#phase, beats: this.#order.slice(0, this.#shown), active: this.#active, caption,
      hasNext: next !== undefined, answerNext: next?.segment.kind === 'answer' && next.index === 0, pace: this.#pace, rate: this.#rate, silent: this.#voice.silent,
    }
  }

  #emit(): void {
    this.#view = this.#snapshot()
    for (const fn of this.#listeners) fn()
    for (const fn of this.#frames) fn()
  }
}
