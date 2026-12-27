import type { Control } from './types.js'

/** 只用于可以把近地面重力看成常量的题。卫星轨道另由 GM / r² 求。 */
export const gravity: Control = {
  key: 'gravity', label: '重力加速度', en: 'Gravity', unit: 'm/s²',
  min: 1.6, max: 25, step: 0.1, initial: 9.8,
}

/** 题面上的 g 和早期讲稿里的 gravity 是同一个量。 */
export const keyOf = (key: string): string => key === 'g' ? 'gravity' : key
