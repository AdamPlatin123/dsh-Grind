/** 白板两边的留白、拖着走，和学习者自己写写画画的样式。 */
import { EDGE } from './jot/pan.js'

const cursor = (art: string, x: number, y: number, or: string): string => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32'>${art}</svg>`)}") ${x} ${y}, ${or}`
const PEN = cursor("<g transform='rotate(42 4 28)' stroke='white' stroke-width='1.4' stroke-linejoin='round'><path fill='#333' d='M2.8 28 1 22h6l-1.8 6z'/><path fill='#4176e6' d='M0 22.5V3a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v19.5z'/></g>", 4, 28, 'crosshair')
const MARKER = cursor("<g transform='rotate(38 4 28)' stroke='white' stroke-width='1.4' stroke-linejoin='round'><path fill='#f2b51d' d='M1.4 28V22.5h6V26z'/><path fill='#4b5262' d='M-1 22.5V4a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v18.5z'/></g>", 4, 27, 'crosshair')
const ERASER = cursor("<circle cx='11' cy='11' r='8' fill='white' fill-opacity='.8' stroke='#4b5262' stroke-width='1.6'/>", 11, 11, 'cell')

export const JOT_STYLES = `
/* 白板是一张比窗口宽的纸，板书摆中间，两边空着写备注。横着不给滚动条，按住空白处拖 */
.dt2-wb-canvas { box-sizing: border-box; width: calc(100% + ${EDGE * 2}px); padding: 0 ${EDGE}px; }
.dt2-wb-board:has(> .dt2-wb-canvas) { overflow-x: hidden; touch-action: pan-y pinch-zoom; cursor: grab; }
.dt2-wb-canvas :is(.dt2-wb-item, .dt2-wb-group-head, .dt2-wb-answer-head, .dt2-wb-instant, .dt2-wb-end, .dt2-wb-desk) { cursor: auto; }
.dt2-wb-board[data-jotting="hand"] .dt2-wb-canvas :is(.dt2-wb-item, .dt2-wb-group-head, .dt2-wb-answer-head, .dt2-wb-instant, .dt2-wb-end) { cursor: grab; user-select: none; -webkit-user-select: none; }
.dt2-wb-board.dt2-wb-board[data-panning], .dt2-wb-board.dt2-wb-board[data-panning] .dt2-wb-canvas * { cursor: grabbing; user-select: none; -webkit-user-select: none; }

/* 工具条：浮在控制条上面 */
.dt2-jotbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 2px; max-width: 100%; box-sizing: border-box; padding: 5px 6px; border-radius: 16px; background: var(--dt2-raised); box-shadow: var(--dt2-lift-3); animation: dt2-pop-in 180ms var(--dt2-out); }
.dt2-jotbar > .dt2-btn[aria-pressed="true"] { background: var(--dt2-tint-2); color: var(--dt2-accent-ink); }
.dt2-jotbar > i { width: 1px; height: 20px; margin: 0 6px; background: var(--dt2-line); }
.dt2-jotbar > span { flex-basis: 100%; padding: 2px 0 3px; color: var(--dt2-coral-ink); font-size: 12px; text-align: center; }
.dt2-jot-dye { position: relative; width: 30px; height: 34px; padding: 0; border: 0; background: none; cursor: pointer; }
.dt2-jot-dye::before { content: ''; position: absolute; inset: 0; margin: auto; width: 16px; height: 16px; border-radius: 50%; background: var(--dye); transition: transform 160ms var(--dt2-out); }
.dt2-jot-dye[data-kind="mark"]::before { width: 20px; height: 13px; border-radius: 4px; }
.dt2-jot-dye:hover::before { transform: scale(1.12); }
.dt2-jot-dye[aria-pressed="true"]::before { outline: 2px solid var(--dt2-accent); outline-offset: 2.5px; }
.dt2-jot-dye:focus-visible { outline: 2px solid var(--dt2-accent); outline-offset: -2px; border-radius: 9px; }
.dt2-wb-where { display: flex; align-items: center; gap: 8px; min-width: 0; }
.dt2-wb-note-open[aria-pressed="true"] { background: var(--dt2-tint-2); color: var(--dt2-accent-ink); }

/* 笔的颜色。荧光笔的淡一点，叠在字上字还看得清 */
:is(.dt2-wb-board-wrap, .dt2-jotbar) [data-color="ink"] { --dye: var(--dt2-text); --glow: rgba(120, 128, 140, 0.3); }
:is(.dt2-wb-board-wrap, .dt2-jotbar) [data-color="blue"] { --dye: var(--dt2-accent-ink); --glow: #bfdcff; }
:is(.dt2-wb-board-wrap, .dt2-jotbar) [data-color="red"] { --dye: #dd3f2c; --glow: #ffcabf; }
:is(.dt2-wb-board-wrap, .dt2-jotbar) [data-color="green"] { --dye: var(--dt2-green); --glow: #bdeeb8; }
:is(.dt2-wb-board-wrap, .dt2-jotbar) [data-color="amber"] { --dye: var(--dt2-amber); --glow: #ffe27a; }
/* 书页在深色里也是白纸 */
.dt2-wb-board-wrap :is([data-on-page] [data-color="ink"], [data-on-page][data-color="ink"]) { --dye: #23262d; }
body[data-ds-dark-theme] :is(.dt2-wb-board-wrap, .dt2-jotbar) [data-color="blue"] { --glow: rgba(110, 165, 255, 0.4); }
body[data-ds-dark-theme] :is(.dt2-wb-board-wrap, .dt2-jotbar) [data-color="red"] { --dye: #ff8168; --glow: rgba(255, 125, 100, 0.4); }
body[data-ds-dark-theme] :is(.dt2-wb-board-wrap, .dt2-jotbar) [data-color="green"] { --glow: rgba(78, 209, 126, 0.36); }
body[data-ds-dark-theme] :is(.dt2-wb-board-wrap, .dt2-jotbar) [data-color="amber"] { --glow: rgba(250, 196, 70, 0.4); }
.dt2-jotbar .dt2-jot-dye[data-kind="mark"] { --dye: var(--glow); }

.dt2-wb-board[data-jotting]:not([data-jotting="hand"]) { touch-action: none; user-select: none; -webkit-user-select: none; }
.dt2-wb-board[data-jotting="pen"] { cursor: ${PEN}; }
.dt2-wb-board[data-jotting="mark"] { cursor: ${MARKER}; }
.dt2-wb-board[data-jotting="erase"] { cursor: ${ERASER}; }
.dt2-wb-board[data-jotting="text"] { cursor: text; }
.dt2-wb-board[data-jotting]:not([data-jotting="hand"]) .dt2-wb-canvas :not(button, button *, a, a *, input, textarea, select, option, label) { cursor: inherit; }

/* 写好的。放在每样板书里面，从它的左上角量 */
.dt2-jots { position: absolute; left: 0; top: 0; width: 0; height: 0; }
.dt2-jots > svg { position: absolute; left: 0; top: 0; z-index: 1; overflow: visible; pointer-events: none; }
.dt2-jots > .dt2-jots-flat { mix-blend-mode: multiply; } body[data-ds-dark-theme] .dt2-jots > .dt2-jots-flat { mix-blend-mode: normal; }
.dt2-jot-stroke { --wide: 2.6px; fill: none; stroke: var(--dye); stroke-width: var(--wide); stroke-linecap: round; stroke-linejoin: round; }
.dt2-jot-stroke[data-kind="mark"] { --wide: 17px; stroke: var(--glow); }
.dt2-wb-ink > .dt2-jot-stroke[data-kind="mark"] { stroke-opacity: 0.75; }
.dt2-jot-lit { fill: var(--glow); }
.dt2-jot-hit { fill: none; stroke: transparent; stroke-width: 18px; stroke-linecap: round; stroke-linejoin: round; }
.dt2-wb-board[data-jotting="erase"] .dt2-jot-hit { pointer-events: stroke; }
.dt2-wb-board[data-jotting="erase"] .dt2-jot-lit { pointer-events: all; }
.dt2-jots [data-rubbed] { opacity: 0.25; }
.dt2-jot-text { position: absolute; z-index: 2; box-sizing: border-box; width: max-content; max-width: 20em; margin: 0; padding: 2px 6px; border-radius: 7px; color: var(--dye); font-size: 0.86em; line-height: 1.55; overflow-wrap: anywhere; pointer-events: none; }
.dt2-wb-board:is([data-jotting="erase"], [data-jotting="text"]) .dt2-jot-text { pointer-events: auto; }
.dt2-wb-board[data-jotting="text"] .dt2-jot-text:hover:not(.dt2-jot-typing) { box-shadow: 0 0 0 1px var(--dt2-line); }
.dt2-jot-text.dt2-jot-typing { display: block; min-width: 9em; border: 0; outline: none; resize: none; overflow: hidden; background: var(--dt2-raised); box-shadow: 0 0 0 1.5px var(--dt2-accent), var(--dt2-lift-1); font-family: inherit; pointer-events: auto; field-sizing: content; }
.dt2-wb-board .dt2-jot-text.dt2-jot-typing:focus-visible { outline: none; }
/* 写在边上、露不出来的，边上留个小标 */
.dt2-jot-edge { position: absolute; z-index: 1; display: grid; place-items: center; width: 30px; height: 34px; margin-top: -17px; padding: 0; border: 0; background: var(--dt2-raised); color: var(--dye); box-shadow: var(--dt2-lift-1); cursor: pointer; animation: dt2-pop-in 180ms var(--dt2-out); }
.dt2-jot-edge[data-side="right"] { right: 12px; border-radius: 11px 4px 4px 11px; } .dt2-jot-edge[data-side="left"] { left: 0; border-radius: 0 11px 11px 0; }
.dt2-jot-edge:hover { background: var(--dt2-tint-2); }
.dt2-jot-typing::placeholder { color: var(--dt2-faint); }
`
