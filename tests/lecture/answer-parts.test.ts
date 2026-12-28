/** 播放器这一头：回答分两次来，中间不让他以为讲完了；不想等也能先走。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { LecturePlayer } from '../../src/client/lecture/player.js'
import type { Segment } from '../../src/model/lecture/types.js'

const seg = (seq: number, says: string[], more: Partial<Segment> = {}): Segment => ({ v: 1, id: `s${seq}`, sessionId: 'x', seq, kind: 'lesson', title: `第${seq}段`, steps: says.map((say) => ({ say })), createdAt: '', ...more })
const lesson = seg(1, ['第一句话说得长一点。', '第二句话。', '第三句话。'])
const answer = (seq: number, more: Partial<Segment> = {}): Segment => seg(seq, [`回答${seq}。`], { kind: 'answer', anchor: 's1:0', ...more })

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })
function start() {
  const player = new LecturePlayer({ onCursor: () => {}, onAnchor: () => {} })
  player.load([lesson])
  player.play()
  const beat = (): void => { vi.advanceTimersByTime(50); player.tick(50) }
  const run = (ms: number): void => { for (let t = 0; t < ms; t += 50) beat() }
  const until = (phase: string): void => { for (let i = 0; i < 400 && player.getView().phase !== phase; i += 1) beat() }
  run(200)
  player.interrupt()
  player.asked()
  return { player, run, until, at: () => player.getView().phase }
}
describe('回答分两次送到', () => {
  it('讲完前半截接着等，后半截一到就接着讲，全讲完才问要不要回去', () => {
    const { player, until, at } = start()
    player.load([lesson, answer(2, { more: true })])
    until('answered')
    expect(player.getView().awaiting).toBe(true)
    player.load([lesson, answer(2, { more: true }), answer(3)])
    expect(at()).toBe('playing')
    until('answered')
    expect(player.getView().awaiting).toBe(false)
  })
  it('不等了，先往下听：课接着讲，回答备好了自己插进来，听完接着讲，中间不用他点', () => {
    const { player, until, at } = start()
    player.resume()
    expect(at()).toBe('playing')
    until('part-end')
    expect(at()).toBe('part-end')
    const other = start()
    other.player.resume()
    other.run(300)
    other.player.load([lesson, answer(2)])
    const heard = new Set<string>()
    for (let i = 0; i < 400 && other.at() === 'playing'; i += 1) { other.run(50); const { beats, active } = other.player.getView(); heard.add(beats[active]!.key) }
    expect([other.at(), [...heard].slice(-4)]).toEqual(['part-end', ['s1:0', 's2:0', 's1:1', 's1:2']])
  })
  it('一次说完的回答，讲完就完了，不再等', () => {
    const { player, until } = start()
    player.load([lesson, answer(2)])
    until('answered')
    expect(player.getView().awaiting).toBe(false)
  })
})
