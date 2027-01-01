// @vitest-environment jsdom
/** 随堂题只留一张题卡：遮住白板时可揭晓，揭晓/盖回不丢草稿，作答后恢复板书。 */
import { act } from 'react'
import type { ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { LecturePlayer } from '../../src/client/lecture/player.js'
import { setBoardPrefs } from '../../src/client/lecture/prefs.js'
import { getText } from '../../src/client/lecture/text.js'
import type { Group, Item } from '../../src/client/lecture/fold.js'
import type { PlayerView } from '../../src/client/lecture/playing.js'
import { Board } from '../../src/client/lecture/views/board.js'
import { useAskCover } from '../../src/client/lecture/views/ask-cover.js'
import { setLocale } from '../../src/client/text.js'
import type { AskAction, Segment } from '../../src/model/lecture/types.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const ask: AskAction = { type: 'ask', question: '看上面的表，平均速度是多少？', options: ['2 m/s', '4 m/s'], answer: '2 m/s', replies: ['不对。', '对的。'] }
const free: AskAction = { type: 'ask', question: '说说你是怎么算的。' }
const write = { type: 'write' as const, id: '条件', text: '路程 8 m，时间 4 s' }
const lesson = (id: string, seq: number, action: AskAction): Segment => ({ v: 1, id, sessionId: 'a', seq, kind: 'lesson', title: '平均速度', createdAt: '', steps: [{ say: '看条件。', do: write }, { say: '想一想。', do: action }] })

let root: Root | undefined
let host: HTMLElement
let player: LecturePlayer
let segments: Segment[]
let onReply: ReturnType<typeof vi.fn<(id: string, text: string | null) => Promise<void>>>
const saved = new Map<string, string>()

beforeEach(() => {
  saved.clear()
  vi.stubGlobal('localStorage', { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => { saved.set(key, value) } })
  setLocale('zh')
  setBoardPrefs({ closedBook: true })
  host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
  Element.prototype.scrollTo = () => undefined
  window.matchMedia = (() => ({ matches: false })) as unknown as typeof window.matchMedia
  onReply = vi.fn(async (id: string, text: string | null) => {
    segments = segments.map((segment) => (segment.id === id ? { ...segment, reply: text } : segment))
    player.load(segments)
    show()
  })
})

afterEach(async () => {
  await act(async () => { root?.unmount() })
  root = undefined
  host?.remove()
  document.body.innerHTML = ''
  saved.clear()
  vi.unstubAllGlobals()
})

const show = (): void => {
  root?.render(<Board player={player} view={player.getView()} onReply={onReply} />)
}

const begin = (actions: AskAction[], cursor = { segmentId: actions.length === 1 ? 's1' : 's1', step: 1 }): void => {
  segments = actions.map((action, i) => lesson(`s${i + 1}`, i + 1, action))
  player = new LecturePlayer()
  player.load(segments, cursor)
  show()
}

const reset = async (): Promise<void> => {
  await act(async () => { root?.unmount() })
  root = undefined
  host.remove()
  host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
}

const askCards = (): Element[] => [...host.querySelectorAll('.dt2-wb-ask')]
const overlay = (): HTMLElement | null => host.querySelector('.dt2-wb-closed')
const button = (text: string): HTMLButtonElement => {
  const found = [...host.querySelectorAll('button')].find((one) => (one.textContent?.trim() || one.getAttribute('aria-label') || '').includes(text))
  if (!found) throw new Error(`no button ${text}`)
  return found
}
const type = (box: HTMLTextAreaElement, text: string): void => {
  const set = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!
  set.call(box, text)
  box.dispatchEvent(new Event('input', { bubbles: true }))
}

describe('随堂题先盖住白板', () => {
  it('关着时仍是普通题卡；开着时只有遮罩里一张，白板和浮层先被挡住', async () => {
    setBoardPrefs({ closedBook: false })
    await act(async () => { begin([ask]) })
    expect(askCards()).toHaveLength(1)
    expect(overlay()).toBeNull()
    expect(host.querySelector('.dt2-wb-board')!.hasAttribute('inert')).toBe(false)
    await reset()
    setBoardPrefs({ closedBook: true })
    await act(async () => { begin([ask]) })
    expect(overlay()).not.toBeNull()
    expect(askCards()).toHaveLength(1)
    expect(overlay()!.contains(askCards()[0]!)).toBe(true)
    const board = host.querySelector('.dt2-wb-board')!
    expect(board.hasAttribute('inert')).toBe(true)
    expect(board.getAttribute('aria-hidden')).toBe('true')
    expect(host.querySelector('.dt2-wb-float')!.hasAttribute('inert')).toBe(true)
    expect(host.querySelector('.dt2-wb-float')!.getAttribute('aria-hidden')).toBe('true')
    expect(overlay()!.querySelector('.dt2-choice')!.closest('[inert]')).toBeNull()
    expect(document.activeElement).toBe(overlay()!.querySelector('.dt2-choice'))
  })

  it('点「看一眼白板」只收起遮挡，题卡实例和写下的草稿都在；盖回后仍可继续', async () => {
    await act(async () => { begin([free]) })
    const card = askCards()[0]!
    const box = overlay()!.querySelector('textarea')!
    await act(async () => { type(box, '我先看白板上的条件') })
    expect(box.value).toBe('我先看白板上的条件')

    button('看一眼白板').focus()
    await act(async () => { button('看一眼白板').click() })
    expect(overlay()!.hasAttribute('data-peek')).toBe(true)
    expect(button('盖回白板').getAttribute('aria-expanded')).toBe('true')
    expect(askCards()[0]).toBe(card)
    expect(overlay()!.querySelector('textarea')).toBe(box)
    expect(box.value).toBe('我先看白板上的条件')
    expect(host.querySelector('.dt2-wb-board')!.hasAttribute('inert')).toBe(false)
    expect(host.querySelector('.dt2-wb-board')!.hasAttribute('aria-hidden')).toBe(false)
    expect(document.activeElement).toBe(button('盖回白板'))

    await act(async () => { button('盖回白板').click() })
    expect(overlay()!.hasAttribute('data-peek')).toBe(false)
    expect(overlay()!.querySelector('textarea')).toBe(box)
    expect(box.value).toBe('我先看白板上的条件')
    expect(host.querySelector('.dt2-wb-board')!.hasAttribute('inert')).toBe(true)
  })

  it('选项、跳过、自由回答都在有结果后撤掉遮挡，恢复原位置的已答题卡', async () => {
    await act(async () => { begin([ask]) })
    await act(async () => { button('2 m/s').click() })
    expect(onReply).toHaveBeenCalledWith('s1', '2 m/s')
    expect(overlay()).toBeNull()
    expect(askCards()).toHaveLength(1)
    expect(host.querySelector('.dt2-wb-verdict')?.textContent).toBe('对了')
    expect(host.querySelector('.dt2-choice[data-mark="right"]')?.textContent).toContain('2 m/s')
    expect(host.querySelector('.dt2-wb-board')!.hasAttribute('inert')).toBe(false)

    await reset()
    await act(async () => { begin([free]) })
    const box = overlay()!.querySelector('textarea')!
    await act(async () => { type(box, '路程除以时间') })
    await act(async () => { button('回答').click() })
    expect(onReply).toHaveBeenLastCalledWith('s1', '路程除以时间')
    expect(overlay()).toBeNull()
    expect(host.querySelector('.dt2-wb-yours')?.textContent).toContain('路程除以时间')

    await reset()
    onReply.mockClear()
    await act(async () => { begin([ask]) })
    await act(async () => { button('先跳过').click() })
    expect(onReply).toHaveBeenCalledWith('s1', null)
    expect(overlay()).toBeNull()
    expect(host.querySelector('.dt2-wb-yours')?.textContent).toContain('这题跳过了')
  })

  it('提交等回应时仍盖着且不能重复点；没成功时留下再试，成功后恢复', async () => {
    let resolve!: () => void
    onReply.mockImplementationOnce(async (id, text) => {
      await new Promise<void>((done) => { resolve = done })
      segments = segments.map((segment) => (segment.id === id ? { ...segment, reply: text } : segment))
      player.load(segments)
      show()
    })
    await act(async () => { begin([ask]) })
    await act(async () => { button('2 m/s').click() })
    expect(onReply).toHaveBeenCalledTimes(1)
    expect(overlay()).not.toBeNull()
    expect([...overlay()!.querySelectorAll<HTMLButtonElement>('.dt2-choice')].every((one) => one.disabled)).toBe(true)
    expect(button('先跳过').disabled).toBe(true)
    expect(button('看一眼白板').disabled).toBe(false)
    await act(async () => { resolve() })
    expect(overlay()).toBeNull()

    await reset()
    onReply.mockClear()
    onReply.mockImplementationOnce(async () => undefined)
    await act(async () => { begin([ask]) })
    await act(async () => { button('2 m/s').click() })
    expect(onReply).toHaveBeenCalledTimes(1)
    expect(overlay()).not.toBeNull()
    expect(button('2 m/s').disabled).toBe(false)
    await act(async () => { button('2 m/s').click() })
    expect(onReply).toHaveBeenCalledTimes(2)
    expect(overlay()).toBeNull()
  })

  it('答到一半关掉开关会立即露出白板，但仍是同一张浮卡和同一份草稿；下一题重新按新偏好决定', async () => {
    await act(async () => { begin([free]) })
    const card = askCards()[0]!
    const box = overlay()!.querySelector('textarea')!
    await act(async () => { type(box, '写了一半') })
    await act(async () => { setBoardPrefs({ closedBook: false }) })
    expect(overlay()!.hasAttribute('data-peek')).toBe(true)
    expect(askCards()).toHaveLength(1)
    expect(askCards()[0]).toBe(card)
    expect(overlay()!.querySelector('textarea')).toBe(box)
    expect(box.value).toBe('写了一半')
    expect(host.querySelector('.dt2-wb-board')!.hasAttribute('inert')).toBe(false)
    expect(host.querySelector('[data-dt2-wb-act="peek-board"]')).toBeNull()
  })

  it('揭晓只记在当前题；换到下一道随堂题后重新盖住', async () => {
    const first = { kind: 'ask', beat: 0, segmentId: 's1', reply: undefined, action: free, at: 'a' } as Item
    const second = { ...first, segmentId: 's2', at: 'b' } as Item
    const view = (key: string): PlayerView => ({ phase: 'asking', beats: [{ key }], active: 0 } as unknown as PlayerView)
    const Probe = ({ item, beat }: { readonly item: Item; readonly beat: string }): ReactNode => {
      const gate = useAskCover({ groups: [{ items: [item] } as Group], view: view(beat), closedBook: true })
      return <button data-testid="probe" data-covered={String(gate.covered)} data-item={gate.item ? 'yes' : 'no'} onClick={gate.toggle}>probe</button>
    }
    await act(async () => { root?.render(<Probe item={first} beat="s1:0" />) })
    const probe = (): HTMLButtonElement => host.querySelector('[data-testid="probe"]')!
    expect(probe().dataset.covered).toBe('true')
    expect(probe().dataset.item).toBe('yes')
    await act(async () => { probe().click() })
    expect(probe().dataset.covered).toBe('false')
    expect(probe().dataset.item).toBe('yes')
    await act(async () => { root?.render(<Probe item={second} beat="s2:0" />) })
    expect(probe().dataset.covered).toBe('true')
    expect(probe().dataset.item).toBe('yes')
  })

  it('中英文开关、按钮、说明和 aria 都用新名字', () => {
    setLocale('zh')
    expect(getText()).toMatchObject({ coverAsk: '随堂题先盖住白板', peekBoard: '看一眼白板', coverBoardAgain: '盖回白板' })
    expect(JSON.stringify(getText())).not.toMatch(/小考先闭卷|闭卷小考|Closed-book/)
    setLocale('en')
    expect(getText()).toMatchObject({ coverAsk: 'Cover the board for in-class questions', peekBoard: 'Show the board', coverBoardAgain: 'Cover the board again' })
    expect(JSON.stringify(getText())).not.toMatch(/Closed-book checks|Closed-book check/)
  })
})
