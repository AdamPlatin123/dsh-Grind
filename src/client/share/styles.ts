/** 存成文件的那一页：没有 DSH 的主题可用，深色时要自己给出这几样颜色，取的是 DSH 深色主题的数值。 */
export const SHARE_STYLES = `
body { background: #ffffff; }
body[data-ds-dark-theme] {
  background: #151517; color-scheme: dark;
  --dsw-alias-bg-base: #151517; --dsw-alias-bg-layer-2: #2c2c2e;
  --dsw-alias-border-l1: rgba(255, 255, 255, 0.06); --dsw-alias-border-l2: rgba(255, 255, 255, 0.12);
  --dsw-alias-interactive-bg-hover: rgba(255, 255, 255, 0.08); --dsw-alias-interactive-bg-active: rgba(255, 255, 255, 0.14);
  --dsw-alias-label-primary: #f9fafb; --dsw-alias-label-secondary: #cdcfd4; --dsw-alias-label-tertiary: #9ea2ab;
  --dsw-alias-state-error-primary: #ff6b6b; --dsw-alias-scrollbar-bg-l1: #55555a;
}
.dt2-shared { height: 100%; display: flex; flex-direction: column; }
.dt2-shared > .dt2-wb-root { flex: 1 1 0; height: auto; background: var(--dt2-board); }
.dt2-shared-foot { flex: 0 0 auto; display: flex; flex-wrap: wrap; justify-content: center; gap: 2px 18px; padding: 8px 16px; border-top: 0.5px solid var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.1)); color: var(--dsw-alias-label-secondary, #61666b); font-size: 12px; line-height: 1.6; text-align: center; }
.dt2-shared-foot a { color: inherit; text-underline-offset: 2px; }
`

/** 存下来的笔记：白板不在窗口里滚，整块摊开；打印时缩到纸那么宽，一样东西尽量不断在两页上。 */
export const NOTES_STYLES = `
html:has(.dt2-mynotes), body:has(.dt2-mynotes), #app:has(.dt2-mynotes) { height: auto; }
body:has(.dt2-mynotes) { background: #f6f8fc; } body[data-ds-dark-theme]:has(.dt2-mynotes) { background: #151517; }
.dt2-mynotes { width: var(--wide); margin: 0 auto; color: var(--dsw-alias-label-primary, #0f1115); }
.dt2-mynotes .dt2-wb-root { display: block; height: auto; container-type: normal; }
.dt2-mynotes .dt2-wb-board.dt2-wb-board { position: static; overflow: visible; background: none; cursor: auto; }
.dt2-mynotes .dt2-wb-canvas { width: var(--wide); padding: 0 var(--right) 0 var(--left); container: dt2-wb / inline-size; }
.dt2-mynotes .dt2-wb-canvas > .dt2-wb-sheet { max-width: none; margin: 0; padding-bottom: 12px; }
.dt2-mynotes .dt2-wb-col-draw[data-one] { position: static; }
.dt2-mynotes .dt2-wb-caught { pointer-events: none; }
.dt2-mynotes :is(.dt2-wb-earlier, .dt2-wb-float, [data-dt2-wb-act="whole-page"]) { display: none; }
.dt2-mynotes .dt2-wb-sheetcard { width: 100%; }
.dt2-mynotes > .dt2-shared-foot { margin-top: 28px; padding: 12px 36px 20px; }
.dt2-mynotes-head { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 16px; margin: 0; padding: 32px calc(36px + var(--right)) 0 calc(36px + var(--left)); }
.dt2-mynotes-head > .dt2-btn { color: inherit; }
.dt2-mynotes-head > h1 { margin: 0; font-size: 26px; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }
.dt2-mynotes-head > time { flex: 1; color: var(--dsw-alias-label-secondary, #61666b); font-size: 13px; white-space: nowrap; }
@media print {
  body:has(.dt2-mynotes) { background: none; }
  .dt2-mynotes { zoom: var(--fit); margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .dt2-mynotes *, .dt2-mynotes *::before, .dt2-mynotes *::after { animation: none; transition: none; }
  .dt2-mynotes-head { padding-top: 0; }
  .dt2-mynotes-head > .dt2-btn { display: none; }
  /* 纸上点不了的都藏起来。地方留着，写在旁边的才不会错开 */
  .dt2-mynotes .dt2-lab button, .dt2-mynotes .dt2-lab-tools, .dt2-mynotes .dt2-btn-link, .dt2-mynotes .dt2-wb-play > :not(b) { visibility: hidden; }
  .dt2-mynotes :is(.dt2-wb-item, .dt2-wb-instant, .dt2-wb-group-answer, .dt2-wb-sheetcard, .dt2-wb-sheetcard dl > div, .dt2-wb-sheetcard li) { break-inside: avoid; }
  .dt2-mynotes :is(.dt2-wb-group-head, .dt2-wb-answer-head) { break-after: avoid; }
}
`
