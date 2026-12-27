export type Params = Record<string, number>

export interface Control {
  key: string
  label: string
  en: string
  min: number
  max: number
  step: number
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
  focus?: string | undefined
}
