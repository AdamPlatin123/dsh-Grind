/**
 * 这一段讲的东西素材库里画得出来，学习者眼前却一张图也没有：说清楚是哪一步、哪一样、怎么填。
 *
 * 页、式子、名词卡和抄数的表格不算图。真值表等本身就是表的对象可以逐格填写。
 */
import type { Element } from './check.js'
import { cued } from './chalk/kit-cue.js'
import { drawnWords } from './chalk/kit-said.js'
import { wordsOnly } from './chalk/preference.js'
import { materialLine, materialOf, materialsIn } from './chalk/kit-shelf.js'
import type { Material } from './chalk/kit-types.js'
import { SIGHTS } from './seen.js'
import { stepActions } from './types.js'
import type { SegmentKind, Step } from './types.js'

const NOT_DRAWN: ReadonlySet<string> = new Set<Element['type']>(['table', 'versus', 'brace', 'timeline', 'page', 'exam', 'clip'])
export const isDrawing = (type: string): boolean => SIGHTS.has(type) && !NOT_DRAWN.has(type)
/** 方框流程图不顶数：常常只是把词框起来，说的那样东西长什么样还是看不见。 */
const shown = (type: string): boolean => isDrawing(type) && type !== 'diagram'
export const drawingsOn = (onBoard: ReadonlyMap<string, Element>): string[] => [...onBoard.values()].flatMap(({ id, type }) => (shown(type) ? [id] : []))

/** 这一段里画了东西没有，接着旧图往下画也算。`boxes` 为假时，方框流程图和小场景不算：它们常常只是把词框起来。 */
export function drawsHere(steps: readonly Step[], onBoard: ReadonlyMap<string, Element>, boxes = true): boolean {
  return steps.flatMap(stepActions).some((action) => {
    const type = 'target' in action ? onBoard.get(action.target)?.type ?? '' : action.type
    return isDrawing(type) && (boxes || (type !== 'diagram' && type !== 'scene'))
  })
}

// 区分 LaTeX 的求和符号与 SQL 函数名，保留真正的 SUM(...)。
const cueText = (s: string) => s.replace(/\\sum(?![a-zA-Z])/g, '∑')

/** 举手只改了一个数，也可能第一次需要看统计量落在界线的哪边。
 * 旧图可以接着指，换条件则要更新。当步以后的图不抵用。 */
export function unseenCutoff(steps: readonly Step[], onBoard: ReadonlyMap<string, Element>, topic = '', question = '') {
  if (!/(?:单样本|one[- ]sample).{0,18}(?:[tz]\s*检验|[tz][- ]test|均值检验)/i.test(topic)
      || wordsOnly(question) || wordsOnly(topic) || /双样本|两(?:独立)?样本|配对|paired|two[- ]sample/i.test(question)) return
  const i = steps.findIndex(({say, do:a}) => a?.type !== 'ask' &&
    /临界值|拒绝域|落在.{0,8}尾|越过.{0,4}线|过了线|critical value|rejection region|in the tail/i.test(say))
  if (i < 0 || !steps.some(s => /\d/.test(s.say))) return
  const revised = /抄错|记错|写错|换成|改成|改为|修改|变成|其实是|instead|change[ds]?|corrected/i.test(question + '\n' + steps[i]!.say)
  const distribution = (e: Element | undefined) => e?.type === 'chalk' && e.parts.some(p => p.of === 'sample-vs-claim')
  if (!revised && [...onBoard.values()].some(distribution)) return
  if (steps.slice(0,i+1).flatMap(stepActions).some(a => {
    if (a.type === 'revise' && distribution(onBoard.get(a.target))) return !revised || !!a.set?.length || !!a.vars?.length
    if (a.type === 'plot' || a.type === 'plane' || a.type === 'area' || a.type === 'point') return true
    return a.type === 'chalk' && (distribution(a) || a.domain === 'math' ||
      a.parts.some(p => p.kind === 'space') && a.parts.some(p => /^(line|curve|area)$/.test(p.kind)))
  })) return
  return 'step ' + (i+1) + ' compares a test statistic with a cutoff. Show the new statistic and boundary on one labelled scale at this step. Or update the same sample-vs-claim (claim, mean, sd, n, side, law) and compare the observed tail p with alpha. The p tails are not the rejection region. Keep the data, recompute any affected values, and do not invent missing givens'
}

/** 这一步里听到的和写在板上的，式子也算：`x^2+2x` 就认得出是哪一样。 */
function wordsOf(step: Step): string {
  return [step.say, ...stepActions(step).flatMap((action) => (
    action.type === 'write' ? [action.text]
      : action.type === 'term' || action.type === 'derive' ? [JSON.stringify(action).replace(/\\\\/g, '\\')]
        : action.type === 'table' ? [action.label ?? '', ...action.rows.map((row) => row.join(' '))]
          // 选项里可以故意写错。干扰项提到的东西不能算老师又讲了一遍，
          // 也不能据此叫他提前画出选项。题干和这一步说的话仍参与匹配。
          : action.type === 'ask' ? [action.question] : []))].join('\n')
}

const SIDES = /[左右](?:孩子|子树|儿子|旋)|(?:左边|左侧)[^。；]{0,12}(?:小|大)|二叉|完全树|(?:left|right) (?:child|subtree|rotation)|binary (?:search )?tree/i
/** 拿点和线的图去画二叉树：那种图不分左右，话里说的左孩子，图上可能站在右边。 */
export function sideless({ title, steps, onBoard }: { readonly title: string; readonly steps: readonly Step[]; readonly onBoard: ReadonlyMap<string, Element> }): string | undefined {
  const step = steps.findIndex((one) => stepActions(one).some((action) => {
    const board = 'target' in action ? onBoard.get(action.target) : action
    return action.type !== 'light' && board?.type === 'chalk' && 'domain' in board && board.domain === 'graph'
  })) + 1
  const told = [title, steps.map(wordsOf).join('\n')]
  if (!step || !told.some((text) => SIDES.test(text))) return undefined
  const trees = ['search-tree', 'binary-tree', 'heap-steps', 'huffman'], material = materialsIn(told, 9).find(({ name }) => trees.includes(name)) ?? materialOf('binary-tree')!
  return `step ${step} draws a binary tree as a graph. A graph has no left and right, so a left child may stand on the right and the picture contradicts your words. Draw it with kit instead, in a new picture:\n${materialLine(material)}`
}

/** 图画得出来的东西又拿表格抄一遍，图却还停在老样子：他两边看，对不上。 */
export function retold({ steps, onBoard }: { readonly steps: readonly Step[]; readonly onBoard: ReadonlyMap<string, Element> }): string | undefined {
  const acts = steps.flatMap(stepActions)
  if (acts.some((one) => one.type === 'chalk' && one.domain === 'kit')) return undefined
  const moved = new Set(acts.flatMap((one) => ('target' in one && one.type !== 'show' && one.type !== 'light' ? [one.target] : [])))
  for (const one of onBoard.values()) {
    if (one.type !== 'chalk' || one.domain !== 'kit' || moved.has(one.id)) continue
    const drawn = new Set(drawnWords(one))
    const at = steps.findIndex((step) => stepActions(step).some((action) => {
      if (action.type !== 'table') return false
      const cells = [...new Set(action.rows.slice(1).flat().map((cell) => cell.trim()).filter((cell) => /[\p{L}\d]/u.test(cell)))], same = cells.filter((cell) => drawn.has(cell))
      // 光是几个数字撞上不算
      return same.length >= 5 && same.length * 2 >= cells.length && same.filter((cell) => !/^[-−\d.]+$/.test(cell)).length >= 3
    })) + 1
    if (at) return `step ${at} writes in a table what the picture ${one.id} draws, and ${one.id} still shows the old state, so the two contradict each other. Change the picture itself at that step (revise ${one.id}: set the inputs that changed, or move at), or draw the new case with kit. Keep a table only for what the picture cannot show`
  }
  return undefined
}

export interface Undrawn { readonly step: number; readonly material: Material; readonly message: string }

// These materials teach a table itself. A labelled table with actual entries
// can cover cases outside the kit's limits (e.g. a zero row). A list of
// voltages still cannot show how a circuit is wired.
const TABULAR = new Set(['routh-table', 'truth-table', 'operation-table', 'string-table', 'confusion-grid'])
/** The stock array stops at a zero pivot. Do not route its own error back to it. */
export function specialRouth(text: string) {
  return /劳斯|罗斯判据|routh/i.test(text) &&
    /全(?:部)?(?:都|是|为)?\s*[零〇0]|整行|零行|一行.{0,6}(?:消去|没了|是[零0])|(?:首[项列]|第一列|头一个数).{0,8}[零0]|辅助多项式|zero (?:pivot|row|in the first)|row of zero/i.test(text)
}
const NATIVE_ROUTH = 'The stock Routh array cannot show a zero pivot. Use a native table labelled 劳斯表 or Routh array, with descending powers and the first two coefficient rows already visible. Fill the affected row in place. Keep the original coefficients.'

// A teacher can say “this row” without repeating the table name. Verify the
// characteristic descending powers and the coefficients visible at this step.
function routhRows(rows: string[][]): boolean {
  const power = (s: string) => {
    const v = s.normalize('NFKC').replace(/[\s$^{}]/g, '')
    return /^s\d*$/.test(v) ? Number(v.slice(1) || '1') : NaN
  }
  const [a,b] = rows
  if (!a || !b || a.length<3 || a.length!==b.length || power(a[0]!) - power(b[0]!)!==1) return false
  return [a,b].every(row=>row.slice(1,3).every(c=>/^[+−-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(c.replace(/[\s$]/g,''))))
}
function tableShown(material: Material, steps: readonly Step[], at: number, onBoard: ReadonlyMap<string, Element>): boolean {
  if (!TABULAR.has(material.name)) return false
  const actions = steps.flatMap(stepActions)
  return steps.slice(0, at).flatMap(stepActions).some((action) => {
    const table = action.type === 'fill' || action.type === 'light' || action.type === 'show' ? onBoard.get(action.target) : action
    if (table?.type !== 'table' || table.rows.length < 2) return false
    // The label often gives the problem itself. The tutor can name the table
    // aloud while building it. The data must already be on screen at that step.
    const named = cued(material.cue, [table.label, ...table.rows[0]!].join(' '))
    const filling = actions.some(a => a.type === 'fill' && a.target === table.id)
    const data = table.rows.slice((table.style ?? 'table') === 'table' ? 1 : 0)
    if (!named && !(filling && (cued(material.cue, steps[at - 1]!.say) ||
        (material.name==='routh-table' && !table.label && routhRows(data))))) return false
    return data.filter(row => row.filter(cell => /[\p{L}\p{N}]/u.test(cell)).length >= 2).length >= 2
  })
}

/** 样本里每个数减谁，跟假设成立时样本均值落在哪，是两张不同的图。
 * 仅因整课题目想起分布时，别打断板上正在做的离差计算。 */
function workingOnSpread(steps: readonly Step[]): boolean {
  if (steps.at(-1)?.do?.type !== 'ask') return false
  const speech = steps.map(s => s.say).join('\n')
  if (!/标准差|偏差|离差|平方和|平方后|standard deviation|squared deviations?/i.test(speech)) return false
  // 题设中抄着“双侧 5%”可以先算样本；开口分析单、双侧或摆出临界值就不能再等。
  if (/[双单]侧/.test(speech) || /分布|标准误|临界|显著|拒绝|尾|阴影|面积|[tpz]\s*值|置信|检验统计量|分位|distribution|standard error|critical|p[- ]?value|tail|reject|significan/i.test(steps.map(wordsOf).join('\n'))) return false
  // 单行推导进入校验前会整理成 write。
  const squared = /(?:\\sum|∑|\))[^=\n]*\^\{?2/
  return steps.flatMap(stepActions).some(a =>
    (a.type === 'derive' && a.lines.some(({tex}) => squared.test(tex))) ||
    (a.type === 'write' && squared.test(a.text)) ||
    (a.type === 'table' && /偏差|离差|减\s*[-−\d]|deviation/i.test(a.rows[0]?.join(' ') ?? '') &&
      a.rows.slice(1).filter(row => row.filter(c => /\d/.test(c)).length >= 2).length >= 2))
}

/** 标题就在说它，或者有两步在说它，才是这一段的正事；顺口提一句的不算。 */
export function undrawnMaterial({ kind, title, steps, onBoard, topic }: {
  readonly kind: SegmentKind; readonly title: string; readonly steps: readonly Step[]; readonly onBoard: ReadonlyMap<string, Element>
  /** 整节课的题目。板上还一张图都没有时，按它也能想起该画哪一样，不用等导师说出专业词。 */
  readonly topic?: string | undefined
}): Undrawn | undefined {
  if (kind !== 'lesson' || steps.length < 3) return undefined
  if (steps.flatMap(stepActions).some((one) => shown('target' in one ? onBoard.get(one.target)?.type ?? '' : one.type))) return undefined
  const told = steps.map(step => cueText(wordsOf(step)))
  title = cueText(title)
  if (topic) topic = cueText(topic)
  // 说得最多的那一样才是正事
  const times = ({ cue }: Material): number => told.filter((text) => cued(cue, text)).length + (cued(cue, title) ? 1 : 0)
  const named = materialsIn([title, told.join('\n')]).filter((one) => times(one) >= 2 && told.some((text) => cued(one.cue, text))).sort((a, b) => times(b) - times(a))[0]
  const meant = named || !topic || drawingsOn(onBoard).length ? undefined : materialsIn([topic])[0], material = named ?? meant
  if (!material) return undefined
  const step = told.findIndex((text) => cued(material.cue, text)) + 1
  // 前面已经摆过这一样：接着往下推式子就行；要是拿表格把新情形列了一遍，图就该跟着换。轮到他自己做的，不替他画
  const old = [...onBoard.values()].find((one) => one.type === 'chalk' && one.parts.some(({ of }) => of === material.name)), end = steps.at(-1)?.do
  if (meant?.name === 'sample-vs-claim' && workingOnSpread(steps)) return undefined
  // 没有点名时只按课题核对这一段。已经指着表讲时，后面的表不能替前一步作证。
  if (tableShown(material, steps, step || steps.length, onBoard)) return undefined
  if (step && tableShown(material, steps, steps.length, onBoard)) {
    return { step, material, message: `step ${step} refers to a table that only appears later. Keep that table and its data. Introduce the problem here without pointing to the table, or make the table visible here before referring to it` }
  }
  if (material.name==='routh-table' && specialRouth([topic,title,...told].join(' ')))
    return {step:step||1,material,message:NATIVE_ROUTH}
  if (old) {
    if ((end?.type === 'ask' && !end.options) || !steps.flatMap(stepActions).some(({ type }) => type === 'table' || type === 'fill' || type === 'versus')) return undefined
    return { step, material, message: `step ${step} speaks of something with a shape (${material.title[1]}); its picture ${old.id} stays behind on the board, and here the learner has only a table or words. The same case: bring ${old.id} back at this step (show, or revise it to the state you describe). Other values: draw the new case, then speak to it:\n${materialLine(material)}` }
  }
  if (meant) return { step: 0, material, message: `the learner has asked about something with a shape (${material.title[1]}) and has seen no picture of it yet, only text, formulas, a table or boxes. The shelf of kit has it. Show this very case in this part with its own values, then speak to it:\n${materialLine(material)}` }
  return {
    step, material,
    message: `step ${step} speaks of something with a shape (${material.title[1]}), and the learner has only text, formulas, boxes or a page in front of them. The shelf of kit has it. Show this very case at step ${step} with its own values, then speak to it:\n${materialLine(material)}`,
  }
}
