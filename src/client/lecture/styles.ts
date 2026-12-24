/** 白板讲课的样式，只作用在 `.dt2-wb-` 类名上。外框、对话列和顶栏在 `../styles.ts`、`../study/styles.ts`。颜色取宿主主题变量，跟着深浅色变；只用一个蓝色强调色。 */
const LINE = 'var(--dsw-alias-border-l1, rgba(127,127,127,.28))'
const BG = 'var(--dsw-alias-bg-base, #fff)'
const HOVER = 'var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.1))'
const TEXT = 'var(--dsw-alias-label-primary, #1f2328)'
const MUTED = 'var(--dsw-alias-label-secondary, #636c76)'
const ACCENT = '#3b6cf6'
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace'

export const STYLES = `
.dt2-wb-root { height: 100%; min-width: 0; min-height: 0; display: flex; flex-direction: column; color: ${TEXT}; font-size: 14px; line-height: 1.6; }
.dt2-wb-root *, .dt2-wb-root *::before { box-sizing: border-box; }
.dt2-wb-stage { flex: 1 1 0; min-height: 0; display: flex; flex-direction: column; outline: none; }
.dt2-wb-empty { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; padding: 24px; text-align: center; }
.dt2-wb-ready { height: 100%; }
.dt2-wb-start { width: min(440px, 100%); margin: auto; padding: 24px; display: flex; flex-direction: column; gap: 14px; }
.dt2-wb-start .dt2-wb-btn { align-self: flex-start; }
.dt2-wb-start-title { margin: 0; font-size: 20px; font-weight: 600; line-height: 1.35; }
.dt2-wb-field { display: flex; flex-direction: column; gap: 6px; }
.dt2-wb-field .dt2-wb-input { flex: none; }
.dt2-wb-muted { margin: 0; color: ${MUTED}; }
.dt2-wb-notice { margin: 0; padding: 8px 20px; border-top: .5px solid ${LINE}; color: ${MUTED}; font-size: 13px; }

.dt2-wb-board-wrap { position: relative; flex: 1 1 0; min-height: 0; }
.dt2-wb-board { position: absolute; inset: 0; overflow: auto; overscroll-behavior: contain; background-image: radial-gradient(rgba(127,127,127,.2) 1px, transparent 1px); background-size: 22px 22px; background-attachment: local; }
.dt2-wb-sheet { max-width: 808px; margin: 0 auto; padding: 24px 24px 45vh; }
.dt2-wb-follow { position: absolute; left: 50%; bottom: 14px; transform: translateX(-50%); background: ${BG}; }
.dt2-wb-group { display: flex; flex-direction: column; gap: 18px; margin-bottom: 18px; }
.dt2-wb-group-answer { padding: 14px 16px; border: 1px solid ${ACCENT}; border-radius: 10px; background: ${BG}; gap: 12px; }
.dt2-wb-title { margin: 14px 0 0; font-size: 20px; font-weight: 600; line-height: 1.35; }
.dt2-wb-group-answer .dt2-wb-title { margin: 0; font-size: 16px; }
.dt2-wb-tag { align-self: flex-start; font-size: 12px; color: ${ACCENT}; }
.dt2-wb-item { min-width: 0; }

.dt2-wb-note { position: relative; font-size: 17px; line-height: 1.85; }
.dt2-wb-line { position: relative; display: flex; gap: 8px; }
.dt2-wb-line-body { min-width: 0; overflow-wrap: anywhere; }
.dt2-wb-line-heading { font-size: 19px; font-weight: 600; }
.dt2-wb-line-code { margin: 6px 0; padding: 10px 14px; border-radius: 8px; background: ${HOVER}; font-size: 14px; line-height: 1.7; white-space: pre-wrap; }
.dt2-wb-line-math { justify-content: center; margin: 6px 0; font-size: 20px; }
.dt2-wb-marker { min-width: 14px; color: ${MUTED}; }
.dt2-wb-code { font-family: ${MONO}; font-size: .9em; }
.dt2-wb-line:not(.dt2-wb-line-code) .dt2-wb-code { background: ${HOVER}; padding: 2px 0; }
.dt2-wb-bold { font-weight: 600; }
.dt2-wb-math math { font-size: 1.08em; }
.dt2-wb-note [data-u] { visibility: hidden; }
.dt2-wb-note [data-u].dt2-wb-on { visibility: visible; }
.dt2-wb-marks { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.dt2-wb-hl { fill: ${ACCENT}; opacity: .2; }
.dt2-wb-stroke { fill: none; stroke: ${ACCENT}; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
.dt2-wb-pen { position: absolute; left: 0; top: 0; display: none; pointer-events: none; fill: ${ACCENT}; }

.dt2-wb-figure { overflow-x: auto; }
.dt2-wb-figure svg { display: block; margin: 0 auto; }
.dt2-wb-figure text { fill: currentColor; font-size: 14px; }
.dt2-wb-node-label, .dt2-wb-node-value, .dt2-wb-edge-label, .dt2-wb-token text { text-anchor: middle; }
.dt2-wb-node { fill: ${BG}; stroke: currentColor; stroke-opacity: .55; stroke-width: 1.2; }
.dt2-wb-node-glow { fill: ${ACCENT}; fill-opacity: .12; stroke: ${ACCENT}; stroke-width: 2; }
.dt2-wb-figure .dt2-wb-node-label { font-weight: 600; }
.dt2-wb-figure .dt2-wb-node-value { font-family: ${MONO}; font-size: 13px; fill: ${ACCENT}; }
.dt2-wb-edge { fill: none; stroke: currentColor; stroke-opacity: .55; stroke-width: 1.5; }
.dt2-wb-arrow { fill: currentColor; fill-opacity: .7; }
.dt2-wb-figure .dt2-wb-edge-label { font-size: 12px; fill: ${MUTED}; paint-order: stroke; stroke: ${BG}; stroke-width: 5px; }
.dt2-wb-token rect { fill: ${ACCENT}; }
.dt2-wb-figure .dt2-wb-token text { fill: #fff; font-size: 13px; font-weight: 600; }
.dt2-wb-grid { fill: none; stroke: currentColor; stroke-opacity: .12; }
.dt2-wb-axis { fill: none; stroke: currentColor; stroke-opacity: .5; }
.dt2-wb-figure .dt2-wb-tick { font-size: 12px; fill: ${MUTED}; }
.dt2-wb-curve { fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linejoin: round; }
.dt2-wb-figure .dt2-wb-plot-label { font-weight: 600; paint-order: stroke; stroke: ${BG}; stroke-width: 5px; }
.dt2-wb-drop { stroke: ${ACCENT}; stroke-dasharray: 3 4; stroke-opacity: .7; }
.dt2-wb-dot { fill: ${ACCENT}; stroke: ${BG}; stroke-width: 2; }
.dt2-wb-ghost { fill: ${ACCENT}; opacity: .3; }
.dt2-wb-figure .dt2-wb-dot-label { fill: ${ACCENT}; font-size: 13px; font-weight: 600; paint-order: stroke; stroke: ${BG}; stroke-width: 5px; }

.dt2-wb-ask { display: flex; flex-direction: column; gap: 10px; padding: 16px; border: .5px solid ${LINE}; border-radius: 10px; background: ${BG}; }
.dt2-wb-question { margin: 0; font-size: 17px; font-weight: 600; line-height: 1.5; }
.dt2-wb-option { display: flex; gap: 10px; align-items: baseline; width: 100%; padding: 9px 12px; border: .5px solid ${LINE}; border-radius: 8px; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.dt2-wb-option:hover:not(:disabled) { background: ${HOVER}; }
.dt2-wb-option:disabled { cursor: default; opacity: .65; }
.dt2-wb-option[aria-pressed=true] { border-color: ${ACCENT}; opacity: 1; }
.dt2-wb-option-key { font-family: ${MONO}; color: ${MUTED}; }

.dt2-wb-controls { flex: 0 0 auto; padding: 10px 20px 14px; border-top: .5px solid ${LINE}; background: ${BG}; }
.dt2-wb-caption { margin: 0 0 8px; min-height: 1.6em; font-size: 15px; text-align: center; text-wrap: balance; }
.dt2-wb-bar { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; justify-content: space-between; }
.dt2-wb-row { display: flex; gap: 8px; align-items: center; min-width: 0; }
.dt2-wb-bar-main { flex: 1 1 260px; }
.dt2-wb-bar-main > form { flex: 1; }
.dt2-wb-status { color: ${MUTED}; }
.dt2-wb-count { color: ${MUTED}; font-size: 13px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.dt2-wb-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 32px; padding: 0 12px; border: .5px solid ${LINE}; border-radius: 8px; background: transparent; color: inherit; font: inherit; font-size: 13px; white-space: nowrap; cursor: pointer; transition: background-color .15s; }
.dt2-wb-btn:hover:not(:disabled) { background: ${HOVER}; }
.dt2-wb-btn:disabled { opacity: .5; cursor: default; }
.dt2-wb-btn-primary, .dt2-wb-btn-primary:hover:not(:disabled) { background: ${ACCENT}; border-color: ${ACCENT}; color: #fff; }
.dt2-wb-btn-main { min-width: 92px; }
.dt2-wb-btn-icon { width: 32px; padding: 0; }
.dt2-wb-input { flex: 1; min-width: 0; width: 100%; height: 36px; padding: 0 10px; border: .5px solid ${LINE}; border-radius: 8px; background: ${BG}; color: inherit; font: inherit; }
.dt2-wb-select { height: 32px; padding: 0 6px; border: .5px solid ${LINE}; border-radius: 8px; background: ${BG}; color: inherit; font: inherit; font-size: 13px; }
.dt2-wb-root :is(button, input, select, .dt2-wb-figure):focus-visible { outline: 2px solid ${ACCENT}; outline-offset: 1px; }
.dt2-wb-toolcard { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 8px 12px; border: .5px solid ${LINE}; border-radius: 8px; color: ${TEXT}; font-size: 13px; }
`
