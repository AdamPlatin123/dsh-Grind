/** 头像张不张嘴，只看真的有没有在说话。 */
import { expect, it, vi } from 'vitest'
import { LecturePlayer } from '../../src/client/lecture/player.js'
import { silentVoice } from '../../src/client/lecture/voice.js'
import type { SpeakOptions, Voice } from '../../src/client/lecture/voice.js'
import type { Segment, Step } from '../../src/model/lecture/types.js'

function setup(steps: Step[], offer = false) {
  let now: SpeakOptions | undefined
  const voice: Voice = { silent: false, speak: (_text, options) => { now = options; return () => { if (now === options) now = undefined } } }
  const segment: Segment = { v: 1, id: 's1', sessionId: 'x', seq: 1, kind: 'lesson', title: '一段', steps, createdAt: '' }
  const player = new LecturePlayer({ verdict: () => '差一点。' })
  player.setVoice(voice); player.setOffer(offer); player.load([segment]); player.play()
  return { player, now: () => now, speaking: () => player.getView().speaking }
}
it('没开口不算，开口才算；说完了、画还没画完也不算；暂停就停', () => {
  const { player, now, speaking } = setup([{ say: '甲。', do: { type: 'write', id: 'a', text: '一行很长很长的板书，要写一阵子' } }, { say: '乙。' }])
  for (let t = 0; t < 3000; t += 50) player.tick(50)
  expect(player.getView().phase).toBe('playing'); expect(speaking()).toBe(false)
  now()!.onStart(); expect(speaking()).toBe(true)
  player.pause(); expect(speaking()).toBe(false)
  player.play(); now()!.onStart(); now()!.onEnd(); expect(speaking()).toBe(false)
})
it('请人先猜的那句在说，算；猜完先演实验，不算；到了开口讲差距，又算', () => {
  const { player, now, speaking } = setup([{ say: '现在说原因。', do: { type: 'physics', model: 'spring', id: 'b', guess: '第一次在哪儿掉头？' } }, { say: '继续。' }], true)
  expect(player.getView().phase).toBe('guessing')
  now()!.onStart(); expect(speaking()).toBe(true)
  player.decide([0]); player.tick(50); expect(speaking()).toBe(false)
  player.tick(player.durationOf(0)); now()!.onStart(); expect(speaking()).toBe(true)
})
it('静音只看字幕：照字幕的节奏动，不会整节课闭着嘴', () => {
  vi.useFakeTimers()
  const { player, speaking } = setup([{ say: '甲乙丙丁。' }, { say: '戊。' }])
  player.pause(); player.setVoice(silentVoice); player.play()
  vi.advanceTimersByTime(1); expect(speaking()).toBe(true)
  vi.advanceTimersByTime(60_000); expect(speaking()).toBe(false)
  vi.useRealTimers()
})
