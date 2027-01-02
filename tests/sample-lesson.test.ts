/** 试听课：内容要过和正式上课一样的检查，举手、答题、跳过都能走到结尾。 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { LecturePlayer } from '../src/client/lecture/player.js'
import { HINT_STEPS, SAMPLE_SESSION, sampleApi, samplePreview } from '../src/client/study/sample.js'
import { checkTex } from '../src/host/lecture/tools.js'
import { checkSteps, elementsOf } from '../src/model/lecture/check.js'
import { SegmentSchema } from '../src/model/lecture/schema.js'
import type { LectureApi } from '../src/client/lecture/api.js'
import type { LectureView, Segment } from '../src/model/lecture/types.js'

const FIRST = `${SAMPLE_SESSION}-1`
const optionsOf = (segments: readonly Segment[]): string[] => segments.flatMap(({ steps }) => steps).flatMap(({ do: action }) => (action?.type === 'ask' ? action.options! : []))
/** 每一段都过一遍导师工具用的那套检查。 */
function valid(segments: readonly Segment[]): void {
  segments.forEach((segment, i) => {
    expect(SegmentSchema.safeParse(segment).success, segment.title).toBe(true)
    expect(checkSteps({ kind: segment.kind, steps: segment.steps, onBoard: elementsOf(segments.slice(0, i)), checkTex })).toEqual([])
  })
}
// 无声朗读按真实时间计时，这里换成假时钟，和播放器一起往前走
beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })
const settle = async <T>(work: Promise<T>): Promise<T> => { await vi.advanceTimersByTimeAsync(1); return work }

async function stage(locale: 'zh' | 'en') {
  const api: LectureApi = sampleApi(locale, 0)
  const player = new LecturePlayer()
  const load = (view: LectureView | null): void => player.load(view!.segments, undefined)
  let played = 0
  const run = (ms: number): void => {
    for (let t = 0; t < ms && player.getView().phase === 'playing'; t += 50) { vi.advanceTimersByTime(50); player.tick(50); played += 50 }
  }
  const play = (): void => { player.play(); run(300_000) }
  load((await api.state()).view)
  return { api, player, load, play, run, seconds: () => played / 1000, phase: () => player.getView().phase }
}

describe.each(['zh', 'en'] as const)('试听课（%s）', (locale) => {
  it('选哪个、自己写、跳过，都会先接一句再讲到结尾', async () => {
    const options = optionsOf((await sampleApi(locale).state()).view!.segments)
    expect(options).toHaveLength(3)
    const heard = new Set<string>()
    for (const text of [...options, 'xyz', null]) {
      const at = await stage(locale)
      at.play()
      expect(at.phase()).toBe('asking')
      const { view } = await settle(at.api.reply(FIRST, text))
      valid(view!.segments)
      heard.add(view!.segments.at(-1)!.steps[0]!.say)
      at.load(view)
      at.play()
      expect(at.phase()).toBe('done')
      // 主页上说「一分钟左右」
      expect(at.seconds()).toBeGreaterThan(40)
      expect(at.seconds()).toBeLessThan(90)
    }
    expect(heard.size).toBe(5)
  })

  it('举手两次都接得住，答完回到原处；问题里的记号不会弄坏板书', async () => {
    const at = await stage(locale)
    at.player.play()
    for (const text of ['**why** $x_1$ `code`?', 'x'.repeat(500)]) {
      at.run(1000)
      at.player.interrupt()
      at.player.asked()
      const { view } = await settle(at.api.question(text))
      valid(view!.segments)
      const reply = view!.segments.at(-1)!
      expect(reply.question).toBeTruthy()
      expect(JSON.stringify(reply.steps[0]!.do)).not.toContain(reply.question!)
      at.load(view)
      at.play()
      expect(at.phase()).toBe('answered')
      at.player.play()
      expect(at.phase()).toBe('playing')
    }
    at.run(300_000)
    expect(at.phase()).toBe('asking')
  })

  it('圈着一处问：回答里说得出圈的是什么，圈也跟着回答', async () => {
    const at = await stage(locale)
    at.player.play()
    at.run(1000)
    at.player.interrupt()
    at.player.asked()
    const circled = { at: `${FIRST}:0`, spots: ['u5-9'], words: locale === 'zh' ? '「100 个」' : '“100 words”' }
    const { view } = await settle(at.api.question('why?', circled))
    valid(view!.segments)
    const answer = view!.segments.at(-1)!
    expect(answer.circled).toEqual(circled)
    expect(JSON.stringify(answer.steps[0]!.do)).toContain('100')
  })

  it('亮哪个按钮，那一步就在说哪个，一步只说一个；主页小窗里没有要回答的题', async () => {
    const { segments } = (await sampleApi(locale).state()).view!
    const said = (key: string): string => { const [id, step] = key.split(':'); return segments.find((s) => s.id === id)!.steps[Number(step)]!.say }
    const [circle, hand] = [/圈一下|Circle it/, /举手提问|Raise hand/]
    expect([circle.test(said(HINT_STEPS.circle)), hand.test(said(HINT_STEPS.circle))]).toEqual([true, false])
    expect([circle.test(said(HINT_STEPS.hand)), hand.test(said(HINT_STEPS.hand))]).toEqual([false, true])
    expect(optionsOf(samplePreview(locale))).toEqual([])
  })
})
