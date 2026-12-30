// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { boardPrefs, setBoardPrefs } from '../../src/client/lecture/prefs.js'
import { BOARD_STYLES } from '../../src/client/lecture/styles.js'

const saved = new Map<string, string>()
beforeEach(() => {
  saved.clear()
  vi.stubGlobal('localStorage', { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => { saved.set(key, value) } })
  setBoardPrefs({ closedBook: false })
})
afterEach(() => { vi.unstubAllGlobals() })

it('小考先闭卷默认关闭，打开后会记住，也可以再关掉', () => {
  expect(boardPrefs().closedBook).toBe(false)
  setBoardPrefs({ closedBook: true })
  expect(boardPrefs().closedBook).toBe(true)
  expect(JSON.parse(saved.get('dsh-diagnostic-tutor:board')!).closedBook).toBe(true)
  setBoardPrefs({ closedBook: false })
  expect(boardPrefs().closedBook).toBe(false)
})

it('闭卷层是不透明覆盖层并保留独立题卡，不是把答案藏进样式', () => {
  expect(BOARD_STYLES).toContain('.dt2-wb-closed {')
  expect(BOARD_STYLES).toMatch(/\.dt2-wb-closed \{[^}]*background: var\(--dt2-bg\)/)
  expect(BOARD_STYLES).toContain('.dt2-wb-closed-card')
})
