/** 计算机网络：谁跟谁怎么说话、一份数据长什么样、线和空气怎么分着用。 */
import { among, line, neat, num, p, range } from './kit-parts.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

const INT = { step: 1 } as const
type Talk = { readonly who: readonly (readonly [string, string])[]; readonly says: readonly (readonly [number, number, string, string])[] }
/** 每种协议谁先开口、说了什么。`@` 换成这道题里的名字或地址。 */
const TALKS: Readonly<Record<string, Talk & { readonly of: string }>> = {
  dhcp: { of: '192.168.1.20', who: [['刚连上的电脑', 'new laptop'], ['DHCP 服务器', 'DHCP server']], says: [[0, 1, 'Discover：谁能给我地址？（广播）', 'Discover: who has an address? (to all)'], [1, 0, 'Offer：给你 @', 'Offer: take @'], [0, 1, 'Request：我要 @（广播）', 'Request: I take @ (to all)'], [1, 0, 'ACK：归你用了', 'ACK: it is yours']] },
  arp: { of: '192.168.1.1', who: [['电脑 A', 'host A'], ['同一网里的机器', 'the local network']], says: [[0, 1, '谁是 @？（广播）', 'who has @? (to all)'], [1, 0, '@ 是我，MAC 是 …', '@ is me, my MAC is …']] },
  dns: { of: 'www.example.com', who: [['电脑', 'laptop'], ['本地域名服务器', 'local DNS'], ['外面的域名服务器', 'DNS outside']], says: [[0, 1, '查 @', 'find @'], [1, 2, '问根：找谁？', 'root: who knows?'], [2, 1, '去问 .com', 'ask .com'], [1, 2, '问 .com：找谁？', '.com: who knows?'], [2, 1, '去问它自己的', 'ask its own server'], [1, 2, '问它自己的', 'its own server?'], [2, 1, 'IP 地址', 'the IP address'], [1, 0, 'IP 地址', 'the IP address']] },
  http: { of: '/index.html', who: [['浏览器', 'browser'], ['网站服务器', 'web server']], says: [[0, 1, 'GET @', 'GET @'], [1, 0, '200 OK，带上网页', '200 OK with the page']] },
  https: { of: 'www.example.com', who: [['浏览器', 'browser'], ['网站服务器', 'web server']], says: [[0, 1, 'ClientHello：我的临时公钥', 'ClientHello: my one-time public key'], [1, 0, 'ServerHello：我的临时公钥 + 证书', 'ServerHello: my public key + certificate'], [0, 1, '证书没问题，Finished（已加密）', 'certificate is good, Finished (encrypted)'], [1, 0, '从这里起都加密', 'everything is encrypted from here']] },
  smtp: { of: 'bob@example.com', who: [['发信的服务器', 'sending server'], ['收信的服务器', 'receiving server']], says: [[0, 1, 'HELO', 'HELO'], [1, 0, '250 好', '250 OK'], [0, 1, 'MAIL FROM：谁寄的', 'MAIL FROM: the sender'], [0, 1, 'RCPT TO：@', 'RCPT TO: @'], [1, 0, '250 有这个人', '250 OK'], [0, 1, 'DATA：信的内容', 'DATA: the letter'], [1, 0, '250 收下了', '250 accepted']] },
  websocket: { of: '/chat', who: [['浏览器', 'browser'], ['服务器', 'server']], says: [[0, 1, 'GET @，Upgrade: websocket', 'GET @, Upgrade: websocket'], [1, 0, '101 换协议', '101 switching protocols'], [1, 0, '服务器先发一条', 'the server speaks first'], [0, 1, '浏览器也发一条', 'the browser speaks too'], [1, 0, '想发就发，连接一直开着', 'any time, the line stays open']] },
}

type Cell = readonly [string, string, string, number]
/** 一份数据的头部，从左到右从上到下：名字、中文、英文、几位。 */
const FRAMES: Readonly<Record<string, readonly Cell[]>> = {
  tcp: [['source', '源端口', 'source port', 16], ['target', '目的端口', 'destination port', 16], ['seq', '序号', 'sequence number', 32], ['ack', '确认号', 'acknowledgement number', 32], ['offset', '首部长', 'length', 4], ['reserved', '保留', 'unused', 4], ['flags', 'SYN ACK FIN…', 'SYN ACK FIN…', 8], ['window', '窗口', 'window', 16], ['check', '校验和', 'checksum', 16], ['urgent', '紧急指针', 'urgent pointer', 16]],
  udp: [['source', '源端口', 'source port', 16], ['target', '目的端口', 'destination port', 16], ['length', '长度', 'length', 16], ['check', '校验和', 'checksum', 16]],
  ipv4: [['version', '版本', 'ver.', 4], ['head', '首部长', 'length', 4], ['service', '服务类型', 'service', 8], ['total', '总长度', 'total length', 16], ['mark', '标识', 'identification', 16], ['bits', '标志', 'flags', 3], ['offset', '片偏移', 'fragment offset', 13], ['ttl', 'TTL', 'TTL', 8], ['protocol', '协议', 'protocol', 8], ['check', '首部校验和', 'header checksum', 16], ['source', '源 IP 地址', 'source IP address', 32], ['target', '目的 IP 地址', 'destination IP address', 32]],
  ipv6: [['version', '版本', 'ver.', 4], ['service', '流量类别', 'class', 8], ['flow', '流标签', 'flow label', 20], ['total', '有效载荷长度', 'payload length', 16], ['next', '下一个首部', 'next header', 8], ['ttl', '跳数限制', 'hop limit', 8], ['source', '源地址（128 位，占 4 行）', 'source address (128 bits, 4 rows)', 32], ['target', '目的地址（128 位，占 4 行）', 'destination address (128 bits, 4 rows)', 32]],
  ethernet: [['to', '目的\nMAC 6', 'to\nMAC 6', 6], ['from', '源\nMAC 6', 'from\nMAC 6', 6], ['type', '类型\n2', 'type\n2', 4], ['data', '数据\n46～1500', 'data\n46–1500', 11], ['fcs', 'FCS\n4', 'FCS\n4', 5]],
}
const HEADS: Readonly<Record<string, number>> = { tcp: 20, udp: 8, ipv4: 20, ipv6: 40, ethernet: 18 }

/** 模 2 除法：遇到 1 就异或一次除数，最后剩下的几位就是 CRC。 */
export function crcRun(data: string, gen: string): { steps: { at: number; rest: string }[]; rest: string } {
  const bits = [...data + '0'.repeat(gen.length - 1)], steps: { at: number; rest: string }[] = []
  for (let i = 0; i < data.length; i += 1) {
    if (bits[i] !== '1') continue
    for (let j = 0; j < gen.length; j += 1) bits[i + j] = bits[i + j] === gen[j] ? '0' : '1'
    steps.push({ at: i, rest: bits.join('') })
  }
  return { steps, rest: bits.slice(data.length).join('') }
}

/** 一条规则对不对得上这份数据：不写协议或端口就是什么都算。 */
const fits = (rule: string, packet: readonly string[]): boolean => { const want = rule.trim().split(/\s+/).slice(1).filter((one) => !/^(?:any|任何|\*)$/i.test(one)); return want.every((one) => packet.some((has) => has.toLowerCase() === one.toLowerCase())) }
const lets = (rule: string): boolean => /^(?:allow|permit|accept|允许|放行)/i.test(rule.trim())

/** 128 位地址写全，再把每组前面的零和最长的一串全零组省掉。 */
export function shortIpv6(text: string): { full: string[]; cut: string[]; from: number; many: number; short: string } | undefined {
  const halves = text.trim().toLowerCase().split('::')
  if (halves.length > 2 || !/^[0-9a-f:]+$/.test(text.trim().toLowerCase())) return undefined
  const [a, b] = halves.map((one) => (one ? one.split(':') : [])), need = 8 - a!.length - (b?.length ?? 0)
  const full = b ? [...a!, ...Array.from({ length: Math.max(0, need) }, () => '0'), ...b] : a!
  if (full.length !== 8 || full.some((one) => one.length < 1 || one.length > 4) || (b && need < 1)) return undefined
  const cut = full.map((one) => one.replace(/^0+(?=.)/, ''))
  let from = -1, many = 1
  for (let i = 0; i < 8; i += 1) { let n = 0; while (cut[i + n] === '0') n += 1; if (n > many) { from = i; many = n } }
  return { full: full.map((one) => one.padStart(4, '0')), cut, from, many: from < 0 ? 0 : many, short: from < 0 ? cut.join(':') : cut.slice(0, from).join(':') + '::' + cut.slice(from + many).join(':') }
}

const user = (i: number): string => (['blue', 'hot', 'green', 'violet', 'ink'] as const)[i % 5]!

export const TALK: readonly Material[] = [
  material<{ how: string; about: string }>({
    name: 'protocol-talk', title: ['协议对话：一来一回说了什么', 'Who says what in a protocol'], course: 'networks',
    cue: /\bDHCP\b|\bARP\b|地址解析协议|\bDNS\b|域名(?:解析|系统|查询)|\bHTTPS?\b.{0,12}(?:请求|响应|报文|过程|握手|request|response)|\bTLS\b|\bSMTP\b|(?:发|电子)?邮件(?:协议|是怎么)|WebSocket|domain name|address resolution/i,
    shows: 'the messages of one protocol between its two or three sides, one per step, time running down',
    inputs: { how: { value: 'dhcp', pick: Object.keys(TALKS) }, about: { value: '', opt: true, is: 'the address, host name or path this is about' } },
    end: ({ how }) => TALKS[how]!.says.length,
    parts: ({ how, about }, z) => {
      const { who, says, of } = TALKS[how]!, gap = 1.35
      return [p('lanes', 'time', { names: who.map(([cn, en]) => z(cn, en)), end: says.length * gap + 0.9 }), ...says.map(([a, b, cn, en], i) => p('arrow', `m${i}`, { x: a, y: neat(0.45 + i * gap), x2: b, y2: neat(0.45 + i * gap + 0.7), text: z(cn, en).replace('@', about || of), tone: a < b ? 'blue' : 'green', show: i + 1 })),
        p('read', 'count', { is: says.length, text: z('一共几条', 'messages in all'), show: says.length, ask: true })]
    },
  }),
  material<{ how: string }>({
    name: 'packet-fields', title: ['报文头部：每一格放什么', 'What is in a header'], course: 'networks',
    cue: /(?:TCP|UDP|IP|IPv[46]|以太网)\s*(?:报文|数据报|分组|帧|首部|头部)|(?:报文段|数据报|帧)(?:的)?(?:格式|结构|首部)|首部(?:格式|字段)|以太网帧|\bUDP\b|(?:TCP|UDP|IP|IPv[46]|ethernet) (?:header|segment|datagram|frame)|header (?:format|fields)/i,
    shows: 'the header as rows of 32 bits, every field as wide as the bits it takes. Point at a field with focus, such as m.seq or m.ttl',
    inputs: { how: { value: 'tcp', pick: Object.keys(FRAMES) } },
    parts: ({ how }, z) => {
      const W = 8.4, flat = how === 'ethernet', h = flat ? 1.1 : 0.94
      let bit = 0
      const made = FRAMES[how]!.map(([id, cn, en, n], i): Part => { const row = Math.floor(bit / 32), x = (bit % 32 + n / 2) / 32 * W; bit += n; return p('box', id, { x: neat(x), y: neat(-row * h), w: neat(n / 32 * W), h, square: true, text: z(cn, en), fill: true, tone: user(i) }) })
      const rows = Math.ceil(bit / 32)
      return [
        p('space', 'sheet', { x: [-0.1, W + 0.1], y: [neat(-(rows - 1) * h - h / 2 - 0.55), neat(h / 2 + 0.55)] }), ...(flat ? [] : [0, 8, 16, 24, 32].map((b) => p('text', `t${b}`, { x: neat(Math.min(W - 0.16, Math.max(0.1, b / 32 * W))), y: h / 2 + 0.28, text: String(b), tone: 'muted' }))), ...made,
        p('text', 'unit', { x: W / 2, y: neat(-(rows - 1) * h - h / 2 - 0.3), text: flat ? z('数字是几个字节', 'numbers are bytes') : z('一行 32 位，也就是 4 个字节', 'one row is 32 bits, 4 bytes'), tone: 'muted' }),
        p('read', 'size', { is: HEADS[how]!, text: flat ? z('头和尾一共', 'head and tail together') : z('头部最少', 'the header is at least'), unit: z('字节', 'bytes'), ask: true }),
      ]
    },
  }),
  material<{ data: string; gen: string }>({
    name: 'crc-divide', title: ['CRC 校验：除一除，余数就是校验码', 'CRC: the remainder is the check'], course: 'networks',
    cue: /\bCRC\b|循环冗余|生成多项式|模\s*2\s*除|帧检验|cyclic redundancy|generator polynomial/i,
    shows: 'the long division without borrowing, one XOR per step, and the bits that are left: the check sent after the data',
    inputs: { data: { value: '101001', is: 'the data bits, such as "101001"' }, gen: { value: '1101', is: 'the divisor bits; x³+x²+1 is "1101"' } },
    end: ({ data, gen }) => crcRun(data, gen).steps.length,
    check: ({ data, gen }) => (!/^[01]{2,10}$/.test(data) || !data.includes('1') ? 'data is 2 to 10 bits with a 1 in it, such as "101001"' : !/^1[01]{1,5}$/.test(gen) ? 'gen is 2 to 6 bits and starts with 1, such as "1101"' : undefined),
    parts: ({ data, gen }, z) => {
      const { steps, rest } = crcRun(data, gen), n = data.length + gen.length - 1, last = steps.length, step = 0.62, digit = (id: string, x: number, y: number, text: string, more: object): Part => p('text', id, { x, y, text, ...more }), low = -(last * 2) * step
      return [
        p('space', 'sheet', { x: [Math.min(-0.7, (n - 9) / 2), Math.max(n - 0.3, (n + 7) / 2)], y: [low - 1.5, 1.15] }),
        ...[...data + '0'.repeat(gen.length - 1)].map((b, i) => digit(`d${i}`, i, 0, b, { tone: i < data.length ? 'ink' : 'muted' })), p('text', 'head', { x: (n - 1) / 2, y: 0.75, text: z(`数据后面补 ${gen.length - 1} 个 0，除以 ${gen}`, `data and ${gen.length - 1} zeros, divided by ${gen}`), tone: 'muted' }),
        ...steps.flatMap(({ at, rest: now }, k) => { const y = -(k * 2 + 1) * step, final = k + 1 === last; return [
          ...[...gen].map((b, j) => digit(`g${k}_${j}`, at + j, y, b, { tone: 'blue', show: k + 1 })), p('line', `u${k}`, { x: at - 0.4, y: y - step * 0.48, x2: at + gen.length - 0.6, y2: y - step * 0.48, tone: 'muted', show: k + 1 }),
          ...[...now].flatMap((b, j) => (final ? j < data.length : j < steps[k + 1]!.at || j > steps[k + 1]!.at + gen.length - 1) ? [] : [digit(`r${k}_${j}`, j, y - step, b, { tone: final ? 'hot' : 'ink', show: k + 1 })]),
        ] }),
        ...steps.map((_, k) => line(k + 1, (n - 1) / 2, low - 1.05, k + 1 === last ? z(`余数 ${rest}，发出去的是 ${data}${rest}`, `left over ${rest}, so ${data}${rest} is sent`) : z('相同得 0，不同得 1，不借位', 'same gives 0, different gives 1, no borrowing'), k + 1 === last)),
        p('read', 'rest', { ...among(rest, [[...rest].map((b) => (b === '1' ? '0' : '1')).join(''), rest.slice(1) + rest[0]!, '0'.repeat(rest.length)]), text: z('校验码', 'the check bits'), show: last, ask: true }),
      ]
    },
  }),
  material<{ length: number; speed: number; rate: number; late: number }>({
    name: 'cable-clash', title: ['CSMA/CD：两边都发，撞上了多久才知道', 'CSMA/CD: how late a collision is heard'], course: 'networks',
    cue: /CSMA\/CD|碰撞检测|冲突检测|争用期|最短帧长|collision detection|minimum frame/i,
    shows: 'a cable with a station at each end and time running down: A speaks, B starts just before A reaches it, they meet, and A hears it only when the clash has come all the way back. Drag when B starts',
    inputs: { length: num(1000, 10, 10000, ['线有多长', 'cable length'], { step: 10, unit: 'm' }), speed: num(200, 50, 300, ['信号每微秒走', 'signal speed'], { step: 5, unit: 'm/μs', opt: true }), rate: num(10, 1, 10000, ['发送速率', 'data rate'], { step: 1, unit: 'Mbit/s' }), late: num(0.6, 0, 1, ['B 晚多久开口（单程的几成）', 'B starts after (share of one trip)'], { step: 0.05, opt: true }) }, end: 3,
    parts: ({ length, speed, late }, z) => { const tau = length / speed, H = 2.3, hit = (1 + late) / 2; return [
      p('let', 'tau', { is: 'length/speed' }), p('space', 'sheet', { x: [-1.3, 7.3], y: [-2 * H - 0.75, 0.95] }),
      p('text', 'A', { x: 0, y: 0.3, side: 'above', text: 'A', tone: 'ink' }), p('text', 'B', { x: 6, y: 0.3, side: 'above', text: 'B', tone: 'ink' }), p('line', 'cable', { x: 0, y: 0.18, x2: 6, y2: 0.18, tone: 'ink', thick: true }), p('line', 'tA', { x: 0, y: 0, x2: 0, y2: -2 * H - 0.2, tone: 'muted' }), p('line', 'tB', { x: 6, y: 0, x2: 6, y2: -2 * H - 0.2, tone: 'muted' }),
      p('arrow', 'go', { x: 0, y: 0, x2: 6 * hit, y2: -H * hit, tone: 'blue', thick: true, show: 1 }), p('text', 'nGo', { x: -0.1, y: 0, side: 'left', text: z('A 先发', 'A starts'), tone: 'blue', show: 1 }),
      ...(late < 1 ? [p('arrow', 'back', { x: 6, y: -H * late, x2: 6 * hit, y2: -H * hit, tone: 'green', thick: true, show: 2 })] : []), p('dot', 'start', { x: 6, y: `-${H}*late`, tone: 'green', hollow: true, move: ['late'], show: 2 }), p('text', 'nB', { x: 6.1, y: -H * late, side: 'right', text: z('B 也发', 'B starts'), tone: 'green', show: 2 }),
      p('text', 'bang', { x: 6 * hit, y: -H * hit, text: '✕', big: true, tone: 'hot', show: 2 }), p('arrow', 'news', { x: 6 * hit, y: -H * hit, x2: 0, y2: -H * (1 + late), tone: 'hot', dash: true, show: 3 }), p('text', 'nNews', { x: -0.1, y: -H * (1 + late), side: 'left', text: z('A 才知道', 'A hears it'), tone: 'hot', show: 3 }),
      p('read', 'heard', { is: '(1+late)*tau', text: z('A 过了多久才知道', 'A hears it after'), unit: 'μs', show: 3 }), p('read', 'worst', { is: '2*tau', text: z('最久要等（争用期）', 'the longest it can take'), unit: 'μs', show: 3 }), p('read', 'least', { is: '2*tau*rate', text: z('所以一帧最少', 'so a frame is at least'), unit: z('位', 'bits'), show: 3, ask: true }),
    ] },
  }),
  material<{ a: number; b: number; frame: number }>({
    name: 'wait-your-turn', title: ['CSMA/CA：先等一等再说话', 'CSMA/CA: wait before speaking'], course: 'networks',
    cue: /CSMA\/CA|(?:随机)?退避|(?:无线|Wi-?Fi).{0,10}(?:碰撞|冲突|抢|竞争)|\b[DS]IFS\b|collision avoidance|backoff/i,
    shows: 'two phones sharing one channel: each counts down its own random number, the smaller one speaks first, the other stops its count until the channel is free, and the access point answers with an ACK',
    inputs: { a: num(3, 0, 15, ['A 抽到几', "A's number"], INT), b: num(7, 0, 15, ['B 抽到几', "B's number"], INT), frame: num(6, 2, 12, ['一帧占几格', 'slots per frame'], { ...INT, opt: true }) }, end: 3,
    parts: ({ a, b, frame }, z) => {
      const clash = a === b, first = Math.min(a, b), rest = Math.abs(a - b), T1 = 2 + first, ack = T1 + frame + 1, T2 = ack + 1.5 + 2 + rest, W = clash ? T1 + frame + 1 : T2 + frame, k = 9 / W, who = a <= b ? ['A', 'B'] : ['B', 'A'], X = (t: number): number => neat(t * k)
      const bar = (id: string, from: number, to: number, y: number, text: string, tone: string, show: number, fill = true): Part => p('box', id, { x: X((from + to) / 2), y, w: X(to - from), h: 0.62, square: true, text, tone, fill, show })
      return [
        p('space', 'sheet', { x: [-1.35, 9.3], y: [-2.9, 1.5] }), ...[...who, z('路由器', 'AP')].map((name, i) => p('text', `n${i}`, { x: -0.15, y: 1 - i * 1, side: 'left', text: name, tone: 'ink' })), ...range(3).map((i) => p('line', `l${i}`, { x: 0, y: 1 - i - 0.31, x2: 9, y2: 1 - i - 0.31, tone: 'muted' })),
        ...[0, 1].map((i) => bar(`d${i}`, 0, 2, 1 - i, '', 'muted', 1, false)), ...(first ? [0, 1].map((i) => bar(`c${i}`, 2, T1, 1 - i, String(first), 'violet', 1)) : []),
        bar('f0', T1, T1 + frame, 1, z('数据', 'data'), 'blue', 2), ...(clash ? [bar('f1', T1, T1 + frame, 0, z('数据', 'data'), 'hot', 2)] : [bar('ack', ack, ack + 1.5, -1, 'ACK', 'green', 2), bar('e0', ack + 1.5, ack + 3.5, 0, '', 'muted', 3, false), bar('e1', ack + 3.5, T2, 0, String(rest), 'violet', 3), bar('f1', T2, T2 + frame, 0, z('数据', 'data'), 'blue', 3)]),
        line(0, 4, -2.3, z('都想发，信道正好空了', 'both want to send, the channel is free')), line(1, 4, -2.3, clash ? z(`两边都数 ${first} 格`, `both count ${first} slots`) : z(`空了先等一会儿（DIFS），再各数各的`, `free: wait one DIFS, then count down`)), line(2, 4, -2.3, clash ? z('同时数到 0，撞了，没有 ACK', 'both reach 0 together: a clash, no ACK') : z(`${who[0]} 先到 0 先发，${who[1]} 停住，还剩 ${rest}`, `${who[0]} gets to 0 and sends, ${who[1]} stops at ${rest}`), clash),
        line(3, 4, -2.3, clash ? z('没等到 ACK：换大一点的范围重新抽', 'no ACK: draw again from a wider range') : z(`空了再接着数 ${rest} 格，轮到 ${who[1]}`, `free again: ${rest} more, then ${who[1]}`), true),
        p('read', 'first', { is: clash ? 2 : a < b ? 0 : 1, text: z('谁先发', 'who speaks first'), options: ['A', 'B', z('同时，撞了', 'both: a clash')], show: 2, ask: true }),
      ]
    },
  }),
  material<{ how: string; users: number }>({
    name: 'share-line', title: ['复用：一条线几个人一起用', 'Sharing one line'], course: 'networks',
    cue: /(?:频分|时分|码分|波分|正交频分)(?:复用|多路|多址)|多路复用|复用(?:方式|技术)|信道划分|\b(?:FDM|TDM|CDM|WDM|FDMA|TDMA|CDMA|OFDMA?)\b|multiplexing/i,
    shows: 'time across and frequency up, one colour per user: cut by frequency, cut by time, or everyone at once told apart by a code',
    inputs: { how: { value: 'fdm', pick: ['fdm', 'tdm', 'cdm', 'wdm'] }, users: num(4, 2, 4, ['几个人', 'users'], { ...INT, opt: true }) },
    parts: ({ how, users }, z) => {
      const W = 7.2, H = 3.6, names = ['A', 'B', 'C', 'D'], n = users, by = how === 'tdm' ? 'time' : how === 'cdm' ? 'code' : 'band'
      const made = by === 'band' ? range(n).map((i) => p('box', `b${i}`, { x: W / 2, y: neat((i + 0.5) * H / n), w: W, h: neat(H / n * 0.84), square: true, text: how === 'wdm' ? z(`${names[i]}：第 ${i + 1} 种颜色的光`, `${names[i]}: light colour ${i + 1}`) : z(`${names[i]}：自己的频段`, `${names[i]}: its own band`), fill: true, tone: user(i) }))
        : by === 'time' ? range(n * 2).map((i) => p('box', `b${i}`, { x: neat((i + 0.5) * W / (n * 2)), y: H / 2, w: neat(W / (n * 2) * 0.92), h: H, square: true, text: names[i % n]!, fill: true, tone: user(i % n) }))
          : range(n).map((i) => p('box', `b${i}`, { x: W / 2 + (i - (n - 1) / 2) * 0.26, y: H / 2 + (i - (n - 1) / 2) * 0.3, w: W - 1, h: H - 1, square: true, tone: user(i), text: i === n - 1 ? z('时间、频率都一样，\n各用各的码', 'same time, same band,\neach with its own code') : '' }))
      return [
        p('space', 'sheet', { x: [-0.9, W + 0.9], y: [-0.85, H + 0.6] }), ...made, p('arrow', 'time', { x: 0, y: -0.15, x2: W + 0.5, y2: -0.15, tone: 'ink' }), p('text', 'nt', { x: W - 0.2, y: -0.2, side: 'below', text: z('时间', 'time'), tone: 'ink' }), p('arrow', 'freq', { x: -0.15, y: 0, x2: -0.15, y2: H + 0.45, tone: 'ink' }), p('text', 'nf', { x: -0.3, y: H + 0.35, side: 'right', text: how === 'wdm' ? z('波长', 'wavelength') : z('频率', 'frequency'), tone: 'ink' }),
        p('read', 'share', { is: by === 'code' ? 2 : by === 'time' ? 1 : 0, text: z('大家错开的是', 'they are kept apart by'), options: [how === 'wdm' ? z('波长', 'wavelength') : z('频率', 'frequency'), z('时间', 'time'), z('编码', 'code')], ask: true }),
      ]
    },
  }),
  material<{ B: number; snr: number; levels: number }>({
    name: 'channel-limit', title: ['一条信道最快能传多快', 'How fast a channel can go'], course: 'networks',
    cue: /香农|奈奎斯特(?:定理|准则|极限)|奈氏准则|信噪比.{0,14}(?:容量|速率|极限|带宽)|信道容量|极限(?:速率|传输)|Shannon|Nyquist (?:limit|rate|bit rate)|channel capacity/i,
    shows: 'the Shannon limit rising with the signal-to-noise ratio, and the flat Nyquist line that the number of signal levels gives. The lower one counts. Drag the ratio',
    inputs: { B: num(3, 0.1, 1000, ['带宽', 'bandwidth'], { step: 0.1, unit: 'kHz' }), snr: num(30, 0, 60, ['信噪比', 'signal to noise'], { step: 1, unit: 'dB' }), levels: num(16, 2, 1024, ['一个码元有几种电平', 'signal levels'], { step: 1, opt: true, unsaid: Number.NaN }) },
    parts: ({ B, levels }, z) => { const flat = Number.isFinite(levels), top = Math.max(B * Math.log2(1 + 1e6) * 1.05, flat ? Math.min(2 * B * Math.log2(levels) * 1.1, B * 24) : 0); return [
      p('axes', 'plane', { x: [0, 64], y: [0, neat(top)], xLabel: z('信噪比 / dB', 'signal to noise / dB'), yLabel: 'kbit/s' }), p('curve', 'shannon', { y: 'B*log2(1+10^(x/10))', from: 0, to: 62, tone: 'blue', thick: true }), p('text', 'nS', { x: 50, y: neat(B * 50 / 3.0103), side: 'left', text: z('香农', 'Shannon'), tone: 'blue' }),
      ...(flat ? [p('line', 'nyquist', { x: 0, y: '2*B*log2(levels)', x2: 62, y2: '2*B*log2(levels)', tone: 'green', thick: true }), p('text', 'nN', { x: 2, y: '2*B*log2(levels)', side: 'right', text: z('奈奎斯特', 'Nyquist'), tone: 'green' })] : []), p('dot', 'at', { x: 'snr', y: 'B*log2(1+10^(snr/10))', tone: 'hot', move: ['snr'] }),
      p('read', 'C', { is: 'B*log2(1+10^(snr/10))', text: z('香农极限', 'Shannon limit'), unit: 'kbit/s', ask: true }), ...(flat ? [p('read', 'N', { is: '2*B*log2(levels)', text: z('奈奎斯特极限', 'Nyquist limit'), unit: 'kbit/s' }), p('read', 'best', { is: 'min(B*log2(1+10^(snr/10)),2*B*log2(levels))', text: z('两个里小的才算数', 'the smaller one counts'), unit: 'kbit/s' })] : []),
    ] },
  }),
  material<{ rules: string[]; packet: string }>({
    name: 'firewall-rules', title: ['防火墙：从上往下，对上哪条就按哪条', 'A firewall reads from the top'], course: 'networks',
    cue: /防火墙|访问控制(?:列表|表)|\bACL\b|包过滤|安全组|firewall|access control list|packet filter/i,
    shows: 'the list of rules and one packet tried against them from the top, one rule per step; the first that fits decides, the rest are never read',
    inputs: { rules: { value: ['allow tcp 443', 'deny tcp 22', 'allow tcp any', 'deny any'], most: 6, is: 'rules from the top, such as "allow tcp 443", "deny any"' }, packet: { value: 'tcp 22', is: 'the packet, such as "tcp 22"' } },
    end: ({ rules, packet }) => { const at = rules.findIndex((one) => fits(one, packet.split(/\s+/))); return at < 0 ? rules.length : at + 1 },
    check: ({ rules }) => { const odd = rules.find((one) => !/^\s*(?:allow|permit|accept|deny|drop|reject|允许|放行|拒绝|丢弃)\b/i.test(one) && !/^\s*(?:允许|放行|拒绝|丢弃)/.test(one)); return odd ? `"${odd}" has to start with allow or deny` : undefined },
    parts: ({ rules, packet }, z) => {
      const words = packet.split(/\s+/), at = rules.findIndex((one) => fits(one, words)), last = at < 0 ? rules.length : at + 1, pass = at >= 0 && lets(rules[at]!), n = rules.length, step = 0.95
      return [
        p('space', 'sheet', { x: [-3.1, 5.2], y: [-(n - 1) * step - 1.55, 1.1] }), p('text', 'head', { x: 1.9, y: 0.75, text: z('规则，从上往下看', 'rules, from the top'), tone: 'muted' }),
        ...rules.flatMap((one, i) => [p('box', `r${i}`, { x: 1.9, y: -i * step, w: 4.6, h: 0.72, text: `${i + 1}   ${one}`, tone: i > at && at >= 0 ? 'muted' : 'blue' }), ...(i < last ? [p('box', `s${i}`, { x: 1.9, y: -i * step, w: 4.6, h: 0.72, text: `${i + 1}   ${one}`, tone: i === at ? (pass ? 'green' : 'hot') : 'blue', fill: i === at, show: i + 1 }), p('text', `m${i}`, { x: 4.3, y: -i * step, side: 'right', text: i === at ? '✓' : '✗', big: true, tone: i === at ? (pass ? 'green' : 'hot') : 'muted', show: i + 1 }), p('box', `p${i}`, { x: -1.85, y: -i * step, w: 1.9, h: 0.72, text: packet, tone: 'violet', fill: true, show: i + 1, ...(i + 1 === last ? {} : { hide: i + 2 }) })] : [])]),
        p('box', 'start', { x: -1.85, y: 0, w: 1.9, h: 0.72, text: packet, tone: 'violet', fill: true, hide: 1 }),
        ...range(last).map((i) => line(i + 1, 1, -(n - 1) * step - 1.05, i === at ? z(`第 ${i + 1} 条对上了，${pass ? '放行' : '拦下'}，后面不看了`, `rule ${i + 1} fits: ${pass ? 'let through' : 'dropped'}, the rest are not read`) : z(`第 ${i + 1} 条对不上，看下一条`, `rule ${i + 1} does not fit, next`), i + 1 === last)),
        p('read', 'out', { is: pass ? 1 : 0, text: z('这份数据', 'this packet is'), options: at < 0 ? [z('一条都没对上，按默认拦下', 'not matched: dropped by default'), z('放行', 'let through')] : z('拦下|放行', 'dropped|let through').split('|'), show: last, ask: true }),
      ]
    },
  }),
  material<{ inside: string[]; outside: string[] }>({
    name: 'tunnel-wrap', title: ['VPN：信封外面再套一个信封', 'VPN: an envelope in an envelope'], course: 'networks',
    cue: /\bVPN\b|虚拟专用网|隧道(?:技术|协议|模式)|\bIPsec\b|\bWireGuard\b|virtual private network|tunnel(?:ing|led| mode)/i,
    shows: 'a packet between two private addresses: it is encrypted whole, gets a new outer header with public addresses, crosses the internet, and is opened at the other gateway',
    inputs: { inside: { value: ['10.0.1.5', '10.0.2.8'], most: 2, opt: true, is: 'private from and to' }, outside: { value: ['203.0.113.1', '198.51.100.7'], most: 2, opt: true, is: 'public addresses of the two gateways' } }, end: 3,
    check: ({ inside, outside }) => (inside.length !== 2 || outside.length !== 2 ? 'inside and outside are two addresses each' : undefined),
    parts: ({ inside, outside }, z) => [
      p('space', 'sheet', { x: [-4.7, 4.7], y: [-1.9, 2.3] }),
      p('box', 'head', { x: -0.3, y: 0, w: 2.9, h: 1, square: true, text: `${inside[0]}\n→ ${inside[1]}`, fill: true, tone: 'blue', hide: 1 }), p('box', 'data', { x: 2.35, y: 0, w: 2.4, h: 1, square: true, text: z('要送的内容', 'the message'), fill: true, tone: 'green', hide: 1 }),
      p('box', 'locked', { x: 1.3, y: 0, w: 4.8, h: 1, square: true, text: z('整个加密，\n外面看不懂', 'all encrypted,\nunreadable outside'), fill: true, tone: 'muted', show: 1, hide: 3 }), p('box', 'outer', { x: -2.9, y: 0, w: 3.5, h: 1, square: true, text: `${outside[0]}\n→ ${outside[1]}`, fill: true, tone: 'hot', show: 2, hide: 3 }),
      p('box', 'head2', { x: -0.3, y: 0, w: 2.9, h: 1, square: true, text: `${inside[0]}\n→ ${inside[1]}`, fill: true, tone: 'blue', show: 3 }), p('box', 'data2', { x: 2.35, y: 0, w: 2.4, h: 1, square: true, text: z('要送的内容', 'the message'), fill: true, tone: 'green', show: 3 }),
      p('text', 'where', { x: 0, y: 1.6, text: z('公司里的电脑发出来', 'leaves a machine in the office'), tone: 'ink', hide: 1 }), p('text', 'where1', { x: 0, y: 1.6, text: z('到了公司的出口，先加密', 'at the office gateway: encrypt'), tone: 'ink', show: 1, hide: 2 }), p('text', 'where2', { x: 0, y: 1.6, text: z('套上两个出口的公网地址，过互联网', 'wrapped with the public addresses, over the internet'), tone: 'ink', show: 2, hide: 3 }), p('text', 'where3', { x: 0, y: 1.6, text: z('对面的出口拆开，送到里面那台', 'the other gateway unwraps and delivers it'), tone: 'ink', show: 3 }),
      p('read', 'seen', { is: 1, text: z('路上的人看得到的地址', 'addresses seen on the way'), options: [z('里面那对', 'the inner pair'), z('外面那对', 'the outer pair')], show: 2, ask: true }),
    ],
  }),
  material<{ address: string }>({
    name: 'ipv6-short', title: ['IPv6 地址怎么缩写', 'Shortening an IPv6 address'], course: 'networks',
    cue: /\bIPv6\b.{0,12}(?:地址|缩写|压缩|表示|写法|address|notation)|零压缩|冒号十六进制|zero compression/i,
    shows: 'the eight groups of an IPv6 address: first the zeros in front of each group go, then the longest run of zero groups becomes ::',
    inputs: { address: { value: '2001:0db8:0000:0000:0000:ff00:0042:8329', is: 'the address, full or short' } }, end: 2,
    check: ({ address }) => (shortIpv6(address) ? undefined : 'address needs eight groups of up to four hex digits, or one ::'),
    parts: ({ address }, z) => {
      const { full, cut, from, many, short } = shortIpv6(address)!, gone = (i: number): boolean => from >= 0 && i >= from && i < from + many, x = (i: number): number => (i % 4) * 1.95, y = (i: number): number => -Math.floor(i / 4) * 1.15
      const row = (id: string, words: readonly string[], show: number, hide: number | undefined, tone: (i: number) => string): Part[] => words.map((one, i) => p('box', `${id}${i}`, { x: x(i), y: y(i), w: 1.7, h: 0.85, square: true, text: one, tone: tone(i), fill: tone(i) !== 'muted', show, ...(hide === undefined ? {} : { hide }) }))
      return [
        p('space', 'sheet', { x: [-1.3, 7.2], y: [-3.1, 0.75] }), ...row('a', full, 0, 1, () => 'blue'), ...row('b', cut, 1, 2, (i) => (cut[i] === full[i] ? 'blue' : 'green')), ...row('c', cut.map((one, i) => (gone(i) ? '' : one)), 2, undefined, (i) => (gone(i) ? 'muted' : 'blue')),
        line(0, 2.9, -2.25, z('写全：8 组，每组 4 位十六进制', 'in full: 8 groups of 4 hex digits')), line(1, 2.9, -2.25, z('每组前面的 0 不写', 'drop the zeros in front')), p('text', 'short', { x: 2.9, y: -2.25, text: short, big: true, tone: 'hot', show: 2, secret: true }),
        p('text', 'why', { x: 2.9, y: -2.8, text: from < 0 ? z('没有连着的全零组，不能再省', 'no run of zero groups, so that is all') : z(`连着的 ${many} 组零写成 ::，只能用一次`, `${many} zero groups in a row become ::, once only`), tone: 'muted', show: 2 }),
        p('read', 'many', { is: many, text: z(':: 代替了几组零', 'zero groups behind ::'), show: 2, ask: true }),
      ]
    },
  }),
  material<{ ports: string[]; names: string[]; to: string }>({
    name: 'port-doors', title: ['端口：数据到了电脑，交给哪个程序', 'Ports: which program gets it'], course: 'networks',
    cue: /端口(?:号)?(?!.{0,6}(?:网络|参数))|套接字|(?:多路)?分用|\bsocket\b|port numbers?|demultiplex|\blisten(?:s|ing)? on\b/i,
    shows: 'one machine with its programs, each behind the port it listens on. The segment goes to the program whose number it carries; nobody there, and it is turned away',
    inputs: { ports: { value: ['80', '443', '22'], most: 5, is: 'ports that somebody listens on' }, names: { value: ['网站', '加密网站', '远程登录'], en: ['web', 'secure web', 'ssh'], most: 5, is: 'the program behind each' }, to: { value: '443', is: 'destination port of the segment' } }, end: 1,
    check: ({ ports, names }) => (ports.length !== names.length ? 'ports and names have one entry each' : new Set(ports).size !== ports.length ? 'every port belongs to one program' : undefined),
    parts: ({ ports, names, to }, z) => {
      const at = ports.indexOf(to), n = ports.length, y = (i: number): number => neat((n - 1) / 2 * 1.05 - i * 1.05), edge0 = (n - 1) / 2 * 1.05 + 0.75
      return [
        p('space', 'sheet', { x: [-4.6, 4.6], y: [-edge0 - 0.9, edge0 + 0.65] }), p('box', 'host', { x: 1.9, y: 0, w: 5, h: edge0 * 2, square: true, tone: 'ink' }), p('text', 'nHost', { x: 1.9, y: edge0 + 0.05, side: 'above', text: z('同一台电脑，同一个 IP 地址', 'one machine, one IP address'), tone: 'muted' }),
        ...ports.flatMap((port, i) => [p('box', `d${i}`, { x: 0.15, y: y(i), w: 1.15, h: 0.7, square: true, text: port, tone: 'violet' }), p('box', `p${i}`, { x: 2.65, y: y(i), w: 2.9, h: 0.7, text: names[i]!, tone: 'blue', fill: true })]),
        p('box', 'seg', { x: -3.3, y: at < 0 ? 0 : y(at), w: 2, h: 0.72, square: true, text: z(`找 ${to}`, `to ${to}`), tone: 'hot', fill: true }),
        ...(at < 0 ? [p('arrow', 'go', { x: -2.25, y: 0, x2: -0.65, y2: 0, tone: 'hot', lost: true, show: 1 })] : [p('arrow', 'go', { x: -2.25, y: y(at), x2: -0.45, y2: y(at), tone: 'hot', thick: true, show: 1 }), p('arrow', 'in', { x: 0.75, y: y(at), x2: 1.18, y2: y(at), tone: 'hot', thick: true, show: 1 }), p('box', 'got', { x: 2.65, y: y(at), w: 2.9, h: 0.7, text: names[at]!, tone: 'hot', fill: true, show: 1 })]),
        line(1, 0, -edge0 - 0.5, at < 0 ? z(`${to} 没有程序在听，退回去`, `nobody listens on ${to}: turned away`) : z(`${to} 是「${names[at]!}」在听，交给它`, `${names[at]!} listens on ${to}, so it gets it`), true),
        p('read', 'who', { is: at < 0 ? n : at, text: z('交给谁', 'who gets it'), options: [...names, z('没人接', 'nobody')], show: 1, ask: true }),
      ]
    },
  }),
]
