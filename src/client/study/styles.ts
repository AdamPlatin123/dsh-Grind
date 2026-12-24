/** 主页和顶栏的样式。颜色、按钮、滑块和封面在 `../ui/styles.ts`，这里只管排版。 */
export const STUDY_STYLES = `
.dt2-bar { flex: 0 0 auto; display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items: center; gap: 16px; min-height: 56px; padding: 0 16px; border-bottom: 0.5px solid var(--dt2-line); background: var(--dt2-bg); }
.dt2-bar-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
.dt2-bar-left .dt2-art { flex: none; width: 44px; height: 30px; border-radius: 8px; }
.dt2-bar-title { min-width: 0; margin: 0; font-size: 15px; font-weight: 600; line-height: 1.4; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dt2-bar-right { display: flex; justify-content: flex-end; gap: 8px; }
@container dt2-shell (max-width: 640px) {
  .dt2-bar { grid-template-columns: minmax(0, 1fr) auto; gap: 8px 12px; padding: 10px 12px; }
  .dt2-bar > .dt2-seg { grid-row: 2; grid-column: 1 / -1; }
}

.dt2-home { height: 100%; overflow: auto; box-sizing: border-box; background: var(--dt2-bg); container: dt2-home / inline-size; }
.dt2-home-body { max-width: 976px; margin: 0 auto; padding: 32px 32px 80px; display: flex; flex-direction: column; gap: 48px; }
.dt2-home-body[data-first="true"] { max-width: 760px; min-height: 100%; justify-content: center; }
.dt2-home-h { margin: 0 0 14px; font-size: 18px; font-weight: 600; line-height: 1.4; }
.dt2-home-failed { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 12px 10px 16px; border-radius: 14px; background: var(--dt2-coral-tint); }

/* 第一次来：导师站在输入框上打招呼 */
.dt2-home-hello { display: flex; align-items: center; justify-content: center; gap: 20px; margin: 0 8px; }
.dt2-tutor { flex: none; width: auto; height: 236px; margin-bottom: -5px; animation: dt2-print 820ms var(--dt2-inout) both; }
.dt2-home-title { margin: 0; font-size: 32px; font-weight: 600; line-height: 1.25; letter-spacing: -0.01em; text-wrap: balance; }
.dt2-home-sub { margin: 8px 0 0; color: var(--dt2-muted); font-size: 15px; }

/* 接着上次学：画像一张印好的卡片，贴在同色的底上 */
.dt2-resume { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.02fr); min-height: 296px; border-radius: 28px; overflow: hidden; background: linear-gradient(120deg, var(--dt2-art-0), var(--dt2-art-1)); }
.dt2-resume-art { order: 1; margin: 14px; border-radius: 18px; }
.dt2-resume-art img { position: absolute; inset: 0; }
.dt2-resume-body { display: flex; flex-direction: column; align-items: flex-start; justify-content: center; padding: 32px 8px 32px 40px; }
.dt2-resume-when, .dt2-resume-at { margin: 0; color: var(--dt2-art-ink); font-size: 13px; }
.dt2-resume-at { display: flex; align-items: center; gap: 6px; margin-bottom: 24px; font-size: 14px; }
.dt2-resume-at svg { flex: none; }
.dt2-resume-title { margin: 6px 0 10px; font-size: 28px; font-weight: 600; line-height: 1.32; letter-spacing: -0.01em; text-wrap: balance; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }

/* 说一个新主题：和宿主的输入框一个样子 */
.dt2-composer { display: flex; flex-direction: column; gap: 4px; padding: 6px 8px 8px; border-radius: 24px; background: var(--dt2-raised); box-shadow: var(--dt2-lift-2); transition: box-shadow 240ms; }
.dt2-composer:hover { box-shadow: var(--dt2-lift-3); }
.dt2-composer:focus-within { box-shadow: 0 0 0 1.5px var(--dt2-accent), 0 16px 40px -16px rgba(65, 118, 230, 0.4); }
.dt2-composer-ask { display: grid; grid-template-rows: minmax(56px, auto) auto; }
.dt2-composer[data-ready="false"] .dt2-composer-text { grid-row: 1 / -1; height: 100%; }
.dt2-composer-text { display: block; grid-area: 1 / 1; align-self: stretch; width: 100%; field-sizing: content; min-height: 56px; max-height: 140px; padding: 14px 14px 10px; border: 0; background: none; color: inherit; font: inherit; font-size: 17px; line-height: 1.6; resize: none; }
.dt2-composer .dt2-composer-text:focus-visible { outline: none; }
.dt2-composer-text::placeholder, .dt2-input::placeholder { color: var(--dt2-faint); opacity: 1; }
.dt2-composer-more { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; padding: 4px 12px 14px; animation: dt2-unfold 260ms var(--dt2-out); }
.dt2-home-field { display: flex; flex-direction: column; gap: 6px; color: var(--dt2-muted); font-size: 13px; }
.dt2-composer-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.dt2-composer-bar .dt2-btn { border-radius: 12px; min-height: 36px; }
.dt2-composer-go { margin-left: auto; padding: 0 22px; font-size: 14px; }
.dt2-composer-hint { margin: 12px 14px 0; color: var(--dt2-muted); font-size: 13px; animation: dt2-unfold 260ms var(--dt2-out); }
@keyframes dt2-unfold { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }

/* 你的基础：写了主题才出现 */
.dt2-levels { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; grid-area: 2 / 1; padding: 2px 6px 14px 14px; color: var(--dt2-muted); font-size: 13px; }
.dt2-levels[data-shown="true"] { animation: dt2-unfold 260ms var(--dt2-out); }
.dt2-levels[data-shown="false"] { visibility: hidden; }
.dt2-levels > span { margin-right: 4px; }
.dt2-chip { display: inline-flex; align-items: center; gap: 4px; min-height: 30px; padding: 0 12px; border: 0; border-radius: 99px; background: var(--dt2-hover); color: var(--dt2-text); font: inherit; font-size: 13px; cursor: pointer; transition: background-color 160ms, transform 160ms var(--dt2-out); }
.dt2-chip:hover { background: var(--dt2-press); }
.dt2-chip:active { transform: scale(0.97); }
.dt2-chip[aria-pressed="true"] { background: var(--dt2-tint-2); color: var(--dt2-accent-ink); font-weight: 600; }

/* 试听课：左边的小白板真的在讲 */
.dt2-sample { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); margin-top: 36px; border-radius: 28px; background: var(--dt2-raised); box-shadow: var(--dt2-lift-2); overflow: hidden; }
.dt2-peek { position: relative; height: 302px; display: flex; flex-direction: column; background: var(--dt2-board); cursor: pointer; }
.dt2-peek > * { pointer-events: none; }
.dt2-peek .dt2-wb-root { flex: 1 1 0; }
.dt2-peek .dt2-wb-board { overflow: hidden; }
.dt2-peek .dt2-wb-sheet { padding: 24px 22px 200px; }
.dt2-peek .dt2-wb-group { gap: 110px; }
.dt2-peek .dt2-wb-group-head { display: none; }
.dt2-peek .dt2-wb-figure:has(.dt2-wb-axis) { zoom: 0.82; }
.dt2-peek-say { flex: none; display: flex; align-items: center; gap: 8px; min-height: 44px; margin: 0 12px 12px; padding: 6px 12px; border-radius: 16px; background: var(--dt2-raised); box-shadow: var(--dt2-lift-1); font-size: 13px; line-height: 1.45; }
.dt2-peek-say .dt2-face { flex: none; }
.dt2-sample-body { display: flex; flex-direction: column; align-items: flex-start; justify-content: center; padding: 28px; }
.dt2-sample-title { margin: 0 0 6px; font-size: 20px; font-weight: 600; line-height: 1.4; text-wrap: balance; }
.dt2-sample-body .dt2-btn { margin-top: 20px; }
.dt2-home-sample { align-self: center; }
.dt2-home-credit { margin: 0; color: var(--dt2-muted); font-size: 12px; line-height: 1.6; text-align: center; }

.dt2-ideas { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; margin-top: 36px; }
.dt2-ideas-h { grid-column: 1 / -1; margin: 0; color: var(--dt2-muted); font-size: 13px; }
.dt2-idea, .dt2-book { display: flex; flex-direction: column; width: 100%; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; transition: transform 200ms var(--dt2-out); }
.dt2-idea:active, .dt2-book:active { transform: scale(0.98); }
.dt2-idea .dt2-art, .dt2-book .dt2-art { width: 100%; aspect-ratio: 8 / 5; border-radius: 18px; transition: box-shadow 260ms, transform 260ms var(--dt2-out); }
.dt2-idea > span:last-child { margin: 10px 4px 0; font-weight: 500; line-height: 1.45; }
@media (hover: hover) and (pointer: fine) { :is(.dt2-idea, .dt2-book):hover .dt2-art { transform: translateY(-3px); box-shadow: 0 16px 30px -14px color-mix(in srgb, var(--dt2-art-ink) 50%, transparent); } }

.dt2-shelf { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 28px 20px; margin: 0; padding: 0; list-style: none; }
.dt2-book-title { margin: 12px 4px 2px; font-size: 15px; font-weight: 600; line-height: 1.45; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; overflow-wrap: anywhere; }
.dt2-book-meta { display: flex; align-items: center; gap: 5px; margin: 0 4px; color: var(--dt2-muted); font-size: 13px; }
.dt2-book-meta svg { flex: none; }
.dt2-book-meta > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dt2-book-when { color: var(--dt2-muted); font-size: 12px; }
.dt2-shelf-all { margin-top: 24px; }

@container dt2-home (max-width: 760px) {
  .dt2-home-body { padding: 20px 20px 56px; gap: 40px; }
  .dt2-resume { grid-template-columns: 1fr; min-height: 0; }
  .dt2-resume-art { order: 0; height: min(58cqw, 340px); margin-bottom: 18px; } .dt2-resume-art img { object-position: 50% 0; }
  .dt2-resume-body { padding: 4px 24px 28px; }
  .dt2-resume-title { font-size: 23px; }
  .dt2-shelf { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px 16px; }
  .dt2-home-title { font-size: 27px; }
}
@container dt2-home (max-width: 600px) { .dt2-sample { grid-template-columns: 1fr; } .dt2-sample-body { padding: 20px 22px 24px; } }
@container dt2-home (max-width: 480px) { .dt2-ideas { grid-template-columns: 1fr 1fr; } .dt2-idea:last-child { display: none; } .dt2-tutor { height: 168px; } .dt2-home-hello { gap: 12px; } .dt2-composer-text { font-size: 16px; } .dt2-composer-bar > .dt2-composer-go { flex: 1 1 100%; } }
`
