/** 示意图里的细胞膜和离子：照课本的样子画。导师只管说「这条粗线是膜」「这个点是 Ca²⁺」。 */
import type { ReactNode } from 'react'

import type { Places, ScenePart, Vec } from '../../../model/lecture/scene.js'
import { Label } from '../../ui/label.js'

const NAMED = /膜(?!拍|具)|脂双层|\b(?:membrane|bilayer)\b/i
const BY_ID = /^mem(?![a-z])|(?:^|[a-z_-])Mem(?![a-z])|[mM]embrane/
export const isMembrane = ({ is, thick, arrow, around, id, text = '' }: ScenePart): boolean => is === 'line' && thick === true && !arrow && !around && (NAMED.test(text) || BY_ID.test(id))

const ION = /^([A-Z][a-z]?|NH|HCO|OH|SO|PO|NO)\d*[+-]$/
/** 「Ca²⁺」是哪种离子；不是离子就没有。 */
export const ionOf = ({ is, of, text = '' }: ScenePart): string | undefined => (is !== 'dot' || of ? undefined
  : ION.exec(text.replace(/[\^_{}()$\s]/g, '').normalize('NFKC').replace(/−/g, '-').replace(/(\d)([+-])$/, '$2'))?.[1])
const TINTS: Readonly<Record<string, string>> = { Na: 'amber', K: 'blue', Ca: 'green', Cl: 'coral', H: 'coral', Mg: 'green' }

const GAP = 9.5
/** 两排小球，中间是尾巴。`show`：从一头长到另一头。 */
export function Membrane({ a, b, show }: { readonly a: Vec; readonly b: Vec; readonly show: number }): ReactNode {
  const long = Math.hypot(b.x - a.x, b.y - a.y)
  const count = Math.max(2, Math.round(long / GAP))
  const [ux, uy] = [(b.x - a.x) / (long || 1), (b.y - a.y) / (long || 1)]
  return (
    <g className="dt2-wb-scene-membrane">
      {Array.from({ length: Math.ceil(count * show) }, (_, i) => {
        const along = (long * (i + 0.5)) / count
        const [x, y] = [a.x + ux * along, a.y + uy * along]
        const at = (side: number, off: number, slide = 0): string => `${(x - uy * off * side + ux * slide).toFixed(1)} ${(y + ux * off * side + uy * slide).toFixed(1)}`
        return [1, -1].map((side) => {
          const [cx, cy] = at(side, 9).split(' ')
          return <g key={`${i}${side}`}><path d={`M${at(side, 6, -1.6)}L${at(side, 0.8, -1.6)}M${at(side, 6, 1.6)}L${at(side, 0.8, 1.6)}`} /><circle cx={cx} cy={cy} r={4} /></g>
        })
      })}
    </g>
  )
}

export function Ion({ kind, text, at, show }: { readonly kind: string; readonly text: string; readonly at: Vec; readonly show: number }): ReactNode {
  return <g className="dt2-wb-scene-ion" data-tint={TINTS[kind] ?? 'blue'}><circle cx={at.x} cy={at.y} r={15 * (0.6 + 0.4 * show)} /><text x={at.x} y={at.y + 4.2}><Label text={text} /></text></g>
}

/** 膜的名字写在膜的一头外面，不压在膜上。 */
export function filmName(a: Vec, b: Vec): Vec {
  if (Math.abs(b.x - a.x) > Math.abs(b.y - a.y)) return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 - 22 }
  const [top, low] = a.y < b.y ? [a, b] : [b, a]
  return top.y > 28 ? { x: top.x, y: top.y - 12 } : { x: low.x, y: low.y + 24 }
}

/** 圆心落在膜上的图形：受体、通道这些。 */
export function onFilm(parts: readonly ScenePart[], places: Places): ReadonlySet<string> {
  const films = parts.filter((part) => isMembrane(part) && part.x2 !== undefined && part.y2 !== undefined && part.x !== undefined && part.y !== undefined)
  if (films.length === 0) return new Set()
  return new Set(parts.filter((part) => {
    const at = part.is === 'shape' ? places.get(part.id) : undefined
    return at !== undefined && films.some(({ x = 0, y = 0, x2 = 0, y2 = 0 }) => {
      const long = Math.hypot(x2 - x, y2 - y) || 1
      const along = ((at.x - x) * (x2 - x) + (at.y - y) * (y2 - y)) / long
      return along >= 0 && along <= long && Math.abs((at.x - x) * (y2 - y) - (at.y - y) * (x2 - x)) / long < 1.5
    })
  }).map(({ id }) => id))
}
