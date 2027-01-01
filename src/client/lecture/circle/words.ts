/** 圈住了便签上的哪几个字、推导里的哪一截式子。 */
import { glyphsOf, pickedTex, sourceOf } from './maths.js'
import type { Glyph } from './maths.js'
import { boundsOf, inBox, middle, takenOf } from './shape.js'
import type { Box, Region } from './shape.js'
import { cut, LONG, MOST, rectOf } from './spots.js'
import type { Caught, Names } from './spots.js'

export const all = (root: Element, selector: string): HTMLElement[] => [...root.querySelectorAll<HTMLElement>(selector)]
/** 便签里已经写上去的字和公式。 */
export const WRITTEN = '.dt2-wb-line-body [data-u].dt2-wb-on'
export const holdersOf = (root: Element): HTMLElement[] => all(root, '.dt2-wb-note .dt2-wb-math, .dt2-wb-spoken .dt2-wb-math, .dt2-wb-derive .dt2-math')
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
interface Letter { readonly ch: string; readonly line: Element; readonly maths?: unknown }
/** 圈是圆的，换行的地方正好在四角，常漏掉一两个字。中间只缺这么几个，就当圈住了。 */
const GAP = 3
/** 英文单词和数字不切开；两头的标点不算。 */
function tidied(units: readonly Letter[], taken: ReadonlySet<number>): number[] {
  const all = new Set(taken)
  const letter = (i: number): boolean => units[i] !== undefined && !units[i].maths && LATIN.test(units[i].ch)
  for (const i of taken) for (const way of [-1, 1]) for (let at = i; letter(at) && letter(at + way) && units[at]!.line === units[at + way]!.line; at += way) all.add(at + way)
  for (const i of [...all]) for (let gap = 1; gap <= GAP; gap += 1) if (!all.has(i + 1) && all.has(i + gap + 1) && units[i]!.line === units[i + gap + 1]!.line) for (let at = i + 1; at <= i + gap; at += 1) all.add(at)
  const list = [...all].sort((a, b) => a - b)
  const edge = (i: number | undefined): boolean => i !== undefined && !units[i]!.maths && EDGE.test(units[i]!.ch)
  while (list.length > 1 && edge(list[0])) list.shift()
  while (list.length > 1 && edge(list.at(-1))) list.pop()
  return list
}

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
  const list = tidied(units, taken)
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

/** 按钮、输入框、图里的字、学习者自己的笔记不算；公式另外整条认。 */
const NOT_TEXT = '[data-jot], button, input, textarea, select, svg, style, script, [aria-hidden="true"]'
const BLOCK = 'p, h1, h2, h3, h4, li, td, th, dd, dt, figcaption, section, div'
/**
 * 身上没有编号的字：公布的答案、图底下补的一句、标题。照屏幕上的位置一个个认，
 * 免得眼前明明有字，圈了却说没圈到。描圈的地方按这样板书宽高的几分之几记；标题不在哪样板书里，只用它的字。
 */
export function readLoose(root: Element, region: Region, names: Names): Caught | null {
  const range = document.createRange()
  const { x, y, w, h } = region.box
  const near = (box: Box): boolean => box.w > 0 && box.h > 0 && box.x < x + w + 4 && box.x + box.w > x - 4 && box.y < y + h + 4 && box.y + box.h > y - 4
  const units: (Letter & { readonly box: Box })[] = []
  const seen = new Set<Element>()
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const holder = node.parentElement!
    const line = holder.closest(BLOCK) ?? root
    const math = holder.closest('.dt2-math, .dt2-wb-math')
    if (seen.has(math ?? holder) && math) continue
    if (!near(rectOf(math ?? line)) || (math?.parentElement ?? holder).closest(NOT_TEXT) || getComputedStyle(holder).visibility === 'hidden') continue
    if (math) { seen.add(math); units.push({ ch: `$${sourceOf(math)}$`, line, maths: true, box: rectOf(math) }); continue }
    let at = 0
    for (const ch of node.textContent ?? '') {
      range.setStart(node, at)
      range.setEnd(node, at += ch.length)
      units.push({ ch, line, box: rectOf(range) })
    }
  }
  const tapped = region.kind === 'tap' ? units.find(({ box }) => inBox(box, middle(region.box), 3))?.line : undefined
  const inside = region.kind === 'tap' ? units.map(({ line }) => line === tapped) : takenOf(units.map(({ box }) => box), region)
  const taken = new Set(units.flatMap(({ ch, box }, i) => (inside[i] && box.w > 0 && ch.trim() ? [i] : [])))
  if (taken.size === 0) return null
  const list = tidied(units, taken)
  const words = list.map((i, n) => (n > 0 && (list[n - 1] !== i - 1 || units[i - 1]!.line !== units[i]!.line) ? ` ${units[i]!.ch}` : units[i]!.ch)).join('').replace(/\s+/g, ' ').trim()
  const own = rectOf(root)
  const all = boundsOf(list.flatMap((i) => { const { box } = units[i]!; return [{ x: box.x, y: box.y }, { x: box.x + box.w, y: box.y + box.h }] }))
  const spot = [(all.x - own.x) / (own.w || 1), (all.y - own.y) / (own.h || 1), all.w / (own.w || 1), all.h / (own.h || 1)].map((value) => value.toFixed(3)).join(',')
  return { spots: [`r${spot}`], words: names.quote(cut(words, LONG)) }
}
