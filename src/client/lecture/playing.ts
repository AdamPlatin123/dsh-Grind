/** 播放器的状态和对外的约定。规则在 `player.ts`。 */
import type { GuessAction } from '../../model/lecture/guess.js'
import type { Sentence } from '../../model/lecture/said.js'
import type { Action, Cursor, Guess } from '../../model/lecture/types.js'
import type { Beat } from './order.js'

/** `guessing`：停在一张还没画的图前面，等学习者选先试试还是直接听。 */
export type Phase =
  | 'empty' | 'ready' | 'playing' | 'paused' | 'asking'
  | 'guessing' | 'interrupted' | 'answered' | 'part-end' | 'done'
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
  /** 刚写了一句话给导师，回应还没到。接下来那一段要是备好了，可以先往下听。 */
  readonly awaiting: boolean
  readonly pace: Pace
  readonly rate: number
  readonly silent: boolean
}

export interface PlayerHooks {
  /** 开始讲新的一步，用来告诉导师讲到哪了。 */
  /** `rate`：这会儿用几倍速在听。 */
  readonly onCursor?: (cursor: Cursor, rate: number) => void
  readonly onAnchor?: (segmentId: string, anchor: string) => void
  /** 学习者先猜了一笔，或者选了直接听（null）。 */
  readonly onGuess?: (segmentId: string, target: string, guess: Guess) => void
  /** 猜完以后先说的那一两句：和真的差在哪。 */
  readonly verdict?: (action: GuessAction, guess: Guess) => string
  /** 语音引擎用不了，已经换成无声。 */
  readonly onVoiceFail?: () => void
}

/** 被插话打断时停在哪。 */
export interface Breakpoint { readonly key: string; readonly sentence: number; readonly finished: boolean; readonly phase: Phase }

export const aloudLength = (lines: readonly Sentence[]): number => lines.reduce((sum, { aloud }) => sum + aloud.length, 0)

/** 动作该在说到第几个字时开始。圈字等说到那几个字，稍微提前一点；其他动作一开口就动。 */
export function cueOf(action: Action | undefined, lines: readonly Sentence[]): number {
  if (!action || !('snippet' in action) || action.snippet === undefined) return 0
  const wanted = bare(action.snippet)
  let before = 0
  for (const { text, aloud } of lines) {
    // 圈的是公式的话，念出来的字和写的不一样，按写到第几成来算
    for (const line of [aloud, text]) {
      const at = bare(line).indexOf(wanted)
      if (at >= 0) return Math.max(0, before + Math.floor((at / bare(line).length) * aloud.length) - 2)
    }
    before += aloud.length
  }
  return Math.floor(before * 0.25)
}
const bare = (text: string): string => text.replace(/[$\s]/g, '').toLowerCase()
