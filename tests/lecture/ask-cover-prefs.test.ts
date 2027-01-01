// @vitest-environment jsdom
/** 随堂题先盖住白板：默认关，只记在本机，可以再关。 */
import { afterEach, expect, it, vi } from 'vitest'

const KEY = 'dsh-diagnostic-tutor:board'

afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })

it('没存过或旧存档没这个开关时默认关闭', async () => {
  const saved = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => { saved.set(key, value) } })
  vi.resetModules()
  const prefs = await import('../../src/client/lecture/prefs.js')
  expect(prefs.boardPrefs().closedBook).toBe(false)
})

it('打开会连同其他偏好一起记住，重读仍然打开，也可以再关掉', async () => {
  const saved = new Map<string, string>([[KEY, JSON.stringify({ font: 'Georgia', closedBook: 'yes' })]])
  vi.stubGlobal('localStorage', { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => { saved.set(key, value) } })
  vi.resetModules()
  const first = await import('../../src/client/lecture/prefs.js')
  expect(first.boardPrefs().closedBook).toBe(false)
  first.setBoardPrefs({ closedBook: true })
  expect(JSON.parse(saved.get(KEY)!).closedBook).toBe(true)
  expect(JSON.parse(saved.get(KEY)!).font).toBe('Georgia')

  vi.resetModules()
  const again = await import('../../src/client/lecture/prefs.js')
  expect(again.boardPrefs().closedBook).toBe(true)
  again.setBoardPrefs({ closedBook: false })
  expect(again.boardPrefs().closedBook).toBe(false)
  expect(JSON.parse(saved.get(KEY)!).closedBook).toBe(false)
})
