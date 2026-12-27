/** 示范课的网页：用的是上课那块真白板，导师的话提前写好。不联网、不用模型，双击就能听。 */
import type { ReactNode } from 'react'
import { useMemo, useState } from 'react'
import { createRoot } from 'react-dom/client'

import { leaveBooks } from '../../src/client/book/sheets.js'
import type { LectureApi, StateReply } from '../../src/client/lecture/api.js'
import { providePictures } from '../../src/client/lecture/pictures.js'
import { Stage } from '../../src/client/lecture/views/stage.js'
import { SHARE_STYLES } from '../../src/client/share/styles.js'
import { STYLES } from '../../src/client/styles.js'
import { STYLES as BOARD } from '../../src/client/lecture/styles.js'
import { provideCover } from '../../src/client/ui/cover.js'
import { setLocale } from '../../src/client/text.js'
import type { LectureView, Picture, Segment, Step } from '../../src/model/lecture/types.js'
import { COURSE_STYLES } from '../../src/client/course/styles.js'
import { cost } from './cost.js'
import { COURSE_PAGE, CoursePage } from './course.js'
import { MODEL } from './model.js'
import { reach } from './reach.js'
import { snow } from './snow.js'
import type { Lesson, Said } from './types.js'
import { quoted } from './types.js'

const at = '2026-01-01T00:00:00.000Z'
/** 导师「想一想」要多久。 */
const THINK = 650

export function lessonApi(lesson: Lesson): LectureApi {
  const said: Said[] = []
  const part = (i: number): Segment => {
    const { title, steps, wonder } = lesson.parts[i]!
    return { v: 1, id: `part-${i + 1}`, sessionId: 'lesson', seq: i + 1, kind: 'lesson', title, steps: steps(said[i - 1] ?? null, said), createdAt: at, ...(wonder ? { wonder: wonder.map(({ q }) => q) } : {}), ...(i === lesson.parts.length - 1 ? { last: true } : {}) }
  }
  let extra = 0
  let view: LectureView = { lecture: { v: 1, sessionId: 'lesson', topic: lesson.topic, locale: 'zh', createdAt: at }, segments: [part(0)] }
  const now = (): StateReply => ({ view, tutorRunning: false })
  const think = (): Promise<void> => new Promise((done) => { setTimeout(done, THINK) })
  const change = (id: string, more: Partial<Segment>): void => { view = { ...view, segments: view.segments.map((one) => (one.id === id ? { ...one, ...more } : one)) } }
  const wonders = lesson.parts.flatMap(({ wonder = [] }) => wonder)
  return {
    state: async () => now(), start: async () => now(), more: async () => now(), guess: async () => now(),
    cursor: async (cursor) => { view = { ...view, lecture: { ...view.lecture, cursor } }; return now() },
    anchor: async (id, anchor) => { change(id, { anchor }); return now() },
    question: async (text, circled) => {
      await think()
      extra += 1
      const known = wonders.find(({ q }) => q === text)
      // 同一句可能再问一遍，图的编号不能重
      const own = (steps: readonly Step[]): Step[] => { const mine = new Set(steps.flatMap(({ do: action }) => (action && 'id' in action ? [action.id] : []))); return steps.map(({ say, do: action }) => ({ say, ...(action ? { do: 'id' in action ? { ...action, id: `${action.id}${extra}` } : 'target' in action && mine.has(action.target) ? { ...action, target: `${action.target}${extra}` } : action } : {}) })) }
      const steps = own(known?.steps ?? [{ say: '这节示范课是提前写好的，这一句我没准备。装进 DSH 里上课，导师会当场回答你。', do: { type: 'write', id: 'later', text: `你问的：${quoted(circled ? `${circled.words}，${text}` : text, 60)}` } }])
      view = { ...view, segments: [...view.segments, { v: 1, id: `answer-${extra}`, sessionId: 'lesson', seq: 100 + extra, kind: 'answer', title: known?.title ?? '先记下来', steps, question: text, createdAt: at, ...(circled ? { circled } : {}) }] }
      return now()
    },
    reply: async (id, text) => {
      await think()
      const i = Number(id.slice(5)) - 1
      said[i] = text
      change(id, { reply: text, repliedAfter: 100 + extra })
      if (i + 1 < lesson.parts.length) view = { ...view, segments: [...view.segments, part(i + 1)] }
      return now()
    },
  }
}

interface Around { readonly next?: { readonly label: string; readonly go: () => void }; readonly home?: () => void; readonly finished?: () => void }
function Play({ lesson, next, home, finished }: Around & { readonly lesson: Lesson }): ReactNode {
  const api = useMemo(() => lessonApi(lesson), [lesson])
  return <div className="dt2-wb-root"><Stage api={api} {...(next ? { onReview: next.go } : {})} {...(home ? { onHome: home } : {})} {...(finished ? { onFinished: finished } : {})} end={{ title: '这一节讲完了', facts: (parts, answers) => `一共 ${parts} 段，你自己动手 ${answers} 次。`, main: next?.label ?? '', home: '回到课程' }} /></div>
}

/** 同一个题目的两种讲法，同一块白板，点一下就换。`before` 是真导师原来讲的那节，一个字没改。 */
function Compare({ now, before }: { readonly now: Lesson; readonly before: Lesson }): ReactNode {
  const [old, setOld] = useState(false)
  const lesson = old ? before : now
  return (
    <>
      <nav className="dt2-mirror dt2-demo-bar" role="group" aria-label="换一种讲法">
        <button type="button" className={old ? 'dt2-btn dt2-btn-quiet' : 'dt2-btn dt2-btn-accent'} aria-pressed={!old} data-dt2-demo="now" onClick={() => setOld(false)}>重写的</button>
        <button type="button" className={old ? 'dt2-btn dt2-btn-accent' : 'dt2-btn dt2-btn-quiet'} aria-pressed={old} data-dt2-demo="before" onClick={() => setOld(true)}>导师原来讲的</button>
      </nav>
      <Play key={old ? 'before' : 'now'} lesson={lesson} />
    </>
  )
}

function Page({ lesson, before }: { readonly lesson: Lesson | null; readonly before: Lesson | null }): ReactNode {
  return (
    <main className="dt2-shared">
      <style>{BOARD + STYLES + COURSE_STYLES + SHARE_STYLES + COURSE_PAGE}</style>
      {lesson && before ? <Compare now={lesson} before={before} /> : lesson ? <Play lesson={lesson} /> : <CoursePage course={MODEL} play={(one, on) => <Play key={one.topic} lesson={one} {...on} />} />}
      <footer className="dt2-shared-foot"><span>DSH-Grind 示范课，导师的话是提前写好的</span></footer>
    </main>
  )
}

const dark = matchMedia('(prefers-color-scheme: dark)')
const dress = (): void => { document.body.toggleAttribute('data-ds-dark-theme', dark.matches) }
dress()
dark.addEventListener('change', dress)
setLocale('zh')
leaveBooks()
const data = JSON.parse(document.getElementById('lesson')!.textContent!) as { readonly name: 'snow' | 'cost' | 'model' | 'reach'; readonly before?: { readonly topic: string; readonly parts: readonly { readonly title: string; readonly steps: Step[] }[] }; readonly pictures: Record<string, Picture>; readonly cover: string }
providePictures(data.pictures)
provideCover(data.cover)
createRoot(document.getElementById('app')!).render(<Page lesson={{ snow, cost, reach, model: null }[data.name]} before={data.before ? { topic: data.before.topic, parts: data.before.parts.map(({ title, steps }) => ({ title, steps: () => steps })) } : null} />)
