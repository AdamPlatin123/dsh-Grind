/** 白板上的选择题，答完以后标出对错的样式。 */
export const ASK_STYLES = `
.dt2-wb-ask .dt2-choice[data-mark="right"]:disabled { opacity: 1; background: var(--dt2-green-tint); box-shadow: 0 0 0 1.5px var(--dt2-green); }
.dt2-wb-ask .dt2-choice[data-mark="right"] .dt2-choice-key { background: var(--dt2-green); color: var(--dt2-bg); box-shadow: none; }
.dt2-wb-ask .dt2-choice[data-mark="wrong"]:disabled { opacity: 1; background: var(--dt2-red-tint); box-shadow: 0 0 0 1.5px var(--dt2-red); }
.dt2-wb-ask .dt2-choice[data-mark="wrong"] .dt2-choice-key { background: var(--dt2-red); color: var(--dt2-bg); box-shadow: none; }
.dt2-wb-verdict { margin: 4px 0 0; line-height: 1.6; } .dt2-wb-verdict > b { font-weight: 600; } .dt2-wb-verdict[data-right="true"] > b { color: var(--dt2-green-ink); } .dt2-wb-verdict[data-right="false"] > b { color: var(--dt2-red); }
.dt2-wb-fast { position: absolute; z-index: 5; top: 14px; left: 50%; translate: -50% 0; margin: 0; padding: 6px 14px; border-radius: 999px; background: rgb(20 24 40 / 0.78); color: #fff; font-size: 13px; pointer-events: none; white-space: nowrap; }
.dt2-wb-stage[data-fast] { user-select: none; -webkit-user-select: none; }
/* Keep the circuit and choices together on one short screen. The tutor
   already appears on the playback dock. Keep 44px touch targets. */
@container dt2-wb (max-width: 560px) {
  .dt2-wb-item[data-main] + .dt2-wb-item .dt2-wb-ask[data-dt2-wb-ask="open"] {
    margin-top: -11px; padding: 10px 12px; gap: 5px;
  }
  .dt2-wb-item[data-main] + .dt2-wb-item .dt2-wb-ask[data-dt2-wb-ask="open"] .dt2-wb-tag { display: none; }
  .dt2-wb-item[data-main] + .dt2-wb-item .dt2-wb-ask .dt2-choice { min-height: 44px; padding: 5px 9px; gap: 9px; }
  .dt2-wb-item[data-main] + .dt2-wb-item .dt2-wb-derive > li { padding-block: 4px; column-gap: 12px; }
  .dt2-wb-item[data-main] + .dt2-wb-item .dt2-wb-ask .dt2-wb-question { line-height: 1.4; }
  .dt2-wb-item[data-main] + .dt2-wb-item .dt2-wb-ask .dt2-answer-row { margin-top: 0; }
}
`
