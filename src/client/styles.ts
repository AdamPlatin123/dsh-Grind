/**
 * M0 极简样式表：只用一个类名前缀 `.dt2-`，不注入全局样式，不覆盖宿主选择器。
 *
 * 颜色全部来自宿主主题变量 `--dsw-alias-*`，自动跟随浅色/深色主题。
 * 每个插件根组件内联渲染 `<style>{STYLES}</style>`，卸载即移除。
 */

const BORDER = 'var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.28))'
const SUBTLE_BG = 'var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08))'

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
`
