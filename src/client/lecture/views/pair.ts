/** 单栏里，讲到同一行的图和推导时一起找位置。实验量到窄屏后会从横排变成方图。 */
export function followPair(board: HTMLElement, figure: HTMLElement, note: HTMLElement, jump: boolean, touched: () => boolean) {
  let previous = ''
  const place = () => {
    if (touched() || figure.querySelector('[data-lesson="try"]')) return
    const a = figure.getBoundingClientRect(), b = note.getBoundingClientRect()
    const height = board.clientHeight
    const top = Math.min(a.top, b.top)
    const span = Math.max(a.bottom, b.bottom) - top
    const size = [height, Math.round(span), Math.round(a.width)].join('/')
    if (previous === size) return
    const room = height - 43
    // 很长的表格允许接着往下读，先保住图。短的则连同第一步的标题一起留在眼前。
    const head = figure.dataset.beat?.endsWith(':0:v') ? 76 : 20
    const spare = Math.max(8, Math.min(head, room - span))
    const delta = top - board.getBoundingClientRect().top - spare
    if (Math.abs(delta) > 1) board.scrollTo({ top: board.scrollTop + delta, behavior: jump || previous ? 'auto' : 'smooth' })
    previous = size
  }
  place()
  if (typeof ResizeObserver === 'undefined') return
  const observer = new ResizeObserver(place)
  observer.observe(figure)
  observer.observe(note)
  observer.observe(board)
  return () => observer.disconnect()
}
