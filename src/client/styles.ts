/**
 * M0 极简样式表：只用一个类名前缀 `.dt2-`，不注入全局样式，不覆盖宿主选择器。
 *
 * 颜色全部来自宿主主题变量 `--dsw-alias-*`，自动跟随浅色/深色主题。
 * 每个插件根组件内联渲染 `<style>{STYLES}</style>`，卸载即移除。
 * M2 课程大纲按样稿 B「仪器」：中性色加一个蓝色强调色，编号和时长用等宽数字，动效约 150ms。
 */

const BORDER = 'var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.28))'
const SUBTLE_BG = 'var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08))'
const SECONDARY = 'var(--dsw-alias-label-secondary, #636c76)'
const ACCENT = '#3b6cf6'
const ACCENT_SOFT = 'rgba(59, 108, 246, 0.1)'
const MONO = 'ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace'

export const STYLES = `
.dt2-shell {
  display: flex;
  height: 100%;
  min-height: 0;
  min-width: 0;
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #1f2328);
  font-size: 13px;
  line-height: 1.55;
}
.dt2-shell-narrow {
  flex-direction: column;
}
.dt2-narrow-tabs {
  flex: 0 0 auto;
  display: flex;
  gap: 6px;
  padding: 8px 12px;
  border-bottom: 0.5px solid ${BORDER};
}
.dt2-board-col {
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  box-sizing: border-box;
}
.dt2-chat-col {
  flex: 0 0 clamp(360px, 42%, 560px);
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
  border-left: 0.5px solid ${BORDER};
}
.dt2-shell-narrow .dt2-chat-col {
  flex: 1 1 0;
  border-left: none;
}
.dt2-hidden {
  display: none;
}
.dt2-chat-head {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  padding: 0 12px;
  border-bottom: 0.5px solid ${BORDER};
  color: var(--dsw-alias-label-secondary, #636c76);
  font-size: 12px;
}
.dt2-chat-head-title {
  color: var(--dsw-alias-label-primary, #1f2328);
  font-weight: 600;
}
.dt2-chat-body {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  position: relative;
}
.dt2-mirror {
  height: 100%;
  overflow: auto;
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #1f2328);
  font-size: 13px;
  line-height: 1.55;
}
.dt2-board {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 16px 20px;
  box-sizing: border-box;
  min-height: 100%;
}
.dt2-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  padding-bottom: 10px;
  border-bottom: 0.5px solid ${BORDER};
}
.dt2-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}
.dt2-muted {
  margin: 0;
  color: var(--dsw-alias-label-secondary, #636c76);
  font-size: 12px;
}
.dt2-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.dt2-btn {
  min-height: 30px;
  padding: 4px 10px;
  border: 0.5px solid ${BORDER};
  border-radius: 6px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.dt2-btn:disabled {
  opacity: 0.55;
  cursor: default;
}
.dt2-btn-primary {
  background: ${SUBTLE_BG};
  font-weight: 600;
}
.dt2-form {
  display: flex;
  flex-direction: column;
  gap: 10px;
  max-width: 560px;
}
.dt2-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.dt2-label {
  font-size: 12px;
  color: var(--dsw-alias-label-secondary, #636c76);
}
.dt2-input {
  padding: 7px 10px;
  border: 0.5px solid ${BORDER};
  border-radius: 6px;
  background: transparent;
  color: inherit;
  font: inherit;
}
.dt2-banner {
  padding: 10px 12px;
  border: 0.5px solid ${BORDER};
  border-radius: 8px;
  background: ${SUBTLE_BG};
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dt2-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.dt2-card {
  padding: 10px 12px;
  border: 0.5px solid ${BORDER};
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dt2-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.dt2-badge {
  display: inline-block;
  padding: 1px 7px;
  border-radius: 999px;
  border: 0.5px solid ${BORDER};
  font-size: 11px;
  font-weight: 600;
}
.dt2-status-shown { border-color: #2e8b57; color: #2e8b57; }
.dt2-status-partial { border-color: #b7791f; color: #b7791f; }
.dt2-status-gap { border-color: #c53030; color: #c53030; }
.dt2-status-misconception { border-color: #9b2c2c; color: #9b2c2c; }
.dt2-status-claimed { border-color: #2b6cb0; color: #2b6cb0; }
.dt2-status-unprobed { color: var(--dsw-alias-label-secondary, #636c76); }
.dt2-evidence {
  padding: 6px 8px;
  border-left: 2px solid ${BORDER};
  background: ${SUBTLE_BG};
  border-radius: 0 4px 4px 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 12px;
}
.dt2-quote {
  margin: 0;
}
.dt2-quote, .dt2-rich-text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.dt2-rich-text code, .dt2-code-block {
  font-family: ui-monospace, Menlo, Consolas, monospace;
  background: ${SUBTLE_BG};
  border-radius: 4px;
}
.dt2-rich-text code {
  padding: 1px 4px;
}
.dt2-code-block {
  margin: 6px 0;
  padding: 8px 10px;
  white-space: pre;
  overflow-x: auto;
}
.dt2-code-block code {
  font: inherit;
}
.dt2-answer {
  padding-left: 8px;
  border-left: 2px solid ${BORDER};
}
.dt2-line {
  display: block;
  margin: 0;
}
.dt2-key {
  margin-right: 6px;
  color: var(--dsw-alias-label-secondary, #636c76);
}
.dt2-banner-warn {
  border-color: #b7791f;
}
.dt2-result {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.dt2-result-counts {
  margin: 0;
  font-weight: 600;
}
.dt2-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dt2-group-title {
  margin: 4px 0 0;
  font-size: 13px;
  font-weight: 600;
}
.dt2-concept {
  display: block;
}
.dt2-concept-summary {
  display: flex;
  flex-direction: column;
  gap: 4px;
  cursor: pointer;
  list-style: none;
}
.dt2-concept-summary::-webkit-details-marker {
  display: none;
}
.dt2-concept-summary .dt2-concept-name::before {
  content: '▸';
  display: inline-block;
  width: 1.1em;
  color: var(--dsw-alias-label-secondary, #636c76);
}
.dt2-concept[open] .dt2-concept-name::before {
  content: '▾';
}
.dt2-concept-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 8px;
}
.dt2-empty {
  margin: auto;
  padding: 20px;
  color: var(--dsw-alias-label-secondary, #636c76);
  text-align: center;
}
.dt2-error {
  margin: 0;
  color: #c53030;
  font-size: 12px;
}
.dt2-toolcard {
  border: 0.5px solid ${BORDER};
  border-radius: 8px;
  padding: 10px 12px;
  margin: 4px 0;
  background: var(--dsw-alias-bg-base, transparent);
  color: var(--dsw-alias-label-primary, inherit);
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 13px;
  line-height: 1.5;
}
.dt2-options {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dt2-option-btn {
  text-align: left;
  padding: 7px 10px;
  border: 0.5px solid ${BORDER};
  border-radius: 6px;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.dt2-option-btn:hover:not(:disabled) {
  background: ${SUBTLE_BG};
}
.dt2-option-btn-chosen {
  background: ${SUBTLE_BG};
  font-weight: 600;
}
.dt2-outline { display: flex; flex-direction: column; gap: 10px; }
.dt2-mono, .dt2-ol-code, .dt2-ol-min, .dt2-ol-meta, .dt2-bp-title { font-family: ${MONO}; font-variant-numeric: tabular-nums; }
.dt2-ol-drafting { margin: 0; padding: 12px; border: 0.5px dashed ${BORDER}; border-radius: 8px; color: ${SECONDARY}; }
.dt2-pulse::before { content: ''; display: inline-block; width: 6px; height: 6px; margin-right: 8px; border-radius: 999px; background: ${ACCENT}; vertical-align: middle; animation: dt2-pulse 0.9s ease-in-out infinite alternate; }
@keyframes dt2-pulse { from { opacity: 0.25; } to { opacity: 1; } }
.dt2-ol-notice, .dt2-ol-viewing, .dt2-ol-warnings { margin: 0; padding: 8px 12px; border: 0.5px solid ${BORDER}; border-radius: 8px; background: ${SUBTLE_BG}; font-size: 12px; }
.dt2-ol-notice { box-shadow: inset 2px 0 0 ${ACCENT}; }
.dt2-ol-viewing { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
.dt2-ol-warnings { border-color: #b7791f; }
.dt2-ol-warnings ul { margin: 4px 0 0; padding-left: 18px; }
.dt2-ol-frame { border: 0.5px solid ${BORDER}; border-radius: 8px; overflow: hidden; }
.dt2-ol-meta { margin: 0; padding: 8px 12px; border-bottom: 0.5px solid ${BORDER}; background: ${SUBTLE_BG}; font-size: 12px; font-weight: 600; }
.dt2-ol-scroll { overflow-x: auto; container: dt2-ol / inline-size; }
.dt2-ol-table { width: 100%; table-layout: fixed; border-collapse: collapse; font-size: 12px; }
.dt2-ol-col-code { width: 52px; }
.dt2-ol-col-tags { width: 26%; }
.dt2-ol-col-min { width: 98px; }
.dt2-ol-table th, .dt2-ol-table td { padding: 6px; border-bottom: 0.5px solid ${BORDER}; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
.dt2-ol-table thead th { color: ${SECONDARY}; font-size: 11px; font-weight: 500; }
.dt2-ol-table .dt2-ol-code { padding-left: 10px; white-space: nowrap; color: ${SECONDARY}; }
.dt2-ol-table .dt2-ol-min { padding-right: 10px; text-align: right; }
.dt2-ol-mod-row > th, .dt2-ol-mod-row > td { background: ${SUBTLE_BG}; font-weight: 600; }
.dt2-ol-mod-code { display: inline-block; padding: 0 5px; border: 0.5px solid ${BORDER}; border-radius: 4px; color: var(--dsw-alias-label-primary, #1f2328); }
.dt2-ol-mod-edit, .dt2-ol-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; }
.dt2-ol-mod-edit > .dt2-ol-input { flex: 1 1 260px; min-width: 0; }
.dt2-ol-joined > td:not(.dt2-ol-code) { padding-bottom: 0; border-bottom: none; }
.dt2-ol-lesson-goal > td { padding-top: 2px; padding-right: 10px; }
.dt2-ol-lesson > td, .dt2-ol-lesson-goal > td { transition: background-color 150ms ease; }
.dt2-ol-lesson:hover > td, .dt2-ol-lesson:hover + .dt2-ol-lesson-goal > td, .dt2-ol-lesson-goal:hover > td { background: ${ACCENT_SOFT}; }
.dt2-ol-lesson:has(+ .dt2-ol-lesson-goal:hover) > td { background: ${ACCENT_SOFT}; }
.dt2-ol-lesson-title { display: block; }
.dt2-ol-goal { margin: 0; color: ${SECONDARY}; font-size: 11px; }
.dt2-ol-goal + .dt2-ol-foot { margin-top: 4px; }
.dt2-ol-tag { display: inline-block; box-sizing: border-box; max-width: 100%; margin: 0 4px 4px 0; padding: 0 6px; border: 0.5px solid ${BORDER}; border-radius: 8px; background: ${SUBTLE_BG}; font-size: 11px; }
.dt2-ol-actions { flex: 0 0 auto; margin-left: auto; white-space: nowrap; }
.dt2-ol-icon { width: 24px; height: 24px; margin-left: 2px; padding: 0; border: 0.5px solid ${BORDER}; border-radius: 4px; background: transparent; color: inherit; font: inherit; cursor: pointer; transition: background-color 150ms ease, border-color 150ms ease; }
.dt2-ol-icon:hover:not(:disabled) { border-color: ${ACCENT}; background: ${ACCENT_SOFT}; }
.dt2-ol-icon:disabled { opacity: 0.35; cursor: default; }
.dt2-ol-input { width: 100%; box-sizing: border-box; padding: 3px 6px; border: 0.5px solid ${BORDER}; border-radius: 4px; background: transparent; color: inherit; font: inherit; }
.dt2-ol-input:focus { outline: 1px solid ${ACCENT}; outline-offset: 0; }
.dt2-ol-table .dt2-ol-input-num { width: 5em; font-family: ${MONO}; text-align: right; }
/* 按表格自己的宽度收窄，不看窗口宽度：右侧栏镜像可以在宽窗口里很窄。省下的宽度给课名和模块名。 */
@container dt2-ol (max-width: 400px) {
  .dt2-ol-col-code { width: 44px; }
  .dt2-ol-col-min { width: 86px; }
  .dt2-ol-table th, .dt2-ol-table td { padding-left: 5px; padding-right: 5px; }
  .dt2-ol-table .dt2-ol-code { padding-left: 8px; padding-right: 2px; }
  .dt2-ol-table .dt2-ol-min { padding-left: 4px; padding-right: 8px; }
  .dt2-ol-lesson-goal > td { padding-right: 8px; }
  .dt2-ol-mod-row > .dt2-ol-min { font-size: 11px; }
}
.dt2-ol-message, .dt2-ol-bar, .dt2-ol-panel { padding: 10px 12px; }
.dt2-ol-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
.dt2-ol-wide { flex: 1 1 100%; box-sizing: border-box; }
.dt2-ol-panel { display: flex; flex-direction: column; gap: 8px; border-top: 0.5px solid ${BORDER}; background: ${SUBTLE_BG}; }
.dt2-ol-textarea { min-height: 64px; resize: vertical; }
.dt2-btn-accent { border-color: ${ACCENT}; background: ${ACCENT}; color: #ffffff; font-weight: 600; transition: opacity 150ms ease; }
.dt2-btn-accent:hover:not(:disabled) { opacity: 0.88; }
.dt2-btn-link {
  align-self: flex-start;
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 0 10px;
  border: 0.5px solid rgba(59, 108, 246, 0.45);
  border-radius: 6px;
  background: ${ACCENT_SOFT};
  color: ${ACCENT};
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease;
}
.dt2-btn-link:hover {
  border-color: ${ACCENT};
  background: ${ACCENT};
  color: #ffffff;
}
.dt2-ol-history > summary { cursor: pointer; color: ${SECONDARY}; font-size: 12px; }
.dt2-ol-versions { display: flex; flex-direction: column; gap: 2px; margin: 6px 0 0; padding: 0; list-style: none; }
.dt2-ol-version { display: flex; flex-direction: column; gap: 2px; width: 100%; padding: 6px 10px; border: 0.5px solid transparent; border-radius: 6px; background: transparent; color: inherit; font: inherit; font-size: 12px; text-align: left; cursor: pointer; transition: background-color 150ms ease; }
.dt2-ol-version:hover:not(:disabled) { background: ${SUBTLE_BG}; }
.dt2-ol-version[aria-current="true"] { border-color: ${ACCENT}; }
.dt2-ol-version:disabled { cursor: default; opacity: 0.6; }
.dt2-ol-version-line { font-variant-numeric: tabular-nums; }
.dt2-ol-version-note { color: ${SECONDARY}; }
.dt2-bp-card { box-shadow: inset 2px 0 0 ${ACCENT}; }
.dt2-bp-title { margin: 0; font-size: 12.5px; font-weight: 600; }
@media (prefers-reduced-motion: reduce) {
  .dt2-pulse::before { animation: none; }
  .dt2-ol-lesson > td, .dt2-ol-lesson-goal > td, .dt2-ol-icon, .dt2-ol-version, .dt2-btn-accent, .dt2-btn-link { transition: none; }
}
`
