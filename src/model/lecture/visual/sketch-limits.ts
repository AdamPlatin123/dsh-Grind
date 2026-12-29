import type { PhysicsAction } from '../types.js'
import { subject, type Sketch } from './sketch-common.js'

/** 立方体的棱长、法向与位置都必须给定，直接接原三维切面，不能拿平面图猜剖面。 */
export function cube(q: Sketch): PhysicsAction | undefined {
  const text = subject(q, /正方体|立方体|\bcube\b/i, /这个截面|这个立体|this (?:section|solid)/i)
  if (!text || !/截面|剖切|平面截|截立方体|section|slice|cut/i.test(q.line)) return
  if (!/单位(?:正方体|立方体)|\bunit cube\b/i.test(text) || !/(?:过|经过)(?:立方体|正方体|几何)?(?:的)?中[心点]|through (?:the )?(?:cube.s )?cent(?:re|er)\b/i.test(text)) return
  if (/偏移|旋转|移动|扫描|投影|侧视|三视|体积|通孔|装配|斜率|落在|四面体|offset|rotate|shift|moving|projection|volume/i.test(text)) return
  const plain = text.replace(/[（]/g, '(').replace(/[）]/g, ')').replace(/[，]/g, ',').replace(/[−]/g, '-').replaceAll('$', '')
  const normal = /(?:法向量|normal(?: vector)?)\s*(?:[为是=:：]|is)?\s*\(\s*([+-]?\d{1,3}(?:\.\d{1,3})?)\s*,\s*([+-]?\d{1,3}(?:\.\d{1,3})?)\s*,\s*1\s*\)/i
  const m = plain.match(normal)
  if (!m || /[\d=]/.test(plain.replace(normal, ''))) return
  const a = Number(m[1]), b = Number(m[2])
  if (Math.max(Math.abs(a), Math.abs(b)) > 100) return
  return { type: 'physics', id: q.id, model: 'cubeplane',
    params: [{ key: 'side', value: 1 }, { key: 'a', value: a }, { key: 'b', value: b }], at: 'center' }
}
