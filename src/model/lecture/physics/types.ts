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
}
