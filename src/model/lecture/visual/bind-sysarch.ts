import { Conditions, none, type Binding } from './bind-core.js'
import { bypassMux } from './bind-sysarch-bypass.js'
import { clockPage } from './bind-sysarch-clock.js'
import { priorityLock } from './bind-sysarch-lock.js'

// One byte is eight bits. Keep case, and do the SI shift before any division by
// eight, so statements like "0.3 ms" and "300 us" agree exactly.
type Kind = 'size' | 'rate' | 'prop'
type Scale = { kind: Kind; exponent: number; factor: number }
function units(s: string): Scale | undefined {
  const u = s.replace(/ /g, '')
  const ms: Record<string, number> = { ms: 0, 毫秒: 0, s: 3, 秒: 3, us: -3, μs: -3, 微秒: -3, ns: -6, 纳秒: -6 }
  if (ms[u] !== undefined) return { kind: 'prop', exponent: ms[u]!, factor: 1 }
  const bits = /^([kKMG千兆]?)(i?)(bytes?|Bytes?|bits?|B|b|字节|比特|位)(\/s|ps|每秒|\/秒)?$/.exec(u)
  if (!bits) return
  const [, prefix, binary, base, rate] = bits
  const bytes = /^(?:[bB]ytes?|B|字节)$/.test(base!)
  // "KB" can mean 1000 or 1024. Only kB and KiB make the distinction here.
  if (binary && (rate || prefix !== 'K' || !bytes) || !binary && prefix === 'K' && bytes) return
  const exponent = binary || !prefix ? 0 : /[kK千]/.test(prefix) ? 3 : /[M兆]/.test(prefix) ? 6 : 9
  if (rate) return { kind: 'rate', exponent: exponent - 6, factor: bytes ? 8 : 1 }
  return { kind: 'size', exponent, factor: binary ? 1024 : bytes ? 1 : 1 / 8 }
}
function converted(raw: string, unit: Scale) {
  const [mantissa, e] = raw.toLowerCase().split('e')
  return Number(`${mantissa}e${Number(e ?? 0) + unit.exponent}`) * unit.factor
}

const netNumber = /(?<![a-zA-Z\d.+\-])((?:[+-] *)?(?:\d+(?:\.\d+)?|\.\d+)(?:[Ee][+-]?\d+)?)/g
const netUnit = /^ *(?:[kKMG千兆]?i? *(?:bytes?|Bytes?|bits?|B|b|字节|比特|位)(?: *\/ *[s秒]|ps|每秒)?|ms|μs|us|ns|s|毫秒|微秒|纳秒|秒)(?![a-zA-Z\d/^])/
const assigned = / *(?:(?:分别|依次|均|各|都)?(?:改为|调到|改成|换成|设置为|等于|为|是|取|=|:)|\b(?:of|to|is|are|at|equals?))? *$/i
function literals(text: string) {
  return [...text.matchAll(netNumber)].map(m => {
    const raw = m[1]!.replace(/ /g, '')
    const left = text.slice(Math.max(0, m.index - 68), m.index).trimEnd()
    const finish = m.index + m[0].length
    const name = netUnit.exec(text.slice(finish, finish + 25))?.[0] ?? ''
    const end = finish + name.length
    const right = text.slice(end, end + 56).trimStart()
    return { raw, name, scale: units(name), left, label: left.replace(assigned, ''), right, start: m.index, end }
  })
}

const mode = /存储(?:并|和|再|式|与|及|[- ])?转发|store[ -]and[ -]forward/i
const train = /(?:连续|接连|背靠背|无间[隔隙]|依次紧接)(?:地|不断地)? *(?:发|传|送|的?分组)|无(?:包间|分组)?间[隔隙]|back[ -]to[ -]back|without (?:any )?gaps?/i
const inLink = /(?:首跳|入口|入链路|第一(?:条链路|段|跳)|第 *1 *(?:条链路|段|跳)|链路 *1|输入(?:链路|端)?|\b(?:input|incoming|ingress|first (?:link|hop)|(?:hop|link) 1))$/i
const outLink = /(?:次跳|出口|出链路|第二(?:条链路|段|跳)|第 *2 *(?:条链路|段|跳)|链路 *2|输出(?:链路|端)?|\b(?:output|outgoing|egress|second (?:link|hop)|(?:hop|link) 2))$/i
const rateName = /(?:传输速率|发送速率|传输率|带宽|速率|比特率|速率值|\b(?:transmission |data |bit )?(?:rates?|speeds?|bandwidths?))$/i
const delayName = /(?:传播(?:时延|延迟|时间|耗时|延时)?|\bpropagation(?: (?:delays?|times?))?)$/i
const bothLinks = /(?:两(?:条链路|段|跳)|[12]、[12]跳|二者|两者|两条|两段链路|进出(?:口)?|入口和出口|输入和输出|(?:\btwo |\bboth )?(?:links|hops)|input and output)$/i
const eachLink = /(?:每(?:一)?(?:跳|段|条链路)|各(?:跳|段|条链路)|\b(?:each|per) (?:hop|link))$/i

function links(c: Conditions, text: string) {
  const list = literals(text)
  for (let i = 0; i < list.length; i++) {
    const a = list[i]!, b = list[i + 1]
    const { raw, left, label, right, scale } = a
    const part = label.split(/[,;。!?\n]/).at(-1)!.trim()
    const next = b && /^(?:,|、|与|和|及|and)$/i.test(text.slice(a.end, b.start).trim()) ? b : undefined
    const pair = next?.scale && (!a.name || scale?.kind === next.scale.kind) ? next.scale : undefined
    const dim = pair?.kind ?? scale?.kind
    const prop = delayName.test(part), rate = rateName.test(part)
    if (scale && /^(?:[+*/×÷±…~–—-]|(?:至|到|或|\bor\b|\bto\b) *[-+]?\d)/i.test(right))
      c.fail('链路条件不能用范围或运算式', 'Expected one link value, not a range or an expression')
    const link = part.replace(prop ? delayName : rateName, '').replace(/(?:的|[:=])$/, '').trim()

    // Packet numbers in questions and "three packets delivered" are not N.
    const sending = !/(?:已|刚|已经|累计)(?:经|连续)?(?:发送|发出|发|传输|传送|送出)$/.test(part) &&
      /(?:发送|发出|发|传输|传送|送出|共|分组数|数据包数|\b(?:sends?|sending|transmits?|transmitting|packet count))$/i.test(part)
    const packet = /^(?:个|份)? *(?:等长的? *)?(?:分组|数据包|包(?!长|含)|packets?\b)/i
    const followingSize = b?.scale?.kind === 'size' && /^(?:个|份)? *(?:等长的? *)?$/.test(text.slice(a.end, b.start).trim()) &&
      /^(?:的? *(?:分组|数据包|包)|packets?\b)/i.test(b.right)
    if (!a.name && (sending && (packet.test(right) || followingSize || /(?:分组数|数据包数|packet count)$/i.test(part)) ||
      /^(?:back[ -]to[ -]back packets?|packets? back[ -]to[ -]back)\b/i.test(right))) {
      c.add('count', Number(raw))
      if (followingSize) c.add('size', converted(b.raw, b.scale!))
      continue
    }
    const length = /(?:每(?:个|一[个份]?)?(?:分组|数据包|包)(?:的)?(?:长度|大小|长|含|有|各含)?|包长|(?:分组|数据包)(?:长度|长|大小)|\b(?:packet (?:length|size)|each packet(?: contains)?|packets? of))$/i.test(part) || /\bpackets? of$/i.test(left)
    if (length || scale?.kind === 'size' && /^(?:each|per packet)\b/i.test(right)) {
      if (scale?.kind === 'size') c.add('size', converted(raw, scale))
      else if (scale) c.fail('包长必须是位数或字节数', 'Packet length must be in bits or bytes')
      else c.incomplete('size')
      continue
    }
    if (dim === 'size') continue

    const group = pair && (rate || prop || bothLinks.test(part)) && !inLink.test(link) && !outLink.test(link)
    const equal = eachLink.test(link) || /(?:均|都|各)(?:为|是|等于)?$/.test(left) ||
      /^(?:per|on each|on both|for each) (?:links?|hops?)\b/i.test(right)
    const one = inLink.test(link) || /\bR1$/i.test(part)
    const two = outLink.test(link) || /\bR2$/i.test(part)
    if (!group && !equal && !one && !two) {
      if (scale?.kind === 'rate') c.incomplete('link order')
      continue
    }
    // A link time alone could be serialization, latency or propagation.
    const kind = prop ? 'prop' : rate || /\bR[12]$/i.test(part) || dim === 'rate' ? 'rate' : undefined
    if (!kind) continue
    const first = kind + 'In', second = kind + 'Out'
    if (dim && dim !== kind) {
      c.fail('链路条件的量纲不符', 'Incompatible link units')
      continue
    }
    if (group) {
      c.add(first, converted(raw, scale ?? pair!))
      c.add(second, converted(next!.raw, pair!))
      i++
    } else {
      const zero = kind === 'prop' && !a.name && Number(raw) === 0
      for (const key of one ? [first] : two ? [second] : [first, second]) {
        if (scale || zero) c.add(key, zero ? 0 : converted(raw, scale!))
        else c.incomplete(key)
      }
    }
  }
}

function ambiguous(c: Conditions) {
  c.reject(/默认|随便取|任意填|选项 *[A-D]|\b(?:defaults?|preset|option [a-d])\b/i,
    '不能把默认值或选项当成条件', 'Defaults and answer options are not givens')
  c.reject(/[±≈≠<>≤≥]|(?:约为|至少|至多|大约|大于|小于|不超过|可选|约) *\d|(?:到|至|或|~|–|—|\bor\b|\bto\b) *[-+]?\d+(?:\.\d+)? *(?:Mb|kHz|ms|B\b)|\b(?:at least|at most|approximately|about) +\d/i,
    '条件没有给出唯一数值', 'Specify one value per input')
}

function packet(c: Conditions) {
  const digits: Record<string, number> = {一:1,两:2,二:2,三:3,四:4,五:5,六:6,七:7,八:8,九:9}
  const text = c.text.replace(/(发送|发出|发|传输|传送|送出|共) *([一两二三四五六七八九])(?= *个)/g,(_,verb,n)=>verb+digits[n])
  if (!/(?:分组|数据包|每包|包长|存储.{0,2}转发|\bpackets?\b|store.and.forward)/i.test(text)) return none()
  links(c, text)
  if (/(?:忽略|不计|不考虑|无)(?:两跳|所有|每跳)?传播(?:时延|时间|延迟|延时)|(?:ignore|neglect|no|zero) propagation (?:times?|delays?)/i.test(text)) {
    c.add('propIn', 0)
    c.add('propOut', 0)
  }
  if (!['count','size','rateIn','rateOut','propIn','propOut'].some(k => c.value(k) !== undefined))
    return c.finish({ count:[1,6,true] })
  ambiguous(c)
  if (!mode.test(text)) c.incomplete('store-and-forward')
  if (c.value('count') !== 1 && !train.test(text)) c.incomplete('back-to-back')
  const rest = text
    .replace(/(?:不计|忽略|无|没有|不考虑)(?:任何)?(?:处理(?:时延|时间|开销|延迟|延时)?|其[他它]流量|背景流量|交叉流量)/g,'')
    .replace(/处理(?:时延|时间|延迟|延时)(?:为|是|=)? *(?:0(?:\.0+)? *(?:ms|s|μs|毫秒|秒)?(?![.\d])|零)/g,'')
    .replace(/(?:no|without|ignore|neglect) (?:other traffic or processing delay|processing delay|other traffic|cross traffic)/gi,'')
  const extra = /直通|切通|非连续|不连续|不采用存储|不存储转发|(?:分组|数据包|发包|包)(?:之间|发送)?间[隔隙]|不等长|重传|额外|另加|另有|净荷|有效载荷|丢包|缓冲区(?:只有|大小)|缓存(?:容量|只能)|流量|处理(?:时延|时间|延迟|开销|延时)/
  const unsupported = /\b(?:cut.through|not back.to.back|(?:without|not) store.and.forward|payload|traffic|processing (?:delay|time)|inter.packet gap|lossy|retransmission)/i
  const topology = /(?:[三四五六七八九十3-9]|\d{2,}) *(?:跳|条链路|段链路)|(?:[两二三四五六七八九十2-9]|\d{2,}) *个?路由器|\b(?:[3-9]|three|four|five)[ -](?:hops?|links?)\b|\b(?:[2-9]|two|three) routers?\b/i
  if (extra.test(rest) || unsupported.test(rest) || topology.test(rest))
    c.fail('只支持等长包连续通过一台存储转发路由器，无额外流量或开销', 'Requires one store-and-forward router, equal packets and no extra traffic or overhead')
  return c.finish({ count:[1,6,true], size:[1,1000000,true], rateIn:[.1,1000], rateOut:[.1,1000], propIn:[0,1000], propOut:[0,1000] })
}

// Decode only literals assigned to a role. The first on-wire byte already
// includes W, so e.g. "first byte 0xA0" is never a 7-bit target address.
const busNumbers = /(?<![\d.a-z])((?:[+-] *)?(?:0x[\da-f]+|\d+(?:\.\d+)?))(?![\da-z]|\.\d)/gi
const addr = /(?:(?:向|往|写到|发往|写往|访问|寻址|目的|发送给|主机指定|控制器指定) *(?:7 *位 *)?(?:地址)?|7 *位地址|\b(?:to |for |send to |write to )?(?:the )?7[ -]bit address|\b(?:write|send) (?:address|to))$/i
const target = /(?:(?:器件|从机|设备|目标)(?:的|实际)?地址|(?:总线上)?(?:只|仅)有(?:地址)?|\b(?:device|target|slave)(?: is)?(?: address)?(?: is| at)?)$/i
const byte = /(?:写(?:入|出)?(?: *[一1] *个?字节)?(?:数据)?|(?:待写|发送|写入的)?数据(?:字节)?|\b(?:data(?: byte)?|writes?(?: one byte)?|send one byte))$/i

function busSettings(c: Conditions) {
  const text = c.text.replace(/七 *位地址/g,'7 位地址')
  if (!/(?:I(?:\^?2|I)C|SCL|7 *位地址|7[ -]bit address)/i.test(text)) return none()
  for (const m of text.matchAll(busNumbers)) {
    const left = text.slice(Math.max(0, m.index - 60), m.index).trimEnd()
    const label = left.replace(/(一个?字节|one byte) *, *$/i, '$1').replace(assigned, '')
    const right = text.slice(m.index + m[0].length, m.index + m[0].length + 45).trimStart()
    if (/^(?:[- ]?bits?\b|位地址|个?字节|[kM]?Hz\b|千赫|[μu]?s\b)/i.test(right)) continue
    const key = target.test(label) ? 'target' : addr.test(label) ? 'address' : byte.test(label) ? 'data' : undefined
    if (!key) continue
    const digits = m[1]!.replace(/ /g,'')
    const alternatives = /^(?:[*/+÷×±–—~-]|(?:至|到|和|或|、|,|\bor\b|\band\b) *(?:0x|[-+]?\d))/i.test(right)
    const unclearRadix = /^(?:[+-]?0x)/i.test(digits) ? !/^0x[\da-f]{1,2}$/i.test(digits) :
      /^0\d/.test(digits) || /十六进制|二进制|\bhex/i.test(left.split(/[,;。!?\n]/).at(-1)!) || /^(?:H\b|十六进制)/i.test(right)
    if (unclearRadix || alternatives) {
      c.fail('只接受明确的七位地址和一个字节数据', 'Use explicit 7-bit addresses and one data byte')
    } else c.add(key, Number(digits))
  }
  // The bus frequency, not the crystal or CPU clock.
  for (const q of c.facts) {
    if (q.dimension !== 'Hz') continue
    const label = q.label.split(/[,;。!?\n]/).at(-1)!.trim()
    if (/晶振|系统|内核|定时器|外设|主频|处理器|\b(?:cpu|system|core|oscillator|processor|crystal|timer|peripheral)\b/i.test(label)) continue
    if (!/(?:I(?:\^?2|I)C(?:总线|主机|时钟|频率|速率)?|主机|总线|SCL(?: *时钟)?|时钟)(?:频率|速率)?(?:以)?$|\b(?:bus(?: speed| frequency)?|SCL(?: frequency)?|clock(?: frequency)?)$/i.test(label) &&
        !/^(?:向|往|an? I(?:\^?2|I)C|I(?:\^?2|I)C|SCL\b)/i.test(q.right) &&
        !/(?:写|地址|byte|address|0x[\da-f]{2})[^\n,。;]{0,32}\bat$/i.test(q.left)) continue
    const hz = c.number('fast','Hz',q)
    if (hz === 100000 || hz === 400000) c.add('fast',Number(hz === 400000))
    else if (hz !== undefined) c.fail('此波形只支持 100 或 400 kHz', 'Only 100 or 400 kHz is supported')
  }

  const reject = /数据(?:字节)?(?:不应答|拒收|无应答|不接收|(?:应答|响应)?(?:为|是|=)? *NACK)|(?:拒收|不接收|不应答)数据|(?:declines?|rejects?|does not accept|NACKs?) (?:the )?data\b|\bdata (?:response )?(?:is )?NACK\b/i
  const accept = /数据(?:字节)?(?:接收|(?:应答|响应)?(?:为|是|=)? *ACK)|(?<!不)(?:接收|接受|应答)数据|地址(?:和|与)数据(?:都|均)?应答|\b(?:accepts?|ACKs?) (?:the )?data\b|\bdata (?:response )?(?:is )?ACK\b/i
  const uncertain = /(?:是否|会不会|能否|未必|不一定|可能|假如|若|如果)[^,。;!?\n]{0,15}(?:接收|拒收|接受|应答)数据|(?:接收|接受|拒收|应答)数据(?:吗|了吗|么|[?])|\b(?:does|will|might|may|would|could|if) [^?!,.;\n]{0,22}\b(?:accepts?|declines?|rejects?) data\b/i
  if (uncertain.test(text)) c.incomplete('accept')
  if (reject.test(text)) c.add('accept', 0)
  if (accept.test(text)) c.add('accept', 1)
  if (['address','target','data','fast'].every(k => c.value(k) === undefined)) return none()
  ambiguous(c)
  if (!/(?:7 *位地址|7[ -]bit address)/i.test(text)) c.incomplete('7-bit address')
  if (!/(?:写(?:入|出|到|往| *[一1] *个?字节| *0x)|\bwrites?\b)/i.test(text)) c.incomplete('write')
  if (!/(?:只|仅)有(?:一个|地址| *0x)|单(?:目标|器件|设备|从机)|(?:一主一从)|\b(?:only|sole|single) (?:target|device|slave)\b/i.test(text))
    c.incomplete('single target')
  const rest = text.replace(/(?:不|无|没有|不使用)(?:时钟拉伸|仲裁|重试)|(?:no|without) (?:clock stretching|arbitration|retries)/gi,'')
  if (/10 *(?:位地址|位寻址|[- ]bit address)|读(?:取|出|操作|方向|字节)|连续写|重复起始|重启条件|低位先|仲裁|拉伸|重试|写(?:入)? *(?:[两二三四五六七八九十多2-9]|\d{2,}) *个?字节|\b(?:read transaction|read from|repeated start|LSB first|arbitration|stretching|retries|(?:two|three|[2-9]) bytes?)\b/i.test(rest))
    c.fail('只支持单次写入一个字节，不含拉伸或仲裁', 'Only one byte write, without stretching or arbitration')
  if (c.value('target') !== undefined && c.value('address') !== undefined) {
    const match = c.value('target') === c.value('address')
    if (match && /地址(?:未应答|不应答|无人应答|无应答| *NACK)|\baddress NACK/i.test(text) ||
        !match && /地址(?:与数据都应答|已应答| *ACK)|应答地址并接收数据|\baddress ACK|acknowledges the address/i.test(text))
      c.fail('地址应答与题设地址不一致', 'Address response contradicts the given addresses')
  }
  return c.finish({address:[8,119,true],target:[8,119,true],data:[0,255,true],accept:[0,1,true],fast:[0,1,true]})
}

export function bind(model: string, text: string): Binding {
  if (!text.trim()) return none()
  if (model === 'bypassmux') return bypassMux(text)
  if (model === 'packettrain') return packet(new Conditions(text))
  if (model === 'prioritylock') return priorityLock(new Conditions(text))
  if (model === 'clockpage') return clockPage(new Conditions(text))
  if (model === 'iicwrite') return busSettings(new Conditions(text))
  return none()
}
