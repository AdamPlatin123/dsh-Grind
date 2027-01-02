// @vitest-environment jsdom
/** 举手提问和导师回应摆在一起：单问、圈着问、合答、嵌套追问、无问回应与离线笔记。 */
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { LecturePlayer } from '../../src/client/lecture/player.js'
import { Board } from '../../src/client/lecture/views/board.js'
import { ringsOf } from '../../src/client/lecture/views/pen.js'
import { NotesPage } from '../../src/client/share/notes.js'
import { setLocale } from '../../src/client/text.js'
import type { Circled, LectureView, SavedNotes, Segment } from '../../src/model/lecture/types.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const at = '2026-12-25T00:00:00.000Z'
const seg = (id: string, seq: number, part: Partial<Segment> = {}): Segment => ({
  v: 1, id, sessionId: 'x', seq, kind: 'lesson', title: `第 ${seq} 段`,
  steps: [{ say: '先看这里。', do: { type: 'write', id: `w${seq}`, text: '每页 4096 字节' } }],
  createdAt: at, ...part,
})
const lesson = seg('s1', 1, {
  title: '分页地址',
  steps: [
    { say: '先写下页大小。', do: { type: 'write', id: 'p1', text: '每页 4096 字节\n咖啡 90 度' } },
    { say: '接着看下一页。' },
  ],
})
const circled: Circled = { at: 's1:0', spots: ['u2-5'], words: '「4096」', within: '每页 4096 字节' }
const circled2: Circled = { at: 's1:0', spots: ['u9-10'], words: '「90」', within: '咖啡 90 度' }

describe('回答卡片显示学习者的提问', () => {
  let root: Root | undefined
  let player: LecturePlayer | undefined

  beforeEach(() => {
    setLocale('zh')
    Element.prototype.scrollTo = () => {}
    vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
  })
  afterEach(() => {
    act(() => root?.unmount())
    player?.dispose()
    root = undefined
    player = undefined
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
  })

  async function renderBoard(segments: Segment[], cursor?: LectureView['lecture']['cursor'], locale: 'zh' | 'en' = 'zh'): Promise<HTMLElement> {
    setLocale(locale)
    player = new LecturePlayer({ offline: true })
    player.setInstant(true)
    const last = segments.at(-1)!
    player.load(segments, cursor ?? { segmentId: last.id, step: last.steps.length - 1 })
    const view = player.getView()
    const lectureView: LectureView = {
      lecture: { v: 1, sessionId: 'x', topic: '分页', locale, createdAt: at },
      segments,
    }
    const rings = ringsOf(lectureView, view, null, false, false)
    const host = document.body.appendChild(document.createElement('div'))
    await act(async () => {
      root = createRoot(host)
      root.render(<Board segments={segments} player={player!} view={view} rings={rings} onReply={async () => {}} />)
    })
    return host
  }

  it('举手文字提问：问题本身摆在「导师的回应」上方，并保留数学公式和普通符号', async () => {
    const answer = seg('s2', 2, {
      kind: 'answer', title: '缩到手能数：每页 8 个字节', anchor: 's1:0',
      question: '为什么 $2^{12}$ 是页内位置，而 $20 和 *20* 不变？',
      steps: [{ say: '把数缩小到能手数。', do: { type: 'write', id: 'a1', text: '13 = 1 × 8 + 5' } }],
    })
    const host = await renderBoard([lesson, answer], { segmentId: 's1', step: 1 })
    const group = host.querySelector<HTMLElement>('[data-dt2-wb-group="s2"]')!
    const asked = group.querySelector<HTMLElement>('[data-dt2-wb-asked]')!
    const tag = group.querySelector<HTMLElement>('.dt2-wb-tag')!

    expect(asked.querySelector('.dt2-wb-asked-tag')!.textContent).toBe('你的提问')
    expect(asked.querySelector('.dt2-wb-asked-text')!.textContent).toContain('$20 和 *20* 不变？')
    expect(asked.querySelector('.dt2-wb-asked-text .dt2-math')).not.toBeNull()
    expect(tag.textContent).toBe('导师的回应')
    expect(asked.compareDocumentPosition(tag) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('英文界面显示 You asked 和 Your tutor responds', async () => {
    const answer = seg('s2', 2, {
      kind: 'answer', title: 'Smaller page size', anchor: 's1:0',
      question: 'Why are the low 12 bits the offset?',
      steps: [{ say: 'Because 2^12 is 4096.' }],
    })
    const host = await renderBoard([lesson, answer], { segmentId: 's1', step: 1 }, 'en')
    const group = host.querySelector<HTMLElement>('[data-dt2-wb-group="s2"]')!
    expect(group.querySelector('.dt2-wb-asked-tag')!.textContent).toBe('You asked')
    expect(group.querySelector('.dt2-wb-asked-text')!.textContent).toBe('Why are the low 12 bits the offset?')
    expect(group.querySelector('.dt2-wb-tag')!.textContent).toBe('Your tutor responds')
  })

  it('圈一下再问：问题框里同时保留可点回看的「你圈的是」和提问原话', async () => {
    const answer = seg('s2', 2, {
      kind: 'answer', title: '4096 怎么来', anchor: 's1:0',
      circled, question: '如果一页改成 8 KB 呢？',
      steps: [{ say: '那就是低 13 位。' }],
    })
    const host = await renderBoard([lesson, answer], { segmentId: 's1', step: 1 })
    const asked = host.querySelector<HTMLElement>('[data-dt2-wb-group="s2"] [data-dt2-wb-asked]')!
    const lookBack = asked.querySelector<HTMLButtonElement>('[data-dt2-wb-act="look-back"]')!

    expect(lookBack.textContent).toBe('你圈的是 「4096」')
    expect(asked.querySelector('.dt2-wb-asked-text')!.textContent).toBe('如果一页改成 8 KB 呢？')
    await act(async () => { lookBack.click() })
    expect(host.querySelector('[data-flash]')).not.toBeNull()
  })

  it('合答多个举手：逐条列出每个问题，各自的圈都能点回白板', async () => {
    const answer = seg('s2', 2, {
      kind: 'answer', title: '一起说清', anchor: 's1:0',
      circled, question: '八从哪里来？',
      answeredHands: [
        { id: 'q1', question: '八从哪里来？', asked: circled },
        { id: 'q2', question: '为什么 90 度降得快？', asked: circled2 },
      ],
      steps: [{ say: '两个一起看。' }],
    })
    const host = await renderBoard([lesson, answer], { segmentId: 's1', step: 1 })
    const items = [...host.querySelectorAll<HTMLElement>('[data-dt2-wb-group="s2"] .dt2-wb-asked-item')]

    expect(items).toHaveLength(2)
    expect(items.map((el) => el.querySelector('.dt2-wb-asked-text')!.textContent)).toEqual(['八从哪里来？', '为什么 90 度降得快？'])
    expect(items.map((el) => el.querySelector('[data-dt2-wb-act="look-back"]')!.textContent)).toEqual(['你圈的是 「4096」', '你圈的是 「90」'])
  })

  it('无提问文字的回应（如无圈答复、分享更正、仅圈无字）不出现空问题框', async () => {
    const plain = seg('s2', 2, { kind: 'answer', title: '对自写答案的回应', anchor: 's1:0', steps: [{ say: '写得对。' }] })
    const fix = seg('s3', 3, { kind: 'answer', title: '改一下符号', anchor: 's1:0', correction: true, steps: [{ say: '应该是减号。' }] })
    const circleOnly = seg('s4', 4, { kind: 'answer', title: '看这一处', anchor: 's1:0', circled, steps: [{ say: '这是页大小。' }] })
    const host = await renderBoard([lesson, plain, fix, circleOnly], { segmentId: 's1', step: 1 })

    expect(host.querySelector('[data-dt2-wb-group="s2"] [data-dt2-wb-asked]')).toBeNull()
    expect(host.querySelector('[data-dt2-wb-group="s3"] [data-dt2-wb-asked]')).toBeNull()
    expect(host.querySelector('[data-dt2-wb-group="s3"] .dt2-wb-tag')!.textContent).toBe('导师的更正')
    expect(host.querySelector('[data-dt2-wb-group="s4"] [data-dt2-wb-asked]')).toBeNull()
    expect(host.querySelector('[data-dt2-wb-group="s4"] [data-dt2-wb-act="look-back"]')!.textContent).toBe('你圈的是 「4096」')
  })

  it('听回答时再追问：原回答拆成两段，问题只在开头出现一次', async () => {
    const first = seg('s2', 2, {
      kind: 'answer', title: '第一层回答', anchor: 's1:0', question: '为什么要分页？',
      steps: [{ say: '第一步。', do: { type: 'write', id: 'a1', text: '防止碎片' } }, { say: '第二步。', do: { type: 'write', id: 'a2', text: '按页分配' } }],
    })
    const nested = seg('s3', 3, {
      kind: 'answer', title: '追问回答', anchor: 's2:0', question: '什么是外部碎片？',
      steps: [{ say: '就是空隙太碎装不下。' }],
    })
    const host = await renderBoard([lesson, first, nested], { segmentId: 's1', step: 1 })
    const s2Groups = [...host.querySelectorAll<HTMLElement>('[data-dt2-wb-group="s2"]')]

    expect(s2Groups).toHaveLength(2)
    expect(s2Groups[0]!.querySelector('[data-dt2-wb-asked]')!.textContent).toContain('为什么要分页？')
    expect(s2Groups[1]!.querySelector('[data-dt2-wb-asked]')).toBeNull()
    expect(host.querySelector('[data-dt2-wb-group="s3"] [data-dt2-wb-asked]')!.textContent).toContain('什么是外部碎片？')
  })

  it('存下来的笔记里也把提问和回答摆在一起', async () => {
    const answer = seg('s2', 2, {
      kind: 'answer', title: '缩到手能数', anchor: 's1:0', question: '低 12 位为什么就是页内偏移？',
      steps: [{ say: '因为一页 4096 个字节。' }],
    })
    const notes: SavedNotes = {
      v: 1, jots: [], look: { width: 800, font: 'cmu', size: 'medium' }, pictures: {}, sheets: {},
      view: { lecture: { v: 1, sessionId: 'notes', topic: '分页', locale: 'zh', createdAt: at }, segments: [lesson, answer] },
    }
    const host = document.body.appendChild(document.createElement('div'))
    await act(async () => {
      root = createRoot(host)
      root.render(<NotesPage notes={notes} />)
    })
    const asked = host.querySelector<HTMLElement>('[data-dt2-wb-group="s2"] [data-dt2-wb-asked]')!
    expect(asked.textContent).toContain('你的提问')
    expect(asked.textContent).toContain('低 12 位为什么就是页内偏移？')
  })
})
