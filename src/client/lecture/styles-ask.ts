/** 白板上的选择题，答完以后标出对错的样式。 */
export const ASK_STYLES = `
.dt2-wb-ask .dt2-choice[data-mark="right"]:disabled { opacity: 1; background: var(--dt2-green-tint); box-shadow: 0 0 0 1.5px var(--dt2-green); }
.dt2-wb-ask .dt2-choice[data-mark="right"] .dt2-choice-key { background: var(--dt2-green); color: var(--dt2-bg); box-shadow: none; }
.dt2-wb-ask .dt2-choice[data-mark="wrong"]:disabled { opacity: 1; background: var(--dt2-red-tint); box-shadow: 0 0 0 1.5px var(--dt2-red); }
.dt2-wb-ask .dt2-choice[data-mark="wrong"] .dt2-choice-key { background: var(--dt2-red); color: var(--dt2-bg); box-shadow: none; }
.dt2-wb-verdict { margin: 4px 0 0; line-height: 1.6; } .dt2-wb-verdict > b { font-weight: 600; } .dt2-wb-verdict[data-right="true"] > b { color: var(--dt2-green-ink); } .dt2-wb-verdict[data-right="false"] > b { color: var(--dt2-red); }
.dt2-wb-fast { position: absolute; z-index: 5; top: 14px; left: 50%; translate: -50% 0; margin: 0; padding: 6px 14px; border-radius: 999px; background: rgb(20 24 40 / 0.78); color: #fff; font-size: 13px; pointer-events: none; white-space: nowrap; }
.dt2-wb-stage[data-fast] { user-select: none; -webkit-user-select: none; }
.dt2-wb-fix { display: flex; flex-direction: column; gap: 12px; margin-top: 12px; padding: 14px 16px; border-radius: 16px; background: var(--dt2-amber-tint, color-mix(in srgb, var(--dt2-amber) 12%, transparent)); }
.dt2-wb-fix-say { margin: 0; line-height: 1.7; }
.dt2-wb-fix > .dt2-btn { align-self: flex-start; }
.dt2-wb-followup { display: flex; flex-direction: column; gap: 9px; padding-top: 12px; border-top: 1px solid var(--dt2-tint-line); }
.dt2-wb-followup-q { margin: 0 0 2px; line-height: 1.65; }
.dt2-wb-followup .dt2-choice { min-height: 0; padding-block: 8px; font-family: inherit; font-size: 1em; }
.dt2-wb-followup .dt2-choice[data-mark="right"]:disabled { opacity: 1; background: var(--dt2-green-tint); box-shadow: 0 0 0 1.5px var(--dt2-green); }
.dt2-wb-followup .dt2-choice[data-mark="wrong"]:disabled { opacity: 1; background: var(--dt2-red-tint); box-shadow: 0 0 0 1.5px var(--dt2-red); }
.dt2-wb-followup > .dt2-btn { align-self: flex-start; }
`
