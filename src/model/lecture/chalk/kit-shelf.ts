/**
 * 素材库：每一样都是「填上这道题的条件就能用」的半成品，按课程排。
 * 素材只写有哪几件零件、位置怎么由条件算；算和画都在 `kit-build.ts`、`kit-place.ts`，所以素材之间、素材和导师自己加的零件之间都能拼。
 */
import type { Course, Material } from './kit-types.js'
import { MATH } from './kit-math.js'
import { CURVES } from './kit-curves.js'
import { CALCULUS } from './kit-calculus.js'
import { CHANCE } from './kit-chance.js'
import { FORCE } from './kit-force.js'
import { CODE } from './kit-code.js'
import { SYSTEM } from './kit-system.js'
import { NET } from './kit-net.js'
import { MOVES } from './kit-moves.js'
import { MACHINE } from './kit-machine.js'

let all: readonly Material[] | undefined
export const materials = (): readonly Material[] => (all ??= [...MATH, ...CURVES, ...CALCULUS, ...CHANCE, ...FORCE, ...CODE, ...SYSTEM, ...NET, ...MOVES, ...MACHINE])
export const materialOf = (name: string): Material | undefined => materials().find((one) => one.name === name)

/** 一段话里说到了哪几样素材，按先后。 */
export function materialsIn(texts: readonly (string | undefined)[], most = 4): Material[] {
  const out: Material[] = []
  for (const text of texts) {
    if (!text) continue
    const found = materials().flatMap((one) => { const at = text.search(one.cue); return at < 0 ? [] : [{ one, at }] }).sort((a, b) => a.at - b.at)
    for (const { one } of found) if (!out.includes(one)) out.push(one)
    if (out.length >= most) break
  }
  return out.slice(0, most)
}

/** 一样素材怎么填，一行说完。 */
export function materialLine({ name, shows, inputs, end }: Material): string {
  const fields = Object.entries(inputs).map(([key, { value, opt, pick, is, unit }]) => {
    const sample = pick ? pick.join('|') : Array.isArray(value) ? '[' + value.slice(0, 3).join(',') + ',…]' : typeof value === 'number' ? 'number' : 'text'
    return key + (opt ? '?' : '') + ':' + sample + (is || unit ? ' (' + [is, unit].filter(Boolean).join(', ') + ')' : '')
  })
  return '- ' + name + ': ' + shows + '. ' + fields.join(', ') + (typeof end === 'number' && end > 0 ? '. Steps 0 to ' + String(end) : end ? '. Goes step by step' : '')
}

/** 按课程排的目录，只写名字，常驻在讲课规则里。 */
export function shelfIndex(): string {
  const byCourse = new Map<Course, string[]>()
  for (const { course, name } of materials()) byCourse.set(course, [...(byCourse.get(course) ?? []), name])
  return [...byCourse].map(([course, names]) => course + ': ' + names.join(', ')).join('\n')
}
