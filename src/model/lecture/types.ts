/** 白板指令的类型。zod 定义在 `schema.ts`（只给宿主端用），两边用类型测试保证一致。 */
export interface WriteAction { type: 'write'; id: string; text: string }
export type MarkStyle = 'circle' | 'highlight' | 'underline'
export interface MarkAction { type: 'mark'; target: string; snippet: string; style: MarkStyle }
export interface DiagramNode { id: string; label: string; row: number; col: number; value?: string | undefined }
export interface DiagramEdge { from: string; to: string; label?: string | undefined }
export interface DiagramAction { type: 'diagram'; id: string; nodes: DiagramNode[]; edges: DiagramEdge[] }
export interface SendAction { type: 'send'; target: string; from: string; to: string; label: string }
export interface SetAction { type: 'set'; target: string; node: string; value: string }
export interface PlotAction { type: 'plot'; id: string; fn: string; xMin: number; xMax: number; label?: string | undefined }
export interface PointAction { type: 'point'; target: string; x: number; label?: string | undefined }
export interface AskAction { type: 'ask'; question: string; options?: string[] | undefined }

export type Action =
  | WriteAction | MarkAction | DiagramAction | SendAction | SetAction | PlotAction | PointAction | AskAction

/** 一步：说一句话，同时在白板上做最多一个动作。 */
export interface Step { say: string; do?: Action | undefined }

export type Locale = 'zh' | 'en'
export type SegmentKind = 'lesson' | 'answer'

/** 一小段讲课。`lesson` 按顺序往下讲，`answer` 是回答插话，插在被打断的那一步后面。 */
export interface Segment {
  v: 1
  id: string
  sessionId: string
  seq: number
  kind: SegmentKind
  title: string
  steps: Step[]
  /** 整堂课到这一段结束。 */
  last?: boolean | undefined
  /** 学习者的提问改变了安排，这一段还没讲就作废了。 */
  dropped?: boolean | undefined
  /** `answer` 接在哪一步后面，值是 `段 id:第几步`。由正在播放的界面定。 */
  anchor?: string | undefined
  /** 学习者对这一段提问的回答，null 表示跳过。 */
  reply?: string | null | undefined
  /** 作答那一刻最新一段的序号。之后再有新的段落，就算导师回应过了。 */
  repliedAfter?: number | undefined
  createdAt: string
}

export interface Cursor { segmentId: string; step: number }

export interface Lecture {
  v: 1
  sessionId: string
  topic: string
  background?: string | undefined
  locale: Locale
  cursor?: Cursor | undefined
  /** 已经为第几段之后叫过导师备课，避免重复叫。 */
  wokenAfter?: number | undefined
  /** 第一次听完最后一步的时间。回头再看也不会清掉。 */
  finishedAt?: string | undefined
  createdAt: string
}

export interface LectureView { lecture: Lecture; segments: Segment[] }
export const stepKey = (segmentId: string, step: number): string => `${segmentId}:${step}`
