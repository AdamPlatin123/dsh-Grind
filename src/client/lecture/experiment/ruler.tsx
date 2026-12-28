import type { ReactNode } from 'react'
import type { Control } from '../../../model/lecture/physics/types.js'
import { controlText } from '../../../model/lecture/physics/controls.js'
import { spot } from '../circle/spots.js'
import { onScale, snapToScale } from '../physics/drag.js'

export const rail = (fraction: number) => ({ '--dt2-lab-progress': `${100 * fraction}%` }) as React.CSSProperties

export function Ruler({ c, n, zh, visible, onSlide }: { c: Control; n: number; zh: boolean; visible: boolean; onSlide: (n: number) => void }): ReactNode {
  const label = zh ? c.label : c.en
  const amount = amountOf(c, n, zh)
  // 给最长读数留出位置。从 950 调到 1000 时，尺子不能在指尖下突然变短。
  // 刻度很小时，保留相邻两格的区别。不要给浮点尾数预留整行。
  const places = Math.max(...[c.step, c.min, c.max].map(v => {
    const [whole, power] = v.toExponential().split('e')
    const decimals = (whole!.split('.')[1]?.length ?? 0) - Number(power)
    return Math.min(Math.abs(v) < 1e-6 ? 5 : 10, Math.max(0, decimals))
  }))
  const magnitude = Math.max(Math.abs(c.min), Math.abs(c.max))
  const width = magnitude >= 1e10 ? String(magnitude) : magnitude.toFixed(places)
  const reserve = c.choices ? '' : `${c.min < 0 ? '-' : ''}${width} ${c.unit}`.trim()
  return <div className="dt2-lab-ruler" hidden={!visible}>
    {/* 原生 range 会偷偷把 1030 改成 1050。题面不在格上时保留原数，只有人动尺子才吸附。 */}
    <input type="range" aria-label={label} min={c.min} max={c.max} step={onScale(c, n) ? c.step : 'any'} value={n} aria-valuetext={amount}
      disabled={c.min === c.max} style={rail(c.max === c.min ? 0 : (n - c.min) / (c.max - c.min))} onChange={(e) => onSlide(snapToScale(c, +e.currentTarget.value))}
      onKeyDown={(e) => {
        const dx = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : 0
        if (!dx) return
        e.preventDefault()
        e.stopPropagation()
        onSlide(snapToScale(c, n + dx * c.step, dx))
      }} />
    <b data-reserve={reserve} {...spot(`lab-${c.key}`, withLabel(label, amount))}>{amount}</b>
  </div>
}

// 条件放进圈问或读给人听时，选项要有名字，编号和值要能分清，例如「输入 2 = 7」。
export const withLabel = (label: string, value: string) => label + (/\d$/.test(label) ? ' = ' : ' ') + value
export function amountOf(c: Control, n: number, zh: boolean, exact = false): string {
  if (c.choices?.[n]) return c.choices[n][zh ? 0 : 1]
  if (exact) return `${n} ${c.unit}`.trimEnd()
  if (c.unit === '¥') return zh ? controlText(n, c.step) + ' 元' : '¥' + controlText(n, c.step)
  return `${controlText(n, c.step)}${c.unit === '°' || !c.unit ? '' : ' '}${c.unit}`
}
