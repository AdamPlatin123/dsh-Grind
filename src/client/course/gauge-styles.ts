/** 看看忘了多少的结果页、带着过一遍时的几个小按钮、考前那一页。答题那张卡用课程样式里的 `.dt2-grill`。 */
export const GAUGE_STYLES = `
.dt2-gauge { width: 100%; max-width: 1080px; margin: 0 auto; padding: 32px 32px 40px; }
.dt2-gauge-head { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 16px; } .dt2-gauge-head h1 { margin: 0 0 2px; font-size: 22px; font-weight: 600; line-height: 1.4; }
.dt2-gauge-heaps { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr)); align-items: start; gap: 28px; margin-top: 28px; }
.dt2-gauge-heaps h2 { display: flex; align-items: baseline; gap: 8px; margin: 0; font-size: 17px; font-weight: 600; } .dt2-gauge-heaps h2 > b { font-size: 26px; font-weight: 600; font-variant-numeric: tabular-nums; }
.dt2-gauge-heaps section { --heap: var(--dt2-green); --heap-tint: color-mix(in srgb, var(--dt2-green) 12%, var(--dt2-raised)); }
.dt2-gauge-heaps section[data-dt2-heap="rusty"], .dt2-strip[data-heap="rusty"] { --heap: var(--dt2-amber); --heap-tint: var(--dt2-amber-tint); } .dt2-gauge-heaps section[data-dt2-heap="lost"], .dt2-strip[data-heap="lost"] { --heap: var(--dt2-coral); --heap-tint: var(--dt2-coral-tint); } .dt2-strip[data-heap="fresh"] { --heap: var(--dt2-accent); --heap-tint: color-mix(in srgb, var(--dt2-accent) 10%, var(--dt2-raised)); } .dt2-gauge-heaps section[data-dt2-heap="out"], .dt2-strip[data-heap="out"] { --heap: var(--dt2-faint); --heap-tint: var(--dt2-hover); }
.dt2-gauge-heaps section > .dt2-muted { min-height: 42px; margin-top: 2px; font-size: 13px; line-height: 1.6; }
.dt2-gauge-heaps[data-sprint] { grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); } .dt2-gauge-heaps[data-sprint] section > .dt2-muted { min-height: 0; }
.dt2-gauge-heaps[data-sprint] section:only-child > ol { grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); column-gap: 28px; align-items: start; }
.dt2-gauge-none { margin-top: 14px; color: var(--dt2-muted); font-size: 14px; }
.dt2-gauge-heaps ul, .dt2-gauge-heaps ol { display: grid; gap: 12px; margin: 14px 0 0; padding: 0; list-style: none; }
.dt2-strip { border-radius: 5px 14px 14px 5px; background: var(--heap-tint); box-shadow: inset 4px 0 0 var(--heap), var(--dt2-lift-1); transition: rotate 200ms var(--dt2-out); animation: dt2-arrive 420ms var(--dt2-spring) both; } .dt2-strip:hover, .dt2-strip:focus-within { rotate: 0deg; }
.dt2-strip-open { display: flex; align-items: center; justify-content: space-between; gap: 10px; width: 100%; min-height: 44px; padding: 8px 14px 8px 18px; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; } .dt2-strip-open > small { flex: none; margin-left: auto; color: var(--dt2-muted); font-size: 13px; font-variant-numeric: tabular-nums; } .dt2-strip-open > b { font-size: 15px; font-weight: 600; overflow-wrap: anywhere; } .dt2-strip-open > svg { flex: none; opacity: 0.55; rotate: 90deg; transition: rotate 200ms var(--dt2-out); } .dt2-strip[data-open] .dt2-strip-open > svg { rotate: 270deg; }
.dt2-strip-body { display: grid; gap: 10px; padding: 0 14px 14px 18px; font-size: 14px; line-height: 1.65; overflow-wrap: anywhere; }
.dt2-strip-body dl { display: grid; gap: 4px; margin: 0; } .dt2-strip-body dl > div { display: grid; grid-template-columns: 4.6em minmax(0, 1fr); gap: 8px; } .dt2-strip-body dt { color: var(--dt2-muted); font-size: 13px; } .dt2-strip-body dd { margin: 0; } .dt2-strip-body [data-mixed] > dd { color: var(--dt2-coral-ink); }
.dt2-strip-move { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; } .dt2-strip-move > span { color: var(--dt2-muted); font-size: 13px; } .dt2-strip-move > .dt2-chip { min-height: 32px; padding: 0 12px; border-radius: 99px; background: var(--dt2-raised); box-shadow: var(--dt2-lift-1); font-size: 13px; }
.dt2-gauge-foot { position: sticky; bottom: 0; display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; gap: 12px 16px; margin: 32px -14px -14px; padding: 14px; border-radius: 22px; background: color-mix(in srgb, var(--dt2-board) 88%, transparent); backdrop-filter: blur(10px); } .dt2-gauge-foot > .dt2-error { grid-column: 1 / -1; } .dt2-gauge-foot > [role="status"] { font-variant-numeric: tabular-nums; }

.dt2-depth { display: inline-block; margin-left: 8px; padding: 0 8px; border-radius: 99px; background: var(--dt2-hover); color: var(--dt2-muted); font-size: 12px; font-style: normal; font-weight: 500; line-height: 1.7; vertical-align: 1px; white-space: nowrap; }
.dt2-depth[data-depth="rusty"] { background: var(--dt2-amber-tint); color: var(--dt2-amber-ink); } .dt2-depth[data-depth="lost"] { background: var(--dt2-coral-tint); color: var(--dt2-coral-ink); }

.dt2-exam-page { margin: 24px 0 8px; } .dt2-exam-page > h2 { margin: 0; font-size: 19px; font-weight: 600; } .dt2-exam-page > .dt2-muted { margin-top: 2px; }
.dt2-exam-page > ol { columns: 2 320px; column-gap: 20px; margin: 16px 0 0; padding: 0; list-style: none; }
.dt2-exam-page li { break-inside: avoid; margin-bottom: 14px; padding: 12px 18px 14px; border-radius: 6px 18px 18px 18px; background: var(--dt2-raised); box-shadow: var(--dt2-lift-1); font-size: 15px; line-height: 1.7; overflow-wrap: anywhere; }
.dt2-exam-page li > b { display: block; color: var(--dt2-accent-ink); font-size: 14px; font-weight: 600; } .dt2-exam-page li > b > small { margin-left: 8px; color: var(--dt2-muted); font-size: 13px; font-weight: 400; } .dt2-exam-page li > p + p { margin-top: 4px; } .dt2-exam-page li > [data-mixed] { color: var(--dt2-coral-ink); font-size: 14px; }

@container dt2-course (max-width: 720px) {
  .dt2-gauge { padding: 20px 16px 28px; } .dt2-gauge-heaps { gap: 22px; } .dt2-gauge-heaps section > .dt2-muted { min-height: 0; }
  .dt2-gauge-foot { grid-template-columns: minmax(0, 1fr) auto; } .dt2-gauge-foot > .dt2-input { grid-column: 1 / -1; }
}
@container dt2-course (max-width: 460px) { .dt2-strip-open { flex-wrap: wrap; gap: 2px 10px; } .dt2-strip-open > b { flex: 1 1 60%; } .dt2-strip-open > small { order: 1; width: 100%; margin: 0; } }
`
