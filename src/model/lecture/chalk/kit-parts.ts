/** 写素材时常用的几样小东西。 */
import { formula } from './kit-expr.js'
import type { Input } from './kit-types.js'
import type { Field, Part } from './types.js'

export const p = (kind: string, id: string, fields: Record<string, Field | undefined>): Part => ({ kind, id, ...fields })
/** 算式里的 x 换成别的写法，好画出 f(3)、f(a+h)。 */
export const swap = (source: string, to: string, name = 'x'): string => source.replace(/[\p{L}_][\p{L}\p{N}_]*/gu, (one) => (one === name ? '(' + to + ')' : one))
export const fnOf = (source: string, name = 'x') => { const run = formula(source); return (x: number): number => run((one) => (one === name ? x : undefined)) }
/** 坐标轴的范围取整到几档，拖的时候不会一直缩放。 */
export const roomy = (n: number): number => [2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 25, 30, 40, 50, 60, 80, 100, 120, 160, 200, 250, 300, 400, 600, 800, 1000, 1500, 2500, 4000, 1e4, 1e5, 1e6].find((one) => one >= n) ?? n
export const num = (value: number, min: number, max: number, label: readonly [string, string], more: Partial<Input> = {}): Input => ({ value, min, max, label, ...more })
/** 算出来的数写进图里以前去掉尾巴上的误差。 */
export const neat = (n: number): number => Number(n.toPrecision(7))
/** 只在第 k 步看得见，最后一步留着。 */
export const during = (k: number, last: number): { show: number; hide?: number } => (k >= last ? { show: k } : { show: k, hide: k + 1 })
/** 算好的一串点连成线。 */
export const through = (pts: readonly (readonly [number, number])[]): string[] => pts.map(([x, y]) => String(neat(x)) + ',' + String(neat(y)))
/** `"1 2 3"` 一行写成一串数。 */
export const rowOf = (text: string): number[] => text.split(/[,，\s]+/).filter(Boolean).map((one) => Number(one.replace('−', '-')))
export const range = (n: number, from = 0): number[] => Array.from({ length: Math.max(0, n) }, (_, i) => from + i)
