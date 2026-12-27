import { provideArt } from '../../../src/client/lecture/experiment/art.js'
declare const __LESSON_ART__: Record<string, string>
if (typeof __LESSON_ART__ !== 'undefined') provideArt(__LESSON_ART__)

/** 只挂真实的白板与播放器，讲稿来自 samples.ts。没有宿主、账号、网络请求或合成语音。 */
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { setLocale } from '../../../src/client/text.js'
import { SHARE_STYLES } from '../../../src/client/share/styles.js'
import { STYLES } from '../../../src/client/lecture/styles.js'
import { useClock } from '../../../src/client/lecture/clock.js'
import { setBoardPrefs, useBoardPrefs } from '../../../src/client/lecture/prefs.js'
import { LecturePlayer } from '../../../src/client/lecture/player.js'
import { Board } from '../../../src/client/lecture/views/board.js'
import { Icon } from '../../../src/client/ui/icons.js'
import { TutorFace } from '../../../src/client/ui/tutor.js'
import { verdictText } from '../../../src/model/lecture/guess.js'
import { sample, topics } from './samples.js'
import type { Sample } from './samples.js'

setLocale('zh')
const theme = new URLSearchParams(location.search).get('theme')
document.body.toggleAttribute('data-ds-dark-theme', theme === 'dark' || (theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches))

const names = Object.keys(topics) as Sample[]
const current = () => location.hash === '#fast' ? 'spring' : names.find(k => k === location.hash.slice(1)) ?? 'buoyancy'

const style = `
html, body, #root { height:100%; }
.dt2-samples { background:var(--dt2-raised); color:var(--dt2-text); }
.dt2-samples button { font:inherit; }
.dt2-samples-bar,.dt2-samples-bottom { display:flex;align-items:center;gap:16px;padding:10px clamp(14px,3vw,34px);background:var(--dt2-raised);font:500 15px/1.5 var(--dsw-font-family,system-ui,sans-serif) }
.dt2-samples-bar { border-bottom:1px solid var(--dt2-line); }
.dt2-samples-bar strong { display:flex;align-items:center;gap:9px;margin-right:auto;white-space:nowrap; }
.dt2-samples-bar nav { display:flex; gap:6px; }
.dt2-samples-bar a { position:relative; text-decoration:none; color:var(--dt2-muted); padding:8px 14px; border-radius:9px; white-space:nowrap; }
.dt2-samples-bar a[aria-current] { color:var(--dt2-accent-ink); background:var(--dt2-tint); font-weight:650; }
.dt2-samples-bar a:hover {background:var(--dt2-hover)}
.dt2-samples-bar .dt2-btn, .dt2-samples-bottom .dt2-btn { color:var(--dt2-accent-ink);gap:5px; }
.dt2-samples-bottom { min-height:60px; border-top:1px solid var(--dt2-line); }
.dt2-samples-bottom .dt2-btn { flex:none; padding-inline:9px; }
.dt2-samples-bottom p { flex:1; margin:0; font-size:15px; text-wrap:pretty; }
.dt2-samples .dt2-wb-sheet { padding-bottom:32px; }
.dt2-samples .dt2-wb-group { margin-bottom:0; }
.dt2-samples-tag { color:var(--dt2-muted); font-size:13px; text-wrap:pretty; }
.dt2-samples:has(.dt2-lab[data-lesson=try]) .dt2-lab-trying {display:block}
.dt2-samples:has(.dt2-lab[data-lesson=try]) .dt2-lab-trying + p {display:none}
@media(max-width:640px){
 .dt2-samples-bar,.dt2-samples-bottom { gap:7px; padding:8px 12px; font-size:14px; }
 .dt2-samples-bar strong span,.dt2-samples-bar .dt2-btn span {display:none}
 .dt2-samples-bar strong { margin:0; }
 .dt2-samples-bar nav { margin:auto; gap:0; }
 .dt2-samples-bar a { padding:7px 12px; }
 .dt2-samples-bottom p { font-size:14px; }
 .dt2-samples-bottom { min-height:58px; }
 .dt2-samples-bottom .dt2-btn { padding-inline:4px; }
}
`
function Lesson({ name, slow, change, reset }: {
  name: Sample; slow: boolean; change: () => void; reset: () => void
}) {
  const segment = useMemo(() => sample(name, slow, location.hash === '#fast'), [name, slow])
  const player = useMemo(() => new LecturePlayer({ verdict: (action, guess) => verdictText(action, guess, 'zh') }), [])
  const view = useSyncExternalStore(player.subscribe, player.getView)
  const { trying } = useBoardPrefs()
  useEffect(() => {
    player.setInstant(matchMedia('(prefers-reduced-motion: reduce)').matches)
    player.setPace('step')
    player.load([segment], { segmentId: segment.id, step: 0 })
    player.setOffer(trying !== 'listen')
    player.play()
    return () => player.dispose()
  }, [player, segment])
  useEffect(() => player.setOffer(trying !== 'listen'), [player, trying])
  useClock(player, view.phase === 'playing')
  const waiting = view.phase === 'guessing', playing = view.phase === 'playing'
  const finished = view.phase === 'part-end' || view.phase === 'done'
  const next = (): void => {
    if (finished) reset()
    else if (playing || comparing) player.skip()
    else player.play()
  }
  const canChange = name === 'buoyancy' && waiting
  const spring = name === 'spring' && waiting
  const comparing = view.active === 1 && player.guessAt(1) && player.elapsedOf(1) >= player.durationOf(1)
  const title = comparing ? '点「自己试试」可改变条件，点「接着讲」看下一步。' : view.caption
  return <>
    <div className="dt2-wb-stage"><Board plain player={player} view={view} onReply={async () => {}} /></div>
    <div className="dt2-samples-bottom" data-review-phase={view.phase}>
      {waiting ? <><span className="dt2-samples-tag">离线试讲 · {canChange ? '浮力' : spring ? '弹簧' : '可用鼠标、手指或方向键标位置'}</span>
        <div style={{flex:1}} />{spring && <button type="button" data-fast="" className="dt2-btn dt2-btn-quiet"
          onClick={() => { location.hash = location.hash === '#fast' ? 'spring' : 'fast' }}>
          <Icon name="refresh" size={16} />{location.hash === '#fast' ? '猜掉头' : '猜哪里最快'}</button>}{canChange && <button type="button" data-density="" className="dt2-btn dt2-btn-quiet" onClick={change}>
          <Icon name="refresh" size={16} />换成 {slow ? 600 : 995} kg/m³</button>}</> :
        <>{!finished && !comparing && playing && <button className="dt2-btn dt2-btn-quiet" type="button" aria-label="暂停" data-play=""
          onClick={() => player.pause()}><Icon name="pause" /></button>}
          <p className="dt2-lab-trying">改的是这次实验。点「回到板书」恢复原题。</p>
          <p>{title || (name === 'projectile' ? '看球从哪里飞到哪里。' : '对照实物和你的标记。')}</p>
          <button type="button" className="dt2-btn dt2-btn-quiet" data-next="" onClick={next}>
            {finished ? '再猜一次' : comparing ? '接着讲' : playing ? '跳过' : '继续'}<Icon name={finished ? 'refresh' : 'forward'} size={17} />
          </button></>}
    </div>
  </>
}
function App() {
  const [name, select] = useState(current)
  const [slow, setSlow] = useState(() => location.hash === '#slow')
  const [take, again] = useState(0)
  const reset = (): void => { setBoardPrefs({ trying: 'ask' }); again(x => x + 1) }
  useEffect(() => {
    const choose = () => { select(current()); setSlow(location.hash === '#slow'); reset() }
    window.addEventListener('hashchange', choose)
    return () => window.removeEventListener('hashchange', choose)
  }, [])
  return <main className="dt2-wb-root dt2-samples">
    <style>{SHARE_STYLES + STYLES + style}</style>
    <header className="dt2-samples-bar">
      <strong><TutorFace size={36} /><span>物理实验</span></strong>
      <nav aria-label="选择实验">{names.map(k => <a key={k} aria-current={name === k ? 'page' : undefined} href={'#' + k}>{topics[k]}</a>)}</nav>
      <button className="dt2-btn dt2-btn-quiet" type="button" aria-label="重新猜" title="重新猜" onClick={reset}>
        <Icon name="refresh" size={17} /><span>重新猜</span>
      </button>
    </header>
    <Lesson key={name + take + slow} name={name} slow={slow} change={() => { location.hash = slow ? 'buoyancy' : 'slow' }} reset={reset} />
  </main>
}
createRoot(document.getElementById('root')!).render(<App />)
