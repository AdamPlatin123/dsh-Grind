// @vitest-environment jsdom
/** 写板书的那支笔：写到哪一行就停在哪一行。每一行自己定了位，量位置时不能只量到那一行为止。 */
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, expect, it, vi } from 'vitest'

import type { LecturePlayer } from '../../src/client/lecture/player.js'
import * as progress from '../../src/client/lecture/views/progress.js'
import { WriteCard } from '../../src/client/lecture/views/write.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
afterEach(() => { vi.restoreAllMocks(); document.body.replaceChildren() })

it('写到第三行，笔就在第三行', async () => {
  // jsdom 不排版：一行 40 高，行里的字从 5 开始；行自己是定了位的
  const line = (el: Element): HTMLElement | null => el.closest('.dt2-wb-line')
  vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockImplementation(function (this: HTMLElement) { return this.dataset.u === undefined ? this.closest('.dt2-wb-note') : line(this) })
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (this: HTMLElement) { return this.dataset.u === undefined ? [...this.parentElement!.querySelectorAll(':scope > .dt2-wb-line')].indexOf(this) * 40 : 5 })
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(30)
  let p = 0.05
  vi.spyOn(progress, 'progressAt').mockImplementation(() => p)
  let frame = (): void => {}
  const player = { onFrame: (draw: () => void) => { frame = draw; return () => {} }, subscribe: () => () => {} } as unknown as LecturePlayer
  const root = createRoot(document.body.appendChild(document.createElement('div')))
  const item = { kind: 'write', beat: 0, marks: [], planned: [], action: { type: 'write', id: 'n', text: '# 标题\n第二行\n第三行' } }
  await act(async () => root.render(<WriteCard item={item as never} player={player} />))
  const at = (): string => document.querySelector<SVGSVGElement>('.dt2-wb-pen')!.style.transform
  p = 0.1; frame()
  expect(at()).toContain(', 15px)')
  p = 0.95; frame()
  expect(at()).toContain(', 95px)')
  await act(async () => root.unmount())
})
