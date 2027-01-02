/**
 * 素材库：每一样都是「填上这道题的条件就能用」的半成品，按课程排。
 * 素材只写有哪几件零件、位置怎么由条件算；算和画都在 `kit-build.ts`、`kit-place.ts`，所以素材之间、素材和导师自己加的零件之间都能拼。
 */
import type { Course, Material } from './kit-types.js'
import { cueAt } from './kit-cue.js'
import { MATH } from './kit-math.js'
import { BASICS } from './kit-basics.js'
import { CURVES } from './kit-curves.js'
import { RUNS } from './kit-runs.js'
import { TREES } from './kit-trees.js'
import { WIRES } from './kit-wires.js'
import { CALCULUS } from './kit-calculus.js'
import { CHANCE } from './kit-chance.js'
import { FORCE } from './kit-force.js'
import { CODE } from './kit-code.js'
import { SYSTEM } from './kit-system.js'
import { NET } from './kit-net.js'
import { MOVES } from './kit-moves.js'
import { MACHINE } from './kit-machine.js'
import { LINEAR } from './kit-linear.js'
import { DISCRETE } from './kit-discrete.js'
import { FIELD } from './kit-field.js'
import { LIGHT } from './kit-light.js'
import { ATOMS } from './kit-atoms.js'
import { REACT } from './kit-react.js'
import { ORGANIC } from './kit-organic.js'
import { ASSAY } from './kit-assay.js'
import { GENES } from './kit-genes.js'
import { CELL } from './kit-cell.js'
import { BODY } from './kit-body.js'
import { DOSE } from './kit-dose.js'
import { SCRIPT } from './kit-script.js'
import { LEARN } from './kit-learn.js'
import { ANALOG } from './kit-analog.js'
import { DIGITAL } from './kit-digital.js'
import { HEAT } from './kit-heat.js'
import { QUANTUM } from './kit-quantum.js'
import { SIGNAL } from './kit-signal.js'
import { CONTROL } from './kit-control.js'
import { POWER } from './kit-power.js'
import { DRAFT } from './kit-draft.js'
import { STRUCT } from './kit-struct.js'
import { FLOW } from './kit-flow.js'
import { METAL } from './kit-metal.js'
import { SKY } from './kit-sky.js'
import { EARTH } from './kit-earth.js'
import { GATES } from './kit-gates.js'
import { TALK } from './kit-talk.js'
import { ROUTE } from './kit-route.js'
import { SHARE } from './kit-share.js'
import { STACK } from './kit-stack.js'
import { STORES } from './kit-stores.js'
import { GRAPHS } from './kit-graphs.js'
import { CODING } from './kit-coding.js'
import { NETS } from './kit-nets.js'
import { DEEP } from './kit-deep.js'
import { SCHOOL } from './kit-school.js'
import { SHAPES } from './kit-shapes.js'
import { SOLID } from './kit-solid.js'
import { SURFACE } from './kit-surface.js'
import { LIMITS } from './kit-limits.js'
import { INTEGRALS } from './kit-integrals.js'
import { ODDS } from './kit-odds.js'
import { MATRIX } from './kit-matrix.js'
import { COUNT } from './kit-count.js'
import { WORKS } from './kit-works.js'
import { CHARGE } from './kit-charge.js'
import { RAYS } from './kit-rays.js'
import { AMPS } from './kit-amps.js'
import { LATCHES } from './kit-latches.js'
import { COMMS } from './kit-comms.js'
import { STEER } from './kit-steer.js'
import { GRID } from './kit-grid.js'
import { BONDS } from './kit-bonds.js'
import { LABS } from './kit-lab.js'
import { ELECTRONS } from './kit-electrons.js'
import { SPECTRA } from './kit-spectra.js'
import { ORGANELLES } from './kit-organelles.js'
import { HEREDITY } from './kit-heredity.js'
import { PROTEIN } from './kit-protein.js'
import { FUEL } from './kit-fuel.js'
import { ORGANS } from './kit-organs.js'
import { BALANCE } from './kit-balance.js'
import { ILLNESS } from './kit-illness.js'
import { CLINIC } from './kit-clinic.js'
import { SHEET } from './kit-sheet.js'
import { LOADS } from './kit-loads.js'
import { DRIVES } from './kit-drives.js'
import { FLOWS } from './kit-flows.js'
import { GROUND } from './kit-ground.js'
import { INSIDE } from './kit-inside.js'

let all: readonly Material[] | undefined
export const materials = (): readonly Material[] => (all ??= [...BASICS, ...MATH, ...CURVES, ...CALCULUS, ...CHANCE, ...FORCE, ...CODE, ...SYSTEM, ...NET, ...MOVES, ...MACHINE, ...TREES, ...RUNS, ...WIRES,
  ...LINEAR, ...DISCRETE, ...FIELD, ...LIGHT, ...ATOMS, ...REACT, ...ORGANIC, ...ASSAY, ...GENES, ...CELL, ...BODY, ...DOSE, ...SCRIPT, ...LEARN, ...ANALOG, ...DIGITAL, ...HEAT, ...QUANTUM, ...SIGNAL, ...CONTROL, ...POWER, ...DRAFT, ...STRUCT, ...FLOW, ...METAL, ...SKY, ...EARTH, ...GATES,
  ...TALK, ...ROUTE, ...SHARE, ...STACK, ...STORES, ...GRAPHS, ...CODING, ...NETS, ...DEEP, ...SCHOOL, ...SHAPES, ...SOLID, ...SURFACE, ...LIMITS, ...INTEGRALS, ...ODDS, ...MATRIX, ...COUNT, ...WORKS, ...CHARGE, ...RAYS, ...AMPS, ...LATCHES, ...COMMS, ...STEER, ...GRID, ...BONDS, ...LABS, ...ELECTRONS, ...SPECTRA, ...ORGANELLES, ...HEREDITY, ...PROTEIN, ...FUEL, ...ORGANS, ...BALANCE, ...ILLNESS, ...CLINIC, ...SHEET, ...LOADS, ...DRIVES, ...FLOWS, ...GROUND, ...INSIDE])
export const materialOf = (name: string): Material | undefined => materials().find((one) => one.name === name)

/** 一段话里说到了哪几样素材，按先后。 */
export function materialsIn(texts: readonly (string | undefined)[], most = 4): Material[] {
  const out: Material[] = []
  for (const text of texts) {
    if (!text) continue
    const found = materials().flatMap((one) => { const at = cueAt(one.cue, text); return at < 0 ? [] : [{ one, at }] }).sort((a, b) => a.at - b.at)
    for (const { one } of found) if (!out.includes(one)) out.push(one)
    if (out.length >= most) break
  }
  return out.slice(0, most)
}

/** 每一步图上多出什么，照零件自己算出来：停在哪一步不会把结果先说出去，导师填的时候就看得见。 */
function stages({ parts, inputs, end }: Material): string {
  if (typeof end !== 'number' || end < 1) return ''
  const made = parts(Object.fromEntries(Object.entries(inputs).map(([key, { value }]) => [key, value])) as never, (_, en) => en)
  const at = (step: number): string => made.filter(({ show, kind }) => show === step && kind !== 'let').map(({ id, kind, text }) => (kind === 'read' ? 'the value of ' + String(text ?? id) : id)).slice(0, 6).join(', ')
  const steps = Array.from({ length: end }, (_, i) => [i + 1, at(i + 1)] as const).filter(([, what]) => what)
  return '. Steps 0 to ' + String(end) + (steps.length ? ' (' + steps.map(([step, what]) => String(step) + ' adds ' + what).join('; ') + ')' : '')
}

/** 一样素材怎么填，一行说完。 */
export function materialLine(material: Material): string {
  const { name, shows, inputs, end } = material
  const fields = Object.entries(inputs).map(([key, { value, opt, pick, is, unit }]) => {
    const sample = pick ? pick.join('|') : Array.isArray(value) ? '[' + value.slice(0, 3).join(',') + ',…]' : typeof value === 'number' ? 'number' : 'text'
    return key + (opt ? '?' : '') + ':' + sample + (is || unit ? ' (' + [is, unit].filter(Boolean).join(', ') + ')' : '')
  })
  return '- ' + name + ': ' + shows + '. ' + fields.join(', ') + (typeof end === 'number' ? stages(material) : end ? '. Goes step by step' : '')
}

/** 按课程排的目录，只写名字，常驻在讲课规则里。 */
export function shelfIndex(): string {
  const byCourse = new Map<Course, string[]>()
  for (const { course, name } of materials()) byCourse.set(course, [...(byCourse.get(course) ?? []), name])
  return [...byCourse].map(([course, names]) => course + ': ' + names.join(', ')).join('\n')
}
