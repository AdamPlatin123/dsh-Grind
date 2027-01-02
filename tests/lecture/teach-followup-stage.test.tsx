// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, onTestFinished, vi } from 'vitest'
import type { LectureApi } from '../../src/client/lecture/api.js'
import { setBoardPrefs } from '../../src/client/lecture/prefs.js'
import { Stage } from '../../src/client/lecture/views/stage.js'
import { setLocale } from '../../src/client/text.js'
import { revise } from '../../src/model/lecture/chalk/state.js'
import type { Chalk, LectureView } from '../../src/model/lecture/types.js'

const graph: Chalk = { type: 'chalk', id: 'route', domain: 'graph', parts: [
  { id: 'A', kind: 'vertex' }, { id: 'B', kind: 'vertex' }, { id: 'C', kind: 'vertex' },
  { id: 'bc', kind: 'edge', from: 'B', to: 'C' },
] }
const lesson: LectureView = {
  lecture: { v: 1, sessionId: 'x', topic: '连接', locale: 'zh', createdAt: '', cursor: { segmentId: 's1', step: 0 } },
  segments: [{ v: 1, sessionId: 'x', id: 's1', seq: 1, title: '连线', kind: 'lesson', createdAt: '',
    steps: [{ say: '这里有三个点。', do: graph }] }],
}

it('在课堂改图后举手，原图编号和增量连线一起送出', async () => {
  const view = lesson
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
  const scrollTo = Element.prototype.scrollTo
  Element.prototype.scrollTo = () => {}
  setLocale('zh')
  setBoardPrefs({ trying: 'listen' })
  const box = document.body.appendChild(document.createElement('div'))
  const root = createRoot(box)
  onTestFinished(() => {
    act(() => root.unmount())
    box.remove()
    if (scrollTo) Element.prototype.scrollTo = scrollTo
    else Reflect.deleteProperty(Element.prototype, 'scrollTo')
    vi.unstubAllGlobals()
  })
  const now = async () => ({ view, tutorRunning: true })
  const asked: Parameters<LectureApi['question']>[] = []
  const api: LectureApi = { state: now, start: now, more: now, cursor: now, anchor: now, guess: now, reply: now,
    question: async (...args) => { asked.push(args); return now() } }
  await act(async () => { root.render(<Stage api={api} />) })
  const press = async (text: string) => {
    const button = [...box.querySelectorAll('button')].find(b => b.textContent === text)
    if (!button) throw Error(text + ' 不在当前画面 ' + box.textContent?.slice(0, 300))
    await act(async () => { button.click() })
  }
  expect(box.querySelectorAll('[data-chalk-explore]')).toHaveLength(1)
  await press('自己试试')
  await press('＋ 边')
  await press('连边')
  await press('按改后条件问')
  expect(asked).toHaveLength(1)
  const [text, circled, known, point, trial, edit] = asked[0]!
  expect(text).toContain('route')
  expect(edit).toMatchObject({ type: 'revise', target: 'route', add: [{ kind: 'edge', from: 'A', to: 'B' }] })
  expect([circled, known, point, trial]).toEqual([undefined, false, undefined, undefined])
  const result = revise(graph, edit!)
  expect(result.ok && result.scene.parts).toEqual([...graph.parts, ...edit!.add!])
  expect(graph.parts).toHaveLength(4)
})
