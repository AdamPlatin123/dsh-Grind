/** 把讲过的步子叠成画面：每样东西身上带着后来加给它的圈、数值和位置。纯函数，退回上一步就是少叠一步。 */
import type {
  AskAction, DiagramAction, MarkAction, PlotAction, PointAction, SendAction, SetAction, WriteAction,
} from '../../model/lecture/types.js'
import type { Beat } from './order.js'

export interface At<T> { readonly action: T; readonly beat: number }
export type Item =
  | { readonly kind: 'write'; readonly beat: number; readonly action: WriteAction; readonly marks: At<MarkAction>[] }
  | { readonly kind: 'diagram'; readonly beat: number; readonly action: DiagramAction; readonly sends: At<SendAction>[]; readonly sets: At<SetAction>[]; readonly planned: readonly SetAction[] }
  | { readonly kind: 'plot'; readonly beat: number; readonly action: PlotAction; readonly points: At<PointAction>[] }
  | { readonly kind: 'ask'; readonly beat: number; readonly action: AskAction; readonly segmentId: string; readonly reply: string | null | undefined }

/** 连在一起的一组东西：一段课，或者插在中间的一次回答。 */
export interface Group { readonly key: string; readonly segmentId: string; readonly kind: 'lesson' | 'answer'; readonly title: string; readonly heading: boolean; readonly items: Item[] }

export function foldBoard(beats: readonly Beat[]): Group[] {
  const groups: Group[] = []
  const titled = new Set<string>()
  const byId = new Map<string, Item>()
  beats.forEach(({ segment, step, key }, beat) => {
    let group = groups.at(-1)
    if (group?.segmentId !== segment.id) {
      group = { key, segmentId: segment.id, kind: segment.kind, title: segment.title, heading: !titled.has(segment.id), items: [] }
      titled.add(segment.id)
      groups.push(group)
    }
    const action = step.do
    if (!action) return
    const target = 'target' in action ? byId.get(action.target) : undefined
    let item: Item | undefined
    switch (action.type) {
      case 'write': item = { kind: 'write', beat, action, marks: [] }; break
      case 'diagram': {
        // 同一段里后面要换的值先看一眼，方框一开始就留够位置
        const planned = segment.steps.flatMap(({ do: next }) => (next?.type === 'set' && next.target === action.id ? [next] : []))
        item = { kind: 'diagram', beat, action, sends: [], sets: [], planned }
        break
      }
      case 'plot': item = { kind: 'plot', beat, action, points: [] }; break
      case 'ask': item = { kind: 'ask', beat, action, segmentId: segment.id, reply: segment.reply }; break
      case 'mark': if (target?.kind === 'write') target.marks.push({ action, beat }); break
      case 'send': if (target?.kind === 'diagram') target.sends.push({ action, beat }); break
      case 'set': if (target?.kind === 'diagram') target.sets.push({ action, beat }); break
      case 'point': if (target?.kind === 'plot') target.points.push({ action, beat }); break
    }
    if (item) {
      group.items.push(item)
      if ('id' in action) byId.set(action.id, item)
    }
  })
  return groups
}

/** 正在讲的这一步动的是哪样东西，画面要滚到它那里。 */
export function focusBeat(beats: readonly Beat[], active: number): number {
  const action = beats[active]?.step.do
  if (action && 'target' in action) {
    const at = beats.findIndex(({ step }) => step.do && 'id' in step.do && step.do.id === action.target)
    if (at >= 0) return at
  }
  for (let i = active; i >= 0; i -= 1) {
    const type = beats[i]?.step.do?.type
    if (type === 'write' || type === 'diagram' || type === 'plot' || type === 'ask') return i
  }
  return -1
}
