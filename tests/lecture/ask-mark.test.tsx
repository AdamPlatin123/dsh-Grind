// @vitest-environment jsdom
/** 白板上的选择题：选了就说清对没对，正确的是哪一项。以前不管对错都打一个勾。 */
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AskCard } from '../../src/client/lecture/views/ask.js'
import { setLocale } from '../../src/client/text.js'
import { affirmed, judged, rightOf, verdictFirst } from '../../src/model/lecture/ask.js'
import { instantAnswer } from '../../src/model/lecture/instant.js'
import { checkTalk } from '../../src/model/lecture/talk.js'
import type { AskAction, Segment } from '../../src/model/lecture/types.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const ASKS: Record<string, AskAction> = {
  生物: { type: 'ask', question: '钠离子逆着浓度差搬，靠什么？', options: ['自己扩散过去', '消耗 ATP'], answer: '消耗 ATP', replies: ['扩散只会从多的一边到少的一边。', '逆着走要花能量。', '靠 ATP。'] },
  历史: { type: 'ask', question: '下面哪一样不是蒸汽机带来的？', options: ['工厂搬离河边', '活字印刷'], answer: '活字印刷', replies: ['它让工厂不用靠水力。', '早了好几百年。', '是活字印刷。'] },
  英语: { type: 'ask', question: 'I ___ my key, so I am locked out.', options: ['have lost', 'was losing'], answer: 'have lost', replies: ['It still matters now.', 'That describes something in progress.', 'It is "have lost".'] },
}
const ask = ASKS.生物!
let root: Root | undefined
let host: HTMLElement
beforeEach(() => { setLocale('zh'); host = document.body.appendChild(document.createElement('div')); vi.stubGlobal('matchMedia', () => ({ matches: false })) })
afterEach(async () => { await act(async () => { root?.unmount() }); root = undefined; host.remove(); vi.unstubAllGlobals() })
const show = async (action: AskAction, reply?: string | null): Promise<(string | undefined)[]> => {
  await act(async () => { root = createRoot(host); root.render(<AskCard item={{ kind: 'ask', segmentId: 's1', action, reply } as never} onReply={async () => {}} />) })
  return [...host.querySelectorAll<HTMLElement>('.dt2-choice')].map((el) => el.dataset.mark)
}
const verdict = (): string | undefined => host.querySelector('.dt2-wb-verdict')?.textContent ?? undefined

describe('答完以后标出来的', () => {
  it.each(Object.entries(ASKS))('%s：选对打勾，选错打叉并把对的标出来', async (_, action) => {
    const right = action.options!.indexOf(action.answer!)
    const marks = await show(action, action.options![1 - right])
    expect(marks[right]).toBe('right')
    expect(marks[1 - right]).toBe('wrong')
    expect(verdict()).toContain(action.answer)
    await act(async () => { root!.unmount() })
    expect((await show(action, action.answer))[1 - right]).toBe('rest')
    expect(verdict()).toBe('对了')
  })
  it('没答的不露答案；跳过的照说正确答案；自己写的先等导师回，不把答案摊开', async () => {
    expect(await show(ask)).toEqual([undefined, undefined])
    expect(verdict()).toBeUndefined()
    await act(async () => { root!.unmount() })
    expect(await show(ask, null)).toEqual(['rest', 'right'])
    expect(verdict()).toContain('消耗 ATP')
    await act(async () => { root!.unmount() })
    await show(ask, '靠水流')
    expect(verdict()).toBeUndefined()
  })
  it.each(['zh', 'en'] as const)('跳过后缺理由才说明怎样请导师补讲 %s', async locale => {
    setLocale(locale)
    const unprepared = { ...ask, replies: undefined }
    const help = () => host.querySelector('[data-dt2-wb-skip-help]')?.textContent
    await show(unprepared)
    expect(help()).toBeUndefined()
    await act(async () => { root!.unmount() })
    await show(unprepared, null)
    expect(help()).toContain(locale === 'zh' ? '举手提问' : 'Raise hand')
    expect(help()).toContain('消耗 ATP')
    expect(verdict()).toContain('消耗 ATP')
    await act(async () => { root!.unmount() })
    await show(ask, null)
    expect(help()).toBeUndefined()
    await act(async () => { root!.unmount() })
    await show({ ...unprepared, answer: 'none' }, null)
    expect(help()).toBeUndefined()
  })
  it('没有对错的，和以前没写、看不出来的：只标选了哪个，不打勾也不打叉', async () => {
    expect(await show({ ...ask, answer: 'none' }, '自己扩散过去')).toEqual(['picked', 'rest'])
    expect(verdict()).toBeUndefined()
    await act(async () => { root!.unmount() })
    const { answer: _, ...old } = ask
    expect(await show(old, '自己扩散过去')).toEqual(['picked', 'rest'])
  })
})

describe('哪一项是对的', () => {
  it('老课没写：恰好一句回应开口就说对的，才认；说「对了一半」的不认', () => {
    const { answer: _, ...old } = ask
    expect(affirmed({ ...old, replies: ['不是，扩散不花能量。', '对，逆着走要花能量。'] })).toBe('消耗 ATP')
    expect(affirmed({ ...old, replies: ['对，这也说得通。', '对，逆着走要花能量。'] })).toBeUndefined()
    expect(affirmed({ ...old, replies: ['不是。', '对了一半，还差一样。'] })).toBeUndefined()
    expect(rightOf({ ...ask, answer: 'none' })).toBeUndefined()
    expect([judged(ask, '消耗 ATP'), judged(ask, '自己扩散过去'), judged(ask, null), judged(ask, '靠水流')]).toEqual([true, false, undefined, undefined])
  })
  it('现成的回应开口就说对没对；导师自己说了的不重复', () => {
    expect(verdictFirst('扩散只会从多到少。', false, 'zh')).toBe('不对。扩散只会从多到少。')
    expect(verdictFirst('不是它，扩散只会从多到少。', false, 'zh')).toBe('不是它，扩散只会从多到少。')
    expect(verdictFirst('It still matters now.', true, 'en')).toBe('Right. It still matters now.')
    expect(verdictFirst('都有道理。', undefined, 'zh')).toBe('都有道理。')
    const segment: Segment = { v: 1, id: 's1', sessionId: 'a', seq: 1, kind: 'lesson', title: '搬运', createdAt: '2026-12-24T01:00:00.000Z', steps: [{ say: '靠什么？', do: ask }] }
    expect(instantAnswer(segment, '自己扩散过去', 2, 'zh')!.steps[0]!.say).toMatch(/^不对。/)
  })
})

describe('导师交上来的提问', () => {
  const lesson = (action: AskAction): string => checkTalk({ kind: 'lesson', title: '搬运', steps: [{ say: '看这里。', do: { type: 'write', id: 'n', text: '一样' } }, { say: '靠什么？', do: action }], wonder: ['有什么用？'], before: [{ v: 1, id: 's0', sessionId: 'a', seq: 0, kind: 'lesson', title: '上一段', createdAt: '', steps: [{ say: '好。' }] }] }).map(({ message }) => message).join('\n')
  it('带选项的没写哪项对、写了选项里没有的，提醒一次；写好的不提', () => {
    const { answer: _, ...bare } = ask
    expect(lesson(bare)).toMatch(/needs "answer"/)
    expect(lesson({ ...ask, answer: '靠水流' })).toMatch(/"answer"/)
    expect(lesson(ask)).not.toMatch(/"answer"/)
    expect(lesson({ ...ask, answer: 'none' })).not.toMatch(/"answer"/)
  })
  it('写着这项对，回应却开口说另一项对：两边矛盾，提醒', () => {
    expect(lesson({ ...ask, replies: ['对，就是它。', '不是，再想想。', '靠 ATP。'] })).not.toBe('')
  })
})
