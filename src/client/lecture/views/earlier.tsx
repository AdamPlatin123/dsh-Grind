/** 换到下一段，前面写过的板书还留在旁边，每条缩成一行。像真的黑板：没擦掉的字一直看得见，点一下翻回去看。 */
import type { ReactNode } from 'react'

import type { Group } from '../fold.js'
import { Words } from '../../ui/words.js'
import { useText } from '../text.js'

export interface Written { readonly beat: number; readonly text: string }
const TITLE = /^\*\*[^*]+\*\*$/

const linesOf = (text: string): string[] => text.split('\n').map((line) => line.trim()).filter(Boolean)
const titleOf = (text: string): string => { const first = linesOf(text)[0] ?? ''; return TITLE.test(first) ? first : '' }

/** 第 `index` 组之前，前几段写下的板书。同一个标题后来又写了一遍的（一笔账补齐了），只留后来那份。 */
export function earlierOf(groups: readonly Group[], index: number): Written[] {
  const here = groups[index]
  if (!here || here.kind !== 'lesson' || !here.heading) return []
  let out: (Written & { readonly title: string })[] = []
  for (const { kind, segmentId, items } of groups.slice(0, index)) {
    if (kind !== 'lesson' || segmentId === here.segmentId) continue
    for (const item of items) {
      if (item.kind !== 'write' || item.action.style || item.crossed !== undefined) continue
      const [lines, title] = [linesOf(item.action.text), titleOf(item.action.text)]
      if (title) out = out.filter((one) => one.title !== title)
      out.push({ beat: item.beat, title, text: lines.reduce((all, line) => `${all}${line.startsWith('→') ? ' ' : ' · '}${line}`) })
    }
  }
  const again = new Set(here.items.flatMap((item) => (item.kind === 'write' ? titleOf(item.action.text) || [] : [])))
  return out.filter(({ title }) => !again.has(title)).map(({ beat, text }) => ({ beat, text }))
}

export function Earlier({ list, onLook }: { readonly list: readonly Written[]; readonly onLook: (beat: number) => void }): ReactNode {
  const copy = useText()
  return (
    <div className="dt2-wb-earlier" role="group" aria-label={copy.scene.earlier}>
      <span>{copy.scene.earlier}</span>
      {list.map(({ beat, text }) => <button key={beat} type="button" data-dt2-wb-earlier={beat} title={text.replace(/\*\*/g, '')} onClick={() => onLook(beat)}><Words text={text} /></button>)}
    </div>
  )
}
