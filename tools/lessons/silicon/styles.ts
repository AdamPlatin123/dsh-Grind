/** 让白板占整块内容区。窄屏把课次收进系统选择器，保留两条路径的入口。 */
export const pathStyles=`
.dt2-paths { font-family:var(--dsw-font-family,system-ui,sans-serif); }
.dt2-paths .dt2-samples-bar { min-height:54px;box-sizing:border-box;gap:10px;padding:6px 18px; }
.dt2-paths .dt2-samples-bar strong { gap:9px;font-weight:680; }
.dt2-paths .dt2-samples-bar select { font:550 15px/1.4 var(--dsw-font-family,system-ui,sans-serif); padding:5px; min-height:38px; cursor:pointer; }
.dt2-paths .dt2-path-tabs { gap:4px; align-self:stretch; margin-left:16px; }
.dt2-path-tabs a { padding-inline:14px;display:flex;align-items:center;color:var(--dt2-muted);text-decoration:none;white-space:nowrap;font-size:15px;font-weight:530;position:relative;border-radius:6px; }
.dt2-path-tabs a[aria-current] { color:var(--dt2-accent-ink);font-weight:650; }
.dt2-path-tabs a[aria-current]::after { content:"";position:absolute;bottom:-6px;height:2.5px;left:12px;right:12px;background:currentColor; }
.dt2-paths a:focus-visible,.dt2-paths .dt2-samples-bar select:focus-visible {outline:2px solid var(--dt2-accent-ink);outline-offset:2px;}
.dt2-path-index { display:none;overflow:auto; padding:2px 13px 28px;border-right:1px solid var(--dt2-line);font-size:15px;background:var(--dt2-raised);scrollbar-width:thin; }
.dt2-path-index h3 { margin:22px 10px 7px;color:var(--dt2-muted);font-weight:530;line-height:1.6;font-size:13px; }
.dt2-path-index a { display:flex;gap:12px;align-items:baseline;border-radius:8px;padding:9px 11px;text-decoration:none;color:var(--dt2-text);line-height:1.36;scroll-margin-block:14px; }
.dt2-path-index a span { font-size:13px;font-weight:450;color:var(--dt2-muted);font-variant-numeric:tabular-nums; }
.dt2-path-index a[aria-current] { color:var(--dt2-accent-ink);background:color-mix(in srgb,var(--dt2-accent-ink) 10%,transparent);font-weight:630; }
.dt2-path-index a[aria-current] span { color:inherit; }
.dt2-path-tabs a:hover,.dt2-path-index a:hover { background:color-mix(in srgb,var(--dt2-accent-ink) 7%,transparent); }
.dt2-paths .dt2-samples-bottom { padding:11px clamp(14px,2.4vw,42px);gap:9px;min-height:73px;box-sizing:border-box; }
.dt2-paths .dt2-samples-bottom p { font-size:16px;font-weight:470;line-height:1.65; text-wrap:pretty; }
.dt2-paths .dt2-samples-tag {margin-inline:auto;font-size:15px; color:var(--dt2-text);}
.dt2-paths .dt2-path-back { color:var(--dt2-muted);min-width:32px;padding-inline:5px; }
.dt2-paths .dt2-path-forward { display:inline-flex;align-items:center;white-space:nowrap;text-decoration:none;font-weight:590;color:var(--dt2-accent-ink);padding:8px; }
.dt2-paths .dt2-path-forward:hover { text-decoration:underline;text-underline-offset:4px; }
.dt2-paths .dt2-samples-bottom .dt2-lesson-count { font-size:13px;color:var(--dt2-muted);font-variant-numeric:tabular-nums;white-space:nowrap;}
.dt2-paths .dt2-wb-board,.dt2-paths .dt2-lab { font-family:var(--dsw-font-family,system-ui,sans-serif); }
/* 每节只有一个原题和一台实验。用足同一页的宽度，直接听也能并排看剖面与曲线。 */
.dt2-paths .dt2-wb-sheet { padding-bottom:26px; }
.dt2-paths .dt2-wb-group-lesson { max-width:760px; margin:0 auto; gap:12px; }
.dt2-paths .dt2-wb-group-no { display:none; }
.dt2-paths .dt2-wb-two:has(.dt2-lab) { display:flex; flex-direction:column; align-items:stretch; gap:12px; }
.dt2-paths .dt2-wb-note { font:460 16px/1.65 var(--dsw-font-family,system-ui,sans-serif); color:var(--dt2-muted); }
/* 自己试时，旧题的条件可能已经失效。回板书后再和原题对照。 */
.dt2-paths .dt2-wb-group-lesson:has(.dt2-lab[data-lesson=try]) :is(.dt2-wb-group-head,.dt2-wb-col:not(.dt2-wb-col-draw),.dt2-wb-item:has(> .dt2-wb-note)) { display:none; }
.dt2-paths .dt2-lab-stage text { font-variant-numeric:tabular-nums; }
.dt2-paths .dt2-samples-bottom .dt2-lab-trying { color:var(--dt2-muted); }
@media(min-width:1050px){
 .dt2-paths { display:grid;grid-template-areas:"bar bar" "index board" "index words";grid-template-rows:auto minmax(0,1fr) auto;grid-template-columns:clamp(216px,19vw,264px) minmax(0,1fr); }
 .dt2-paths .dt2-samples-bar { grid-area:bar; }
 .dt2-paths .dt2-samples-bar strong { min-width:calc(clamp(216px,19vw,264px) - 36px); }
 .dt2-paths .dt2-samples-bar .dt2-path-tabs { margin-left:0; }
 .dt2-paths .dt2-wb-stage { grid-area:board; }
 .dt2-paths .dt2-samples-bottom { grid-area:words; }
 .dt2-path-index { display:block;grid-area:index; }
}
@media(max-width:840px){
 .dt2-paths .dt2-path-forward span,.dt2-paths .dt2-samples-bar strong span,.dt2-paths .dt2-lesson-count { display:none; }
 .dt2-paths .dt2-path-tabs { margin-left:0; }
 .dt2-paths .dt2-path-tabs a { padding-inline:8px; }
}
@media(max-width:640px){
 .dt2-paths .dt2-samples-bar {padding:4px 9px;gap:4px;min-height:49px;}
 .dt2-paths .dt2-samples-bar strong {display:none;}
 .dt2-paths .dt2-path-tabs {margin:0;gap:0;}
 .dt2-paths .dt2-path-tabs a {padding:4px 7px;font-size:14px;}
 .dt2-paths .dt2-path-tabs a[aria-current]::after {left:6px;right:6px;bottom:-4px;}
 .dt2-paths .dt2-samples-bar select {width:auto;max-width:none;margin:0;min-width:0;flex:1;padding-inline:3px;font-size:14px;}
 .dt2-paths .dt2-samples-bar .dt2-btn {min-width:31px;min-height:36px;padding:1px;font-size:14px;}
 .dt2-paths .dt2-samples-bottom { gap:4px; padding:8px;min-height:52px; }
 .dt2-paths .dt2-samples-bottom p,.dt2-paths .dt2-samples-tag { font-size:14px;line-height:1.53; }
 .dt2-paths .dt2-path-forward,.dt2-paths .dt2-samples-bottom .dt2-btn { padding:4px;min-width:27px; min-height:36px; }
 .dt2-paths .dt2-samples-bottom [data-play],.dt2-paths .dt2-samples-bottom .dt2-path-back { min-width:34px; }
}
`
