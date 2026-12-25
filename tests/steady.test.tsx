// @vitest-environment jsdom
import { act, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'

import { Steady } from '../src/client/ui/steady.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const cleanup: (() => void)[] = []
afterEach(async () => { await act(async () => { while (cleanup.length) cleanup.pop()!() }) })
async function show(node: ReactNode): Promise<HTMLElement> {
  const container = document.body.appendChild(document.createElement('div'))
  const root = createRoot(container)
  cleanup.push(() => { root.unmount(); container.remove() })
  await act(async () => { root.render(<Steady>{node}</Steady>) })
  return container
}
/** 同一个地方连点：第几下由浏览器数，落在哪个按钮上看当时那里是谁。 */
const click = (from: HTMLElement, nth: number): Promise<void> => act(async () => { from.querySelector('button')!.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: nth })) })

/** 点一下就把自己换成另一个按钮，像「举手提问」换成「不问了」。 */
function Swap({ log }: { readonly log: string[] }): ReactNode {
  const [open, setOpen] = useState(false)
  return open
    ? <button key="b" type="button" onClick={() => { log.push('关'); setOpen(false) }}>不问了</button>
    : <button key="a" type="button" onClick={() => { log.push('开'); setOpen(true) }}>举手提问</button>
}

describe('双击', () => {
  it('第二下落在换上来的另一个按钮上：不算；停一下再点，算', async () => {
    const log: string[] = []
    const at = await show(<Swap log={log} />)
    await click(at, 1)
    await click(at, 2)
    expect(log).toEqual(['开'])
    await click(at, 1)
    expect(log).toEqual(['开', '关'])
  })

  it('同一个按钮连点，每一下都算；字变了就是另一个意思，不算', async () => {
    let steps = 0
    const next = await show(<button type="button" aria-label="下一步" onClick={() => { steps += 1 }} />)
    for (const nth of [1, 2, 3]) await click(next, nth)
    expect(steps).toBe(3)

    const log: boolean[] = []
    function Toggle(): ReactNode {
      const [on, setOn] = useState(false)
      return <button type="button" onClick={() => { log.push(!on); setOn(!on) }}>{on ? '停一下' : '接着讲'}</button>
    }
    const toggle = await show(<Toggle />)
    await click(toggle, 1)
    await click(toggle, 2)
    expect(log).toEqual([true])
  })

  it('键盘按的（不带次数）照常；DSH 自己的对话不管', async () => {
    const log: string[] = []
    const at = await show(<Swap log={log} />)
    await click(at, 0)
    await click(at, 0)
    expect(log).toEqual(['开', '关'])
    const chat = await show(<div className="dt2-chat-col"><Swap log={log} /></div>)
    await click(chat, 1)
    await click(chat, 2)
    expect(log).toEqual(['开', '关', '开', '关'])
  })
})
