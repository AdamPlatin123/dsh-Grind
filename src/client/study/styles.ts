/** 主页和顶栏的样式。颜色取宿主主题变量，跟着深浅色变；强调色只有一个蓝。 */
const LINE = 'var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.28))'
const BG = 'var(--dsw-alias-bg-base, #ffffff)'
const HOVER = 'var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.08))'
const TEXT = 'var(--dsw-alias-label-primary, #1f2328)'
const MUTED = 'var(--dsw-alias-label-secondary, #636c76)'
const ACCENT = '#3b6cf6'

export const STUDY_STYLES = `
.dt2-bar { flex: 0 0 auto; display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 0 16px; border-bottom: 0.5px solid ${LINE}; }
.dt2-bar-title { flex: 1 1 0; min-width: 0; margin: 0; font-size: 14px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dt2-bar .dt2-btn { flex: none; white-space: nowrap; transition: background-color 150ms; }
.dt2-bar .dt2-btn:hover { background: ${HOVER}; }
.dt2-switch { flex: none; display: flex; padding: 2px; border-radius: 8px; background: ${HOVER}; }
.dt2-switch-btn { min-height: 28px; padding: 0 14px; border: 0; border-radius: 6px; background: transparent; color: ${MUTED}; font: inherit; font-size: 13px; white-space: nowrap; cursor: pointer; transition: background-color 150ms, color 150ms; }
.dt2-switch-btn:hover { color: ${TEXT}; }
.dt2-switch-btn[aria-pressed="true"] { background: ${ACCENT}; color: #ffffff; font-weight: 600; }
.dt2-shell-narrow .dt2-bar { flex-wrap: wrap; gap: 8px 12px; padding: 8px 12px; }
.dt2-shell-narrow .dt2-bar-title { order: 1; flex-basis: 100%; }
.dt2-shell-narrow .dt2-switch { margin-left: auto; }

.dt2-home { height: 100%; overflow: auto; box-sizing: border-box; background: ${BG}; color: ${TEXT}; font-size: 14px; line-height: 1.6; }
.dt2-home *, .dt2-home *::before { box-sizing: border-box; }
.dt2-home-body { max-width: 688px; margin: 0 auto; padding: 40px 24px 64px; display: flex; flex-direction: column; gap: 40px; }
.dt2-home-title { margin: 0; font-size: 24px; font-weight: 600; line-height: 1.3; }
.dt2-home-h { margin: 0 0 12px; font-size: 14px; font-weight: 600; }
.dt2-home-meta { margin: 0; color: ${MUTED}; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dt2-home-resume { display: flex; align-items: center; gap: 24px; padding: 18px 20px; border: 0.5px solid ${LINE}; border-radius: 10px; }
.dt2-home-resume > div { flex: 1 1 0; min-width: 0; }
.dt2-home-resume .dt2-home-meta { white-space: normal; }
.dt2-home-name { margin: 0 0 2px; font-size: 17px; font-weight: 600; line-height: 1.45; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
.dt2-home .dt2-btn { min-height: 36px; padding: 0 18px; border-radius: 8px; font-size: 14px; }
.dt2-home .dt2-btn:not(.dt2-btn-accent):hover { background: ${HOVER}; }
.dt2-home-form { display: flex; flex-direction: column; gap: 16px; }
.dt2-home-field { display: flex; flex-direction: column; gap: 6px; font-size: 13px; }
.dt2-home-input { width: 100%; height: 38px; padding: 0 12px; border: 0.5px solid ${LINE}; border-radius: 8px; background: transparent; color: inherit; font: inherit; font-size: 14px; }
.dt2-home-input::placeholder { color: ${MUTED}; opacity: 0.8; }
.dt2-home-modes { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 12px; margin: 0; padding: 0; border: 0; min-width: 0; }
.dt2-home-mode { position: relative; display: flex; flex-direction: column; gap: 2px; padding: 12px 14px 14px; border: 0.5px solid ${LINE}; border-radius: 10px; cursor: pointer; transition: background-color 150ms, border-color 150ms; }
.dt2-home-mode:hover { background: ${HOVER}; }
.dt2-home-mode input { position: absolute; opacity: 0; pointer-events: none; }
.dt2-home-mode b { font-size: 14px; font-weight: 600; }
.dt2-home-mode span { color: ${MUTED}; font-size: 13px; }
.dt2-home-mode:has(input:checked) { border-color: ${ACCENT}; box-shadow: inset 0 0 0 1px ${ACCENT}; }
.dt2-home-mode:has(input:checked) b { color: ${ACCENT}; }
.dt2-home-more summary { width: fit-content; color: ${MUTED}; font-size: 13px; cursor: pointer; }
.dt2-home-more[open] summary { margin-bottom: 12px; }
.dt2-home-more > div { display: flex; flex-direction: column; gap: 12px; }
.dt2-home-submit { display: flex; align-items: center; gap: 12px; }
.dt2-home-list { margin: 0; padding: 0; list-style: none; border-top: 0.5px solid ${LINE}; }
.dt2-home-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 20px; width: 100%; padding: 11px 8px; border: 0; border-bottom: 0.5px solid ${LINE}; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; transition: background-color 150ms; }
.dt2-home-row:hover { background: ${HOVER}; }
.dt2-home-row-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dt2-home-row .dt2-home-meta:last-child { grid-column: 1 / -1; }
.dt2-home-all { margin-top: 12px; }
:is(.dt2-bar, .dt2-home) :is(button, summary):focus-visible, .dt2-home-mode:has(input:focus-visible) { outline: 2px solid ${ACCENT}; outline-offset: 2px; }
.dt2-home-input:focus { outline: 1.5px solid ${ACCENT}; outline-offset: -1px; }
@media (max-width: 560px) { .dt2-home-resume { flex-wrap: wrap; gap: 14px; } .dt2-home-body { padding-top: 24px; gap: 32px; } }
@media (prefers-reduced-motion: reduce) { :is(.dt2-bar, .dt2-home) * { transition: none; } }
`
