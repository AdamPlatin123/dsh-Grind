/** 题目刚在板上抄过一遍，紧跟着题卡又原样问一遍：同样的字挨着看两遍。板上那份不写，留题卡。 */
import { stepActions } from './types.js'
import type { Step } from './types.js'

const bare = (text: string): string => text.replace(/[\s$*，。、；：？！,.;:?!（）()-]/g, '')
const pairs = (text: string): string[] => Array.from({ length: Math.max(0, text.length - 1) }, (_, i) => text.slice(i, i + 2))
/** `text` 里有多少在 `whole` 里也出现过。 */
function within(text: string, whole: string): number {
  const [mine, theirs] = [pairs(bare(text)), new Set(pairs(bare(whole)))]
  return mine.length < 8 ? 0 : mine.filter((pair) => theirs.has(pair)).length / mine.length
}

const numbers = (text: string): string[] => text.match(/\d+(?:\.\d+)?/g) ?? []

export function unechoed(steps: Step[]): Step[] {
  const used = new Set(steps.flatMap(stepActions).flatMap((action) => ('target' in action ? [action.target] : [])))
  const echo = ({ do: made, beside, accent }: Step, i: number): boolean => {
    const next = steps[i + 1]?.do
    return made?.type === 'write' && !beside && !accent && next?.type === 'ask' && !used.has(made.id) && within(made.text, next.question) >= 0.7 && numbers(made.text).every((one) => numbers(next.question).includes(one))
  }
  return steps.some(echo) ? steps.map((step, i) => { if (!echo(step, i)) return step; const { do: _, ...rest } = step; return rest }) : steps
}
