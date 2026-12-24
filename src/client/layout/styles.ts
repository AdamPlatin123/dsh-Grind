/** 外框的样式：左边一整块白板，右边是对话。 */
export const LAYOUT_STYLES = `
.dt2-shell { display: flex; flex-direction: column; height: 100%; min-width: 0; min-height: 0; background: var(--dt2-bg); container: dt2-shell / inline-size; }
.dt2-cols { flex: 1 1 0; display: flex; min-width: 0; min-height: 0; }
.dt2-shell-narrow .dt2-cols { flex-direction: column; }
.dt2-board-col { flex: 1 1 0; min-width: 0; min-height: 0; overflow: auto; box-sizing: border-box; background: var(--dt2-board); }
.dt2-chat-col { flex: 0 0 clamp(320px, 27%, 400px); min-width: 0; min-height: 0; display: flex; flex-direction: column; position: relative; overflow: hidden; border-left: 0.5px solid var(--dt2-line); }
.dt2-shell-narrow .dt2-chat-col { flex: 1 1 0; border-left: none; }
.dt2-hidden { display: none; }
/* 对话已经在旁边了，就不用再给「看对话」 */
.dt2-shell[data-dt2-chat="shown"] .dt2-btn[data-dt2-wb-act="open-chat"] { display: none; }
.dt2-chat-head { flex: 0 0 auto; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 10px 0 20px; color: var(--dt2-muted); font-size: 13px; }
.dt2-chat-body { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; position: relative; }
.dt2-mirror { height: 100%; overflow: auto; background: var(--dt2-board); }
.dt2-loading { display: flex; height: 100%; align-items: center; justify-content: center; gap: 14px; color: var(--dt2-muted); }
.dt2-empty { margin: auto; padding: 20px; color: var(--dt2-muted); text-align: center; }
.dt2-error { margin: 0; color: var(--dt2-red); font-size: 13px; }
.dt2-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.dt2-muted { margin: 0; color: var(--dt2-muted); font-size: 13px; }
`
