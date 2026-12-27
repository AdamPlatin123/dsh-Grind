import { provideArt } from '../../../src/client/lecture/experiment/art.js'
declare const __LESSON_ART__: Record<string, string>
if (typeof __LESSON_ART__ !== 'undefined') provideArt(__LESSON_ART__)

/** 离线实验册复用课堂的 Experiment，示例问题和目录只在这里出现。 */
import { createRoot } from 'react-dom/client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MODELS, settings } from '../../../src/model/lecture/physics/registry.js'
import { moments } from '../../../src/model/lecture/physics/moments.js'
import { Experiment } from '../../../src/client/lecture/physics/lab.js'
import { Icon } from '../../../src/client/ui/icons.js'
import { STYLES } from '../../../src/client/lecture/styles.js'
import { familyOf, FONT_FACES, SIZE_PX, SIZES } from '../../../src/client/lecture/prefs.js'
import type { BoardSize } from '../../../src/client/lecture/prefs.js'
import { labels } from './captions.js'
import type { ExperimentName } from './captions.js'
import { verb } from './title.js'
import { style } from './layout.js'
import { Index, names } from './book.js'

const initial = () => names.find((k) => k === location.hash.slice(1)) ?? 'wave'
const params = new URLSearchParams(location.search)
const darkStart = params.get('theme') === 'dark' || (params.get('theme') !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)
document.body.toggleAttribute('data-ds-dark-theme', darkStart)

function App() {
  const [name, setName] = useState(initial)
  const [dark, theme] = useState(darkStart)
  const [zh, setZh] = useState(params.get('lang') !== 'en')
  const [font, setFont] = useState('cmu')
  const [size, setSize] = useState<BoardSize>('medium')
  const [menu, toggle] = useState(false)
  const [prefs, show] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const topic = useRef<HTMLButtonElement>(null)
  const page = useRef<HTMLElement>(null)
  const i = names.indexOf(name), spec = MODELS[name]!, q = labels[name]
  const p = settings(spec, { type: 'physics', model: name, id: 'demo' })
  const at = name === 'wave' ? moments(name, p, spec.duration(p))[0]!.t : 0
  function go(k: ExperimentName) {
    toggle(false)
    location.hash = k
    setName(k)
    topic.current?.focus({ preventScroll: true })
  }
  useEffect(() => { if (prefs) dialog.current?.showModal() }, [prefs])
  useEffect(() => {
    document.documentElement.lang = zh ? 'zh-Hans' : 'en'
    document.title = (zh ? spec.title : spec.en) + ' · DSH-Grind'
    document.body.toggleAttribute('data-ds-dark-theme', dark)
  }, [zh, spec, dark])
  useEffect(() => {
    const change = () => { toggle(false); setName(initial()) }
    const key = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing || prefs) return
      if (e.key === 'Escape' && menu) { toggle(false); topic.current?.focus(); return }
      if (menu || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.target instanceof Element && e.target.closest('dialog,input,select,button,textarea,a,[role=slider]')) return
      if (e.key === 'ArrowLeft' && i > 0) go(names[i - 1]!)
      if (e.key === 'ArrowRight' && i < names.length - 1) go(names[i + 1]!)
      if (e.key === ' ') { e.preventDefault(); page.current?.querySelector<HTMLButtonElement>('.dt2-lab-play')?.click() }
    }
    window.addEventListener('hashchange', change)
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('hashchange', change); window.removeEventListener('keydown', key) }
  }, [i, menu, prefs])

  useLayoutEffect(() => {
    const pane = page.current, tools = pane?.querySelector('.dt2-lab-tools')
    if (!pane || !tools) return
    pane.scrollTo(0, 0)
    let opened: Element | null = null
    const observer = new ResizeObserver(() => {
      if (!pane.clientHeight) return
      const drawer = tools.querySelector('.dt2-lab-drawer:not([hidden])')
      if (drawer === opened) return
      opened = drawer
      // 只有点开读数时才让出空间。滚回去看图的时候，不跟着每次数字换行抢滚动。
      if (drawer) {
        const delta = drawer.getBoundingClientRect().bottom - pane.getBoundingClientRect().bottom + 22
        if (delta > 1) pane.scrollTop += delta
      }
    })
    observer.observe(tools)
    return () => observer.disconnect()
  }, [name])

  const settingsTitle = zh ? '白板设置' : 'Board settings'
  const pick = menu ? (zh ? '回到实验' : 'Back to experiment') : (zh ? '换个实验' : 'Experiments')
  const title = zh ? spec.title : spec.en
  return <div className="dt2-wb-root room" data-index={menu || undefined}>
    <style>{STYLES + FONT_FACES + style}</style>
    <nav className="top">
      {menu ? <strong>{zh ? '物理实验' : 'Physics'}</strong> : <>
        <span className="turn">{zh ? '你' : 'You'}</span>
        <strong>{verb[name][zh ? 0 : 1]}</strong>
        <span className="what">{zh ? `${title}　${spec.en}` : title}</span>
      </>}
      <div className="browse">
        <button type="button" aria-label={pick} aria-expanded={menu} className="dt2-btn dt2-btn-quiet menu"
          ref={topic} onClick={() => toggle(!menu)}>
          <Icon name={menu ? 'back' : 'book'} size={19}/><span>{pick}</span>{menu && <b>{title}</b>}
        </button>
        <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" title={settingsTitle} aria-label={settingsTitle}
          onClick={() => show(true)}><Icon name="tune" size={20}/></button>
      </div>
    </nav>
    <main className="sheet" ref={page} hidden={menu}>
      <article key={name} style={{ fontFamily: familyOf(font), fontSize: SIZE_PX[size].text }}>
        <div className="dt2-wb-group-head"><h1 className="dt2-wb-title"><span>{q[zh ? 0 : 2]}</span></h1></div>
        <Experiment name={name} zh={zh} spec={spec} initial={p} clock={at} prompt={q[zh ? 1 : 3]}
          frozen={menu || prefs} autoplay={params.get('play') !== '0'}/>
      </article>
    </main>
    {menu && <Index name={name} zh={zh} go={go}/>}
    <dialog ref={dialog} aria-label={settingsTitle} className="prefs" onClose={() => show(false)}
      onClick={(e) => { if (e.target === dialog.current) dialog.current?.close() }}>
      <div className="inner">
        <div className="pop-head"><h2>{settingsTitle}</h2>
          <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" onClick={() => dialog.current?.close()}
            aria-label={zh ? '关闭' : 'Close'}><Icon name="close"/></button>
        </div>
        <label>{zh ? '纸面' : 'Paper'}<select value={dark ? 'dark' : 'light'} onChange={(e) => theme(e.target.value === 'dark')}>
          <option value="light">{zh ? '浅色' : 'Light'}</option><option value="dark">{zh ? '深色' : 'Dark'}</option>
        </select></label>
        <label>{zh ? '字体' : 'Typeface'}<select value={font} onChange={(e) => setFont(e.target.value)}>
          <option value="cmu">CMU Serif</option><option value="system">{zh ? '系统字体' : 'System'}</option>
          <option value="Kaiti SC">{zh ? '楷体' : 'Kaiti SC'}</option>
        </select></label>
        <label>{zh ? '字号' : 'Text'}<select value={size} onChange={(e) => setSize(SIZES[e.target.selectedIndex]!)}>
          {SIZES.map((a, j) => <option value={a} key={a}>{zh ? ['小', '中', '大'][j] : a}</option>)}
        </select></label>
        <label>{zh ? '语言' : 'Language'}<select value={zh ? 'zh' : 'en'} onChange={(e) => setZh(e.target.value === 'zh')}>
          <option value="zh">简体中文</option><option value="en">English</option>
        </select></label>
        <details><summary>DSH-Grind · {zh ? '插画与字体' : 'Art and type'}</summary>
          <p>{zh ? '「溟月」原作上善无形，鲸鱼娘设计 ZipZipPipe，DSH-Grind 二次创作。' :
            'Original character by 上善无形, whale design by ZipZipPipe. Adaptation by DSH-Grind.'} CC BY-NC-SA 4.0 · CMU Serif
            {zh ? '。完整授权见文件内附声明。' : '. Full notices are included in this file.'}</p>
        </details>
      </div>
    </dialog>
  </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
