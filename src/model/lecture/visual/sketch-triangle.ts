import type { SceneAction } from '../scene.js'
import { scene, segment, tag, type Sketch } from './sketch-common.js'

/** 两直角边都明示时，统一比例尺。不能用一个外观相似的三角形替代带尺寸或带点名的构图。 */
export function measuredTriangle(q: Sketch, text: string): SceneAction | undefined {
  const raw = text.replace(/\^\{?\\circ\}?/g, '°')
  const tri = /(?:三角形|[△Δ]|[Tt]riangle)\s*([A-Z])\s*([A-Z])\s*([A-Z])(?![A-Za-z])/
  const names = raw.match(tri)?.slice(1)
  if (!names || new Set(names).size !== 3) return
  const right = /(?:∠|角|angle\s+)\s*([A-Z]{3}|[A-Z])\s*(?:等于|是|为|=|is)?\s*(?:90\s*(?:°|度|degrees?\b)|直角|a right angle)|(?:直角(?:在|顶点(?:是|为|在))|right angle at)\s*([A-Z])\b/
  const vertex = raw.match(right)
  const token = vertex?.[1] ?? vertex?.[2]
  if (!token || new Set(token).size !== token.length || ![...token].every(v => names.includes(v))) return
  const corner = token.length === 3 ? token[1]! : token
  const leg = /(?<![A-Za-z])([A-Z])([A-Z])\s*(?:长(?:度)?(?:是|为)?|等于|为|是|=|is)\s*(\d{1,4}(?:\.\d{1,3})?)\s*(cm|mm|dm|m|厘米|毫米|分米|米)?(?![\d\w]|\.\d)/g
  const edges = [...raw.matchAll(leg)]
  if (edges.length !== 2 || edges[0]![4] !== edges[1]![4]) return
  const rest = raw.replace(leg, '').replace(right, '').replace(tri, '')
  if (/\d|[=+*/°△Δ∠-]|\b[A-Z]\b|[A-Z]{2}|[三正钝锐]角形|中点|内切|外接|平分|中线|垂线|高|面积|周长|坐标|旋转|平移|斜边|斜率|相似|全等|求|比较|不等|直线|直角在|顶点|勾股|斜面|向[上左下右]|在[上左下右]|altitude|midpoint|perimeter|circle|area|bisector|hypotenuse|side length/.test(rest)) return
  if (!/^(?:\s|[,.。:;：；、！!]|画|出|一|个|作|请|如|图|所|示|已|知|直角|等腰|和|与|的|边|长|标|注|看|这|长为|(?:draw|sketch|the|a|right|and|with|given|legs?|isosceles)\b)*$/i.test(rest)) return
  const sides = edges.map(m => ({
    other: m[1] === corner ? m[2]! : m[2] === corner ? m[1]! : '',
    length: Number(m[3]), label: m[3]! + (m[4] ?? ''),
  })).sort((a, b) => b.length - a.length)
  const [base, upright] = sides
  if (!base || !upright || base.other === upright.other || sides.some(s => !names.includes(s.other) || s.other === corner || !(s.length > 0) || s.label.length > 9)) return
  if (/等腰|isosceles/i.test(raw) && base.length !== upright.length) return
  const ratio = upright.length / base.length
  if (ratio < 0.25) return
  const w = Math.min(60, 42 / ratio), h = w * ratio
  const x = 54 - w / 2, y = 34 + h / 2, turn = Math.min(5, h / 4)
  return scene(q, q.zh ? '直角三角形 · 两边同一比例' : 'Right triangle · common scale', [
    segment('upright', x, y, x, y - h), segment('base', x, y, x + w, y),
    segment('hypotenuse', x, y - h, x + w, y, { look: 'bright' }),
    segment('turn', x + turn, y, x + turn, y - turn), segment('square', x + turn, y - turn, x, y - turn),
    tag('corner', x - 4, y + 5, corner), tag('top', x, y - h - 6, upright.other), tag('end', x + w + 5, y, base.other),
    tag('height', x - 11, y - h / 2, upright.label), tag('width', x + w / 2, y + 7, base.label),
  ])
}
