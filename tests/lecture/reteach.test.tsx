// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AskCard } from '../../src/client/lecture/views/ask.js'
import { LecturePlayer } from '../../src/client/lecture/player.js'
import { setLocale } from '../../src/client/text.js'
import { fixFor, followResult, salvageFixes } from '../../src/model/lecture/ask.js'
import { instantAnswer } from '../../src/model/lecture/instant.js'
import { mixedAsk } from '../../src/host/lecture/mix.js'
import { pointTries, keepsGoingWrong } from '../../src/model/course/slips.js'
import type { AskAction, AskFollowMove, LectureView, Segment, Step } from '../../src/model/lecture/types.js'
import type { SpeakOptions, Voice } from '../../src/client/lecture/voice.js'
import type { PlanLesson } from '../../src/model/course/types.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const action: AskAction = {
  type: 'ask', question: '绿色叶状体上长出的孢蒴属于哪一代？', options: ['配子体', '孢子体', '都不是'], answer: '孢子体',
  replies: ['配子体才是绿色叶状体。', '对，孢子体长在配子体上。', '它就是孢子体。'],
  fixes: [
    { for: '配子体', say: '绿色叶状体能独立生活，是配子体；长出孢蒴的是孢子体。', follow: { question: '能独立光合的是哪一代？', options: ['孢子体', '配子体'], answer: '配子体', replies: ['反了，能独立光合的是配子体。', '对，绿色叶状体是配子体。', '能独立光合的是配子体。'] } },
    { for: '都不是', say: '它就是孢子体，只是不能独立生活。', follow: { question: '孢子体的营养主要靠谁？', options: ['自己光合', '配子体'], answer: '配子体', replies: ['它不能独立制造足够养分。', '对，它长在配子体上靠它供养。', '靠配子体。'] } },
  ],
}
const segment = (over: Partial<Segment> = {}): Segment => ({ v: 1, id: 's1', sessionId: 'x', seq: 1, kind: 'lesson', title: '题', steps: [{ say: '选一选。', do: action }], createdAt: '2026-12-31T00:00:00.000Z', ...over })

class FakeVoice implements Voice {
  silent = false
  now: SpeakOptions | undefined
  speak(text: string, options: SpeakOptions): () => void { this.now = options; return () => { if (this.now === options) this.now = undefined } }
}

describe('定点补讲与追问题', () => {
  it('只给真实选错的选项取分支；答对、跳过、自由输入没有', () => {
    expect(fixFor(action, '配子体')?.say).toContain('绿色叶状体能独立生活')
    expect(fixFor(action, '孢子体')).toBeUndefined()
    expect(fixFor(action, null)).toBeUndefined()
    expect(fixFor(action, '我猜是孢子体')).toBeUndefined()
    expect(followResult(action.fixes![0]!.follow, '配子体')).toBe(true)
    expect(followResult(action.fixes![0]!.follow, '孢子体')).toBe(false)
    expect(followResult(action.fixes![0]!.follow, null)).toBeUndefined()
  })

  it('坏附件只丢坏分支，合法兄弟仍在；不拒收原题', () => {
    const bad = structuredClone(action)
    bad.fixes!.push({ for: '孢子体', say: '给正确项挂分支', follow: bad.fixes![0]!.follow })
    bad.fixes!.push({ for: '配子体', say: '重复错因', follow: bad.fixes![0]!.follow })
    const noSkip = structuredClone(action)
    noSkip.fixes![0]!.follow.replies = ['不是它。', '对。']
    noSkip.fixes![1]!.follow.answer = '自己光合'
    expect(salvageFixes(action, noSkip.fixes)).toEqual(undefined)
    const mixed = structuredClone(action)
    mixed.fixes!.push({ for: '都不是', say: '缺跳过解释', follow: { ...mixed.fixes![1]!.follow, replies: ['它不能。', '对。'] } })
    expect(salvageFixes(action, mixed.fixes)?.map((fix) => fix.for)).toEqual(['配子体', '都不是'])
    expect(salvageFixes(action, bad.fixes)?.map((fix) => fix.for)).toEqual(['配子体', '都不是'])
  })

  it('没另外写那句解释，就用这个选项本来的回应', () => {
    const bare = structuredClone(action) as { fixes?: { for: string; say?: string }[] } & AskAction
    for (const fix of bare.fixes!) delete (fix as { say?: string }).say
    const at = action.options!.indexOf('配子体')
    expect(salvageFixes(action, bare.fixes)?.find((fix) => fix.for === '配子体')?.say).toBe(action.replies![at])
  })

  it('有定向补讲时只生成这一份即时反馈，不再拼原错项回应', () => {
    const instant = instantAnswer(segment(), '配子体', 2, 'zh')!
    expect(instant.steps.map(({ say }) => say).join('')).toContain('绿色叶状体能独立生活')
    expect(instant.steps.map(({ say }) => say).join('')).not.toContain('配子体才是绿色叶状体')
    expect(instant.steps.map(({ say }) => say).join('')).not.toContain('不对。不对。')
  })

  it('初始题和每个追问题独立打乱，回复跟着选项原身份走', () => {
    const reverse = (options: readonly string[]): string[] => [...options].reverse()
    const steps: Step[] = [{ say: '选一选。', do: structuredClone(action) }]
    const out = mixedAsk(steps, reverse)[0]!.do as AskAction
    expect(out.options).toEqual([...action.options!].reverse())
    expect(out.fixes![0]!.follow.options).toEqual([...action.fixes![0]!.follow.options].reverse())
    expect(out.fixes![0]!.follow.replies![0]).toBe('对，绿色叶状体是配子体。')
    expect(out.fixes![0]!.follow.replies![1]).toBe('反了，能独立光合的是配子体。')
    expect(out.fixes![0]!.follow.answer).toBe('配子体')
    expect(out.fixes![0]!.for).toBe('配子体')
  })

  it('追问题自己提位置时保持原序，不继承也不连累初始题', () => {
    const position: AskAction = {
      ...structuredClone(action), question: '下列哪个是叶状体？', options: ['孢子体', '配子体'],
      fixes: [{ for: '孢子体', say: '看第一项。', follow: { question: '第一项说的是哪一代？', options: ['孢子体', '配子体'], answer: '配子体', replies: ['第一项是孢子体。', '第二项才是配子体。', '是配子体。'] } }],
    }
    const reversed = (options: readonly string[]): string[] => [...options].reverse()
    const out = mixedAsk([{ say: '看看。', do: position }], reversed)[0]!.do as AskAction
    expect(out.options).toEqual(['配子体', '孢子体'])
    expect(out.fixes![0]!.follow.options).toEqual(['孢子体', '配子体'])
  })

  it('追问结果成为知识点上的第二次独立证据，不覆盖原来的错', () => {
    const lesson = { id: 'l1', kind: 'lesson', title: '生物', points: ['世代'], minutes: 5, day: 1, goal: '会分' } as PlanLesson
    const view = (reply: string, right: boolean): LectureView => ({
      lecture: { v: 1, sessionId: 'x', topic: '生物', locale: 'zh', createdAt: 't' },
      segments: [segment({ covers: [1], reply: '配子体', repliedAt: '2026-12-31T00:01:00.000Z', followup: { for: '配子体', openedAt: 't', reply, repliedAt: '2026-12-31T00:02:00.000Z' } })],
    })
    const wrong = pointTries([lesson], [], new Map([['l1', [view('孢子体', false)]]])).get('l1:1')!
    expect(wrong.slips).toHaveLength(2)
    expect(wrong.slips[1]).toMatchObject({ followup: true, chose: '孢子体', right: '配子体', on: 'board' })
    expect(keepsGoingWrong(wrong)).toBe(true)
    const right = pointTries([lesson], [], new Map([['l1', [view('配子体', true)]]])).get('l1:1')!
    expect(right.slips).toHaveLength(1)
    expect(right.since).toBe(1)
    expect(right.recent).toBe(1)
  })
})

describe('题卡和播放器门控', () => {
  let root: Root | undefined
  let host: HTMLElement
  beforeEach(() => { setLocale('zh'); host = document.body.appendChild(document.createElement('div')); vi.stubGlobal('matchMedia', () => ({ matches: false })) })
  afterEach(async () => { await act(async () => { root?.unmount() }); root = undefined; host.remove(); vi.unstubAllGlobals() })
  const show = async (over: Record<string, unknown>, onFollowUp?: (id: string, move: AskFollowMove) => Promise<void>): Promise<void> => {
    await act(async () => { root = createRoot(host); root.render(<AskCard item={{ kind: 'ask', segmentId: 's1', action, reply: '配子体', ...over } as never} onReply={async () => {}} onFollowUp={onFollowUp} />) })
  }
  const click = async (el: Element | null): Promise<void> => { await act(async () => { (el as HTMLElement).click() }) }

  it('有补讲时题卡不再重复 verdict/补讲，改成由服务端状态驱动的追问题', async () => {
    const moves: unknown[] = []
    const onFollowUp = vi.fn(async (id: string, move: AskFollowMove) => { moves.push([id, move]) })
    await show({ followup: undefined }, onFollowUp)
    expect(host.querySelector('.dt2-wb-verdict')).toBeNull()
    expect(host.textContent).not.toContain('绿色叶状体能独立生活')
    expect(host.textContent).not.toContain('不对')
    await click(host.querySelector('[data-dt2-wb-act="try-followup"]'))
    expect(moves).toEqual([['s1', { act: 'open' }]])
    await act(async () => { root!.render(<AskCard item={{ kind: 'ask', segmentId: 's1', action, reply: '配子体', followup: { for: '配子体', openedAt: 't' } } as never} onReply={async () => {}} onFollowUp={onFollowUp} />) })
    expect(host.querySelector('[data-dt2-wb-followup="open"]')).not.toBeNull()
    await click(host.querySelectorAll('.dt2-wb-followup .dt2-choice')[1]!)
    expect(moves.at(-1)).toEqual(['s1', { act: 'answer', reply: '配子体' }])
  })

  it('刷新后的作答结果只读服务端字段；答对、答错、跳过各有状态，旧答案不丢', async () => {
    const done = async (reply: string | null): Promise<string | null> => {
      await act(async () => { root?.unmount() })
      await show({ followup: { for: '配子体', openedAt: 't', reply, repliedAt: 't2' } }, async () => {})
      return host.querySelector('[data-dt2-wb-followup]')?.getAttribute('data-dt2-wb-followup') ?? null
    }
    expect(await done('配子体')).toBe('right')
    expect(await done('孢子体')).toBe('wrong')
    expect(await done(null)).toBe('skipped')
  })

  it('shared/离线没有持久回调时不显示会假装记住的追加入口', async () => {
    await show({ followup: undefined }, undefined)
    expect(host.querySelector('[data-dt2-wb-act="try-followup"]')).toBeNull()
  })

  it('点开追问题后播放器停声停推进，未释放不能 play，释放后从原句继续', () => {
    const voice = new FakeVoice()
    const lesson = segment({ steps: [{ say: '第一句话比较长，需要慢慢讲。' }, { say: '第二句。' }] })
    const player = new LecturePlayer()
    player.setVoice(voice)
    player.load([lesson])
    player.play()
    expect(voice.now).toBeDefined()
    player.holdFollowup('s1')
    expect(player.getView().phase).toBe('paused')
    expect(voice.now).toBeUndefined()
    player.tick(5000)
    expect(player.getView().active).toBe(0)
    player.play()
    expect(voice.now).toBeUndefined()
    player.releaseFollowup('s1')
    player.play()
    expect(voice.now).toBeDefined()
    expect(player.getView().phase).toBe('playing')
  })

  it('刷新时为服务端未答的追问保留门；写回结果后门解除，但不自动播', () => {
    const voice = new FakeVoice()
    const answered = segment({ reply: '配子体', repliedAt: 't' })
    const opened = segment({ ...answered, followup: { for: '配子体', openedAt: 't' } })
    const done = segment({ ...opened, followup: { for: '配子体', openedAt: 't', reply: '配子体', repliedAt: 't2' } })
    const player = new LecturePlayer()
    player.setVoice(voice)
    player.load([opened])
    player.play()
    expect(voice.now).toBeUndefined()
    player.load([done])
    expect(player.getView().phase).not.toBe('playing')
    player.play()
    expect(voice.now).toBeDefined()
  })

  it('原本正在讲：开追问停声，服务端记下作答或跳过后才接着讲', () => {
    const voice = new FakeVoice()
    const answered = segment({ reply: '配子体', repliedAt: 't' })
    const done = segment({ ...answered, followup: { for: '配子体', openedAt: 't', reply: null, repliedAt: 't2' } })
    const player = new LecturePlayer()
    player.setVoice(voice)
    player.load([answered])
    player.play()
    expect(voice.now).toBeDefined()
    player.holdFollowup('s1')
    expect(player.getView().phase).toBe('paused')
    expect(voice.now).toBeUndefined()
    player.load([done])
    expect(player.getView().phase).toBe('playing')
    expect(voice.now).toBeDefined()
  })

  it('原本停着：解除后仍停着；原本正在讲：打开写入失败时回滚播放', () => {
    const voice = new FakeVoice()
    const answered = segment({ reply: '配子体', repliedAt: 't' })
    const player = new LecturePlayer()
    player.setVoice(voice)
    player.load([answered])
    player.play()
    player.pause()
    player.holdFollowup('s1')
    player.releaseFollowup('s1')
    expect(player.getView().phase).toBe('paused')
    expect(voice.now).toBeUndefined()
    player.play()
    player.holdFollowup('s1')
    player.releaseFollowup('s1')
    expect(player.getView().phase).toBe('playing')
    expect(voice.now).toBeDefined()
  })
})
