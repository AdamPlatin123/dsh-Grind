/** 圈住了便签上的哪几个字、推导里的哪一截式子。 */
import { glyphsOf, pickedTex, sourceOf } from './maths.js'
import type { Glyph } from './maths.js'
import { inBox, middle, takenOf } from './shape.js'
import type { Region } from './shape.js'
import { cut, LONG, MOST, rectOf } from './spots.js'
import type { Caught, Names } from './spots.js'

export const all = (root: Element, selector: string): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(selector)]
/** 便签里已经写上去的字和公式。 */
export const WRITTEN = '.dt2-wb-line-body [data-u].dt2-wb-on'
export const holdersOf = (root: Element): HTMLElement[] => all(root, '.dt2-wb-note .dt2-wb-math, .dt2-wb-derive .dt2-math')
/** 圈到的字挨着的合成一段：3、4、5、9 是 3–5 和 9。 */
const runs = (picked: readonly number[]): [number, number][] => picked.reduce<[number, number][]>((out, at) => {
  const last = out.at(-1)
  if (last && last[1] === at - 1) last[1] = at
  else out.push([at, at])
  return out
}, [])

interface Maths { readonly index: number; readonly holder: HTMLElement; readonly glyphs: Glyph[]; readonly picked: number[] }
function readMaths(root: Element, holder: HTMLElement, region: Region): Maths {
  const glyphs = glyphsOf(holder)
  const whole = region.kind === 'tap' && inBox(rectOf(holder), middle(region.box), 3)
  const taken = takenOf(glyphs.map(({ box }) => box), region)
  return { index: holdersOf(root).indexOf(holder), holder, glyphs, picked: glyphs.flatMap((_, i) => (whole || (region.kind !== 'tap' && taken[i]) ? [i] : [])) }
}
const entire = ({ glyphs, picked }: Maths): boolean => glyphs.length > 0 && picked.length === glyphs.length
const partTex = ({ holder, glyphs, picked }: Maths): string =>
  pickedTex(holder.querySelector('math')!, new Set(picked.map((i) => glyphs[i]!.leaf)), new Set(glyphs.map(({ leaf }) => leaf))).replace(/\s+/g, ' ').trim()
const keysOf = ({ index, picked }: Maths): string[] => runs(picked).map(([a, b]) => `m${index}:${a}-${b}`)

const EDGE = /^[\s，。、；：！？,.;:!?（）()「」『』“”"'‘’《》…—]$/
const LATIN = /[A-Za-z0-9]/

export function readText(root: Element, region: Region, names: Names): Caught | null {
  const units = all(root, WRITTEN).map((el) => ({
    el, u: Number(el.dataset.u), ch: el.textContent ?? '', line: el.closest('.dt2-wb-line')!, maths: el.classList.contains('dt2-wb-math') ? readMaths(root, el, region) : undefined,
  }))
  const inside = region.kind === 'tap' ? [] : takenOf(units.map(({ el }) => rectOf(el)), region)
  const taken = new Set<number>()
  // 只点了一下：点在公式上就是那个公式，点在字上就是那一整行
  const tapped = region.kind === 'tap' ? units.find(({ maths }) => maths && entire(maths)) ?? units.find(({ line }) => inBox(rectOf(line), middle(region.box), 2)) : undefined
  units.forEach((unit, i) => {
    const { maths } = unit
    if (region.kind === 'tap' ? tapped !== undefined && (tapped.maths ? unit === tapped : unit.line === tapped.line) : maths ? maths.picked.length > 0 : inside[i]) taken.add(i)
  })
  if (taken.size === 0) return null
  // 英文单词和数字不切开
  const letter = (i: number): boolean => units[i] !== undefined && !units[i].maths && LATIN.test(units[i].ch)
  for (const i of [...taken]) for (const way of [-1, 1]) for (let at = i; letter(at) && letter(at + way) && units[at]!.line === units[at + way]!.line; at += way) taken.add(at + way)
  const list = [...taken].sort((a, b) => a - b)
  const edge = (i: number | undefined): boolean => i !== undefined && !units[i]!.maths && EDGE.test(units[i]!.ch)
  while (list.length > 1 && edge(list[0])) list.shift()
  while (list.length > 1 && edge(list.at(-1))) list.pop()

  const parts: string[] = []
  const pieces: string[] = []
  const whole: number[] = []
  let line: Element | undefined
  for (const i of list) {
    const { maths, ch, line: own, u } = units[i]!
    if (line && line !== own) pieces.push(' ')
    line = own
    if (maths && region.kind !== 'tap' && !entire(maths)) {
      parts.push(...keysOf(maths))
      pieces.push(`$${partTex(maths)}$`)
    } else {
      whole.push(u)
      pieces.push(maths ? `$${sourceOf(maths.holder)}$` : ch)
    }
  }
  const lines = new Set(list.map((i) => units[i]!.line))
  const full = units.filter(({ line: own }) => lines.has(own))
  const around = full.map(({ maths, ch }) => (maths ? `$${sourceOf(maths.holder)}$` : ch)).join('').trim()
  return {
    spots: [...runs(whole).map(([a, b]) => `u${a}-${b}`), ...parts].slice(0, MOST),
    words: names.quote(cut(pieces.join('').replace(/\s+/g, ' ').trim(), LONG)),
    ...(full.length > list.length || parts.length > 0 ? { within: cut(around, LONG) } : {}),
  }
}

/** 一行行的推导：圈住整行，或者式子里的一截。 */
export function readLines(root: Element, region: Region, names: Names): Caught | null {
  const found = all(root, '.dt2-wb-derive li').flatMap((li, n) => {
    const holder = li.querySelector<HTMLElement>('.dt2-math')
    const maths = holder ? readMaths(root, holder, region) : undefined
    return maths && maths.picked.length > 0 ? [{ n, maths }] : []
  })
  if (found.length === 0) return null
  const words = found.map(({ n, maths }) => (entire(maths) ? names.line(n + 1, `$${sourceOf(maths.holder)}$`) : names.quote(`$${partTex(maths)}$`)))
  return {
    spots: found.flatMap(({ maths }) => keysOf(maths)).slice(0, MOST),
    words: cut(words.join(names.join), LONG),
    ...(found.some(({ maths }) => !entire(maths)) ? { within: cut(found.map(({ maths }) => `$${sourceOf(maths.holder)}$`).join('  '), LONG) } : {}),
  }
}
