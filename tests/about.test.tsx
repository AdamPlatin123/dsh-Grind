// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it } from 'vitest'

import { About, GROUP_CODE_ENDS } from '../src/client/study/about.js'
import { setLocale } from '../src/client/text.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

it('群码没过期就放出来，到了那天换成去 GitHub 看', async () => {
  setLocale('zh')
  // jsdom 没有 showModal 和 close
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () { this.open = false; this.dispatchEvent(new Event('close')) }
  const root = createRoot(document.body.appendChild(document.createElement('div')))
  const click = (name: string) => act(async () => document.querySelector<HTMLElement>(`[data-dt2-action="${name}"]`)!.click())
  await act(async () => root.render(<About now={new Date(2027, 0, 3, 23, 59)} />))
  expect(document.querySelector('dialog')).toBeNull()
  await click('about')
  expect(document.querySelector('dialog img')).not.toBeNull()
  await click('close-about')
  expect(document.querySelector('dialog')).toBeNull()

  expect(GROUP_CODE_ENDS).toBe('2027-01-04')
  await act(async () => root.render(<About now={new Date(2027, 0, 4)} />))
  await click('about')
  expect(document.querySelector('dialog img')).toBeNull()
  expect(document.querySelector('.dt2-about-group a')?.getAttribute('href')).toContain('wechat-group.png')
  await act(async () => root.unmount())
})
