/** 把讲过的步子叠成画面：每样东西身上带着后来加给它的圈、数值和位置。纯函数，退回上一步就是少叠一步。 */
import type {
  Action, AdjustAction, AreaAction, AskAction, BarsAction, BraceAction, CircuitAction, ClipAction, CrossAction, CurveAction, DeriveAction, DiagramAction, ExamAction, FillAction, GrowAction, LightAction, MarkAction,
  MoleculeAction, PageAction, PictureAction, PlaneAction, PlotAction, PointAction, PhysicsAction, TuneAction, RayAction, SceneAction, SendAction, SetAction, TableAction, TermAction, TimelineAction, TransformAction, VectorAction, VersusAction, WriteAction,
} from '../../model/lecture/types.js'
import { grown } from '../../model/lecture/scene.js'
import type { Beat } from './order.js'

export interface At<T> { readonly action: T; readonly beat: number }
/** `crossed`：导师发现整样都讲错了，在第几拍把它划掉。 */
export type Item = Made & { crossed?: number }
type Made =
  /** `planned`：后面要在圈边上写一句的几处，先把地方留好。 */
  | { readonly kind: 'write'; readonly beat: number; readonly action: WriteAction; readonly marks: At<MarkAction | CrossAction>[]; readonly planned: readonly MarkAction[] }
  | { readonly kind: 'term'; readonly beat: number; readonly action: TermAction }
  | { readonly kind: 'brace'; readonly beat: number; readonly action: BraceAction }
  | { readonly kind: 'versus'; readonly beat: number; readonly action: VersusAction }
  | { readonly kind: 'page'; readonly beat: number; readonly action: PageAction; readonly marks: At<MarkAction>[] }
  | { readonly kind: 'exam'; readonly beat: number; readonly action: ExamAction; readonly marks: At<MarkAction>[] }
  | { readonly kind: 'clip'; readonly beat: number; readonly action: ClipAction; readonly marks: At<MarkAction>[] }
  | { readonly kind: 'diagram'; readonly beat: number; readonly action: DiagramAction; readonly sends: At<SendAction>[]; readonly sets: At<SetAction>[]; readonly planned: readonly SetAction[] }
  | { readonly kind: 'plot'; readonly beat: number; readonly action: PlotAction; readonly points: At<PointAction>[]; readonly curves: At<CurveAction>[]; readonly areas: At<AreaAction>[]; readonly planned: readonly (CurveAction | PointAction)[] }
  | { readonly kind: 'derive'; readonly beat: number; readonly action: DeriveAction }
  | { readonly kind: 'plane'; readonly beat: number; readonly action: PlaneAction; readonly moves: At<VectorAction | TransformAction>[]; readonly planned: readonly (VectorAction | TransformAction)[] }
  | { readonly kind: 'table'; readonly beat: number; readonly action: TableAction; readonly changes: At<LightAction | FillAction>[] }
  | { readonly kind: 'bars'; readonly beat: number; readonly action: BarsAction }
  | { readonly kind: 'timeline'; readonly beat: number; readonly action: TimelineAction }
  | { readonly kind: 'picture'; readonly beat: number; readonly action: PictureAction }
  | { readonly kind: 'molecule'; readonly beat: number; readonly action: MoleculeAction; readonly moves: At<AdjustAction>[] }
  | { readonly kind: 'circuit'; readonly beat: number; readonly action: CircuitAction; readonly moves: At<AdjustAction>[] }
  | { readonly kind: 'physics'; readonly beat: number; readonly action: PhysicsAction; readonly moves: At<TuneAction>[] }
  | { readonly kind: 'ray'; readonly beat: number; readonly action: RayAction; readonly moves: At<AdjustAction>[] }
  /** 主图。`carried`：是从前面几段接过来的，`action` 里已经是接过来时的样子。前面那几段留着自己讲完时的样子。 */
  | { readonly kind: 'scene'; readonly beat: number; readonly action: SceneAction; readonly grows: At<GrowAction>[]; readonly carried: boolean }
  | { readonly kind: 'ask'; readonly beat: number; readonly action: AskAction; readonly segmentId: string; readonly reply: string | null | undefined }

/** 连在一起的一组东西：一段课，或者插在中间的一次回答。 */
/** `instant`：选完一项，导师马上接着说的那句，不写板书，把话留在板上。 */
export interface Group { readonly key: string; readonly beat: number; readonly instant?: string; readonly segmentId: string; readonly kind: 'lesson' | 'answer'; readonly title: string; readonly heading: boolean; readonly correction: boolean; readonly items: Item[] }

export function foldBoard(beats: readonly Beat[]): Group[] {
  const groups: Group[] = []
  const titled = new Set<string>()
  const byId = new Map<string, Item>()
  beats.forEach(({ segment, step, key }, beat) => {
    let group = groups.at(-1)
    if (group?.segmentId !== segment.id) {
      group = { key, beat, ...(segment.instant ? { instant: segment.steps.map(({ say }) => say).join(' ') } : {}), segmentId: segment.id, kind: segment.kind, title: segment.title, heading: !titled.has(segment.id), correction: segment.correction === true, items: [] }
      titled.add(segment.id)
      groups.push(group)
    }
    const action = step.do
    if (!action) return
    const target = 'target' in action ? byId.get(action.target) : undefined
    /** 同一段里后面要对它做的事先看一眼，一开始就留够地方。 */
    const later = <T extends Action['type']>(id: string, ...types: T[]): Extract<Action, { type: T }>[] =>
      segment.steps.flatMap(({ do: next }) => (next && 'target' in next && next.target === id && (types as string[]).includes(next.type) ? [next as Extract<Action, { type: T }>] : []))
    let item: Item | undefined
    switch (action.type) {
      case 'write': item = { kind: 'write', beat, action, marks: [], planned: later(action.id, 'mark').filter(({ note }) => note !== undefined) }; break
      case 'term': item = { kind: 'term', beat, action }; break
      case 'brace': item = { kind: 'brace', beat, action }; break
      case 'versus': item = { kind: 'versus', beat, action }; break
      case 'page': item = { kind: 'page', beat, action, marks: [] }; break
      case 'exam': item = { kind: 'exam', beat, action, marks: [] }; break
      case 'clip': item = { kind: 'clip', beat, action, marks: [] }; break
      case 'derive': item = { kind: 'derive', beat, action }; break
      case 'bars': item = { kind: 'bars', beat, action }; break
      case 'timeline': item = { kind: 'timeline', beat, action }; break
      case 'picture': item = { kind: 'picture', beat, action }; break
      case 'diagram': item = { kind: 'diagram', beat, action, sends: [], sets: [], planned: later(action.id, 'set') }; break
      case 'plot': item = { kind: 'plot', beat, action, points: [], curves: [], areas: [], planned: later(action.id, 'curve', 'point') }; break
      case 'plane': item = { kind: 'plane', beat, action, moves: [], planned: later(action.id, 'vector', 'transform') }; break
      case 'table': item = { kind: 'table', beat, action, changes: [] }; break
      case 'molecule': item = { kind: 'molecule', beat, action, moves: [] }; break
      case 'circuit': item = { kind: 'circuit', beat, action, moves: [] }; break
      case 'physics': item = { kind: 'physics', beat, action, moves: [] }; break
      case 'tune': if (target?.kind === 'physics') target.moves.push({ action, beat }); break
      case 'ray': item = { kind: 'ray', beat, action, moves: [] }; break
      case 'adjust': if (target?.kind === 'molecule' || target?.kind === 'circuit' || target?.kind === 'ray') target.moves.push({ action, beat }); break
      case 'scene': item = { kind: 'scene', beat, action, grows: [], carried: false }; break
      case 'grow': {
        const here = group.items.find((one) => one.kind === 'scene' && one.action.id === action.target)
        if (here?.kind === 'scene') { here.grows.push({ action, beat }); break }
        if (target?.kind !== 'scene') break
        const carried: Item = { kind: 'scene', beat, action: { ...target.action, parts: target.grows.reduce((parts, one) => grown(parts, one.action), target.action.parts) }, grows: [{ action, beat }], carried: true }
        group.items.push(carried)
        // 回答问题时在主图上多画的几笔，只留在那份回答里
        if (group.kind === 'lesson') byId.set(action.target, carried)
        break
      }
      case 'ask': item = { kind: 'ask', beat, action, segmentId: segment.id, reply: segment.reply }; break
      case 'mark': if (target?.kind === 'write' || target?.kind === 'page' || target?.kind === 'exam' || target?.kind === 'clip') target.marks.push({ action, beat }); break
      case 'cross':
        if (action.snippet !== undefined && target?.kind === 'write') target.marks.push({ action, beat })
        else if (action.snippet === undefined && target) target.crossed = beat
        break
      case 'send': if (target?.kind === 'diagram') target.sends.push({ action, beat }); break
      case 'set': if (target?.kind === 'diagram') target.sets.push({ action, beat }); break
      case 'point': if (target?.kind === 'plot') target.points.push({ action, beat }); break
      case 'curve': if (target?.kind === 'plot') target.curves.push({ action, beat }); break
      case 'area': if (target?.kind === 'plot') target.areas.push({ action, beat }); break
      case 'vector': case 'transform': if (target?.kind === 'plane') target.moves.push({ action, beat }); break
      case 'light': case 'fill': if (target?.kind === 'table') target.changes.push({ action, beat }); break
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
  if (beats[active]?.segment.instant) return active
  // 主图每一段接过来一张，画面跟着这一段里的那张
  if (action?.type === 'grow') {
    let at = active
    for (let i = active; i >= 0 && beats[i]?.segment.id === beats[active]?.segment.id; i -= 1) {
      const made = beats[i]?.step.do
      if ((made?.type === 'grow' && made.target === action.target) || (made?.type === 'scene' && made.id === action.target)) at = i
    }
    return at
  }
  if (action && 'target' in action) {
    const at = beats.findIndex(({ step }) => step.do && 'id' in step.do && step.do.id === action.target)
    if (at >= 0) return at
  }
  for (let i = active; i >= 0; i -= 1) {
    const made = beats[i]?.step.do
    if (made && ('id' in made || made.type === 'ask')) return i
    if (made?.type === 'grow' && i < active) return focusBeat(beats, i)
  }
  return -1
}
