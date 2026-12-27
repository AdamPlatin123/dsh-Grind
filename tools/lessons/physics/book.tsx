import { useEffect, useRef, useState } from 'react'
import { MODELS } from '../../../src/model/lecture/physics/registry.js'
import { Icon } from '../../../src/client/ui/icons.js'
import { TutorFace } from '../../../src/client/ui/tutor.js'
import ink from '../../../src/client/ui/art/physics.webp'
import { labels } from './captions.js'
import type { ExperimentName } from './captions.js'
import { verb } from './title.js'
import { Sketch } from './plates.js'

const chapters: [string, string, ExperimentName[]][] = [
  ['力与运动', 'Force and motion', ['force', 'motion', 'projectile', 'incline', 'collision']],
  ['平衡与振动', 'Balance and oscillations', ['spring', 'pendulum', 'lever', 'pulley', 'circular', 'orbit']],
  ['流体与热学', 'Fluids and heat', ['buoyancy', 'pressure', 'heat', 'phase', 'gas']],
  ['波动与光学', 'Waves and optics', ['wave', 'sound', 'interference', 'lens']],
  ['电磁与近代物理', 'Fields and photons', ['field', 'magnetic', 'induction', 'photoelectric']],
]
export const names = chapters.flatMap((g) => g[2])

interface Props { name: ExperimentName; zh: boolean; go: (k: ExperimentName) => void }
export function Index({ name, zh, go }: Props) {
  const [chapter, pick] = useState(() => chapters.findIndex((g) => g[2].includes(name)))
  const [search, query] = useState('')
  const list = useRef<HTMLDivElement>(null)
  const words = search.toLowerCase().trim()
  const found = words ? names.filter((k) => {
    const spec = MODELS[k]!
    const group = chapters.find((item) => item[2].includes(k))!
    return [spec.title, spec.en, ...labels[k], ...verb[k], group[0], group[1], ...spec.controls.flatMap((c) => [c.label, c.en])]
      .join(' ').toLowerCase().includes(words)
  }) : chapters[chapter]![2]
  const select = (j: number) => { query(''); pick(j) }
  useEffect(() => { if (list.current) list.current.scrollTop = 0 }, [chapter, words])
  return <main className="contents">
    <aside>
      <div className="etude"><img src={ink} alt=""/></div>
      <div className="topics" aria-label={zh ? '按主题浏览' : 'Topic'}>
        {chapters.map((g, j) => {
          const active = j === chapter && !words
          return <button type="button" key={j} className="dt2-btn dt2-btn-quiet" aria-pressed={active} onClick={() => select(j)}>
            <i aria-hidden="true">{active ? <TutorFace size={30}/> : j + 1}</i><span>{g[zh ? 0 : 1]}</span>
          </button>
        })}
      </div>
    </aside>
    <div className="pages">
      <div className="tools">
        <h2 className="dt2-wb-title"><span>{words ? (zh ? '搜索结果' : 'Results') : chapters[chapter]![zh ? 0 : 1]}</span></h2>
        <label className="picker"><span>{zh ? '主题' : 'Topic'}</span><select aria-label={zh ? '主题' : 'Topic'}
          value={words ? '' : chapter} onChange={(e) => select(+e.target.value)}>
          {words && <option value="" disabled>{zh ? '全部' : 'All'}</option>}
          {chapters.map((g, j) => <option key={j} value={j}>{g[zh ? 0 : 1]}</option>)}
        </select></label>
        <div className="lookup"><Icon name="search"/><input type="search" value={search} onChange={(e) => query(e.target.value)}
          aria-label={zh ? '搜索实验' : 'Search'} placeholder={zh ? '搜实验或问题' : 'Search experiments'}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return
            if (e.key === 'Enter' && found[0]) go(found[0])
            if (e.key === 'Escape' && search) { e.stopPropagation(); query('') }
          }}/></div>
      </div>
      <div className="plates" ref={list}>
        {found.map((k) => <a key={k} aria-current={k === name ? 'page' : undefined} href={'#' + k}
          onClick={(e) => { e.preventDefault(); go(k) }}>
          <Sketch name={k}/>
          <div><b>{zh ? MODELS[k]!.title : MODELS[k]!.en}</b><p>{labels[k][zh ? 0 : 2]}</p></div>
          <Icon name={name === k ? 'check' : 'forward'}/>
        </a>)}
        {!found.length && <div className="empty">{zh ? '没找到这个实验。试试「波」或「力」。' : 'No match. Try “wave” or “force”.'}</div>}
      </div>
    </div>
  </main>
}
