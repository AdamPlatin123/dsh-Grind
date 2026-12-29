import type { Action, BarsAction, PhysicsAction, SceneAction, TimelineAction } from '../types.js'
import { dot, pointer, scene, segment, subject, tag, type Sketch } from './sketch-common.js'
import { tense } from './sketch-language.js'

const dates = /(?:公元(?:前)?)?\d{1,4}\s*年|\b\d{3,4}(?:[-/.]\d\d?[-/.]\d\d?)?\s*[:：–—]|\b\d{3,4}\s*(?:BC|BCE|AD|CE)\b/i
const fields = /[，,、;；。\n]|(?<!\d)\.(?=\s|$)/
const dated = /^((公元前|公元)?\s*(\d{1,4})\s*(年(?:\s*(\d{1,2})\s*月(?:\s*(\d{1,2})\s*日)?)?|[-/.](\d\d?)[-/.](\d\d?)|\s*(?:BCE|BC|AD|CE)\b)?)\s*(?:[：:—–-]\s*)?(.+)$/i

function chronological(q: Sketch, text: string): TimelineAction | undefined {
  if (/\b(?:circa|approx|duration|span|between)\b|大约|约公元|约\d|持续|至今|距今|前后|区间|到\d|相隔|多久|间隔|排序题|猜|未知|世纪|同年|次年|按比例|倒序|逆序|降序|reverse order|duration/i.test(text)) return
  const events: { when: string; what: string; key: number }[] = []
  // 分隔符之间必须完整包含一个日期及其事件。没有事件名的年份不能变成空白的时间线。
  const data = text.replace(/(?:以及|和|与|及|、|\band\b)\s*(?=(?:公元(?:前)?)?\s*\d{1,4}\s*(?:年|[:：]|[-/.]\d))/gi, '，')
    .replace(/^(?:请|现在|我们)?(?:在|沿着?|用)?(?:这条|同一条|一条)?(?:时间轴|时间线|年表)(?:上|中)?\s*(?:标出|标注|标记|画出|列出|标上|排列|写下|写出)\s*(?=(?:公元(?:前)?)?\s*\d)/, '')
    .replace(/^.*?(?:时间线|时间轴|年表|时间顺序|timeline|chronology)\s*[:：]\s*/i, '')
    .replace(/(?:把|将|请把|请将|先把|先将|画出|列出|标出|按时间排列|按先后排序|Plot|Place|Show)\s*(?=(?:公元(?:前)?)?\d)/gi, '')
    .replace(/(?:放|标|画|排|列|标注)(?:在|到|成|上|出)?(?:一条|同一条|这条)?(?:时间线|时间轴|年表)(?:上|里)?[。. ]*$/i, '')
    .replace(/(?<=年|日)[，,]\s*(?=[^\d，、,。；;：:\n])/g, '')
  for (const raw of data.split(fields)) {
    const part = raw.trim()
    if (!part || !/\d/.test(part) && /时间轴|时间线|年表|先后顺序|timeline|chronolog/i.test(part)) continue
    const m = dated.exec(part)
    if (!m) return
    const when = m[1]!.trim(), what = m[9]!.trim()
    const year = Number(m[3]), month = Number(m[5] ?? m[7] ?? 0), day = Number(m[6] ?? m[8] ?? 0)
    if (!m[4] && (!/^\d{3,4}\s*[:：–—]/.test(part) || m[2])) return
    if (/[-/.]$/.test(when) || year === 0 || m[2] && /[a-z]/i.test(when) || when.length > 20 || !what || what.length > 60) return
    if (/^(?:和|与|及|以及|年|月|日)$/.test(what)) return
    if (/^[\d:：\s~\-–—]|[?？$]|(?:公元)?\d{1,4}\s*年|[~–—]\s*\d|[a-z]\.\s*$/i.test(what)) return
    const before = m[2] === '公元前' || /\bBCE?\b/i.test(when)
    const leap = !before && year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
    if (month > 12 || (m[5] || m[7]) && !month || (m[6] || m[8]) && !day || day > [0, 31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month]!) return
    events.push({ when, what, key: (before ? -year : year) * 10000 + month * 100 + day })
  }
  if (events.length < 2 || events.length > 8) return
  events.sort((a, b) => a.key - b.key)
  for (const [i, item] of events.entries()) {
    const next = events[i + 1]
    if (next && (next.key === item.key || [10000, 100].some(p => Math.floor(item.key / p) === Math.floor(next.key / p) && item.key % p === 0))) return
  }
  return { type: 'timeline', id: q.id, events: events.map(({ when, what }) => ({ when, what })) }
}

/** 只标年份时用等距年标尺。不填“事件一”，也不把课程名当作当年发生的事。 */
function yearsOnly(q: Sketch, source: string): SceneAction | undefined {
  const data = source.trim().replace(/[。.！!]+$/, '')
    .replace(/^(?:请|现在|我们)?(?:把|将|先把|先将|在(?:这条|一条)?(?:时间轴|时间线|年表)上(?:标出|标注|标记|标上|画出)|(?:mark|place|plot|show)\s+(?:the years?\s+)?)/i, '')
    .replace(/(?:标(?:注)?|画|放|排)(?:在|到|成)(?:同一条|一条|这条)?(?:时间线|时间轴|年表)(?:上|中)?$|\s+on (?:a |the )?timeline$/i, '').trim()
  const tokens = data.split(/\s*(?:、|，|,\s*(?:and\s+)?|以及|和|与|\band\b)\s*/i)
  if (tokens.length < 2 || tokens.length > 6 || tokens.some(t => !/^[1-9]\d{2,3}(?:\s*年)?$/.test(t))) return
  const years = tokens.map(t => parseInt(t, 10)).sort((a, b) => a - b)
  if (new Set(years).size !== years.length) return
  const first = years[0]!, span = years.at(-1)! - first
  const parts = [pointer('axis', 5, 35, 95, 35, { look: 'plain', thick: false })]
  const positions = years.map(v => 15 + 70 * (v - first) / span)
  for (const [i, x] of positions.entries()) {
    if (i && x - positions[i - 1]! < 3 || i > 1 && x - positions[i - 2]! < 21) return
    const direction = i % 2 === 0 ? -1 : 1
    parts.push(segment('tick' + i, x, 35, x, 35 + direction * 9), dot('mark' + i, x, 35),
      tag('year' + i, x, 35 + direction * 15, String(years[i]) + (q.zh ? ' 年' : '')))
  }
  return scene(q, q.zh ? '年份 · 按时间间隔标记' : 'Years to scale', parts)
}

export function timeline(q: Sketch): Action | undefined {
  if (!/时间轴|时间线|年表|时间顺序|按先后|事件顺序|\b(?:timeline|chronology|chronological)\b/i.test(q.line)) return
  if (/时态|进行时|完成时|现在完成体|past (?:continuous|perfect|progressive)|present perfect|tense/i.test(q.line)) return tense(q)
  const marks = yearsOnly(q, q.line)
  if (marks) return marks
  const text = subject(q, dates, /这些年份|这几个年份|这些事件|这几件事|上述事件|刚才的日期|\bthese (?:events|dates|years)\b/i)
  if (text) {
    const record = dates.test(q.line) ? text : text.slice(0, -(q.line.length + 1))
    const clauses = [...new Set(record.split(/[。！？\n]/).map(s => s.trim()).filter(Boolean))]
    const years = /这些年份|这几个年份|these years/i.test(q.line) && !/事件|发生|event/i.test(q.line)
    const explicit = years ? yearsOnly(q, record) : chronological(q, clauses.join('。'))
    if (explicit) return explicit
  }
  // 现成档案按史料第一条或指定的日本广播记录开始，不从别的战争、地区或任意年份推断。
  if (!q.models.includes('surrender') || /[:：]|受降|中国战区|苏联|太平洋战场|国民政府|德国单独|(?:\d+(?!\d))\s*(?:月|日)|\b(?:before|after|interval|days|since)\b|之前|以后|之间|相差|相隔|时区|持续|同盟国|意大利/.test(q.line)) return
  if (!/1945.{0,8}(?:投降|二战结束|战败)|(?:投降|二战结束|surrender dates).{0,8}1945|1945 surrender dates/i.test(q.line)) return
  if (/\d/.test(q.line.replace('1945', ''))) return
  return { type: 'physics', id: q.id, model: 'surrender', params: [{ key: 'from', value: /日本|japan/i.test(q.line) ? 2 : 0 }] }
}

/** 该模型是 6 个历史记录点的连线，不能精确还原船的航迹，更不能代替别的地理路线。 */
export function voyage(q: Sketch): PhysicsAction | undefined {
  if (!q.models.includes('voyage') || /精确|坐标|全部港口|实际航迹|距离|航速|等距|现代|哥伦布|郑和|星云|\d|\b(?:exact|actual track|distances?|speed|clouds?)\b/i.test(q.line)) return
  if (!/地图|路线|路径|航线|航程|停靠点|航行记录|\b(?:route|map|voyage|stops?)\b/i.test(q.line)) return
  if (!/麦哲伦|首次环球航行|\b(?:magellan|first circumnavigation)\b/i.test(q.line)) return
  const fleet = /船队|舰队|首次环球航行|fleet|expedition|first circumnavigation/i.test(q.line)
  const person = /本人|个人|只跟着麦哲伦|magellan himself/i.test(q.line)
  if (fleet === person) return
  return { type: 'physics', id: q.id, model: 'voyage', params: [{ key: 'follow', value: person ? 1 : 0 }] }
}

export function distribution(q: Sketch): BarsAction | undefined {
  if (!/柱状图|条形图|柱形图|柱图|bar (?:chart|plot|graph)/i.test(q.line) || /直方|堆叠|分组|累积|占比变化|误差|饼图|增速|负值|增长率|频数密度|双轴|histogram|stacked|grouped|cumulative|negative|error bars/i.test(q.line)) return
  const raw = q.line
    .replace(/^(?:请)?(?:画出?|使用|用)?(?:柱状图|条形图|柱形图|柱图)(?:来)?(?:比较|对比|展示|表示)(?:这|以下)?(?:[两二三四五六七八几各多][个次类项种组班]的?)?(?:结果|频数|次数|数据|数量|人数|类别|得票数|销量)?\s*[：:，,]\s*/, '')
    .replace(/^.*?(?:柱状图|条形图|柱形图|柱图|bar (?:chart|plot|graph))\s*[:：]\s*/i, '')
    .replace(/^(?:请)?(?:把|将|比较|对比|画出|用(?:柱状图|条形图)(?:比较|对比)?)/, '')
    .replace(/(?:画成|用|做成|绘成|画出)?(?:柱状图|条形图|柱形图|柱图)(?:比较|展示|表示)?[。.]?$/, '')
  const items: BarsAction['items'] = []
  const units = new Set<string>()
  for (const piece of raw.split(fields)) {
    if (!piece.trim()) continue
    const part = /^([\p{L}][\p{L}\d ·-]{0,11}?)(?:\s*(?:[:：=]|占|为|有)\s*|\s+)(\d{1,6}(?:\.\d{1,4})?)\s*(%|％|人|票|件|份|次|本|个|人次|kg|km|m|元)?$/u.exec(piece.trim())
    if (!part) return
    const label = part[1]!.trim(), value = Number(part[2])
    if (items.some(item => item.label === label) || /[·-]$|画|图|分别|比较|例子|至少|约|接近|大于|小于|不足|超过|合计|总共|共计|平均|总计|(?:^|\s)(?:total|at least|about|around)\b/i.test(label)) return
    units.add((part[3] ?? '').replace('％', '%'))
    items.push({ label, value })
  }
  if (units.size !== 1 || items.length < 2 || items.length > 8 || items.every(item => !item.value)) return
  const count = q.line.match(/(?:比较|对比|展示|表示)(?:这|以下)?([两二三四五六七八])(?:个|次|类|项|种|组|班)(?:的)?(?:结果|频数|次数|数据|数量|人数|类别|得票数|销量)?\s*[：:，,]/)?.[1]
  if (count && '零一二三四五六七八'.indexOf(count.replace('两', '二')) !== items.length) return
  const unit = [...units][0]!
  if (unit === '%' && (items.some(item => item.value > 100) || /构成|占比|(?:占).+占/.test(q.line) && Math.abs(items.reduce((a, b) => a + b.value, 0) - 100) > 1e-8)) return
  if (/^(?:人|票|件|份|次|本|个|人次)$/.test(unit) && items.some(item => !Number.isInteger(item.value))) return
  return { type: 'bars', id: q.id, items, ...(unit ? { unit } : {}) }
}
