export type Params = Record<string, number>

export interface Control {
  key: string
  label: string
  en: string
  min: number
  max: number
  step: number
  /** 只有离散个数（如样本量）才限制整数。连续量不受滑块步长约束。 */
  count?: boolean
  choices?: [string,string][]
  initial: number
  unit: string
}
export interface Metric {
  label: string
  en: string
  value: number | string
  unit: string
  digits?: number
}
export interface PhysicsSpec {
  title: string
  en: string
  controls: Control[]
  /** 只有能让人先标出位置的实验才指定这个关键时刻。 */
  predictAt?: string
  focuses?: readonly string[]
  duration: (p: Params) => number
  loop?: boolean
  illustrative?: boolean
  speed?: number
  sample: (p: Params, t: number, zh: boolean) => {
    metrics: Metric[]
    formula: string
    note: string
  }
}
export interface SceneProps {
  name: string
  p: Params
  t: number
  zh: boolean
  uid: string
  /** 窄栏改画 400 × 400，宽栏 640 × 320。 */
  compact?: boolean
  /** 定格时标出位置，播放中不让数字反复闪动。 */
  still?: boolean
  /** 老师此刻正在讲的量。学生自己试时留空，恢复完整画面。 */
  reference?: Params | undefined
  paired?: boolean
  elapsed?: number
  graph?: boolean
  focus?: string | undefined
}

/** 所有学科都交给同一个播放台。read 必须和画面从同一个状态求值。 */
export interface Trace {
  /** 与对应读数的 decimal 精度一致。 */
  digits?: number
  key: string
  label: string
  en: string
  unit: string
  tone: 'blue' | 'warm' | 'green' | 'accent'
  read: (p: Params, t: number) => number
  /** 离散实验保留每一步，不能把两个状态之间的直线当成结果。 */
  steps?: boolean
}
export interface Forecast {
  /** 只影响读数和差值的显示。坐标、轨迹和时刻保留原值。 */
  digits?: number
  label: string
  en: string
  unit: string
  scale: (p: Params) => { min: number; max: number; step: number; start: number }
  read: (p: Params, t: number) => number
  explain: (p: Params, t: number, zh: boolean) => string
}
export interface Study {
  forecast?: Forecast
  directMark?: boolean
  oneReading?: boolean
  inline?: string[]
  sketch?: string
  sketchEn?: string
  why: string
  whyEn: string
  /** 只放仓库里的 TeX，不把学习者或模型写的文本当公式。 */
  tex: string[]
  assumption: string
  assumptionEn: string
  source: string
  traces?: Trace[]
  primary?: string
  /** 同轴叠画保留原轨迹，否则让两个画面并排。 */
  overlay?: boolean
  compare?: (p: Params) => Params
  frame?: (p: Params, t: number, zh: boolean) => string
  onBoard?: string
}
