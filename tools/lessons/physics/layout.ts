export const style=`
body[data-ds-dark-theme]{color-scheme:dark;--dsw-alias-bg-base:#202125;--dsw-alias-label-primary:#f0f1f4;--dsw-alias-label-secondary:#b9bdc6;--dsw-alias-label-tertiary:#a5a8ad;--dsw-alias-border-l2:#ffffff22;--dsw-alias-interactive-bg-hover:#ffffff0f;--dsw-alias-interactive-bg-active:#ffffff1a}
#root{height:100dvh}
.room {box-sizing:border-box;--edge:clamp(12px,1.85vw,26px);padding:0 var(--edge) max(16px,env(safe-area-inset-bottom)); color:var(--dt2-text);
 background:linear-gradient(122deg,#e3ebfe 0%,#edf2ff 55%,#e2eefb)}
body[data-ds-dark-theme] .room{background:linear-gradient(128deg,#1d2637,#202634 55%,#1a2537)}
.top,.browse,.pop-head,.lookup,.prefs label{display:flex;align-items:center;gap:10px}
.top {flex:none;min-height:64px;padding:8px 6px;line-height:1.35;color:#172744}
body[data-ds-dark-theme] .top{color:var(--dt2-text)}
.top .dt2-btn {min-height:40px;font-size:14px;color:inherit}
.turn{display:inline-flex;align-items:center;justify-content:center;min-height:32px;border-radius:30px;min-width:44px;padding:0 12px;background:#ec8c2e;color:white;font-weight:650;font-size:16px;flex:none}
.top strong{min-width:0;font-size:19px;font-weight:650;letter-spacing:.005em}
.what{color:var(--dt2-muted);font-size:14px;white-space:nowrap;border-left:1px solid var(--dt2-line);padding-left:16px;margin-left:8px}
.browse{margin-left:auto;flex:none;gap:5px}
.top .menu{padding:0 12px;gap:7px}
.top .menu b{color:var(--dt2-accent-ink);font-weight:600;margin-left:1px}
.top .menu[aria-expanded=true] span{font-weight:400;color:var(--dt2-muted)}
.sheet,.contents{position:relative;overflow:auto;flex:1;min-width:0;min-height:0;border-radius:20px;box-shadow:var(--dt2-lift-2);background:var(--dt2-board);overscroll-behavior:contain}
.sheet {display:flex;flex-direction:column; scrollbar-width:thin; background-image:radial-gradient(var(--dt2-dot) 1.05px, transparent 1.25px);background-size:24px 24px;background-attachment:local;
 padding:clamp(20px,3.4dvh,48px) clamp(18px,4.8vw,84px) clamp(24px,4.5dvh,64px)}
.sheet[hidden]{display:none}
.sheet article{position:relative;width:100%;max-width:clamp(610px,min(89vw,94dvh),1060px);margin:auto; flex:none;container:dt2-lab / inline-size}
.sheet .dt2-wb-group-head{margin:0 0 clamp(5px,1.85dvh,34px);padding:0 84px 0 0}
.sheet .dt2-wb-title{font-size:clamp(1.42em,2.55vw,1.93em);font-weight:600;text-wrap:balance;line-height:1.55;letter-spacing:.005em}
.sheet .dt2-wb-title>span{background-position:0 87%;background-size:100% 32%;padding-inline:3px}
.sheet .dt2-lab{max-width:unset;container-type:normal}
.sheet .dt2-lab header{position:absolute;top:0;right:0;height:2.9em}
.sheet .dt2-lab header>div{display:none}
.sheet .dt2-lab-stage{margin:0 auto clamp(14px,3.6dvh,52px)}
.sheet .dt2-lab-tools{margin-inline:auto;max-width:776px;box-shadow:var(--dt2-lift-3);padding:3px clamp(12px,2.4cqw,22px) 14px;border-radius:24px}
.sheet .dt2-lab-controls{gap:20px}.sheet .dt2-lab-observation{min-height:2.7em}
.sheet .dt2-lab-play{width:44px;height:44px}
.sheet .dt2-lab .dt2-lab-time input[type=range]{height:28px}
.sheet .dt2-lab-time{height:26px}
.sheet .dt2-lab-pick,.sheet .dt2-lab-ruler>b{font-size:14px}
.sheet .dt2-lab .dt2-lab-switch{height:40px;font-size:14px}
.sheet .dt2-lab .dt2-lab-switches{gap:6px}
.sheet .dt2-lab header button{font-size:14px}
.sheet .dt2-lab .dt2-lab-switch:is([aria-expanded=true],[aria-pressed=true]){color:var(--dt2-accent-ink)}
.contents{display:flex;justify-content:center;background-image:radial-gradient(var(--dt2-dot) 1px, transparent 1.1px);background-size:24px 24px;gap:clamp(24px,4vw,66px);padding:clamp(16px,3.7dvh,54px) clamp(24px,5vw,86px)}
.contents aside {display:flex;flex-direction:column;gap:20px;flex:0 0 min(30%,270px);justify-content:center}
.etude{position:relative;transform:rotate(-3deg);width:94%;margin-inline:auto}
body:not([data-ds-dark-theme]) .etude{mix-blend-mode:multiply}
.etude img{width:100%;display:block}
body[data-ds-dark-theme] .etude{background:#fdfdfd;padding:8px;border-radius:4px;box-shadow:var(--dt2-lift-1)}
body[data-ds-dark-theme] .etude::before{content:"";position:absolute;top:-7px;width:60px;height:16px;left:38%;background:#ffe08ae0;z-index:1}
.topics{display:grid;gap:5px}
.topics .dt2-btn{height:auto;min-height:46px;gap:13px;padding-inline:8px;white-space:normal;text-align:start;justify-content:flex-start;font-size:16px}
.topics .dt2-btn i{display:grid;place-items:center;font:normal 19px/1 dt2-cmu,serif;width:30px;flex:none;color:var(--dt2-accent-ink)}
.topics .dt2-btn span{color:var(--dt2-muted)}
.topics .dt2-btn[aria-pressed=true] span{color:var(--dt2-accent-ink);font-weight:650}
.pages{flex:1;max-width:655px;min-width:0;display:flex;flex-direction:column;justify-content:flex-start;gap:12px}
.tools{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-inline:9px}
.tools h2{font:600 23px/1.45 dt2-cmu,"Songti SC",STSong,serif}
.plates b{font-family:dt2-cmu,"Songti SC",STSong,serif}

.lookup{width:min(44%,228px);min-width:0;color:var(--dt2-muted);border-bottom:1px solid var(--dt2-line);padding:0 7px;font-size:14px}
.lookup input{background:transparent;font:inherit;color:var(--dt2-text);border:none;height:44px;flex:1;min-width:0}
.lookup:focus-within{border-bottom-color:var(--dt2-accent);box-shadow:0 1px var(--dt2-accent)}
.lookup input[type=search]:focus-visible{outline:none}
.picker{display:none}
.plates{overflow:auto;overscroll-behavior:contain;padding:2px 5px 14px;scrollbar-width:thin}
.plates a{display:flex;align-items:center;gap:clamp(14px,2vw,32px);min-height:clamp(86px,12.8dvh,112px);padding:6px 15px 6px 6px;text-decoration:none;color:var(--dt2-text);border-radius:12px}
.plates a+a{position:relative}
.plates a+a::before{content:"";top:0;left:12px;right:12px;height:1px;background:var(--dt2-line);opacity:.7;position:absolute}
.plates a:hover{background:var(--dt2-hover)}
.plates .print{margin:0;flex:0 0 108px;display:block}
.plates .print svg{display:block;width:100%}
.print text,.print [data-grab]{display:none}
.plates b{font-size:19px;line-height:1.45}
.plates p{font-size:14px;line-height:1.5;color:var(--dt2-muted);margin:5px 0 0;text-wrap:pretty}
.plates a>svg{margin-left:auto;flex:none;color:var(--dt2-faint)}
.plates a[aria-current] b,.plates a[aria-current]>svg{color:var(--dt2-accent-ink)}
.empty{text-align:center;padding-block:24px;color:var(--dt2-muted)}
dialog{color:var(--dt2-text);max-width:none;border:none;border-radius:22px;box-shadow:var(--dt2-lift-3);padding:0;background:var(--dt2-raised);overscroll-behavior:contain}
dialog::backdrop{background:rgba(21,28,52,.22)}
dialog[open],.contents{animation:arrive .18s var(--dt2-out)}
@keyframes arrive{from{opacity:0;transform:translateY(4px) scale(.995)}to{opacity:1;transform:none}}
.inner{padding:18px 24px 22px;max-height:min(84dvh,768px);display:flex;flex-direction:column;gap:15px}
.pop-head{justify-content:space-between}
.pop-head h2{margin:0;font-size:20px}
dialog.prefs{width:min(410px,calc(100vw - 24px))}
.prefs .inner{overflow:auto}
.prefs label{justify-content:space-between}
.prefs select,.picker select{font:inherit;color:inherit;max-width:160px;background:var(--dt2-hover);border:none;padding:9px 10px;border-radius:8px}
.prefs select{width:140px}
.prefs details{border-top:1px solid var(--dt2-line);padding-top:13px;color:var(--dt2-muted);font-size:13px}
.prefs summary{cursor:pointer}
@media (max-width:820px){
 .what{display:none}
 .tools h2{font-size:20px}
 .contents{padding:22px;gap:15px}
 .plates .print{flex-basis:94px}
 .topics .dt2-btn{font-size:14px}
}
@media (max-width:720px){
 .room {box-sizing:border-box;--edge:10px;padding-bottom:max(10px,env(safe-area-inset-bottom))}
 .top{gap:7px;padding:5px 2px;min-height:54px}
 .turn{min-width:34px;min-height:26px;font-size:14px;padding-inline:9px}
 .top .menu{font-size:13px;gap:4px;padding:0 6px}
 .browse{gap:0}
 .sheet{padding:22px 14px 20px;border-radius:16px}
 .sheet .dt2-wb-group-head{padding-right:35px;margin-bottom:8px}
 .sheet .dt2-wb-title{font-size:1.33em}
 .sheet .dt2-lab header{height:2.1em}
 .sheet .dt2-lab header button{width:36px}
 .sheet .dt2-lab header button span{display:none}
 .sheet .dt2-lab-controls{gap:3px 10px}
 .sheet .dt2-lab .dt2-lab-switches{gap:0}
 .sheet .dt2-lab .dt2-lab-switch{font-size:13px}
 .sheet .dt2-lab-play{width:40px;height:40px}
 .sheet .dt2-lab-tools{padding:0 13px 8px;border-radius:18px}
 .sheet .dt2-lab-observation .dt2-face{width:34px!important;height:34px!important}
 .sheet article{max-width:unset}
 @container dt2-lab (max-width:499px){.sheet .dt2-lab-stage>svg{max-width:min(100%,max(292px,calc(100dvh - 344px)))}}
 .sheet .dt2-lab .dt2-lab-switches{flex-wrap:wrap}
 .sheet .dt2-lab-switches .dt2-lab-step{white-space:nowrap}
 .top strong{font-size:clamp(14px,4.2vw,16px);text-wrap:balance}
 .top .browse{gap:1px}

 .contents{padding:18px 14px}.pages{justify-content:flex-start}
 .contents aside,.picker span,.tools h2,.top .menu b{display:none}
 .picker{display:block}
 .picker select{max-width:134px;height:44px}.plates a{min-height:94px}
 .tools{gap:7px}
 .lookup{padding:0 8px;gap:3px;flex:1}.tools{padding:0}
 .plates a{padding:9px 4px;gap:12px}
 .plates .print{flex-basis:min(28%,102px)}
 .plates b{font-size:17px}
 .plates p{font-size:13px}
}
@media(max-height:685px){.sheet{padding-block:14px}.sheet .dt2-lab-stage{margin-bottom:12px}.sheet .dt2-wb-group-head{margin-bottom:4px}}
@media(max-height:550px){.etude{display:none}.topics{overflow:auto}}
@media(max-width:360px){.top .menu span{display:none}.contents{padding:11px}.picker select{max-width:106px}}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
`
