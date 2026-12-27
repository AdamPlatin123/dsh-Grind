// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { useLabRoom } from '../../src/client/lecture/physics/room.js'

it('展开长读数时保留「回到板书」和首行数值，读到别段时不把人拉回来', () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  const callbacks = new Set<() => void>()
  vi.stubGlobal('ResizeObserver', class {
    constructor(private readonly tick: () => void) {}
    observe() { callbacks.add(this.tick) }
    disconnect() { callbacks.delete(this.tick) }
  })
  const box = document.body.appendChild(document.createElement('div'))
  const root = createRoot(box)
  function Lab() {
    const { frame } = useLabRoom(true, false)
    return <div className="dt2-wb-board"><section><header><button>回到板书</button></header>
      <div ref={frame} className="picture" />
      <div className="tools"><div className="dt2-lab-notes"><div className="dt2-lab-metrics"><span>水平速度 17.32 m/s</span></div></div></div>
    </section></div>
  }
  const rect = (selector: string, top: number, bottom: number) => {
    const el = box.querySelector<HTMLElement>(selector)!
    el.getBoundingClientRect = () => new DOMRect(0, top, 354, bottom - top)
    return el
  }
  try {
    act(() => root.render(<Lab />))
    const scroll = vi.fn()
    const board = rect('.dt2-wb-board', 52, 786)
    board.scrollTo = scroll
    rect('header', 82, 121)
    rect('.picture', 128, 366)
    rect('.tools', 370, 860)
    rect('.dt2-lab-metrics > span', 511, 534)
    const measure = () => act(() => { callbacks.forEach(f => f()) })
    measure()
    const dy = scroll.mock.calls[0]![0].top
    expect(dy).toBeGreaterThan(0)
    expect(82 - dy).toBeGreaterThanOrEqual(52)
    expect(534 - dy).toBeLessThan(786)
    // 如果只差一点就能全部露出，滚到刚好看见最后一行。
    rect('.tools', 370, 788)
    measure()
    expect(scroll.mock.calls[1]![0].top).toBe(12)
    rect('.tools', -500, -100)
    measure()
    expect(scroll).toHaveBeenCalledTimes(2)
  } finally {
    act(() => root.unmount())
    box.remove()
    vi.unstubAllGlobals()
  }
})
