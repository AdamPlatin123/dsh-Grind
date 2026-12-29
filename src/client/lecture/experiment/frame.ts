import type { LabFrame, OwnFigure, TrialFrame } from '../../../model/lecture/types.js'

/** 只随主动插话带上正看着的实验，或者自己拨过的电路、光线。圈了就认圈住的那张；没圈又不止一张，就不猜。
 *  不记录拖动历史，也不把 A 的数当成 B。 */
export function visibleTrial(root: Element | null, circledAt?: string): TrialFrame | undefined {
  if (!root) return
  const pane = root.querySelector('.dt2-wb-board')?.getBoundingClientRect()
  if (!pane) return
  const visible = [...root.querySelectorAll<HTMLElement>('.dt2-lab[data-lesson=try], .dt2-wb-live[data-own], .dt2-dc-pad[data-own]')].filter(el => {
    const box = el.getBoundingClientRect()
    const key = el.closest<HTMLElement>('[data-at]')?.dataset.at
    return key && (!circledAt || key === circledAt) && box.width && box.bottom > pane.top && box.top < pane.bottom
  })
  if (visible.length !== 1) return
  const el = visible[0]!, at = el.closest<HTMLElement>('[data-at]')!.dataset.at!
  if (el.dataset.own) return { at, own: JSON.parse(el.dataset.own) as OwnFigure }
  const setups = [...el.querySelectorAll<SVGElement>('svg[data-trial]')].map(e => JSON.parse(e.dataset.trial!) as LabFrame['setups'][number])
  if (setups.length) return { at, setups }
}
