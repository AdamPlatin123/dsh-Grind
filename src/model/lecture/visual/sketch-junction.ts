import type { SceneAction, ScenePart } from '../scene.js'
import { held, scene, segment, subject, tag, type Sketch } from './sketch-common.js'

const pn = /p\s*[-–－]?\s*n\s*(?:结|junction)|二极管|\bdiode\b/i
const layer = /耗尽(?:层|区|宽度)|空间电荷区|depletion (?:region|layer|zone|width)/i
const forward = /正(?:向偏(?:置|压)?|向电压|偏(?:置|压)?)|顺向偏压|forward[- ](?:bias\w*|voltage)/i
const reverse = /反(?:向偏(?:置|压)?|向电压|偏(?:置|压)?)|逆向偏压|reverse[- ](?:bias\w*|voltage)/i
const narrower = /变窄|收窄|缩窄|收缩|缩小|变薄|变小|减小|减薄|narrow\w*|shrink\w*|thinner|decreas\w*/i
const wider = /变宽|增宽|加宽|展宽|扩展|扩张|变厚|变大|增大|加厚|widen\w*|broaden\w*|thicker|expand\w*|increas\w*/i
const unsupported = /[\d₀-₉=]|[零一二两三四五六七八九十百几半](?:点|毫?伏)|掺杂|浓度|电场|能带|电流|温度|消失|为零|没有|完全导通|反接|颠倒|翻转|调低|调高|减弱|加大|是否|对吗|还是|电势|势垒|扩散|复合|漂移|载流子|空穴|电子|击穿|高注入|电容|发光|齐纳|肖特基|隧穿|异质|光照|分布|曲线|变化率|中性区|厚度比|宽度比|哪[边侧]|各[自侧]|哪一[边侧]|求出|计算|定量|继续|再加|改为|换成|先后|切换|左右两侧|不(?:变|再|会|应|是|一定)|并非|不是|未必|反而|(?:电压|偏压|正偏|反偏)\s*(?:逐渐|不断|继续|稍微)?(?:增大|减小|减弱|升高|降低|变大|变小)|(?:加大|减少|减小|降低|提高|增大).{0,4}(?:偏压|电压|反偏|正偏)|\b(?:not|never|unchanged|instead|disappears?|already|switch\w*|breakdown|field|bands?|carriers?|doping|concentration|charge density|current|built.in|barrier|temperature|capacitance|slope|graph|ratio|calculate|electron\w*|holes?|LED|zener)\b/i

/** Va = Vp − Vn。零偏仍有耗尽区。只比较总宽，不用对称的半宽推断两侧的掺杂。 */
export function junction(q: Sketch): SceneAction | undefined {
  if (!layer.test(q.line)) return
  const direct = forward.test(q.line) || reverse.test(q.line)
  const prior = q.context[0]
  const text = direct ? subject(q, pn, layer) : prior && pn.test(prior) && !held.test(prior) ? prior + '。' + q.line : q.line
  if (!text || !pn.test(text) || unsupported.test(text) || /正反(?:向)?偏|正向和反向|正偏和反偏|forward and reverse/i.test(text)) return
  if (prior && pn.test(prior) && unsupported.test(prior)) return
  const forwardBias = forward.test(text), reverseBias = reverse.test(text)
  if (forwardBias && reverseBias) return
  if (!/宽|窄|厚|薄|变化|收缩|扩展|变大|变小|观察|看|示意|画|比较|width|shrink|narrow|widen|expand|show|draw|compare|observe/i.test(q.line)) return
  // 仅画题面没有另指定左右朝向、且引线极性与偏压一致的常规接法。
  if (/(?:[pn]\s*[区侧端型]?在[左右]|左\s*[np]|右\s*[np]|[np][ -]side on the (?:left|right))/i.test(text)) return
  const contact = /\b([pn])\s*(?:型)?(?:端|区|侧)?\s*(?:连?接(?:到)?|接上|连到|接在|接入|接向|加|为|是)\s*(?:电源的?)?\s*([正负＋+−-])(?:极)?/gi
  const contacts = [...text.matchAll(contact)].map(m => ({ side: m[1]!.toUpperCase(), high: /[正＋+]/.test(m[2]!) }))
  // 不给偏压名称时，必须同时知道两根引线。不能从一个端子的极性猜另一端。
  if (!forwardBias && !reverseBias && new Set(contacts.map(c => c.side)).size !== 2) return
  const pos = forwardBias || !reverseBias && contacts.some(c => c.side === 'P' && c.high)
  if (contacts.some(c => c.high !== (pos === (c.side === 'P')))) return
  if (pos ? wider.test(text) : narrower.test(text)) return
  const rest = text.replace(contact, '').replace(/\bp\s*[-–－]\s*n\s*(?:结|junction)/gi, '')
  if (/正极|负极|接[+＋−-]|[pn]\s*[端侧区].{0,3}(?:高|低|正|负)|[+＋−-]\s*[pn]\b|\b[pn]\s*(?:型)?\s*(?:端|侧|区)?\s*(?:[正负+＋−-]|[高低]电)|\b(?:positive|negative)\b/i.test(rest)) return
  const { zh } = q
  const parts: ScenePart[] = [tag('title', 50, 5, zh ? '耗尽层总宽 · 示意' : 'Depletion width · sketch')]
  const left = pos ? 42 : 27, right = 100 - left
  function row(prefix: string, y: number, x: number, name: string, p: string, n: string) {
    const yLabel = prefix === 'zero' ? y - 8 : y + 8
    parts.push(
      segment(prefix + 'Base', 9, y, 91, y, { look: 'faint' }),
      segment(prefix + 'Band', x, y, 100 - x, y, { tone: 'mine', thick: true }),
      segment(prefix + 'L', x, y - 3, x, y + 3, { tone: 'mine' }),
      segment(prefix + 'R', 100 - x, y - 3, 100 - x, y + 3, { tone: 'mine' }),
      tag(prefix + 'P', 15, yLabel, p), tag(prefix + 'N', 85, yLabel, n), tag(prefix + 'Label', 50, yLabel, name),
    )
  }
  row('zero', 23, 35, zh ? '零偏 W₀' : 'Unbiased W₀', 'P', 'N')
  parts.push(segment('guideL', 35, 26, left, 39, { look: 'ghost' }), segment('guideR', 65, 26, right, 39, { look: 'ghost' }))
  const p = pos ? '+' : '−', n = pos ? '−' : '+'
  row('biased', 42, left, pos ? (zh ? '正偏 W' : 'Forward W') : (zh ? '反偏 W' : 'Reverse W'),
    (zh ? 'P 接 ' : 'P to ') + p, (zh ? 'N 接 ' : 'N to ') + n)
  const change = pos ? (zh ? '变窄' : 'Narrower') : (zh ? '变宽' : 'Wider')
  parts.push(tag('result', 50, 62, change + (pos ? ' · W < W₀' : ' · W > W₀')))
  return scene(q, zh ? 'PN 结 · 同一器件加偏压前后' : 'PN junction before and after bias', parts)
}
