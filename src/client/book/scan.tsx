/**
 * 扫描的页和照片要先认字：说清楚几页、请谁认、用的是他自己的额度，学习者点了才开始。
 *
 * - 平常请他在 DSH 里选的模型。那个看不了图，就摆出看得了的几个，只换这一次。
 * - Mac 自带的认字是备用的：没有模型可用、或者认到一半出了岔子，才拿出来。
 */
import type { ReactNode } from 'react'
import { useState } from 'react'

import type { Book, ReadBy } from '../../model/book/types.js'
import { useBookText } from './text.js'
import { loadWays, needsScan, readScan, scanPages, stopScan, useTray } from './tray.js'
import type { Paper } from './tray.js'

/** 这么厚的先认前面一段，看看认得好不好，再往下认。 */
const LONG = 60
const FIRST = 30
/** 页数少的不用问从哪到哪。 */
const FEW = 8

/** `lead`：最该先做的就是这一步，按钮用蓝的。 */
export function ScanAsk({ paper, book, lead }: { readonly paper: Paper; readonly book: Book; readonly lead: boolean }): ReactNode {
  const { scan: copy, from: fromLabel, to: toLabel, until } = useBookText()
  const { ways } = useTray()
  const { key, now } = paper
  const todo = scanPages(paper)
  const [span, setSpan] = useState<readonly [number, number]>()
  if (todo.length === 0) return null
  const photos = book.kind === 'photos'
  const whole = needsScan(paper)
  const [from, to] = span ?? [todo[0]!, todo.length > LONG ? todo[FIRST - 1]! : todo.at(-1)!]
  const count = todo.filter((no) => no >= from && no <= to).length
  const go = (by: ReadBy): void => { setSpan(undefined); readScan(key, by, from, to) }
  const readers = !ways?.draws ? [] : ways.chosen?.sees ? [ways.chosen] : ways.others
  const stuck = now?.trouble !== undefined
  const input = (label: string, value: number, onSet: (value: number) => void): ReactNode => (
    <input type="number" className="dt2-input" aria-label={label} min={1} max={book.pages} key={value} defaultValue={value} onBlur={(event) => { const typed = Math.min(book.pages, Math.max(1, Math.round(Number(event.target.value)) || 1)); event.target.value = String(value); onSet(typed) }} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur() } }} />
  )
  return (
    <div className="dt2-scan" data-dt2-scan-ask={todo.length} data-whole={whole ? '' : undefined}>
      <p role={stuck ? 'alert' : undefined}>{stuck ? copy.trouble[now.trouble!] : whole ? copy.whole(todo.length, photos) : todo.length < book.scan!.all.length ? copy.rest(todo.length, photos) : copy.some(todo.length)}</p>
      {todo.length > FEW && !photos && <p className="dt2-toc-pages"><span>{copy.which}</span>{input(fromLabel, from, (value) => setSpan([value, Math.max(value, to)]))}<span>{until}</span>{input(toLabel, to, (value) => setSpan([Math.min(from, value), value]))}</p>}
      {ways === null ? <small>{copy.checking}</small> : (
        <>
          {!ways.draws ? <p>{copy.old}</p> : readers.length === 0 ? <p>{copy.none(ways.chosen?.name)}</p> : !ways.chosen?.sees && ways.chosen && <p>{copy.blind(ways.chosen.name)}</p>}
          <div className="dt2-scan-ways">
            {readers.map((by, i) => <button key={`${by.provider}/${by.model}`} type="button" className={lead && i === 0 ? 'dt2-btn dt2-btn-accent' : 'dt2-btn'} data-dt2-scan-by={by.model} disabled={count === 0} onClick={() => go({ provider: by.provider, model: by.model, name: by.name })}>{copy.ask(by.name, count, photos)}</button>)}
            {(readers.length === 0 || stuck) && ways.draws && <button type="button" className="dt2-btn" data-dt2-action="scan-ways" onClick={() => { void loadWays() }}>{copy.again}</button>}
            {ways.mac && (readers.length === 0 || !ways.chosen?.sees || stuck) && <button type="button" className="dt2-btn-link" data-dt2-scan-by="mac" title={copy.macHint} disabled={count === 0} onClick={() => go('mac')}>{copy.mac}</button>}
          </div>
          {readers.length > 0 && <small>{copy.hint}</small>}
        </>
      )}
    </div>
  )
}

/** 正在认：认好几页了，随时能停。 */
export function ScanBar({ paper: { key, now }, photos }: { readonly paper: Paper; readonly photos: boolean }): ReactNode {
  const { scan: copy } = useBookText()
  if (!now || now.trouble !== undefined) return null
  return (
    <div className="dt2-scan" data-dt2-scan={now.done} role="status">
      <p>{copy.busy(copy.who(now.by), now.done, now.of, photos)} <button type="button" className="dt2-btn-link" data-dt2-action="stop-scan" onClick={() => stopScan(key)}>{copy.stop}</button></p>
      <span className="dt2-paper-bar" aria-hidden="true"><i style={{ width: `${Math.max(4, (now.done / Math.max(1, now.of)) * 100)}%` }} /></span>
    </div>
  )
}
