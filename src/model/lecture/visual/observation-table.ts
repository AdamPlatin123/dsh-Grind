import type { Inquiry } from '../chalk/types.js'
import type { Step } from '../types.js'

const without = /^(?:不加|未加|不放|无|没有)(?:酶|催化剂)$/
const withCatalyst = /^(?:加|加入|放|有)(?:酶|催化剂)$/
const blank = /^[.…?？—\s]*$/
const when = /^(?:\d+(?:\.\d+)?|0?\.\d+)\s*(?:秒|分钟|分|小时|天|周|s|min|h)$/
const whole = (s:string) => /^\d+$/.test(s) && Number.isSafeInteger(Number(s))

// A qualitative reaction diagram has no physical clock. Read the current
// comparison table, including only the rows already revealed in this turn.
export function observationTable(q:Inquiry, steps:readonly Step[], index:number):Step|string|undefined {
  const step = steps[index], action = step?.do, scene = q.previous
  if (!step || step.beside || step.accent || (action?.type !== 'table' && action?.type !== 'fill')) return
  if (!q.zh || scene?.domain !== 'catalyst' || !scene.example || scene.guess || scene.vars?.length || scene.at !== undefined) return
  if (!/酶|催化/.test(q.text) || !/平衡/.test(q.text) ||
      /[\d０-９]|(?:[零一二两三四五六七八九十百半几]+)(?:秒|分钟|小时|天|周|倍|个)|多少|多久|计算|求出|速率常数|观测时刻|实测|实验数据/.test(q.text) ||
      /调到|调成|改成|设为|设置|拖动|时钟|倍速|速率常数|实测|升温|降温/.test(step.say)) return
  const pair = scene.parts.find(p => p.kind === 'reaction')
  const route = scene.parts.find(p => p.kind === 'catalyst')
  if (!pair || !route || scene.parts.length !== 2 || route.of !== pair.id || route.side !== 'both' ||
      pair.kf !== undefined || pair.kr !== undefined || pair.K !== undefined || pair.order !== undefined || route.factor !== undefined) return

  let start = index
  while (start > 0 && steps[start]?.do?.type === 'fill') --start
  const table = steps[start]?.do
  if (table?.type !== 'table' || table.style && table.style !== 'table') return
  const rows = table.rows.map(row => row.map(cell => cell.trim()))
  const header = rows[0], initial = rows[1], observed = rows[2]
  if (!header || !initial || !observed || rows.some(row => row.length !== 4) ||
      !/^(条件|处理|组别)$/.test(header[0]!) || !/^(时间|时刻|观察时间)$/.test(header[1]!) ||
      !header.slice(2).every((name,i) => name.replace(/\s*分子数?$/, '') === (i ? pair.to : pair.from))) return
  if (!without.test(initial[0]!) || !/^0(?:\s*(秒|分钟|小时|天|周|s|min|h))?$/.test(initial[1]!) ||
      !whole(initial[2]!) || !whole(initial[3]!) || !without.test(observed[0]!)) return
  const total = Number(initial[2]) + Number(initial[3])
  if (!Number.isSafeInteger(total) || total <= 0) return
  const first = rows.findIndex(row => withCatalyst.test(row[0]!))
  if (first < 3 || !rows.slice(first).every(row => withCatalyst.test(row[0]!) && row.slice(1).every(s => blank.test(s)))) return
  // 'fill' indexes data rows from 1. Never inspect the teacher's next action.
  let current = first - 1
  for (let k = start + 1; k <= index; ++k) {
    const fill = steps[k]?.do
    if (fill?.type !== 'fill' || fill.target !== table.id || fill.row !== ++current) return
    const row = rows[current], offset = (fill.col ?? 1) - 1
    if (!row || offset < 0 || offset > 1 || offset + fill.values.length !== 4) return
    row.splice(offset, fill.values.length, ...fill.values.map(s => s.trim()))
  }
  for (let n = 2; n <= current; ++n) {
    const row = rows[n]!
    if (!(n < first ? without : withCatalyst).test(row[0]!) || !when.test(row[1]!) ||
        !whole(row[2]!) || !whole(row[3]!) || Number(row[2])+Number(row[3]) !== total ||
        row[2] !== observed[2] || row[3] !== observed[3]) return
  }
  const agent = initial[0]!.endsWith('酶') ? '酶' : '催化剂'
  if (rows.slice(1).some(row => !row[0]!.endsWith(agent))) return
  const numbers = `${observed[2]} 个 ${pair.from}、${observed[3]} 个 ${pair.to}`
  if (action.type === 'table') {
    const times = rows.slice(2,first).map(row => row[1]).join('、')
    const label = '假设示例 · 平均分子数（取整）'
    const title = table.label?.includes(label) ? table.label : [table.label,label].filter(Boolean).join(' · ')
    const room = step.say.includes('室温') ? '相同室温下' : '同温下'
    return {...step, do:{...table,label:title.length <= 40 ? title : label},
      say:`假设两组在${room}密闭，起点相同，时间和数量只作举例。不加${agent}时，${times}的平均分子数取整后是 ${numbers}。单个瓶子里的数会波动。`}
  }
  const time = rows[current]![1]
  return {...step, say:current === first ?
    `另一组只多加了${agent}。到 ${time}，平均分子数取整后也是 ${numbers}。` :
    `到 ${time}，取整后的平均数仍是 ${numbers}。${agent}改变的是接近平衡的速度，平衡比例没变。`}
}
