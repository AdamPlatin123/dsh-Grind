/** 课程的样式：摸底、路线、小测。颜色、按钮、选项和封面在 `../ui/styles.ts`，这里只管排版。 */

/** 路线上连着各站的一条波浪线，当遮罩用，颜色跟着进度走。 */
const WAVE = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 28'%3E%3Cpath d='M6 0C11 7 11 7 6 14S1 21 6 28' fill='none' stroke='%23000' stroke-width='2.6'/%3E%3C/svg%3E")`

export const COURSE_STYLES = `
.dt2-course { height: 100%; min-height: 0; display: flex; flex-direction: column; overflow: auto; background-color: var(--dt2-board); container: dt2-course / inline-size; scrollbar-width: thin; }
.dt2-course:not(:has(> .dt2-wb-root)) { background-image: radial-gradient(var(--dt2-dot) 1.2px, transparent 1.4px); background-size: 24px 24px; background-attachment: local; }
.dt2-course *, .dt2-course *::before, .dt2-course *::after { box-sizing: border-box; }
:where(.dt2-course) p { margin: 0; }
.dt2-course .dt2-rich-text { white-space: pre-wrap; overflow-wrap: anywhere; }
.dt2-course .dt2-rich-text code { padding: 1px 5px; border-radius: 6px; background: var(--dt2-tint-2); font-family: var(--ds-font-family-code, ui-monospace, Menlo, monospace); font-size: 0.9em; }
/* 宿主会把公式放大 1.21 倍，这里压回跟旁边的字一样大 */
.dt2-course .dt2-math > span { font-size: 1em; line-height: inherit; }
.dt2-course .dt2-code-block { margin: 10px 0 0; padding: 12px 14px; border-radius: 12px; background: var(--dt2-hover); font-family: var(--ds-font-family-code, ui-monospace, Menlo, monospace); font-size: 13px; font-weight: 400; line-height: 1.7; white-space: pre; overflow-x: auto; }

/* 摸底：导师站在旁边，一次问一题 */
.dt2-grill { margin: auto; width: 100%; max-width: 960px; padding: 32px; display: grid; grid-template-columns: clamp(200px, 29%, 264px) minmax(0, 1fr); align-items: center; gap: 12px 32px; }
.dt2-grill > .dt2-tutor { height: auto; width: 100%; margin: 0; }
.dt2-grill-main { display: flex; flex-direction: column; gap: 16px; }
.dt2-grill-say { display: flex; align-items: center; gap: 12px; font-size: 15px; font-weight: 600; }
.dt2-grill-say .dt2-muted { font-weight: 400; }
.dt2-grill-card, .dt2-quiz-card { display: flex; flex-direction: column; gap: 12px; padding: 22px 24px 16px; border-radius: 26px; background: var(--dt2-raised); box-shadow: var(--dt2-lift-3); animation: dt2-arrive 420ms var(--dt2-spring) both; }
.dt2-grill-top { display: flex; align-items: center; gap: 12px; color: var(--dt2-muted); font-size: 13px; font-variant-numeric: tabular-nums; }
.dt2-grill-dots { display: flex; gap: 4px; flex: 1; max-width: 160px; }
.dt2-grill-dots > i { flex: 1; height: 5px; border-radius: 99px; background: var(--dt2-press); }
.dt2-grill-dots > i[data-on] { background: var(--dt2-fill); }
.dt2-grill-q { margin: 2px 0 4px; font-size: 20px; font-weight: 600; line-height: 1.5; text-wrap: pretty; overflow-wrap: anywhere; }
.dt2-grill-options { display: flex; flex-direction: column; gap: 8px; }
.dt2-course .dt2-choice { min-height: 48px; padding: 8px 16px 8px 10px; font-size: 15px; }
.dt2-course .dt2-choice .dt2-code-block { margin: 0; }
.dt2-grill-foot { display: flex; justify-content: flex-end; align-items: center; gap: 6px; }
.dt2-grill-foot > :first-child:not(:last-child) { margin-right: auto; }
.dt2-told { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; max-width: 640px; margin: 4px 0 0; }
.dt2-told > div { padding: 8px 14px; border-radius: 14px; background: var(--dt2-raised); box-shadow: var(--dt2-lift-1); text-align: left; animation: dt2-unfold 260ms var(--dt2-out); }
.dt2-told dt { color: var(--dt2-muted); font-size: 12px; }
.dt2-told dd { margin: 0; font-size: 14px; font-weight: 500; overflow-wrap: anywhere; }

/* 路线：一条波浪线串起一站站 */
.dt2-route { width: 100%; max-width: 780px; margin: 0 auto; padding: 32px 32px 40px; }
.dt2-route-head { display: grid; grid-template-columns: 172px minmax(0, 1fr); align-items: center; gap: 24px; }
.dt2-route-head .dt2-art { aspect-ratio: 8 / 5; border-radius: 20px; }
.dt2-route-head h1 { margin: 2px 0 4px; font-size: 24px; font-weight: 600; line-height: 1.35; letter-spacing: -0.01em; text-wrap: balance; overflow-wrap: anywhere; }
.dt2-route-kind { color: var(--dt2-accent-ink); font-size: 13px; font-weight: 600; }
.dt2-course .dt2-route-note { display: flex; align-items: center; gap: 12px; margin: 20px 0 28px; padding: 12px 16px; border-radius: 18px; background: var(--dt2-raised); box-shadow: var(--dt2-lift-1); }
.dt2-path, .dt2-path ol { margin: 0; padding: 0; list-style: none; }
.dt2-day > h2 { margin: 0; padding: 10px 0 10px 60px; color: var(--dt2-muted); font-size: 13px; font-weight: 600; }
.dt2-stop { position: relative; padding: 0 0 12px 60px; }
.dt2-stop::before { content: ''; position: absolute; left: 14px; top: 0; bottom: 0; width: 12px; background: var(--dt2-tint-line); -webkit-mask: ${WAVE} 0 0 / 12px 28px repeat-y; mask: ${WAVE} 0 0 / 12px 28px repeat-y; }
.dt2-day:not(:first-child) > h2 { position: relative; }
.dt2-day:not(:first-child) > h2::before { content: ''; position: absolute; left: 14px; top: 0; bottom: 0; width: 12px; background: var(--dt2-tint-line); -webkit-mask: ${WAVE} 0 0 / 12px 28px repeat-y; mask: ${WAVE} 0 0 / 12px 28px repeat-y; }
.dt2-stop[data-state="done"]::before { background: var(--dt2-accent); }
.dt2-path > :last-child .dt2-stop:last-child::before { bottom: auto; height: 30px; }
.dt2-stop-dot { position: absolute; left: 2px; top: 11px; display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; corner-shape: round; background: var(--dt2-raised); box-shadow: 0 0 0 4px var(--dt2-board), inset 0 0 0 1.5px var(--dt2-tint-line); color: var(--dt2-muted); font-size: 14px; font-weight: 600; font-variant-numeric: tabular-nums; }
.dt2-stop[data-state="done"] .dt2-stop-dot { background: var(--dt2-fill); box-shadow: 0 0 0 4px var(--dt2-board); color: var(--dt2-on-fill); }
.dt2-stop[data-state="now"] .dt2-stop-dot { left: -1px; width: 42px; height: 42px; top: 8px; box-shadow: 0 0 0 4px var(--dt2-board), 0 0 0 6px var(--dt2-accent); }
.dt2-stop-card { border-radius: 18px; background: var(--dt2-raised); box-shadow: var(--dt2-lift-1); transition: box-shadow 220ms; }
.dt2-stop[data-state="now"] .dt2-stop-card { box-shadow: 0 0 0 1.5px var(--dt2-tint-line), var(--dt2-lift-2); }
.dt2-stop-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 2px 16px; align-items: baseline; width: 100%; min-height: 56px; padding: 14px 18px; border: 0; border-radius: inherit; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; align-content: center; }
.dt2-stop-card:hover { box-shadow: var(--dt2-lift-2); }
.dt2-stop-title { font-size: 15px; font-weight: 600; overflow-wrap: anywhere; }
.dt2-stop-title em { margin-right: 8px; padding: 2px 8px; border-radius: 99px; background: var(--dt2-amber-tint); color: var(--dt2-amber-ink); font-size: 12px; font-style: normal; font-weight: 600; }
.dt2-stop-meta { color: var(--dt2-muted); font-size: 13px; font-variant-numeric: tabular-nums; }
.dt2-stop-goal { grid-column: 1 / -1; color: var(--dt2-muted); font-size: 14px; }
.dt2-stop-more { display: flex; flex-direction: column; gap: 14px; padding: 0 18px 16px; animation: dt2-unfold 260ms var(--dt2-out); }
.dt2-points { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; padding: 0; list-style: none; }
.dt2-points > li { padding: 3px 12px; border-radius: 99px; background: var(--dt2-tint); color: var(--dt2-accent-ink); font-size: 13px; overflow-wrap: anywhere; }
.dt2-route-foot { display: flex; flex-direction: column; gap: 12px; margin-top: 24px; }
.dt2-route-foot > .dt2-row { justify-content: flex-end; }
.dt2-route-foot > .dt2-answer-row { background: var(--dt2-raised); box-shadow: var(--dt2-lift-1); }
.dt2-route-foot > .dt2-answer-row:focus-within { box-shadow: 0 0 0 1.5px var(--dt2-accent); }
.dt2-route-foot-draft { position: sticky; z-index: 2; bottom: 16px; padding: 16px 18px; border-radius: 24px; background: var(--dt2-raised); box-shadow: var(--dt2-lift-3); }
.dt2-route-foot-draft > .dt2-answer-row { background: var(--dt2-hover); box-shadow: none; }

.dt2-missed { margin-top: 20px; padding: 14px 18px; border-radius: 18px; background: var(--dt2-coral-tint); }
.dt2-missed > summary { display: flex; align-items: center; gap: 8px; color: var(--dt2-coral-ink); font-weight: 600; cursor: pointer; list-style: none; }
.dt2-missed > summary::-webkit-details-marker { display: none; }
.dt2-missed ul { display: flex; flex-direction: column; gap: 18px; margin: 14px 0 4px; padding: 0; list-style: none; }
.dt2-missed-q { font-weight: 600; }

/* 自己改路线 */
.dt2-edit-list { display: flex; flex-direction: column; gap: 8px; margin: 0 0 14px; padding: 0; list-style: none; }
.dt2-edit-row { display: grid; grid-template-columns: 28px minmax(0, 1fr) auto auto auto; align-items: center; gap: 8px; padding: 10px 10px 10px 14px; border-radius: 18px; background: var(--dt2-raised); box-shadow: var(--dt2-lift-1); }
.dt2-edit-no { display: grid; place-items: center; color: var(--dt2-muted); font-weight: 600; font-variant-numeric: tabular-nums; }
.dt2-edit-fields { display: flex; flex-direction: column; gap: 6px; }
.dt2-edit-row .dt2-input { min-height: 36px; padding: 6px 10px; border-radius: 10px; }
.dt2-edit-fields .dt2-input { font-weight: 600; }
.dt2-edit-fields .dt2-edit-goal { background: none; color: var(--dt2-muted); font-size: 13px; font-weight: 400; min-height: 30px; padding-block: 2px; }
.dt2-edit-row select { width: auto; font-size: 13px; }
.dt2-edit-tools { display: flex; }

/* 小测 */
.dt2-cq { margin: auto; width: 100%; max-width: 720px; padding: 32px; }
.dt2-course .dt2-choice[data-mark="right"]:disabled { opacity: 1; background: var(--dt2-green-tint); box-shadow: 0 0 0 1.5px var(--dt2-green); }
.dt2-course .dt2-choice[data-mark="right"] .dt2-choice-key { background: var(--dt2-green); color: var(--dt2-bg); box-shadow: none; }
.dt2-course .dt2-choice[data-mark="wrong"]:disabled { opacity: 1; background: var(--dt2-coral-tint); box-shadow: 0 0 0 1.5px var(--dt2-coral); }
.dt2-course .dt2-choice[data-mark="wrong"] .dt2-choice-key { background: var(--dt2-coral); color: var(--dt2-bg); }
.dt2-verdict { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 12px; margin: 2px 0 8px; padding: 12px 14px; border-radius: 18px; background: var(--dt2-hover); animation: dt2-arrive 420ms var(--dt2-spring) both; }
.dt2-verdict-title { font-weight: 600; color: var(--dt2-coral-ink); }
.dt2-verdict[data-right="true"] .dt2-verdict-title { color: var(--dt2-green-ink); }
.dt2-cq-result { width: 100%; max-width: 720px; margin: 0 auto; padding: 36px 32px 48px; }
.dt2-cq-result > header { display: flex; flex-direction: column; align-items: center; gap: 8px; margin-bottom: 28px; text-align: center; }
.dt2-cq-result h2 { margin: 6px 0 0; font-size: 24px; font-weight: 600; }
.dt2-cq-row { display: flex; gap: 5px; margin: 4px 0; }
.dt2-cq-row > i { width: 26px; height: 8px; border-radius: 99px; background: var(--dt2-coral); opacity: 0.45; }
.dt2-cq-row > i[data-right="true"] { background: var(--dt2-green); opacity: 1; }
.dt2-cq-result > header .dt2-row { justify-content: center; margin-top: 12px; }
.dt2-cq-result .dt2-btn-lg { max-width: 100%; height: auto; padding-block: 8px; white-space: normal; }
.dt2-cq-result ul { display: flex; flex-direction: column; gap: 10px; margin: 0; padding: 0; list-style: none; }
.dt2-cq-result li { display: grid; grid-template-columns: 18px minmax(0, 1fr); gap: 12px; padding: 14px 18px; border-radius: 18px; background: var(--dt2-raised); box-shadow: var(--dt2-lift-1); }
.dt2-cq-result li > svg { margin-top: 2px; color: var(--dt2-coral); }
.dt2-cq-result li[data-right="true"] > svg { color: var(--dt2-green); }
.dt2-cq-result li .dt2-btn-link { margin-top: 6px; }

@container dt2-course (max-width: 700px) {
  .dt2-grill { grid-template-columns: minmax(0, 1fr); padding: 20px 16px; } .dt2-grill > .dt2-tutor { display: none; }
  .dt2-route { padding: 20px 16px 28px; }
  .dt2-route-head { grid-template-columns: 96px minmax(0, 1fr); gap: 14px; } .dt2-route-head h1 { font-size: 20px; }
  .dt2-stop-head { grid-template-columns: minmax(0, 1fr); }
  .dt2-edit-row { grid-template-columns: 24px minmax(0, 1fr) auto; } .dt2-edit-fields { grid-column: 2 / -1; } .dt2-edit-row > select { grid-column: 2; } .dt2-edit-row > select + select { grid-column: 3; } .dt2-edit-tools { grid-column: 2 / -1; justify-self: end; }
  .dt2-cq, .dt2-cq-result { padding: 20px 16px; }
  .dt2-verdict { grid-template-columns: auto minmax(0, 1fr); } .dt2-verdict > .dt2-btn { grid-column: 1 / -1; }
}
`
