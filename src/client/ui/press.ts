/**
 * 点按钮时的反应：一按就缩一点点，松手弹回来；手机上再轻轻震一下。
 *
 * - 按下去要快（60 毫秒），点得再轻也看得见；松手慢一点，弹回来。
 * - 用 `scale`，不用 `transform`：有的按钮自己要靠 `transform` 摆位置。
 * - 一缩，点在边上的鼠标就落到了外面，浏览器不算点到。所以按着的时候四周垫一圈看不见的边。
 * - 一整行那么宽的不缩，只把底色压深。
 */
const on = (...names: string[]): string => `:is(button, label, summary):is(${names.map((name) => `.dt2-${name}`).join(', ')})`
/** 小的缩得明显一点，大的只缩一点点：看上去动的距离差不多。 */
const SMALL = on('btn', 'btn-link', 'seg-item', 'chip', 'ol-tag', 'dc-btn', 'way', 'kind-chip', 'sym-key', 'sym-tab', 'sym-tip', 'wb-show', 'wb-stuff', 'place', 'crumb', 'col-head', 'jot-edge', 'jot-dye', 'wb-ring-mark')
const LARGE = on('choice', 'kind', 'idea', 'resume-open')
const ROW = on('line-open', 'strip-open', 'obsidian-entry', 'toc-row')
const HELD = ':active:not(:disabled, [data-disabled])'

export const PRESS_STYLES = `
${SMALL}, ${LARGE} { transition: scale 280ms var(--dt2-spring), transform 160ms var(--dt2-out), background-color 160ms, color 160ms, box-shadow 160ms, opacity 160ms; -webkit-tap-highlight-color: transparent; }
${SMALL}${HELD} { scale: 0.96; transition-duration: 60ms; }
${LARGE}${HELD} { scale: 0.985; transition-duration: 60ms; }
${LARGE}${HELD}:is(.dt2-kind, .dt2-choice):not([aria-pressed="true"], :has(input:checked)) { background-color: var(--dt2-press); }
:is(${SMALL}, ${LARGE})${HELD}:not(.dt2-jot-dye)::before { content: ''; position: absolute; inset: -3%; }
.dt2-btn-link${HELD} { opacity: 0.65; }
.dt2-seg-item${HELD}:not([aria-pressed="true"], [aria-selected="true"], :has(input:checked)) { background: var(--dt2-hover); color: var(--dt2-text); }
${ROW} { -webkit-tap-highlight-color: transparent; } ${ROW}${HELD} { background-color: var(--dt2-press); } .dt2-strip-open { border-radius: inherit; }
/* 课程列表的一行，连右边的「…」一起变深，不从中间切开 */
.dt2-topic:has(> .dt2-topic-open:active) { background: var(--dt2-press); } .dt2-topic-open { -webkit-tap-highlight-color: transparent; }
@media (prefers-reduced-motion: reduce) { :is(${SMALL}, ${LARGE})${HELD} { scale: none; opacity: 0.7; } }
`

/** 手指点了我们的按钮，轻轻震一下。只有安卓的浏览器会震；电脑、iPhone 和 iPad 上什么也不做。 */
const BUZZ_MS = 8
export function buzzOnTap(): () => void {
  if (typeof navigator.vibrate !== 'function') return () => undefined
  const tap = (event: MouseEvent): void => {
    const { pointerType } = event as PointerEvent
    if (pointerType !== 'touch' || !(event.target as Element | null)?.closest?.(':is(button, label, summary)[class*="dt2-"]:not(:disabled, [data-disabled])')) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    navigator.vibrate(BUZZ_MS)
  }
  document.addEventListener('click', tap, true)
  return () => document.removeEventListener('click', tap, true)
}
