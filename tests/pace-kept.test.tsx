// @vitest-environment jsdom
/** 节奏和语速选一次，换一节课还是那样；手机上点按钮轻轻震一下。 */
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { httpApi } from '../src/client/lecture/api.js'
import { setBoardPrefs } from '../src/client/lecture/prefs.js'
import { Stage } from '../src/client/lecture/views/stage.js'
import { setLocale } from '../src/client/text.js'
import { buzzOnTap } from '../src/client/ui/press.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const KEY = 'dsh-diagnostic-tutor:board'
const viewOf = (sessionId: string) => ({
  lecture: { sessionId, topic: '极限', locale: 'zh', createdAt: '2027-01-01T00:00:00.000Z' },
  segments: [{ id: `${sessionId}-1`, seq: 1, kind: 'lesson', title: '极限', steps: [{ say: '看这里', do: { type: 'write', id: 'n', text: '越来越近' } }, { say: '就这样' }] }],
})
let root: Root | undefined
const settle = (): Promise<void> => new Promise((done) => { setTimeout(done, 0) })
const named = (text: string): HTMLButtonElement => [...document.querySelectorAll('button')].find((one) => one.textContent === text)!
const press = (at: HTMLElement): Promise<void> => act(async () => { at.click(); await settle() })
/** 打开一节课，开始听，再打开播放设置。 */
const open = async (lesson: string): Promise<void> => {
  await act(async () => root?.unmount())
  document.body.innerHTML = ''
  const host = document.body.appendChild(document.createElement('div'))
  await act(async () => { root = createRoot(host); root.render(<Stage api={httpApi(lesson)} />); await settle() })
  await press(document.querySelector<HTMLElement>('[data-dt2-wb-act="play"]')!)
  await press(document.querySelector<HTMLElement>('[data-dt2-wb-act="tune"]')!)
}
const chosen = (): (string | null)[] => ['连着讲', '一步一停', '1×', '1.5×'].filter((text) => named(text).getAttribute('aria-pressed') === 'true')

beforeEach(() => {
  setLocale('zh')
  Element.prototype.scrollTo = () => {}
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }))
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    const lesson = /sessionId=(\w+)/.exec(url)?.[1] ?? (JSON.parse(String(init?.body ?? '{}')) as { sessionId?: string }).sessionId ?? 'a'
    return new Response(JSON.stringify({ ok: true, view: viewOf(lesson), tutorRunning: false }), { headers: { 'content-type': 'application/json' } })
  }))
})
afterEach(async () => { await act(async () => root?.unmount()); root = undefined; setBoardPrefs({ pace: 'flow', rate: 1 }); vi.unstubAllGlobals(); document.body.innerHTML = '' })

it('选了一步一停和 1.5 倍，下一节课打开还是这样', async () => {
  await open('a')
  expect(chosen()).toEqual(['连着讲', '1×'])
  await press(named('一步一停'))
  await press(named('1.5×'))
  expect(chosen()).toEqual(['一步一停', '1.5×'])
  await open('b')
  expect(chosen()).toEqual(['一步一停', '1.5×'])
  expect(JSON.parse(localStorage.getItem(KEY)!)).toMatchObject({ pace: 'step', rate: 1.5 })
})

it('重开以后从存下的读；存坏了的当没选过', async () => {
  const read = async (saved: unknown) => { localStorage.setItem(KEY, JSON.stringify(saved)); vi.resetModules(); const { pace, rate } = (await import('../src/client/lecture/prefs.js')).boardPrefs(); return [pace, rate] }
  expect(await read({ pace: 'step', rate: 2 })).toEqual(['step', 2])
  expect(await read({ pace: 'later', rate: 40 })).toEqual(['flow', 1])
  expect(await read({ size: 'large' })).toEqual(['flow', 1])
})

it('手指点了能点的按钮才震；鼠标点、点空白、点不了的都不震', () => {
  const vibrate = vi.fn()
  Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
  const stop = buzzOnTap()
  document.body.innerHTML = '<p>字</p><button class="dt2-btn"><i>好</i></button><label class="dt2-kind" data-disabled>选</label>'
  const tap = (selector: string, pointerType: string): void => { document.querySelector(selector)!.dispatchEvent(Object.assign(new MouseEvent('click', { bubbles: true }), { pointerType })) }
  tap('i', 'mouse'); tap('p', 'touch'); tap('label', 'touch')
  expect(vibrate).not.toHaveBeenCalled()
  tap('i', 'touch')
  expect(vibrate).toHaveBeenCalledTimes(1)
  stop()
  tap('i', 'touch')
  expect(vibrate).toHaveBeenCalledTimes(1)
  Reflect.deleteProperty(navigator, 'vibrate')
})
