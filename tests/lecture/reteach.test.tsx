// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { AskCard } from '../../src/client/lecture/views/ask.js'
import { setLocale } from '../../src/client/text.js'
import { answerConflicts, fixFor } from '../../src/model/lecture/ask.js'
import { ActionSchema } from '../../src/model/lecture/schema.js'
import type { AskAction } from '../../src/model/lecture/types.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const action: AskAction = {
  type: 'ask', question: '绿色叶状体上长出的孢蒴属于哪一代？', options: ['配子体', '孢子体', '都不是'], answer: '孢子体', replies: ['配子体才是绿色叶状体。', '对，孢子体长在配子体上。', '它就是孢子体。'],
  fixes: [
    { for: '配子体', say: '绿色叶状体能独立生活，是配子体；长出孢蒴的是孢子体。', follow: { question: '能独立光合的是哪一代？', options: ['孢子体', '配子体'], answer: '配子体', replies: ['反了，能独立光合的是配子体。', '对，绿色叶状体是配子体。', '能独立光合的是配子体。'] } },
    { for: '都不是', say: '它就是孢子体，只是不能独立生活。', follow: { question: '孢子体的营养主要靠谁？', options: ['自己光合', '配子体'], answer: '配子体', replies: ['它不能独立制造足够养分。', '对，它长在配子体上靠它供养。', '靠配子体。'] } },
  ],
}

let root: Root | undefined
let host: HTMLElement
beforeEach(() => { setLocale('zh'); host = document.body.appendChild(document.createElement('div')); vi.stubGlobal('matchMedia', () => ({ matches: false })) })
afterEach(async () => { await act(async () => { root?.unmount() }); root = undefined; host.remove(); vi.unstubAllGlobals() })
const show = async (action: AskAction, reply?: string | null): Promise<void> => {
  await act(async () => { root = createRoot(host); root.render(<AskCard item={{ kind: 'ask', segmentId: 's1', action, reply } as never} onReply={async () => {}} />) })
}
const click = async (el: Element): Promise<void> => { await act(async () => { (el as HTMLElement).click() }) }

describe('答错按错因补讲再出一题', () => {
  it('只给选错的选项取补讲；答对、跳过和自由输入不套模板', () => {
    expect(fixFor(action, '配子体')?.say).toContain('绿色叶状体能独立生活')
    expect(fixFor(action, '都不是')?.follow.question).toContain('营养主要靠谁')
    expect(fixFor(action, '孢子体')).toBeUndefined()
    expect(fixFor(action, null)).toBeUndefined()
    expect(fixFor(action, '我猜是孢子体')).toBeUndefined()
  })

  it('模板校验拒绝给正确项挂分支、重复错因和矛盾解释', () => {
    expect(ActionSchema.safeParse(action).success).toBe(true)
    expect(answerConflicts([{ say: '看这里。', do: action }])).toEqual([])
    const onRight = structuredClone(action); onRight.fixes![0]!.for = '孢子体'
    expect(answerConflicts([{ say: '看这里。', do: onRight }]).join()).toContain('correct option')
    const twice = structuredClone(action); twice.fixes!.push({ ...twice.fixes![0]! })
    expect(answerConflicts([{ say: '看这里。', do: twice }]).join()).toContain('only one')
    const badReply = structuredClone(action); badReply.fixes![0]!.follow.replies![1] = '不对，不是它。'
    expect(answerConflicts([{ say: '看这里。', do: badReply }]).join()).toContain('contradicts')
  })

  it('先显示这个错因的补讲，点换一题后答对', async () => {
    await show(action, '配子体')
    expect(host.querySelector('[data-dt2-wb-fix]')?.getAttribute('data-dt2-wb-fix')).toBe('explain')
    expect(host.textContent).toContain('绿色叶状体能独立生活')
    await click(host.querySelector('[data-dt2-wb-act="try-followup"]')!)
    expect(host.querySelector('[data-dt2-wb-followup]')?.getAttribute('data-dt2-wb-followup')).toBe('open')
    expect(host.textContent).toContain('能独立光合的是哪一代')
    const buttons = [...host.querySelectorAll('.dt2-wb-followup .dt2-choice')]
    await click(buttons[1]!)
    expect(host.querySelector('[data-dt2-wb-followup]')?.getAttribute('data-dt2-wb-followup')).toBe('right')
    expect(host.textContent).toContain('这次分开了')
    expect(host.textContent).toContain('原有复习安排')
  })

  it('换一个错因得到另一道题；追问再错会说明并记下稍后再问', async () => {
    await show(action, '都不是')
    expect(host.textContent).toContain('不能独立生活')
    await click(host.querySelector('[data-dt2-wb-act="try-followup"]')!)
    expect(host.textContent).toContain('营养主要靠谁')
    const buttons = [...host.querySelectorAll('.dt2-wb-followup .dt2-choice')]
    await click(buttons[0]!)
    expect(host.querySelector('[data-dt2-wb-followup]')?.getAttribute('data-dt2-wb-followup')).toBe('wrong')
    expect(host.textContent).toContain('稍后再问')
    expect(host.textContent).toContain('它不能独立制造足够养分')
  })

  it('初始答对不出现补讲或追问', async () => {
    await show(action, '孢子体')
    expect(host.querySelector('[data-dt2-wb-fix]')).toBeNull()
    expect(host.querySelector('[data-dt2-wb-followup]')).toBeNull()
  })
})
