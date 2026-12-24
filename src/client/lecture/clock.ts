import { useEffect } from 'react'

import type { LecturePlayer } from './player.js'

/** 推动播放器往前走。页面在后台时浏览器不给动画帧，改用定时器，声音和进度才不会脱节。 */
export function useClock(player: LecturePlayer, running: boolean): void {
  useEffect(() => {
    if (!running) return undefined
    let last = performance.now()
    let frame = 0
    const step = (): void => { const now = performance.now(); player.tick(Math.min(500, now - last)); last = now }
    const loop = (): void => { step(); frame = requestAnimationFrame(loop) }
    frame = requestAnimationFrame(loop)
    const timer = setInterval(() => { if (document.hidden) step() }, 250)
    return () => { cancelAnimationFrame(frame); clearInterval(timer) }
  }, [player, running])
}
