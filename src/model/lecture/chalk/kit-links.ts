/** 点和连线：网络拓扑、图论、数据结构里的图都用这一套。 */
import { neat, p } from './kit-parts.js'
import type { Part } from './types.js'

export interface Link { readonly a: string; readonly b: string; readonly w: number; readonly oneWay: boolean }
export interface Spot { readonly x: number; readonly y: number }

/** `A-B 3` 是双向、长 3，`A>B 3` 是单向。没写数的长 1。写错的那一条原样退回。 */
export function linksOf(list: readonly string[]): { names: string[]; links: Link[]; bad?: string } {
  const names: string[] = [], links: Link[] = []
  for (const one of list) {
    const found = /^\s*([^\s\->→:]+)\s*(->|→|>|-)\s*([^\s\->→:]+)(?:\s*[:\s]\s*(-?\d+(?:\.\d+)?))?\s*$/u.exec(one)
    if (!found || found[1] === found[3]) return { names, links, bad: one }
    const [, a, way, b, w] = found
    for (const name of [a!, b!]) if (!names.includes(name)) names.push(name)
    links.push({ a: a!, b: b!, w: w === undefined ? 1 : Number(w), oneWay: way !== '-' })
  }
  return { names: names.sort((x, y) => x.localeCompare(y, 'en', { numeric: true })), links }
}
/** 摆成一圈，第一个在正上方。 */
export const ring = (names: readonly string[], r: number, cx = 0, cy = 0): Map<string, Spot> => new Map(names.map((name, i) => { const way = Math.PI / 2 - 2 * Math.PI * i / names.length; return [name, { x: neat(cx + r * Math.cos(way)), y: neat(cy + r * Math.sin(way)) }] }))

const R = 0.36
/** 一条边，从圈的边上画到圈的边上。来回各有一条时各弯一点，不叠在一起。 */
export function edge(id: string, spots: ReadonlyMap<string, Spot>, { a, b, oneWay }: Link, more: Record<string, string | number | boolean | undefined> = {}, both = false): Part {
  const from = spots.get(a)!, to = spots.get(b)!, far = Math.hypot(to.x - from.x, to.y - from.y), [ux, uy] = [(to.x - from.x) / far, (to.y - from.y) / far]
  return p(oneWay ? 'arrow' : 'line', id, { x: neat(from.x + ux * R), y: neat(from.y + uy * R), x2: neat(to.x - ux * (R + (oneWay ? 0.05 : 0))), y2: neat(to.y - uy * (R + (oneWay ? 0.05 : 0))), tone: 'muted', ...(both ? { bend: 0.2 } : {}), ...more })
}
export const node = (id: string, { x, y }: Spot, text: string, more: Record<string, string | number | boolean | undefined> = {}): Part[] => [p('circle', id, { x, y, r: R, fill: true, tone: 'blue', ...more }), p('text', `t${id}`, { x, y, text, tone: 'ink', ...more, secret: undefined })]
/** 整张图：边在下面，点在上面。 */
export function web(spots: ReadonlyMap<string, Spot>, links: readonly Link[], weights: boolean, more: { node?: (name: string) => Record<string, string | number | boolean | undefined>; edge?: (link: Link, i: number) => Record<string, string | number | boolean | undefined> } = {}): Part[] {
  return [
    ...links.map((one, i) => edge(`e${i}`, spots, one, { ...(weights ? { text: String(one.w) } : {}), ...more.edge?.(one, i) }, one.oneWay && links.some(({ a, b }) => a === one.b && b === one.a))),
    ...[...spots].flatMap(([name, spot]) => node(`n${name}`, spot, name, more.node?.(name))),
  ]
}
export const badLink = (bad: string): string => `"${bad}" is not a link. Write "A-B 3" (both ways, length 3) or "A>B 3" (one way)`
