/** 几样小的板书：一步步推导、表格和矩阵、条形图、时间线。 */
import type { ReactNode } from 'react'

import { bareTex, plainMath } from '../../../model/lecture/ink.js'
import type { FillAction } from '../../../model/lecture/types.js'
import { tex } from '../../ui/tex.js'
import { Line } from '../../ui/words.js'
import type { Item } from '../fold.js'
import type { LecturePlayer } from '../player.js'
import { clamp01, ease, useProgress } from './progress.js'

interface CardProps<K extends Item['kind']> { readonly item: Extract<Item, { kind: K }>; readonly player: LecturePlayer }
/** 从左往右露出来，像刚写上去。 */
const wipe = (part: number): { clipPath: string } | undefined => (part >= 1 ? undefined : { clipPath: `inset(-6px ${((1 - part) * 100).toFixed(1)}% -6px 0)` })

/** 左边是式子，右边是这一步为什么能这么写。 */
export function DeriveCard({ item, player }: CardProps<'derive'>): ReactNode {
  const { lines } = item.action
  const p = useProgress(player, item.beat) * lines.length
  return (
    <ol className="dt2-wb-derive">
      {lines.map(({ tex: source, why }, i) => {
        const part = clamp01(p - i)
        return (
          <li key={i} data-on={part > 0 ? '' : undefined}>
            <span className="dt2-math" style={wipe(ease(clamp01(part * 1.5)))} dangerouslySetInnerHTML={{ __html: tex(bareTex(source), true) }} />
            {why && <span className="dt2-wb-why" style={{ opacity: clamp01(part * 3 - 1.6) }}><Line text={why} /></span>}
          </li>
        )
      })}
    </ol>
  )
}

export function TableCard({ item, player }: CardProps<'table'>): ReactNode {
  const { rows, style = 'table', label } = item.action
  const p = useProgress(player, item.beat) * rows.length
  const last = item.changes.at(-1)
  const changing = useProgress(player, last?.beat ?? -1)
  const head = style === 'table' ? 1 : 0
  /** 每一格现在写着什么。最后那一次改写，过了一半才换上新的，前半段留给旧的淡出。 */
  const cells = rows.map((row) => [...row])
  const write = ({ row, col = 1, values }: FillAction): void => values.forEach((value, i) => { const line = cells[row - 1 + head]; if (line && col - 1 + i < line.length) line[col - 1 + i] = value })
  for (const { action } of item.changes) if (action.type === 'fill' && (action !== last?.action || changing > 0.4)) write(action)
  const light = item.changes.findLast(({ action }) => action.type === 'light')?.action
  const lit = (row: number, col: number): boolean => light?.type === 'light' && (light.row === undefined || light.row === row) && (light.col === undefined || light.col === col)
  const fresh = (row: number, col: number): boolean => last?.action.type === 'fill' && changing < 1 && last.action.row === row && col >= (last.action.col ?? 1) && col < (last.action.col ?? 1) + last.action.values.length
  const cell = (text: string): ReactNode => (style === 'table' ? <Line text={text} /> : <span className="dt2-math" dangerouslySetInnerHTML={{ __html: tex(bareTex(text)) }} />)
  const fade = Math.min(1, Math.abs(changing - 0.4) * 4)
  return (
    <figure className="dt2-wb-table" data-style={style}>
      <table>
        {head === 1 && <thead><tr style={{ opacity: clamp01(p) }}>{cells[0]!.map((text, i) => <th key={i} scope="col">{cell(text)}</th>)}</tr></thead>}
        <tbody>
          {cells.slice(head).map((row, r) => (
            <tr key={r} style={{ opacity: clamp01(p - r - head) }}>
              {row.map((text, c) => <td key={c} data-lit={lit(r + 1, c + 1) ? '' : undefined} data-fresh={fresh(r + 1, c + 1) ? '' : undefined}><span style={fresh(r + 1, c + 1) ? { opacity: fade } : undefined}>{cell(text)}</span></td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {label && <figcaption>{plainMath(label)}</figcaption>}
    </figure>
  )
}

export function BarsCard({ item, player }: CardProps<'bars'>): ReactNode {
  const { items, unit = '', label } = item.action
  const p = useProgress(player, item.beat) * items.length
  const most = Math.max(...items.map(({ value }) => value), 1e-9)
  return (
    <figure className="dt2-wb-bars">
      {label && <figcaption>{plainMath(label)}</figcaption>}
      <ul>
        {items.map((one, i) => {
          const part = ease(clamp01(p - i * 0.7))
          return (
            <li key={i}>
              <span>{plainMath(one.label)}</span>
              <span className="dt2-wb-bar-track"><i data-most={one.value === most ? '' : undefined} style={{ width: `${(one.value / most) * 100 * part}%` }} /><b style={{ opacity: part }}>{Number(one.value.toFixed(2)).toLocaleString('en')}{unit}</b></span>
            </li>
          )
        })}
      </ul>
    </figure>
  )
}

export function TimelineCard({ item, player }: CardProps<'timeline'>): ReactNode {
  const { events } = item.action
  const p = useProgress(player, item.beat) * events.length
  return (
    <ol className="dt2-wb-timeline">
      {events.map(({ when, what }, i) => {
        const part = ease(clamp01(p - i))
        return <li key={i} className={`dt2-tone-${i % 4}`} style={{ opacity: part, transform: part < 1 ? `translateX(${(1 - part) * -8}px)` : undefined }}><b>{when}</b><span><Line text={what} /></span></li>
      })}
    </ol>
  )
}
