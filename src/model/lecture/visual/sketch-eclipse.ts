import type { SceneAction, ScenePart } from '../scene.js'
import { scene, segment, subject, tag, type Sketch } from './sketch-common.js'

const solar = /日[食蚀]|\bsolar eclipse/i
const lunar = /月[食蚀]|\blunar eclipse/i
const other = /[\d=°]|[日月](?:全|偏|环)[食蚀]|偏食|全食|环食|[本半伪]影|阴影|影锥|锥形|光路|光线|视角|截面|食分|食甚|可见|几时|什么时候|几点|初亏|复圆|发生地|地区|方位|日出|日落|轨道|绕行|公转|自转|周期|月相|角度|倾角|每(?:个|次|逢)|一定|必然|不(?:是|会|在|可能)|距离|直径|半径|大小|比例|过程|动画|地平|变化|太阳系|行星|火星|金星|木星|水星|地月系|凌日|[→←]|按顺序|\b(?:total|partial|annular|shadow|umbra|penumbra|rays?|orbit\w*|phase\w*|equinox|tilt\w*|angle|time|duration|visible|location on Earth|distance|size|radius|scale|always|every|not|never|animate|transit|mars|venus)\b/i

type Body = 'sun' | 'earth' | 'moon'
const names: Record<Body, [string, string]> = { sun: ['太阳', 'Sun'], earth: ['地球', 'Earth'], moon: ['月球', 'Moon'] }
const radius = { sun: 7, earth: 5, moon: 2.4 }

/** 同一视角。保留日、地的位置，月球换到地球另一边。虚线仅示意近共线，不是光束或影锥。 */
function alignment(parts: ScenePart[], sunEclipse: boolean, y: number, zh: boolean) {
  const id = sunEclipse ? 'solar' : 'lunar'
  const x = { sun: 28, earth: 67, moon: sunEclipse ? 47.5 : 86.5 }
  const order: Body[] = sunEclipse ? ['sun', 'moon', 'earth'] : ['sun', 'earth', 'moon']
  parts.push(tag(id, 9, y, sunEclipse ? (zh ? '日食' : 'Solar') : (zh ? '月食' : 'Lunar')))
  for (const [i, body] of order.entries()) {
    const key = id + body
    parts.push({ id: key, is: 'shape', x: x[body], y, r: radius[body],
      ...(body === 'sun' ? { look: 'bright', tone: 'mine' } : body === 'earth' ? { look: 'bright' } : {}) })
    if (body === 'sun') parts.push(segment(id + 'Rays', x.sun, y - 8.7, x.sun, y - 10.4, { about: key, around: 8, tone: 'mine' }))
    const next = order[i + 1]
    if (next) parts.push(segment(id + 'Join' + i, x[body] + (body === 'sun' ? 11.4 : radius[body] + 1.4), y,
      x[next] - radius[next] - 1.4, y, { look: 'ghost' }))
    parts.push(tag(key + 'Name', x[body], y + 14, names[body][zh ? 0 : 1]))
  }
}

export function eclipses(q: Sketch): SceneAction | undefined {
  const source = subject(q, /[日月][食蚀]|\b(?:solar|lunar) eclipse/i, /(?:日地月|日月地|太阳|地球|月球|月亮).{0,24}(?:相对|位置|排列|对齐|顺序|共线)|\b(?:alignment|positions?) of the (?:sun|earth|moon)/i)
  if (!source || other.test(source) || !/位置|相对|关系|排列|排成|共线|直线|对齐|顺序|示意|画|图解|position\w*|relati\w*|alignment|aligned|draw|sketch|diagram/i.test(q.line)) return
  if (/之间|中间|居中|正中|中央|排在|被挡|遮住|挡住|遮挡|不共线|依次|按.{0,12}顺序|在前|在后|先后|从左到右|从右到左|(?:太阳|地球|月球|月亮)\s*[-—–]|\b(?:between|in the middle|in that order|from (?:left|right))\b/i.test(source)) return
  const first = source.search(solar), second = source.search(lunar)
  if (first < 0 && second < 0) return
  const { zh } = q
  const parts: ScenePart[] = [tag('scope', 50, 5, zh ? '近乎共线 · 非等比' : 'Near alignment · sketch')]
  if (first >= 0 && second >= 0) {
    alignment(parts, first < second, 19, zh)
    alignment(parts, first > second, 49, zh)
  } else {
    alignment(parts, first >= 0, 32, zh)
    parts.push(tag('between', 50, 61, first >= 0 ? (zh ? '月球在日地之间' : 'Moon in between') : (zh ? '地球在日月之间' : 'Earth in between')))
  }
  return scene(q, zh ? '食发生时的相对位置' : 'Relative positions at eclipse', parts)
}
