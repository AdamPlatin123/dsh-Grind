/** 模型用自己的局部配色，跟白板明暗走。小窗和左右分栏都以实验本身宽度重排。 */
export const LAB_STYLES = `
.dt2-lab {
  --lab-ink: #152f42; --lab-muted: #52677b; --lab-paper: #fff; --lab-line: #c8d7df;
  --lab-blue: #3566be; --lab-accent: #007d78; --lab-warm: #d05b21; --lab-green: #218044; --lab-violet: #7551bf;
  --lab-wash: #f2f7fa;
  container: dt2-lab / inline-size; width: 100%; max-width: 720px; min-width: 0; overflow: hidden;
  box-sizing: border-box; margin: 0 auto; color: var(--lab-ink); background: var(--lab-paper);
  border-radius: 18px; border: 1px solid var(--dt2-line); box-shadow: 0 4px 18px #0f3e5710;
  font: 14px/1.45 var(--dsw-font-family, system-ui, sans-serif); font-variant-numeric: tabular-nums; text-align: left;
}
body[data-ds-dark-theme] .dt2-lab {
  --lab-ink: #e4f0f9; --lab-muted: #a6bacf; --lab-paper: #1c2634; --lab-line: #445a71;
  --lab-blue: #83b6ff; --lab-accent: #62d7c6; --lab-warm: #ff9a59; --lab-green: #7ad893; --lab-violet: #baa4ff;
  --lab-wash: #151f2e;
}
.dt2-lab header, .dt2-lab-time, .dt2-lab-controls label span, .dt2-lab-metrics { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.dt2-lab header { padding: 12px 16px; }
.dt2-lab strong { font-size: 17px; font-weight: 650; margin-right: 10px; }
.dt2-lab small, .dt2-lab-metrics span { color: var(--lab-muted); font-size: 13px; }
.dt2-lab header small { display: inline-block; }
.dt2-lab button {
  flex: none; display: inline-grid; place-items: center; padding: 5px 10px; min-height: 31px;
  appearance: none; border: 0; border-radius: 9px; color: var(--lab-accent); background: var(--dt2-hover); cursor: pointer; line-height: 1.25;
  font-family: inherit; font-size: 13px; font-weight: 600;
}
.dt2-lab button:disabled { color: var(--lab-muted); cursor: default; background: transparent; opacity: 0.75; }
.dt2-lab button:enabled:hover { box-shadow: inset 0 0 0 1px var(--lab-accent); }
.dt2-lab-stage { background: var(--lab-wash); }
.dt2-lab-stage > svg { display: block; width: 100%; height: auto; user-select: none; }
.dt2-lab-time { padding: 3px 16px 11px; color: var(--lab-muted); font-size: 13px; gap: 12px; }
.dt2-lab-time span { white-space: nowrap; min-width: 52px; text-align: right; }
.dt2-lab-time button:first-child, .dt2-lab-time button[aria-pressed=true] { background: var(--lab-accent); color: var(--lab-paper); }
.dt2-lab-time button:first-child { width: 34px; height: 34px; border-radius: 50%; padding: 0; }
.dt2-lab input[type=range] { min-width: 0; width: 100%; height: 26px; margin: 0; cursor: pointer; accent-color: var(--lab-accent); background: transparent; }
.dt2-lab-moments { display: flex; justify-content: center; flex-wrap: wrap; gap: 4px; background: var(--lab-wash); padding: 0 8px 10px; }
.dt2-lab-moments button { padding: 4px 10px; background: var(--lab-paper); color: var(--lab-muted); border: 1px solid var(--dt2-line); }
.dt2-lab-moments button[aria-pressed=true] { color: var(--lab-accent); border-color: var(--lab-accent); }
.dt2-lab-metrics { align-items: start; padding: 13px 8px; gap: 0; border-bottom: 1px solid var(--dt2-line); }
.dt2-lab-metrics div { flex: 1 1 0; min-width: 0; padding-inline: 10px; overflow-wrap: anywhere; }
.dt2-lab-metrics div + div { border-left: 1px solid var(--dt2-line); }
.dt2-lab-metrics small { display: block; }
.dt2-lab-metrics b { font-size: clamp(16px, 4.4cqw, 21px); letter-spacing: -0.02em; font-weight: 600; }
.dt2-lab-controls { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(155px,100%), 1fr)); gap: 6px 20px; padding: 13px 16px 8px; }
.dt2-lab-controls:has(> :nth-child(4)) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.dt2-lab-controls label { display: block; min-width: 0; font-size: 13px; cursor: pointer; }
.dt2-lab-controls label span { flex-wrap: wrap; row-gap: 0; }
.dt2-lab-controls b { font-weight: 600; color: var(--lab-accent); }
.dt2-wb-board:is([data-covered],[data-desk]) .dt2-lab footer { display: none; }
.dt2-lab footer { display: grid; padding: 0 16px 14px; gap: 3px; color: var(--lab-muted); font-size: 13px; line-height: 1.55; overflow-wrap: anywhere; }
.dt2-lab footer b { white-space: pre-wrap; color: var(--lab-ink); font-size: 15px; font-weight: 550; }
@container dt2-lab (width < 390px) {
  .dt2-lab header, .dt2-lab-time, .dt2-lab-controls, .dt2-lab footer { padding-inline: 11px; }
  .dt2-lab-time { gap: 6px; }
  .dt2-lab-metrics { padding-inline: 3px; }
  .dt2-lab-metrics div { padding-inline: 7px; }
  .dt2-lab-controls, .dt2-lab-controls:has(> :nth-child(4)) { grid-template-columns: 1fr; gap: 3px; }
  .dt2-lab-controls label { display: grid; grid-template-columns: 1.5fr 1fr; align-items: center; gap: 12px; }
  .dt2-lab small, .dt2-lab-metrics span { font-size: 12px; }
}
`
