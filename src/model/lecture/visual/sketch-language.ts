import type { Action, DiagramAction, SceneAction } from '../types.js'
import { dot, held, pointer, scene, segment, subject, tag, type Sketch } from './sketch-common.js'

const past = /过去进行时|过去完成时|\bpast (?:continuous|progressive|perfect)\b/i
const present = /现在完成(?:时态?|体)|\bpresent perfect(?: simple)?\b/i

/** 时间参照到现在。上行是已完成事件与现在的联系，下行才是一段延续至今的状态。 */
function presentPerfect(q: Sketch, text: string): SceneAction | undefined {
  if (!present.test(text) || /[“”"‘’'「」\d]|现在完成进行|过去完成|过去时|一般现在|将来|虚拟|条件句|被动|否定|疑问|动词变化|语态|比较|对比|区别|先后|只有|一定|总是|只能|必须|所有|必然|必定|都(?:是|在|要|会|能|表示|结束|持续|已|延续)|无关|没(?:有)?关系|毫无联系|绝对|未必|不能|不会|不是|已经|不再|例句|这句|文中|句中|句子里|多长|多久|持续了|开始于|结束于|起止|日期|昨天|今天|去年|上周|[一两二三四五六七八九十]年|\b(?:continuous|progressive|past perfect|simple past|future|passive|negative|compare|difference|always|only|must|never|not|example|sentence|yesterday|since|already|has|have|had|i|we|they|you|she|he)\b/i.test(text)) return
  const { zh } = q
  const start = 23, now = 80
  return scene(q, zh ? '现在完成时 · 过去与现在的联系' : 'Present perfect · past and now', [
    tag('readings', 50, 5, zh ? '现在完成时 · 两种常见用法' : 'Two common readings'),
    tag('past', 18, 15, zh ? '过去' : 'Past'), tag('now', now, 15, zh ? '现在' : 'Now'),
    segment('pastLine', 9, 24, start, 24, { look: 'faint' }),
    dot('event', start, 24), segment('relevance', start, 24, now, 24, { look: 'ghost' }), dot('eventNow', now, 24),
    tag('occurred', start, 33, zh ? '动作已完成' : 'Action over'),
    tag('link', now, 33, zh ? '与现在有关' : 'Relevant now'),
    segment('earlier', 9, 49, start, 49, { look: 'faint' }),
    dot('began', start, 49), segment('state', start, 49, now, 49, { thick: true, tone: 'mine' }), dot('stateNow', now, 49),
    tag('onset', start, 59, zh ? '状态开始' : 'State starts'), tag('continues', now, 59, zh ? '延续至今' : 'Still true'),
  ])
}

const packet = /\b(?:client|server)\b|客户端|服务器/i

/** 不给时态配编造的钟点。进行时只画一个可见片段，不断言动作何时结束。 */
export function tense(q: Sketch): SceneAction | undefined {
  const ref = /这个时态|这种时态|该时态|this tense/i.test(q.line)
  if (present.test(q.line)) return presentPerfect(q, q.line)
  if (ref && q.context[0] && !held.test(q.context[0]) && present.test(q.context[0]) && !past.test(q.line)) return presentPerfect(q, q.context[0] + '。' + q.line)
  const text = subject(q, past, /这个时态|时态时间线|this tense/i)
  if (!text || /\d|现在完成|将来|过去完成进行|起止|持续了|结束于|否定|假设|虚拟|条件句|时间长度|present perfect|perfect (?:continuous|progressive)|future|hypothetical/i.test(text)) return
  const continuous = /过去进行时|\bpast (?:continuous|progressive)\b/i.test(text)
  if (continuous && /过去完成时|past perfect/i.test(text)) return
  if (/(?<!\w)(?:was|were|had)\b|[“”"'‘’]/i.test(text)) return
  const a = 44, now = 82
  const parts = [
    pointer('axis', 8, 42, 94, 42, { thick: false, look: 'plain' }),
    dot('now', now, 42), tag('today', now, 51, q.zh ? '现在' : 'Now'),
    dot('then', a, 42), tag('past', a, 51, q.zh ? '过去某时' : 'Past reference'),
    segment('ref', a, 24, a, 42, { look: 'ghost' }),
  ]
  if (continuous) {
    parts.push(segment('left', 14, 24, 24, 24, { look: 'ghost' }), segment('ongoing', 24, 24, 64, 24, { thick: true, look: 'bright' }),
      segment('right', 64, 24, 74, 24, { look: 'ghost' }), tag('form', 44, 12, 'was / were + V-ing'),
      tag('detail', 50, 63, q.zh ? '当时正在进行' : 'Ongoing then'))
  } else {
    parts.push(dot('early', 17, 42), segment('lead', 17, 24, 17, 42, { look: 'ghost' }),
      pointer('before', 17, 24, 44, 24, { thick: false, look: 'plain' }),
      tag('form', 32, 12, q.zh ? 'had + 过去分词' : 'had + past participle'), tag('detail', 50, 63, q.zh ? '过去某时之前' : 'Earlier in the past'))
  }
  return scene(q, continuous ? (q.zh ? '过去进行时' : 'Past continuous') : (q.zh ? '过去完成时' : 'Past perfect'), parts)
}

function syntax(q: Sketch, text: string): DiagramAction | undefined {
  if (/从句|宾补|间接宾语|双宾|倒装|语态|被动|系表|否定|疑问|状语|定语|并列|clause|passive|adverb|indirect|complement/i.test(text)) return
  if (/既.+又|其他成分|和.+两句|多句|其他例句/i.test(text)) return
  const example = [...text.matchAll(/(?:“|‘|"|'|「)([^"'“”‘’「」\n]+)(?:”|’|"|'|」)/g)]
  const plain = text.replace(/\bSVO\b/ig, '').replace(/\b(?:subject|verb|object)(?: phrase)?\b/ig, '')
  if (example.length > 1) return
  // 只切结构确定的短句，不把一条动词规则当通用句法分析器。
  let words: string[] | undefined
  if (example.length || /[a-z]/i.test(text.replace(/\b(?:SVO|SV)\b/ig, ''))) {
    const sentence = example[0]?.[1] ?? text.match(/(?:^|[：:，,\s])((?:I|we|they|he|she|you|the \w+|[A-Z][a-z]+)\s+\w+\s+(?:(?:the|an?|my|your|his|her|some)\s+)?\w+)[.!]?(?:$|[，。]|\s*的)/)?.[1]
    if (sentence) {
      const parsed = /^(I|we|they|he|she|you|(?:the|an?) [a-z]+|[A-Z][a-z]+) (love[sd]?|like[sd]?|reads?|see[s]?|saw|eat[s]?|ate|bought|buy[s]?|play[s]?|chase[sd]?|opened|found|made|wrote|drink[s]?|drank|watch(?:es|ed)?) ((?:(?:the|an?|my|your|his|her|some) )?[a-z]+)[.!]?$/i.exec(sentence.trim())
      if (!parsed || /^(?:here|there|well|fast|away|home|often|today|yesterday|tomorrow|again|outside|slowly|quickly|daily|too|together|now|[a-z]+ly)$/i.test(parsed[3]!)) return
      words = parsed.slice(1)
    } else if (!/\bSVO\b/i.test(text) || /[：:，,]|例句|这句|句子中|this sentence|example/i.test(plain)) return
  } else if (/例句|这个句子|这句|[：:]|是.+[谓宾]语/.test(plain)) return
  const [s, v, o] = words ?? []
  const titles = q.zh ? ['句子', '主语', '动词短语', '动词', '宾语'] : ['Sentence', 'Subject', 'Verb phrase', 'Verb', 'Object']
  return { type: 'diagram', id: q.id, nodes: [
    { id: 'root', label: titles[0]!, row: 0, col: 0 }, { id: 's', label: titles[1]!, row: 1, col: 0, value: s },
    { id: 'vp', label: titles[2]!, row: 1, col: 1 }, { id: 'v', label: titles[3]!, row: 2, col: 0, value: v },
    { id: 'o', label: titles[4]!, row: 2, col: 1, value: o },
  ], edges: [{ from: 'root', to: 's' }, { from: 'root', to: 'vp' }, { from: 'vp', to: 'v' }, { from: 'vp', to: 'o' }] }
}

function pp(q: Sketch, text: string): Action | undefined {
  if (!/附着|修饰|挂接|指向|attach|modify|modifies/i.test(text) || /只有一种|只有一个|只能|不可能|并非|唯一正确|only one|cannot modify/i.test(text)) return
  // 提取原句中的观察动作、被看到的人和工具。固定实验只能用于它自己的例句。
  const pattern = /\b(?:I|we|you|she|he|they)\s+((?:saw|see|sees|watched)\s+((?:a|the)\s+(?:man|woman|guide|boy|girl|birdwatcher|sailor|student|teacher)))\s+(with\s+(?:(?:a|the)\s+(?:telescope|spyglass)|(?:the\s+)?binoculars))\b/gi
  const matches = [...text.matchAll(pattern)]
  const given = matches[0]
  if (matches.length > 1 || given && (/\b(?:with|saw)\b/i.test(text.replace(pattern, '')) || /^\s+(?:in|on|by|at|near|from|and|who|that|of|under|through)\b/i.test(text.slice(given.index! + given[0].length)))) return
  const sentence = given?.[0].toLowerCase() === 'i saw a guide with binoculars'
  const action = /修饰(?:动词|动作)|挂(?:到|在)动词|接(?:到|在)动词|作工具|用望远镜看|attach\w* to (?:the )?(?:verb|VP)/i.test(text)
  const noun = /修饰名词|挂(?:到|在)名词|接(?:到|在)名词|向导拿|向导带|attach\w* to (?:the )?(?:noun|NP)/i.test(text)
  if (sentence && action !== noun && !/还是|或者|哪|比较|either|\bor\b/i.test(text)) {
    return { type: 'physics', id: q.id, model: 'attachment', params: [{ key: 'attach', value: action ? 0 : 1 }] }
  }
  if (!/还是|两种|两处|两条|歧义|或者|\bor\b|\bboth\b|\btwo\b|ambigui/i.test(text)) return
  if (!given && /[“”"']|\bwith\b|\b(?:in|on|by) the\b|例句|下句|这句话|如下/i.test(text)) return
  return { type: 'diagram', id: q.id, nodes: [
    { id: 'pp', row: 0, col: 1, label: given ? given[3]! : (q.zh ? '介词短语 PP' : 'PP') },
    { id: 'vp', row: 1, col: 0, label: q.zh ? '动词短语 VP' : 'Verb phrase', ...(given ? { value: given[1]! } : {}) },
    { id: 'np', row: 1, col: 1, label: q.zh ? '名词短语 NP' : 'Noun phrase', ...(given ? { value: given[2]! } : {}) },
  ], edges: [{ from: 'pp', to: 'vp', label: q.zh ? '可能一' : 'Option A' }, { from: 'pp', to: 'np', label: q.zh ? '可能二' : 'Option B' }] }
}

/** 请求与响应共用一条时间轴，明确发送方与接收方。没有时长，也不假设底层传输协议。 */
function request(q: Sketch, text: string): SceneAction | undefined {
  if (!/(?:客户端|client).{0,12}(?:发起|发送|发出|向|sends?|issues?).{0,12}(?:请求|request)/i.test(text)
    || !/(?:服务[器端]|server).{0,12}(?:返回|响应|回复|发回|responds?|returns?|replies|sends?)/i.test(text)) return
  if (/缓存|代理|握手|重试|转发|三次|两次|广播|并发|异步|漏包|超时|路由|DNS|TCP|TLS|\d|\b(?:cache|proxy|retry|forward\w*|multiple|handshake|parallel|timeout)\b/i.test(text)) return
  return scene(q, q.zh ? '客户端和服务器的请求与响应' : 'Client request and server reply', [
    tag('client', 22, 7, q.zh ? '客户端' : 'Client'), tag('server', 78, 7, q.zh ? '服务器' : 'Server'),
    segment('c', 22, 13, 22, 61, { look: 'ghost' }), segment('s', 78, 13, 78, 61, { look: 'ghost' }),
    pointer('request', 22, 24, 78, 30, { look: 'plain', thick: false }), tag('req', 50, 20, q.zh ? '请求' : 'Request'),
    pointer('response', 78, 45, 22, 51, { tone: 'mine', look: 'plain', thick: false }), tag('res', 50, 41, q.zh ? '响应' : 'Response'),
    pointer('time', 9, 15, 9, 58, { look: 'plain', thick: false }), tag('t', 9, 63, 't'),
  ])
}

export function processDiagram(q: Sketch): Action | undefined {
  const text = q.line
  if ((past.test(text) || present.test(text)) && /时间轴|时间线|时间关系|timeline/i.test(text)) return tense(q)
  if (packet.test(text)) return request(q, text)
  if (/介词短语|PP\s*附着|prepositional phrase|\bPP attachment\b|\bI saw a guide with binoculars\b/i.test(text)) {
    const given = subject(q, /\bwith\b|[“”"]|例句为/i, /这(?:句|一例)|这个例子|原句|上句|this (?:sentence|example)/i)
    return pp(q, given ?? text)
  }
  if (/主谓宾|主语.{0,12}谓语.{0,12}宾语|\bSVO\b|subject[ ,–/-]+verb[ ,–/-]+object/i.test(text)) return syntax(q, text)
  if (/\bunlockable\b/i.test(text)) {
    const undo = /先(?:接|加|构成|组成)\s*(?:un-?|unlock)\b|先解锁|un-? first|unlock first/i.test(text)
    const able = /先(?:接|加|构成|组成)\s*(?:-?able|lockable)\b|-?able first|lockable first/i.test(text)
    if (undo !== able) return { type: 'physics', id: q.id, model: 'unlockable', params: [{ key: 'first', value: undo ? 0 : 1 }] }
  }
}
