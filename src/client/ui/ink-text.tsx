/** 不用一个字一个字写出来的板书：小抄里用。能把重点挡住，自己先想一想，再点开看。 */
import type { KeyboardEvent, ReactNode } from 'react'
import { useState } from 'react'

import { parseInk } from '../../model/lecture/ink.js'
import type { Unit } from '../../model/lecture/ink.js'
import { tex } from './tex.js'

/** 挡住的一块。点一下看，再点一下挡回去。用 span 是因为按钮不能跟着字换行。`block`：单独占一行的公式。 */
export function Cloze({ label, block = false, children }: { readonly label: string; readonly block?: boolean; readonly children: ReactNode }): ReactNode {
  const [open, setOpen] = useState(false)
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    setOpen(!open)
  }
  return <span role="button" tabIndex={0} className="dt2-cloze" data-block={block || undefined} aria-expanded={open} aria-label={open ? undefined : label} onClick={() => setOpen(!open)} onKeyDown={onKeyDown}><span aria-hidden={!open}>{children}</span></span>
}

type Run = { readonly kind: 'math'; readonly tex: string; readonly display: boolean } | { readonly kind: 'text' | 'bold' | 'code'; readonly text: string }
/** 一样的字连成一串。 */
function runsOf(units: readonly Unit[]): Run[] {
  const out: Run[] = []
  for (const unit of units) {
    if (unit.kind === 'math') { out.push(unit); continue }
    const kind = unit.code ? 'code' : unit.bold ? 'bold' : 'text'
    const last = out.at(-1)
    if (last && last.kind === kind) out[out.length - 1] = { kind, text: last.text + unit.ch }
    else out.push({ kind, text: unit.ch })
  }
  return out
}

function draw(run: Run): ReactNode {
  if (run.kind === 'math') return <span className="dt2-math" dangerouslySetInnerHTML={{ __html: tex(run.tex, run.display) }} />
  if (run.kind === 'code') return <code>{run.text}</code>
  return run.kind === 'bold' ? <strong>{run.text}</strong> : run.text
}

/** `cover`：把加粗的字和公式挡住。标题不挡，不然不知道在说什么。 */
export function InkText({ text, cover }: { readonly text: string; readonly cover: string | null }): ReactNode {
  return parseInk(text).map((block, at) => (
    <div key={at} className="dt2-ink-line" data-kind={block.kind}>
      {block.marker !== undefined && <span>{block.marker}</span>}
      <div>
        {runsOf(block.units).map((run, i) => (cover !== null && block.kind !== 'heading' && (run.kind === 'math' || run.kind === 'bold')
          ? <Cloze key={i} label={cover} block={run.kind === 'math' && run.display}>{draw(run)}</Cloze> : <span key={i}>{draw(run)}</span>))}
      </div>
    </div>
  ))
}
