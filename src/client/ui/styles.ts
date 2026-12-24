/**
 * 全插件共用的设计底子：颜色、阴影、圆角、动效和基础控件。别的样式表只排版，不再自己定颜色。
 *
 * - 中性色、蓝色和阴影都取宿主的主题变量，跟着深浅色变；宿主没给时用同样的数值兜底。
 * - 宿主之外只加四支「马克笔」（珊瑚、琥珀、青、绿），用在板书、封面和知识点状态上，不用在普通按钮上。
 */
const ROOTS = ['home', 'shell', 'mirror', 'wb-root', 'toolcard', 'wb-toolcard']
const each = (prefix = ''): string => ROOTS.map((name) => `${prefix}.dt2-${name}`).join(', ')

/** 封面的六套配色：底色两档、主色、浅色、深色、点睛色。 */
const ART: Record<string, readonly [light: string, dark: string]> = {
  sea: ['#e6eefe #cadcff #4176e6 #8fb3ff #1f3f9a #ffc24b', '#1d2b4b #16213a #6c9bff #35569f #c3d6ff #ffc766'],
  lagoon: ['#def5f1 #b9e9e1 #12a594 #7bdacb #0b5d57 #ff8f6b', '#143a38 #0f2b2a #2fc4b1 #1a7a70 #b5f0e6 #ff9d7e'],
  coral: ['#ffece4 #ffd2c1 #f0704a #ffae94 #93341d #4176e6', '#45261d #331c16 #ff8c69 #a54b31 #ffd5c7 #7aaaff'],
  sun: ['#fff4dc #ffe1a6 #f0a11f #ffd17a #8a5206 #4176e6', '#40311a #2f2413 #ffbe4d #9a6b1c #ffe6b8 #7aaaff'],
  leaf: ['#e5f7e8 #c4ebcc #35a95a #92daa5 #175c31 #ffc24b', '#1b3a25 #142b1c #58cb7d #2b7a43 #c6f0d1 #ffc766'],
  slate: ['#e9edf8 #ccd6ee #5067b8 #9fb1e6 #26336b #ff8f6b', '#262d45 #1c2235 #8fa5ee #4a5a96 #d3ddff #ff9d7e'],
}
const paint = (colors: string): string => colors.split(' ').map((color, i) => `--dt2-art-${i}: ${color};`).join(' ')
const ART_CSS = Object.entries(ART).map(([name, [light, dark]]) => `
.dt2-art-${name} { ${paint(light)} }
body[data-ds-dark-theme] .dt2-art-${name} { ${paint(dark)} }`).join('')

export const UI_STYLES = `
${each()} {
  --dt2-bg: var(--dsw-alias-bg-base, #ffffff);
  --dt2-board: #f6f8fc;
  --dt2-raised: var(--dsw-alias-bg-layer-2, #ffffff);
  --dt2-hover: var(--dsw-alias-interactive-bg-hover, rgba(38, 49, 72, 0.06));
  --dt2-press: var(--dsw-alias-interactive-bg-active, rgba(38, 49, 72, 0.1));
  --dt2-line: var(--dsw-alias-border-l2, rgba(0, 0, 0, 0.1));
  --dt2-line-soft: var(--dsw-alias-border-l1, rgba(0, 0, 0, 0.04));
  --dt2-text: var(--dsw-alias-label-primary, #0f1115);
  --dt2-muted: var(--dsw-alias-label-secondary, #61666b);
  --dt2-faint: var(--dsw-alias-label-tertiary, #81858c);
  --dt2-accent: var(--dsw-static-deepseek-500, #4176e6); --dt2-accent-ink: #3060cc;
  --dt2-fill: #3a6ee0;
  --dt2-fill-hover: #2f61d0;
  --dt2-on-fill: #ffffff;
  --dt2-tint: var(--dsw-static-deepseek-50, #edf3fe);
  --dt2-tint-2: var(--dsw-static-deepseek-100, #e4edfd);
  --dt2-tint-line: var(--dsw-static-deepseek-200, #d3e2ff);
  --dt2-coral: #dd5a35; --dt2-coral-ink: #b8401d; --dt2-coral-tint: #ffeee8;
  --dt2-amber: #b57305; --dt2-amber-ink: #8a5700; --dt2-amber-tint: #fff5e0; --dt2-amber-mark: #ffe08a;
  --dt2-teal: #0b8578; --dt2-teal-tint: #e2f6f3;
  --dt2-green: #1f8a45; --dt2-green-ink: #1a7339; --dt2-green-tint: #e6f7ea;
  --dt2-plum: #9444b5; --dt2-plum-tint: #f6ebfb;
  --dt2-red: var(--dsw-alias-state-error-primary, #ec1313);
  --dt2-dot: rgba(40, 60, 110, 0.13);
  --dt2-lift-1: var(--dsw-elevation-panel, 0 0 0 0.5px rgba(0, 0, 0, 0.16), 0 3px 8px rgba(0, 0, 0, 0.03));
  --dt2-lift-2: 0 0 0 0.5px var(--dt2-line), 0 2px 6px rgba(31, 53, 110, 0.04), 0 12px 32px -8px rgba(31, 53, 110, 0.14);
  --dt2-lift-3: 0 0 0 0.5px var(--dt2-line), 0 4px 12px rgba(31, 53, 110, 0.06), 0 24px 56px -16px rgba(31, 53, 110, 0.24);
  --dt2-out: cubic-bezier(0.23, 1, 0.32, 1);
  --dt2-inout: cubic-bezier(0.77, 0, 0.175, 1);
  --dt2-spring: linear(0, 0.36 9%, 0.77 19%, 0.98 28%, 1.05 36%, 1.06 43%, 1.02 60%, 1);
  color: var(--dt2-text);
  font-family: var(--dsw-font-family, system-ui, sans-serif);
  font-size: 14px;
  line-height: 1.6;
}
${each('body[data-ds-dark-theme] ')} {
  --dt2-board: #1a1b1f;
  --dt2-raised: var(--dsw-static-neutral-bluish-850, #2c2c2e);
  --dt2-accent: var(--dsw-static-deepseek-400, #7aaaff); --dt2-accent-ink: #7aaaff;
  --dt2-fill: var(--dsw-static-deepseek-400, #7aaaff);
  --dt2-fill-hover: #97bcff;
  --dt2-on-fill: #0f1115;
  --dt2-tint: rgba(122, 170, 255, 0.1);
  --dt2-tint-2: rgba(122, 170, 255, 0.16);
  --dt2-tint-line: rgba(122, 170, 255, 0.28);
  --dt2-coral: #ff9a7a; --dt2-coral-ink: #ff9a7a; --dt2-coral-tint: rgba(255, 138, 105, 0.13);
  --dt2-amber: #f9bd57; --dt2-amber-ink: #f9bd57; --dt2-amber-tint: rgba(247, 184, 75, 0.13); --dt2-amber-mark: rgba(247, 184, 75, 0.34);
  --dt2-teal: #4cd3c0; --dt2-teal-tint: rgba(63, 208, 188, 0.13);
  --dt2-green: #5fd487; --dt2-green-ink: #5fd487; --dt2-green-tint: rgba(78, 209, 126, 0.13);
  --dt2-plum: #d69af0; --dt2-plum-tint: rgba(205, 140, 236, 0.14);
  --dt2-dot: rgba(190, 208, 255, 0.11);
  --dt2-lift-2: 0 0 0 0.5px rgba(255, 255, 255, 0.12), 0 12px 32px -8px rgba(0, 0, 0, 0.5);
  --dt2-lift-3: 0 0 0 0.5px rgba(255, 255, 255, 0.14), 0 24px 56px -16px rgba(0, 0, 0, 0.7);
}
.dt2-home *, .dt2-shell .dt2-bar *, .dt2-board *, .dt2-wb-root *, .dt2-toolcard *, .dt2-wb-toolcard * { box-sizing: border-box; }
:is(.dt2-home, .dt2-board-col, .dt2-mirror, .dt2-hero, .dt2-wb-board, .dt2-map-panel) { scrollbar-width: thin; scrollbar-color: var(--dsw-alias-scrollbar-bg-l1, rgba(127, 127, 127, 0.35)) transparent; }
.dt2-home ::selection, .dt2-board ::selection, .dt2-wb-root ::selection { background: var(--dt2-tint-line); }

/* 按钮：默认是安静的浅底，每一屏只有一个蓝色的主按钮 */
.dt2-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 34px; padding: 0 14px; border: 0; border-radius: 10px; background: var(--dt2-hover); color: var(--dt2-text); font: inherit; font-size: 13px; font-weight: 500; line-height: 1.3; white-space: nowrap; cursor: pointer; transition: transform 160ms var(--dt2-out), background-color 160ms, color 160ms, box-shadow 200ms; }
.dt2-btn svg { flex: none; }
.dt2-btn:hover:not(:disabled) { background: var(--dt2-press); }
.dt2-btn:active:not(:disabled) { transform: scale(0.97); }
.dt2-btn:disabled { cursor: default; opacity: 0.45; }
.dt2-btn-accent { background: var(--dt2-fill); color: var(--dt2-on-fill); font-weight: 600; box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.18), 0 1px 2px rgba(31, 53, 110, 0.2), 0 6px 16px -6px rgba(58, 110, 224, 0.55); }
.dt2-btn-accent:hover:not(:disabled) { background: var(--dt2-fill-hover); }
.dt2-btn-accent:disabled { box-shadow: none; }
.dt2-btn-quiet { background: transparent; color: var(--dt2-muted); }
.dt2-btn-quiet:hover:not(:disabled) { background: var(--dt2-hover); color: var(--dt2-text); }
.dt2-btn-lg { min-height: 44px; padding: 0 22px; border-radius: 14px; font-size: 15px; }
.dt2-btn-icon { width: 34px; padding: 0; }
.dt2-btn-link { display: inline-flex; align-items: center; gap: 4px; padding: 2px 0; border: 0; background: none; color: var(--dt2-accent-ink); font: inherit; font-size: 13px; font-weight: 500; cursor: pointer; }
.dt2-btn-link:hover { text-decoration: underline; text-underline-offset: 3px; }
:is(.dt2-home, .dt2-shell, .dt2-mirror, .dt2-wb-root, .dt2-toolcard, .dt2-wb-toolcard) :is(button, input, select, textarea, summary, a, [tabindex]):focus-visible { outline: 2px solid var(--dt2-accent); outline-offset: 2px; }

.dt2-input { width: 100%; min-height: 40px; padding: 8px 12px; border: 0; border-radius: 12px; background: var(--dt2-hover); color: var(--dt2-text); font: inherit; font-size: 14px; line-height: 1.5; transition: background-color 160ms, box-shadow 160ms; }
.dt2-input:focus { background: var(--dt2-raised); box-shadow: 0 0 0 1.5px var(--dt2-accent); outline: none; }

/* 二选一的滑块 */
.dt2-seg { position: relative; display: inline-grid; grid-auto-flow: column; grid-auto-columns: 1fr; padding: 3px; border: 0; margin: 0; border-radius: 12px; background: var(--dt2-hover); isolation: isolate; }
.dt2-seg::before { content: ''; position: absolute; z-index: -1; top: 3px; bottom: 3px; left: 3px; width: calc((100% - 6px) / 2); border-radius: 9px; background: var(--dt2-raised); box-shadow: 0 0 0 0.5px var(--dt2-line), 0 2px 6px rgba(31, 53, 110, 0.12); transition: transform 320ms var(--dt2-spring); }
.dt2-seg[data-at="1"]::before { transform: translateX(100%); }
body[data-ds-dark-theme] .dt2-seg::before { background: var(--dsw-static-neutral-bluish-750, #43454a); }
.dt2-seg-item { position: relative; display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 30px; padding: 0 14px; border: 0; border-radius: 9px; background: none; color: var(--dt2-muted); font: inherit; font-size: 13px; font-weight: 500; line-height: 1.2; white-space: nowrap; cursor: pointer; transition: color 200ms; }
.dt2-seg-item:hover { color: var(--dt2-text); }
.dt2-seg-item:is([aria-pressed="true"], [aria-selected="true"], :has(input:checked)) { color: var(--dt2-text); font-weight: 600; }
.dt2-seg-item:is([aria-pressed="true"], [aria-selected="true"], :has(input:checked)) svg { color: var(--dt2-accent); }
.dt2-seg-item input { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: pointer; }
.dt2-seg-item:has(input:focus-visible) { outline: 2px solid var(--dt2-accent); outline-offset: 1px; }

/* 选项和写回答的一行：白板提问和复习出题共用 */
.dt2-choice { position: relative; display: flex; align-items: center; gap: 14px; width: 100%; min-height: 54px; padding: 10px 18px 10px 12px; border: 0; border-radius: 16px; background: var(--dt2-hover); color: var(--dt2-text); font: inherit; font-size: 15px; line-height: 1.5; text-align: left; cursor: pointer; transition: background-color 160ms, box-shadow 160ms, transform 160ms var(--dt2-out), opacity 200ms; }
.dt2-choice > :last-child { min-width: 0; overflow-wrap: anywhere; }
.dt2-choice-key { flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 10px; background: var(--dt2-raised); box-shadow: 0 0 0 0.5px var(--dt2-line), 0 1.5px 0 0.5px var(--dt2-line); color: var(--dt2-muted); font-size: 13px; font-weight: 600; transition: background-color 160ms, color 160ms, box-shadow 160ms; }
.dt2-choice:hover:not(:disabled) { background: var(--dt2-tint-2); }
.dt2-choice:hover:not(:disabled) .dt2-choice-key { color: var(--dt2-accent-ink); }
.dt2-choice:active:not(:disabled) { transform: scale(0.985); }
.dt2-choice:disabled { cursor: default; }
.dt2-choice:disabled:not([aria-pressed="true"]) { opacity: 0.5; }
.dt2-choice[aria-pressed="true"] { background: var(--dt2-tint-2); box-shadow: 0 0 0 1.5px var(--dt2-accent); }
.dt2-choice[aria-pressed="true"] .dt2-choice-key { background: var(--dt2-fill); box-shadow: none; color: var(--dt2-on-fill); }
.dt2-answer-row { display: flex; align-items: flex-end; gap: 6px; padding: 5px; border-radius: 18px; background: var(--dt2-hover); transition: background-color 160ms, box-shadow 160ms; }
.dt2-answer-row:focus-within { background: var(--dt2-raised); box-shadow: 0 0 0 1.5px var(--dt2-accent); }
.dt2-answer-text { flex: 1; min-width: 0; field-sizing: content; min-height: 38px; max-height: 180px; padding: 8px 10px; border: 0; background: none; color: inherit; font: inherit; font-size: 15px; line-height: 1.5; resize: none; }
.dt2-answer-row .dt2-answer-text:focus-visible { outline: none; }
.dt2-answer-text::placeholder { color: var(--dt2-faint); opacity: 1; }
.dt2-answer-row .dt2-btn { min-height: 38px; border-radius: 13px; }
.dt2-answer-row .dt2-btn-icon { width: 38px; }

/* 导师：一颗会呼吸的小球，讲话时起伏 */
.dt2-orb { position: relative; flex: none; display: inline-block; width: 28px; height: 28px; border-radius: 50%; corner-shape: round; background: radial-gradient(circle at 32% 26%, #dce8ff 0 8%, #8fb3ff 34%, #4176e6 68%, #2b56c4 100%); box-shadow: 0 4px 10px -3px rgba(65, 118, 230, 0.6); }
.dt2-orb::before, .dt2-orb::after { content: ''; position: absolute; top: 43%; width: 11%; height: 20%; border-radius: 99px; corner-shape: round; background: #ffffff; }
.dt2-orb::before { left: 34%; } .dt2-orb::after { right: 28%; }
.dt2-orb[data-mood="talk"] { animation: dt2-talk 1.1s ease-in-out infinite; }
.dt2-orb[data-mood="think"] { animation: dt2-think 1.8s ease-in-out infinite; }
.dt2-orb[data-mood="think"]::before, .dt2-orb[data-mood="think"]::after { top: 30%; }
.dt2-orb::before, .dt2-orb::after { animation: dt2-blink 5.2s infinite; }
@keyframes dt2-talk { 0%, 100% { transform: scale(1); } 22% { transform: scale(1.07, 0.96); } 48% { transform: scale(0.97, 1.05); } 74% { transform: scale(1.04, 0.98); } }
@keyframes dt2-think { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
@keyframes dt2-blink { 0%, 94%, 100% { scale: 1 1; } 97% { scale: 1 0.1; } }

/* 主题封面 */
${ART_CSS}
.dt2-art { display: block; position: relative; overflow: hidden; background: linear-gradient(160deg, var(--dt2-art-0), var(--dt2-art-1)); }
.dt2-art svg { display: block; width: 100%; height: 100%; }
.dt2-iso polygon, .dt2-iso path, .dt2-iso ellipse { stroke-width: 1.4; stroke-linejoin: round; }
.dt2-iso-main { --t: var(--dt2-art-3); --l: var(--dt2-art-2); --r: color-mix(in srgb, var(--dt2-art-2) 72%, var(--dt2-art-4)); }
.dt2-iso-deep { --t: var(--dt2-art-2); --l: color-mix(in srgb, var(--dt2-art-2) 62%, var(--dt2-art-4)); --r: color-mix(in srgb, var(--dt2-art-2) 34%, var(--dt2-art-4)); }
.dt2-iso-accent { --t: color-mix(in srgb, var(--dt2-art-5) 66%, #ffffff); --l: var(--dt2-art-5); --r: color-mix(in srgb, var(--dt2-art-5) 80%, var(--dt2-art-4)); }
.dt2-iso-paper { --t: #ffffff; --l: color-mix(in srgb, var(--dt2-art-3) 44%, #ffffff); --r: color-mix(in srgb, var(--dt2-art-3) 72%, #ffffff); }
body[data-ds-dark-theme] .dt2-iso-main { --t: var(--dt2-art-2); --l: color-mix(in srgb, var(--dt2-art-2) 74%, var(--dt2-art-1)); --r: color-mix(in srgb, var(--dt2-art-2) 50%, var(--dt2-art-1)); }
body[data-ds-dark-theme] .dt2-iso-deep { --t: var(--dt2-art-3); --l: color-mix(in srgb, var(--dt2-art-3) 76%, var(--dt2-art-1)); --r: color-mix(in srgb, var(--dt2-art-3) 50%, var(--dt2-art-1)); }
body[data-ds-dark-theme] .dt2-iso-paper { --t: color-mix(in srgb, var(--dt2-art-0) 74%, #ffffff); --l: color-mix(in srgb, var(--dt2-art-0) 88%, #ffffff); --r: color-mix(in srgb, var(--dt2-art-0) 96%, #ffffff); }
.dt2-iso-t { fill: var(--t); stroke: var(--t); } .dt2-iso-l { fill: var(--l); stroke: var(--l); } .dt2-iso-r { fill: var(--r); stroke: var(--r); }
.dt2-iso ellipse.dt2-iso-t { stroke-width: 0; }
.dt2-iso-shade { fill: var(--dt2-art-4); opacity: 0.1; transform: translate(6px, 9px); }
body[data-ds-dark-theme] .dt2-iso-shade { fill: #000000; opacity: 0.28; }
.dt2-art-leaf { fill: var(--dt2-art-2); } .dt2-art-leaf-2 { fill: var(--dt2-art-3); } .dt2-art-flag { fill: var(--dt2-art-5); stroke: var(--dt2-art-5); stroke-width: 2; stroke-linejoin: round; }
.dt2-art-dash { fill: none; stroke: var(--dt2-art-4); stroke-width: 2; stroke-linecap: round; stroke-dasharray: 1 6; }
.dt2-art-float { transition: transform 420ms var(--dt2-spring); }
@media (hover: hover) and (pointer: fine) { :is(button, a):hover .dt2-art-float { transform: translateY(-9px); } }
.dt2-art-line { fill: none; stroke: var(--dt2-art-4); stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
.dt2-art-draw .dt2-art-line { stroke-dasharray: 1; animation: dt2-draw 900ms var(--dt2-inout) both; animation-delay: calc(var(--i, 0) * 70ms + 120ms); }
.dt2-art-draw .dt2-art-pop { transform-box: fill-box; transform-origin: 50% 70%; animation: dt2-pop 560ms var(--dt2-spring) both; animation-delay: calc(var(--i, 0) * 45ms); }
@keyframes dt2-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
@keyframes dt2-pop { from { opacity: 0; transform: translateY(14px) scale(0.86); } to { opacity: 1; transform: none; } }

/* 四支马克笔轮着用：流程图的方框、学习路线的模块 */
.dt2-tone-0 { --n: var(--dt2-accent); } .dt2-tone-1 { --n: var(--dt2-teal); } .dt2-tone-2 { --n: var(--dt2-amber); } .dt2-tone-3 { --n: var(--dt2-coral); }

/* 开场、备课、读不出来：一幅画、一句话、一个按钮 */
.dt2-hero { flex: 1; min-height: 0; overflow: auto; display: flex; flex-direction: column; align-items: center; padding: 32px 24px; text-align: center; }
.dt2-hero::before, .dt2-hero::after { content: ''; flex: 1 0 0; }
.dt2-hero .dt2-art { flex: none; width: min(440px, 100%); aspect-ratio: 8 / 5; border-radius: 28px; }
.dt2-hero-title { margin: 26px 0 0; max-width: 24em; font-size: 26px; font-weight: 600; line-height: 1.35; letter-spacing: -0.01em; text-wrap: balance; overflow-wrap: anywhere; }
.dt2-hero-say { display: flex; align-items: center; gap: 10px; margin: 10px 0 24px; max-width: 34em; color: var(--dt2-muted); font-size: 15px; text-align: left; }
.dt2-building .dt2-art-pop { transform-box: fill-box; transform-origin: 50% 70%; animation: dt2-build 5.4s var(--dt2-out) infinite; animation-delay: calc(var(--i, 0) * 190ms); opacity: 0; }
.dt2-building .dt2-art-line { stroke-dasharray: 1; animation: dt2-build-line 5.4s var(--dt2-inout) infinite; animation-delay: calc(var(--i, 0) * 190ms); stroke-dashoffset: 1; }
@keyframes dt2-build { 0% { opacity: 0; transform: translateY(18px) scale(0.84); } 9%, 58% { opacity: 1; transform: none; } 68%, 100% { opacity: 0; transform: translateY(-8px) scale(0.98); } }
@keyframes dt2-build-line { 0% { stroke-dashoffset: 1; opacity: 1; } 16%, 58% { stroke-dashoffset: 0; opacity: 1; } 68%, 100% { stroke-dashoffset: 0; opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  :is(.dt2-home, .dt2-shell, .dt2-mirror, .dt2-wb-root, .dt2-toolcard, .dt2-wb-toolcard) :is(*, *::before, *::after) { animation-duration: 1ms; animation-delay: 0ms; animation-iteration-count: 1; transition-duration: 1ms; }
}
`
