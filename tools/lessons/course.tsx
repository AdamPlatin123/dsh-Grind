/** 一门示范课的首页：路线上每一节答一个问题，点哪节上哪节，上完回到这里。 */
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'

import { Cover } from '../../src/client/ui/cover.js'
import { Icon } from '../../src/client/ui/icons.js'
import { TutorFace } from '../../src/client/ui/tutor.js'
import type { Lesson } from './types.js'

export interface Stop { /** 从这一节开始的单元叫什么。 */ readonly unit?: string; readonly title: string; readonly after: string; readonly minutes: number; readonly lesson?: Lesson }
export interface Course { readonly title: string; readonly kind: string; readonly facts: string; readonly note: string; readonly stops: readonly Stop[] }

export const COURSE_PAGE = `
.dt2-demo { flex: 1 1 0; min-height: 0; overflow: auto; background-color: var(--dt2-board); background-image: radial-gradient(var(--dt2-dot) 1.2px, transparent 1.4px); background-size: 24px 24px; }
.dt2-demo .dt2-route { box-sizing: border-box; max-width: 844px; }
.dt2-demo .dt2-route-head { grid-template-columns: 208px minmax(0, 1fr); }
.dt2-demo .dt2-route-head h1 { font-size: 30px; }
.dt2-demo-note { display: flex; align-items: center; gap: 12px; margin: 22px 0 26px; padding: 14px 18px; border-radius: 18px; background: var(--dt2-raised); box-shadow: var(--dt2-lift-1); line-height: 1.7; }
.dt2-demo-stops { position: relative; display: flex; flex-direction: column; gap: 14px; margin: 0; padding: 0; list-style: none; }
.dt2-demo-stops > li { position: relative; display: grid; grid-template-columns: 48px minmax(0, 1fr) auto; align-items: center; gap: 4px 18px; padding: 18px 22px 18px 18px; border-radius: 22px; background: var(--dt2-raised); box-shadow: var(--dt2-lift-1); }
.dt2-demo-stops > li.dt2-demo-unit { display: block; margin-top: 12px; padding: 0 4px; background: none; box-shadow: none; color: var(--dt2-muted); font-size: 14px; font-weight: 600; } .dt2-demo-stops > li.dt2-demo-unit:first-child { margin-top: 0; }
.dt2-demo-stops > li[data-link]::after { content: ''; position: absolute; z-index: 1; left: 40.5px; bottom: -22px; height: 30px; border-left: 3px dotted color-mix(in srgb, var(--dt2-accent) 46%, transparent); }
.dt2-demo-no { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 50%; background: var(--dt2-tint); box-shadow: inset 0 0 0 2px var(--dt2-tint-line); color: var(--dt2-accent-ink); font-size: 20px; font-weight: 700; }
.dt2-demo-stops > li[data-state="now"] .dt2-demo-no { background: var(--dt2-fill); box-shadow: 0 0 0 5px var(--dt2-tint-2); color: #fff; }
.dt2-demo-stops > li[data-state="done"] .dt2-demo-no { background: var(--dt2-fill); box-shadow: none; color: #fff; }
.dt2-demo-stops h2 { margin: 0 0 3px; font-size: 18px; font-weight: 600; line-height: 1.45; }
.dt2-demo-stops > li[data-state="later"] { background: transparent; box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--dt2-muted) 26%, transparent); }
.dt2-demo-stops > li[data-state="later"] h2 { color: var(--dt2-muted); font-weight: 500; }
.dt2-mirror.dt2-demo-bar { flex: 0 0 auto; height: auto; overflow: visible; display: flex; align-items: center; gap: 10px; padding: 8px 14px; border-bottom: 0.5px solid var(--dt2-line); background: var(--dt2-raised); }
.dt2-demo-bar > b { min-width: 0; overflow: hidden; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
@media (max-width: 640px) {
  .dt2-demo .dt2-route { padding: 20px 16px 28px; }
  .dt2-demo .dt2-route-head { grid-template-columns: minmax(0, 1fr); } .dt2-demo .dt2-route-head h1 { font-size: 25px; }
  .dt2-demo-stops > li { grid-template-columns: 48px minmax(0, 1fr); gap: 10px 14px; padding: 16px; } .dt2-demo-stops > li > :last-child:not(div) { grid-column: 2; justify-self: start; }
  .dt2-demo-stops > li[data-link]::after { left: 38.5px; }
}
`

/** 地址后面的 #2 就是第 2 节，浏览器的返回键也能用。 */
const fromHash = (): number | null => { const n = Number(location.hash.slice(1)); return Number.isInteger(n) && n > 0 ? n - 1 : null }

export function CoursePage({ course, play }: { readonly course: Course; readonly play: (lesson: Lesson, on: { readonly next?: { readonly label: string; readonly go: () => void }; readonly home: () => void; readonly finished: () => void }) => ReactNode }): ReactNode {
  const [at, setAt] = useState(fromHash)
  const [done, setDone] = useState<ReadonlySet<number>>(new Set())
  useEffect(() => { const turn = (): void => setAt(fromHash()); addEventListener('hashchange', turn); return () => removeEventListener('hashchange', turn) }, [])
  const go = (i: number | null): void => { location.hash = i === null ? '' : String(i + 1) }
  const { stops } = course
  const lesson = at === null ? undefined : stops[at]?.lesson
  if (lesson && at !== null) {
    const next = stops[at + 1]?.lesson ? at + 1 : undefined
    return (
      <>
        <nav className="dt2-mirror dt2-demo-bar"><button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-demo="back" onClick={() => go(null)}><Icon name="back" size={16} />课程</button><b>第 {at + 1} 节 · {stops[at]!.title}</b></nav>
        {play(lesson, { ...(next === undefined ? {} : { next: { label: `接着上第 ${next + 1} 节`, go: () => go(next) } }), home: () => go(null), finished: () => setDone((old) => new Set([...old, at])) })}
      </>
    )
  }
  const now = stops.findIndex((stop, i) => stop.lesson !== undefined && !done.has(i))
  return (
    <div className="dt2-mirror dt2-demo">
      <div className="dt2-route">
        <header className="dt2-route-head">
          <Cover title={course.title} draw />
          <div>
            <p className="dt2-route-kind">{course.kind}</p>
            <h1>{course.title}</h1>
            <p className="dt2-muted">{course.facts}</p>
            {now >= 0 && <div className="dt2-row"><button type="button" className="dt2-btn dt2-btn-accent dt2-btn-lg" data-dt2-demo="start" onClick={() => go(now)}><Icon name="play" size={16} />{done.size > 0 ? '接着上' : '开始上'}第 {now + 1} 节</button></div>}
          </div>
        </header>
        <p className="dt2-demo-note"><TutorFace size={38} /><span>{course.note}</span></p>
        <ol className="dt2-demo-stops">
          {stops.flatMap((stop, i) => [
            ...(stop.unit ? [<li key={stop.unit} className="dt2-demo-unit">{stop.unit}</li>] : []),
            <li key={stop.title} {...(stops[i + 1] && !stops[i + 1]!.unit ? { 'data-link': '' } : {})} data-state={stop.lesson === undefined ? 'later' : done.has(i) ? 'done' : i === now ? 'now' : 'todo'}>
              <span className="dt2-demo-no">{done.has(i) ? <Icon name="check" size={22} /> : i + 1}</span>
              <div><h2>{stop.title}</h2><p className="dt2-muted">{stop.after} · 约 {stop.minutes} 分钟</p></div>
              {stop.lesson ? <button type="button" className="dt2-btn" data-dt2-demo={`stop-${i + 1}`} onClick={() => go(i)}>{done.has(i) ? '再上一遍' : '上课'}</button> : <span className="dt2-muted">示范里还没做</span>}
            </li>,
          ])}
        </ol>
      </div>
    </div>
  )
}
