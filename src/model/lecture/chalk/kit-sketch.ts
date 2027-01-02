/** 生物、医学结构图共用的几样：画弯线、椭圆、圆润的一圈，还有带引线的标注和“指哪儿讲哪儿”的结构图。 */
import { during, line, neat, p, range, through } from './kit-parts.js'
import { material, type Course, type Material } from './kit-types.js'
import type { Part } from './types.js'

export type Spot = readonly [number, number]
export type More = Record<string, string | number | boolean>
export type Say = (cn: string, en: string) => string
export const only = (k: number, last: number): Record<string, number> => { const d = during(k, last); return { ...(k ? { show: k } : {}), ...(d.hide ? { hide: d.hide } : {}) } }
export const tidy = (v: number, n = 4): number => { const t = Number(v.toPrecision(n)); return Math.abs(t) < 1e-12 ? 0 : neat(t) }
/** 过这些点的一条顺滑的线；closed 就绕回来。 */
export function smooth(pts: readonly Spot[], closed = false, cut = 6): Spot[] {
  const n = pts.length, q = (i: number): Spot => (closed ? pts[(i + n) % n]! : pts[Math.min(n - 1, Math.max(0, i))]!), out: Spot[] = []
  for (let i = 0; i < (closed ? n : n - 1); i += 1) for (let j = 0; j < cut; j += 1) { const t = j / cut, [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)], f = (k: 0 | 1): number => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); out.push([f(0), f(1)]) }
  return closed ? out : [...out, pts[n - 1]!]
}
export const pen = (id: string, pts: readonly Spot[], more: More = {}): Part => p('poly', id, { points: through(pts), open: true, tone: 'ink', ...more })
export const curvy = (id: string, pts: readonly Spot[], more: More = {}): Part => pen(id, smooth(pts), more)
export const blob = (id: string, pts: readonly Spot[], more: More = {}): Part => p('poly', id, { points: through(smooth(pts, true)), tone: 'ink', ...more })
export const ringOf = (x: number, y: number, rx: number, ry: number, turn = 0, n = 32): Spot[] => range(n).map((i): Spot => { const t = 2 * Math.PI * i / n, [u, v] = [rx * Math.cos(t), ry * Math.sin(t)], a = turn * Math.PI / 180; return [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)] })
export const oval = (id: string, x: number, y: number, rx: number, ry: number, more: More = {}, turn = 0): Part => p('poly', id, { points: through(ringOf(x, y, rx, ry, turn)), tone: 'ink', ...more })
/** 一圈里的一段，角度按度数。 */
export const sweep = (x: number, y: number, rx: number, ry: number, a: number, b: number, n = 20): Spot[] => range(n + 1).map((i): Spot => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [x + rx * Math.cos(t), y + ry * Math.sin(t)] })
/** 来回弯的线：从 a 到 b，弯 n 下，弯多高。 */
export const wiggle = ([x, y]: Spot, [x2, y2]: Spot, n: number, h: number): Spot[] => { const L = Math.hypot(x2 - x, y2 - y), [u, v] = [(x2 - x) / L, (y2 - y) / L]; return range(n * 8 + 1).map((i): Spot => { const t = i / (n * 8), s = h * Math.sin(2 * Math.PI * n * t); return [x + u * L * t - v * s, y + v * L * t + u * s] }) }
/** 一处标注：中文、英文、指着哪儿、字写在哪儿、字朝哪边、讲到它时说什么。 */
export type Place = readonly [string, string, Spot, Spot, 'left' | 'right', string, string]
/** 所有标注；到第 step 步把 look 那一处点亮，下面说一句它管什么。 */
export function callouts(places: Readonly<Record<string, Place>>, look: string, z: Say, y: number, step = 1): Part[] {
  const keys = Object.keys(places), own = places[look]!
  return [...keys.flatMap((key, i): Part[] => {
    const [cn, en, [x, yy], [tx, ty], side] = places[key]!, gap = side === 'left' ? -0.08 : 0.08, put = (id: string, more: More): Part[] => [p('line', `q${id}${i}`, { x: tx, y: ty, x2: x, y2: yy, tone: 'muted', thin: true, ...more }), (key === look && id === 'b' ? p('dot', `o${id}${i}`, { x, y: yy, ...more }) : p('circle', `o${id}${i}`, { x, y: yy, r: 0.06, fill: true, tone: 'muted', ...more })), p('text', `w${id}${i}`, { x: neat(tx + gap), y: ty, side, text: z(cn, en), tone: 'ink', ...more })]
    return key === look ? [...put('a', { hide: step }), ...put('b', { tone: 'hot', thin: false, show: step })] : put('a', {})
  }), line(step, 0, y, z(own[5], own[6]), true), p('read', 'which', { is: keys.indexOf(look), text: z('橙色指的是', 'the orange one'), options: keys.map((key) => z(places[key]![0], places[key]![1])), show: step, ask: true })]
}
/** 一张“指哪儿讲哪儿”的结构图。 */
export function atlas(a: { name: string; title: [string, string]; course: Course; cue: RegExp; shows: string; x?: [number, number]; y: [number, number]; first: string; places: Readonly<Record<string, Place>>; draw: (z: Say) => Part[]; reads?: (z: Say) => Part[] }): Material {
  return material<{ look: string }>({
    name: a.name, title: a.title, course: a.course, cue: a.cue, shows: a.shows, inputs: { look: { value: a.first, pick: Object.keys(a.places) } }, end: 1,
    parts: ({ look }, z) => [p('space', 'sheet', { x: a.x ?? [-4.4, 4.4], y: a.y }), ...a.draw(z), ...callouts(a.places, look, z, a.y[0] + 0.35), ...(a.reads ? a.reads(z) : [])],
  })
}
