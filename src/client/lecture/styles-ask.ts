/** 白板上的选择题，答完以后标出对错的样式。 */
export const ASK_STYLES = `
.dt2-wb-ask .dt2-choice[data-mark="right"]:disabled { opacity: 1; background: var(--dt2-green-tint); box-shadow: 0 0 0 1.5px var(--dt2-green); }
.dt2-wb-ask .dt2-choice[data-mark="right"] .dt2-choice-key { background: var(--dt2-green); color: var(--dt2-bg); box-shadow: none; }
.dt2-wb-ask .dt2-choice[data-mark="wrong"]:disabled { opacity: 1; background: var(--dt2-red-tint); box-shadow: 0 0 0 1.5px var(--dt2-red); }
.dt2-wb-ask .dt2-choice[data-mark="wrong"] .dt2-choice-key { background: var(--dt2-red); color: var(--dt2-bg); box-shadow: none; }
.dt2-wb-verdict { margin: 4px 0 0; line-height: 1.6; } .dt2-wb-verdict > b { font-weight: 600; } .dt2-wb-verdict[data-right="true"] > b { color: var(--dt2-green-ink); } .dt2-wb-verdict[data-right="false"] > b { color: var(--dt2-red); }
.dt2-wb-fast { position: absolute; z-index: 5; top: 14px; left: 50%; translate: -50% 0; margin: 0; padding: 6px 14px; border-radius: 999px; background: rgb(20 24 40 / 0.78); color: #fff; font-size: 13px; pointer-events: none; white-space: nowrap; }
.dt2-wb-stage[data-fast] { user-select: none; -webkit-user-select: none; }
.dt2-wb-options { display: grid; gap: inherit; }
.dt2-wb-followup { display: grid; gap: 8px; } .dt2-wb-followup > p { margin: 0; } .dt2-wb-followup > .dt2-btn { justify-self: start; }
.dt2-wb-options[data-pair] { grid-template-columns: repeat(auto-fit, minmax(min(100%, max(40%, 250px)), 1fr)); }
/* 过一遍的课多出快点、慢点、来一道：和播放键放一排，不把上面的图顶掉一截。别的按钮只留小图，腾出地方 */
.dt2-wb-dock:has(.dt2-wb-quick) { width: min(820px, calc(100% - 32px)); } .dt2-wb-bar:has(.dt2-wb-quick) .dt2-wb-hand-label { display: none; }
.dt2-wb-quick { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; } .dt2-wb-quick > .dt2-chip { min-height: 32px; padding: 0 12px; border-radius: 99px; font-size: 13px; white-space: nowrap; } .dt2-wb-quick > .dt2-chip > span:first-child { display: none; }
.dt2-wb-quick-note { position: absolute; left: 16px; bottom: calc(100% + 8px); padding: 6px 12px; border-radius: 12px; background: var(--dt2-raised); color: var(--dt2-muted); box-shadow: var(--dt2-lift-1); font-size: 13px; line-height: 1.5; pointer-events: none; animation: dt2-wb-noted 6s linear forwards; }
@keyframes dt2-wb-noted { 0%, 85% { opacity: 1; } 100% { opacity: 0; } }
@container dt2-wb (min-width: 700px) and (max-width: 859px) {
  .dt2-wb-bar:has(.dt2-wb-quick) { grid-template-columns: auto minmax(0, 1fr) auto; }
}
@container dt2-wb (max-width: 699px) {
  .dt2-wb-dock:has(.dt2-wb-quick) { width: min(680px, calc(100% - 32px)); } .dt2-wb-bar:has(.dt2-wb-quick) { grid-template-columns: auto auto minmax(0, 1fr) auto; row-gap: 6px; }
  .dt2-wb-where:has(> .dt2-wb-quick) { display: contents; } .dt2-wb-where:has(> .dt2-wb-quick) > .dt2-wb-synth-tag { display: none; }
  .dt2-wb-where > .dt2-wb-count { grid-area: 2 / 1; } .dt2-wb-where > .dt2-wb-note-open { grid-area: 2 / 2; } .dt2-wb-bar:has(.dt2-wb-quick) > .dt2-wb-main { grid-area: 2 / 3; } .dt2-wb-bar:has(.dt2-wb-quick) > .dt2-wb-side { grid-area: 2 / 4; }
  .dt2-wb-quick { grid-area: 1 / 1 / 2 / -1; margin: 8px 4px 0; } .dt2-wb-quick > .dt2-chip > span:first-child { display: inline; } .dt2-wb-quick > .dt2-chip > span:last-child { display: none; }
  .dt2-wb-quick-note { position: static; padding: 0 4px; background: none; box-shadow: none; animation: none; }
}
@container dt2-wb (max-width: 560px) { .dt2-wb-dock:has(.dt2-wb-quick) { width: calc(100% - 16px); } }
/* 窗口不高的时候收紧一点，多留地方给上面的图 */
@media (max-height: 960px) {
  .dt2-wb-ask[data-dt2-wb-ask="open"] { padding-block: 14px; gap: 8px; }
  :is(.dt2-wb-item, .dt2-wb-twins) + .dt2-wb-item .dt2-wb-ask[data-dt2-wb-ask="open"] .dt2-wb-tag { display: none; }
}
/* Keep the circuit and choices together on one short screen. The tutor
   already appears on the playback dock. Keep 44px touch targets. */
@container dt2-wb (max-width: 560px) {
  /* 手机上底下只放得下一排按钮：讲到第几步写到进度条右边去，按钮收窄，播放键才不会被挤扁 */
  .dt2-wb-dock > .dt2-wb-steps { margin: 0 88px 8px 4px; } .dt2-wb-steps ~ .dt2-wb-bar .dt2-wb-count { position: absolute; top: 5px; right: 16px; padding: 0; font-size: 11.5px; line-height: 18px; }
  .dt2-wb-bar :is(.dt2-wb-where, .dt2-wb-side) > .dt2-btn, .dt2-wb-bar .dt2-wb-side > * > .dt2-btn { width: 40px; padding: 0; }
  .dt2-wb-bar > .dt2-wb-main { gap: 4px; } .dt2-wb-bar > .dt2-wb-side { gap: 0; } .dt2-wb-where > .dt2-wb-synth-tag { display: none; }
  :is(.dt2-wb-item[data-main], .dt2-wb-twins) + .dt2-wb-item .dt2-wb-ask[data-dt2-wb-ask="open"] {
    margin-top: -11px; padding: 10px 12px; gap: 5px;
  }
  :is(.dt2-wb-item[data-main], .dt2-wb-twins) + .dt2-wb-item .dt2-wb-ask[data-dt2-wb-ask="open"] .dt2-wb-tag { display: none; }
  :is(.dt2-wb-item[data-main], .dt2-wb-twins) + .dt2-wb-item .dt2-wb-ask .dt2-choice { min-height: 44px; padding: 5px 9px; gap: 9px; }
  :is(.dt2-wb-item[data-main], .dt2-wb-twins) + .dt2-wb-item .dt2-wb-derive > li { padding-block: 4px; column-gap: 12px; }
  :is(.dt2-wb-item[data-main], .dt2-wb-twins) + .dt2-wb-item .dt2-wb-ask .dt2-wb-question { line-height: 1.4; }
  :is(.dt2-wb-item[data-main], .dt2-wb-twins) + .dt2-wb-item .dt2-wb-ask .dt2-answer-row { margin-top: 0; }
}
/* 随堂题先盖住白板：只接管白板视口，dock 的 z-index 2 仍在上层；板内的高 z 层先各自封层。 */
.dt2-wb-board-wrap:has(> .dt2-wb-closed) { isolation: isolate; }
.dt2-wb-board-wrap:has(> .dt2-wb-closed) > .dt2-wb-board { isolation: isolate; }
.dt2-wb-closed { position: absolute; inset: 0; z-index: 1; display: flex; overflow: auto; overscroll-behavior: contain; padding: clamp(16px, 4vw, 40px); background: var(--dt2-bg); }
/* 看一眼的时候题卡贴着底边，板书露在上面，还能往上翻；举手去听回答时先收起来，写了一半的字不丢 */
.dt2-wb-closed[data-peek] { overflow: visible; padding-bottom: 68px; background: transparent; pointer-events: none; }
.dt2-wb-closed[hidden] { display: none; }
.dt2-wb-board-wrap:has(> .dt2-wb-closed[data-peek]:not([hidden])) > .dt2-wb-board { padding-bottom: 50vh; }
.dt2-wb-closed:focus { outline: none; }
.dt2-wb-closed-card { width: min(680px, 100%); margin: auto; display: flex; flex-direction: column; gap: 12px; }
.dt2-wb-closed[data-peek] > .dt2-wb-closed-card { margin-bottom: 0; pointer-events: auto; }
.dt2-wb-closed[data-peek] .dt2-wb-ask { max-height: 44vh; overflow: auto; }
.dt2-wb-closed-note { margin: 0; color: var(--dt2-muted); font-size: 12px; line-height: 1.5; text-align: center; }
.dt2-wb-closed .dt2-wb-ask { animation: dt2-arrive 420ms var(--dt2-spring) both; }
.dt2-wb-peek { align-self: flex-start; min-height: 32px; padding: 0 12px; border-radius: 99px; font-size: 13px; }
/* 举手提问的原话和导师回应摆在一起 */
.dt2-wb-answer-by { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; max-width: 100%; }
.dt2-wb-asked { display: flex; flex-direction: column; gap: 8px; min-width: 0; max-width: min(100%, 760px); padding: 10px 14px 11px; border-radius: 4px 16px 16px 16px; background: var(--dt2-hover); box-shadow: inset 0 0 0 1px var(--dt2-line-soft); font-family: var(--dsw-font-family, system-ui); font-size: max(14px, 0.9em); line-height: 1.6; }
.dt2-wb-asked-item { display: flex; flex-direction: column; align-items: flex-start; gap: 6px; min-width: 0; max-width: 100%; }
.dt2-wb-asked-item + .dt2-wb-asked-item { padding-top: 8px; border-top: 0.5px solid var(--dt2-line); }
.dt2-wb-asked-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; min-width: 0; max-width: 100%; }
.dt2-wb-asked-tag { display: inline-flex; align-items: center; gap: 5px; color: var(--dt2-amber-ink); font-size: 12px; font-weight: 600; line-height: 1.4; }
.dt2-wb-asked-tag > svg { flex: none; }
.dt2-wb-asked-text { margin: 0; color: var(--dt2-text); overflow-wrap: anywhere; white-space: pre-wrap; }
.dt2-wb-answer-head .dt2-wb-asked .dt2-wb-caught { min-height: 24px; padding: 2px 8px; font-size: 12px; }
.dt2-wb-answer-head .dt2-wb-asked span.dt2-wb-caught { cursor: default; }
.dt2-wb-answer-head .dt2-wb-asked span.dt2-wb-caught:hover { background: var(--dt2-amber-tint); }
/* 一段讲完，「接着讲下一段」左边多一个「上一步」：地方不够，旁边的按钮只留图标 */
.dt2-wb-bar:has([data-dt2-wb-act="back"] + [data-dt2-wb-act="next-part"] ~ [data-dt2-wb-act="hold"]) .dt2-wb-hand-label { display: none; }
@container dt2-wb (max-width: 700px) { .dt2-wb-bar:has([data-dt2-wb-act="back"] + .dt2-btn-lg) .dt2-wb-hand-label { display: none; } }
@container dt2-wb (max-width: 660px) { .dt2-wb-main:has(> [data-dt2-wb-act="back"] + .dt2-btn-lg) { gap: 4px; } .dt2-wb-main > [data-dt2-wb-act="back"] + .dt2-btn-lg { padding-inline: 10px; } .dt2-wb-main > [data-dt2-wb-act="back"] + .dt2-btn-lg > svg { display: none; } }
`
