/** 计算机里面还缺的几样：管程、SPOOLing、开机、驱动分层、链路状态、总线、运算器、多周期、微程序。 */
import { badLink, edge, linksOf, ring, web, type Link } from './kit-links.js'
import { line, neat, num, p, range, said } from './kit-parts.js'
import { only, tidy, type More } from './kit-sketch.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

const INT = { step: 1 } as const
const slab = (id: string, x: number, y: number, w: number, h: number, text: string, tone: string, more: More = {}): Part => p('box', id, { x: neat(x), y: neat(y), w: neat(w), h: neat(h), square: true, ...(text ? { text } : {}), tone, ...more })

interface Room { full: number; eat: string[]; fill: string[]; who: string; did: number; woke: string | undefined }
/** 管程里一次只有一个人：空了就等“有货”，满了就等“有空位”。做成一件事就叫醒对面等着的第一个。 */
export function roomRun(events: readonly string[], size: number): Room[] | string {
  let now: Room = { full: 0, eat: [], fill: [], who: '', did: 0, woke: undefined }; const out = [now]
  for (const one of events) {
    const m = /^(put|get)\s+(\S{1,4})$/i.exec(one.trim()); if (!m) return `cannot read "${one}": write "put P1" or "get C1"`
    const put = m[1]!.toLowerCase() === 'put', who = m[2]!; let { full, eat, fill } = now; let woke: string | undefined, did = put ? 1 : 2
    if ([...eat, ...fill].includes(who)) return `${who} is still asleep in a queue: it cannot act again until it is woken`
    if (put && full >= size) { fill = [...fill, who]; did = 3 } else if (!put && full <= 0) { eat = [...eat, who]; did = 4 } else { full += put ? 1 : -1; if (put && eat.length) { woke = eat[0]; eat = eat.slice(1); full -= 1 } else if (!put && fill.length) { woke = fill[0]; fill = fill.slice(1); full += 1 } }
    now = { full, eat, fill, who, did, woke }; out.push(now)
  }
  return out
}
const BOOT = [['通电，CPU 从固定地址开始跑', 'power on: CPU starts at a fixed place', '主板芯片', 'ROM chip', '固件', 'firmware'], ['自检：内存、键盘、硬盘都在吗', 'self-test: memory, keyboard, disk', '主板芯片', 'ROM chip', '自检', 'self-test'], ['按顺序找能启动的盘，读引导程序', 'find a boot disk, read its loader', '硬盘开头', 'disk start', '引导程序', 'loader'], ['引导程序把内核搬进内存', 'the loader copies the kernel in', '硬盘→内存', 'disk → RAM', '内核', 'kernel'], ['内核认设备、开中断、管内存', 'kernel sets up devices and memory', '内存', 'RAM', '初始化', 'set-up'], ['起第一个进程，它再起别的', 'first process starts the rest', '内存', 'RAM', '1 号进程', 'process 1']] as const
const LAYERS = [['用户程序', 'user program'], ['和设备无关的一层', 'common layer'], ['设备驱动程序', 'device driver'], ['中断处理', 'interrupt handler'], ['硬件', 'hardware']] as const
const DRIVE = [[0, '程序说：读一块', 'the program asks: read a block'], [1, '查权限、查缓存、排队', 'check rights, cache, queue'], [2, '翻成这台设备的命令', 'turn it into this device’s orders'], [4, '设备自己干，CPU 去忙别的', 'device works, CPU does other jobs'], [3, '干完了，打断 CPU', 'done: it interrupts the CPU'], [0, '数据交回程序，叫醒它', 'data goes back, program wakes']] as const
/** 多周期：每条指令按拍用到的部件（0 存储器、1 寄存器、2 运算器）。 */
const BEATS: Readonly<Record<string, readonly (readonly [number, string, string])[]>> = { lw: [[0, '取指', 'IF'], [1, '译码', 'ID'], [2, '算地址', 'EX'], [0, '读数', 'MEM'], [1, '写回', 'WB']], sw: [[0, '取指', 'IF'], [1, '译码', 'ID'], [2, '算地址', 'EX'], [0, '存数', 'MEM']], add: [[0, '取指', 'IF'], [1, '译码', 'ID'], [2, '相加', 'EX'], [1, '写回', 'WB']], beq: [[0, '取指', 'IF'], [1, '译码', 'ID'], [2, '比较', 'EX']], j: [[0, '取指', 'IF'], [1, '译码', 'ID'], [2, '换地址', 'EX']] }
const BEAT: Readonly<Record<string, string>> = { IF: 'fetch', ID: 'decode', EX: 'work out', MEM: 'memory', WB: 'write back' }
const MICRO: Readonly<Record<string, readonly (readonly [string, string, string])[]>> = { LOAD: [['Ad(IR)→MAR', '把地址送出去', 'send the address'], ['M(MAR)→MDR', '从内存读数', 'read the memory'], ['MDR→AC', '放进累加器', 'put it in AC']], ADD: [['Ad(IR)→MAR', '把地址送出去', 'send the address'], ['M(MAR)→MDR', '从内存读数', 'read the memory'], ['AC+MDR→AC', '加到累加器上', 'add it to AC']], STORE: [['Ad(IR)→MAR', '把地址送出去', 'send the address'], ['AC→MDR', '把数放好', 'put the number ready'], ['MDR→M(MAR)', '写进内存', 'write the memory']] }
const FETCH = [['PC→MAR', '送指令地址', 'send its address'], ['M(MAR)→MDR', '读指令，PC 加 1', 'read it, PC + 1'], ['MDR→IR', '放进 IR，看是哪条', 'into IR: which one?']] as const
const BUS = [['想用总线的先申请（BR）', 'whoever wants the bus asks (BR)'], ['仲裁器只准一个（BG）', 'the arbiter lets one have it (BG)'], ['主设备送地址，大家都听，只有一个认', 'it sends an address; one answers'], ['数据走过来，用完就放开', 'the data crosses, then it lets go']] as const

/** 从一台路由器出发的最短路：多远、从哪台过来、第一步走谁。 */
export function pathsFrom(root: string, names: readonly string[], links: readonly Link[]): Map<string, { far: number; from: string; hop: string }> {
  const far = new Map(names.map((n) => [n, n === root ? 0 : Infinity])), from = new Map<string, string>(), left = new Set(names), out = new Map<string, { far: number; from: string; hop: string }>()
  while (left.size) {
    const near = [...left].reduce((a, b) => (far.get(b)! < far.get(a)! ? b : a)); left.delete(near)
    if (near !== root) { const up = from.get(near) ?? root; out.set(near, { far: far.get(near)!, from: up, hop: up === root ? near : out.get(up)!.hop }) }
    for (const { a, b, w } of links) for (const [x, y] of [[a, b], [b, a]] as const) if (x === near && left.has(y) && far.get(near)! + w < far.get(y)!) { far.set(y, far.get(near)! + w); from.set(y, near) }
  }
  return out
}

export const INSIDE: readonly Material[] = [
  material<{ events: string[]; size: number }>({
    name: 'monitor-room', title: ['管程：一间屋子，一次只进一个', 'A monitor'], course: 'operating systems',
    cue: /管程|条件变量|(?:c)?(?:wait|signal|notify)\s*(?:和|与|\/|\()|(?<!display |screen |heart )\bmonitors?\b.{0,20}(?:process|thread|synchron|condition|mutual)|condition variable/i,
    shows: 'a room with a shared shelf that only one process may be in; when the shelf is empty or full the process lies down in a waiting line inside and the room is free for the next, until someone wakes it',
    inputs: { events: { value: ['get C1', 'put P1', 'put P2', 'put P3', 'put P4', 'get C2'], most: 12, is: 'who comes in and why, in order: "put P1" or "get C1"' }, size: num(2, 1, 6, ['货架几格', 'shelf size'], INT) }, end: ({ events }) => events.length,
    check: ({ events, size }) => { const got = roomRun(events, size); return typeof got === 'string' ? got : events.length ? undefined : 'give at least one event' },
    parts: ({ events, size }, z) => {
      const run = roomRun(events, size) as Room[], last = run.length - 1, x0 = -1.3, queue = (id: string, k: number, list: readonly string[], y: number, when: More): Part[] => list.slice(0, 5).map((who, i) => slab(`${id}${k}_${i}`, 0.95 + i * 0.66, y, 0.6, 0.5, who, 'violet', { fill: true, ...when }))
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-2.9, 2.3] }), slab('room', 1.05, 0.2, 6.1, 3.5, '', 'ink', { thick: true }), p('text', 'rn', { x: -1.85, y: 1.6, side: 'right', text: z('货架', 'shelf'), tone: 'ink' }), p('text', 'q1', { x: -1.85, y: 0.3, side: 'right', text: z('等有货', 'wait: goods'), tone: 'violet' }), p('text', 'q2', { x: -1.85, y: -0.8, side: 'right', text: z('等空位', 'wait: space'), tone: 'violet' }),
        ...run.flatMap((s, k) => { const when = only(k, last), say = s.did === 0 ? z('屋里没人，货架是空的', 'nobody in, shelf empty') : s.did === 3 ? z(`满了：${s.who} 去“等空位”`, `full: ${s.who} waits for space`) : s.did === 4 ? z(`空的：${s.who} 去“等有货”`, `empty: ${s.who} waits for goods`) : s.did === 1 ? z(`${s.who} 放一件${s.woke ? `，叫醒 ${s.woke} 拿走` : ''}`, `${s.who} puts one${s.woke ? `; wakes ${s.woke}, who takes it` : ''}`) : z(`${s.who} 拿一件${s.woke ? `，叫醒 ${s.woke} 补上` : ''}`, `${s.who} takes one${s.woke ? `; wakes ${s.woke}, who refills` : ''}`); return [...range(size).map((i) => slab(`c${k}_${i}`, 0.35 + i * 0.66 + (x0 + 1.3), 1.6, 0.6, 0.5, '', i < s.full ? 'hot' : 'muted', { fill: i < s.full, ...when })), ...queue('e', k, s.eat, 0.3, when), ...queue('f', k, s.fill, -0.8, when), ...(s.who ? [slab(`w${k}`, -3.3, 1.6, 0.8, 0.55, s.who, 'green', { fill: true, ...when }), p('arrow', `a${k}`, { x: -2.85, y: 1.6, x2: -2.05, y2: 1.6, tone: 'green', thick: true, ...when })] : []), line(k, 0, -2.3, say, k === last)] }),
        p('read', 'n', { is: run[last]!.full, text: z('货架上最后有', 'left on the shelf'), show: last, ask: true }), p('read', 'w', { is: run[last]!.eat.length + run[last]!.fill.length, text: z('还在等的', 'still waiting'), show: last }),
      ]
    },
  }),
  material<{ jobs: string[] }>({
    name: 'spool-queue', title: ['SPOOLing：一台打印机，人人都以为自己有一台', 'Spooling a printer'], course: 'operating systems',
    cue: /spool|假脱机|(?:输入|输出)井|独占设备.{0,8}(?:共享|虚拟)|虚拟设备|打印(?:机|队列).{0,6}(?:共享|排队|进程)|print(?:er)? (?:queue|spooler)/i,
    shows: 'programs hand their printing to a pool on disk and go on at once; the one printer takes the jobs out of the pool one after another',
    inputs: { jobs: { value: ['A 3', 'B 1', 'C 2'], most: 5, is: 'who prints and how many pages, in order: "A 3"' } }, end: ({ jobs }) => jobs.length + 1,
    check: ({ jobs }) => (!jobs.length ? 'give at least one job' : jobs.find((one) => !/^\S{1,6}\s+\d{1,3}$/.test(one.trim())) ? 'write each job as "A 3": a short name and its pages' : undefined),
    parts: ({ jobs }, z) => {
      const list = jobs.map((one) => one.trim().split(/\s+/)).map(([who, n]) => ({ who: who!, n: Number(n) })), N = list.length, last = N + 1, Y = (i: number): number => 1.35 - i * 2.7 / Math.max(1, N - 1) * (N > 1 ? 1 : 0), y = (i: number): number => (N === 1 ? 0 : Y(i))
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-2.9, 2.5] }), ...list.flatMap(({ who }, i) => [slab(`p${i}`, -3.5, y(i), 1.2, 0.62, who, 'green', { fill: true }), p('arrow', `a${i}`, { x: -2.85, y: neat(y(i)), x2: -1.1, y2: neat(1.3 - i * 0.62), tone: 'green', show: 1, hide: 2 })]), slab('well', 0, 0.1, 2, 3.5, '', 'ink', { thick: true }), p('text', 'wn', { x: 0, y: 2.15, text: z('硬盘上的输出井', 'pool on disk'), tone: 'ink' }), ...list.map(({ who, n }, i) => slab(`j${i}`, 0, 1.3 - i * 0.62, 1.7, 0.52, `${who} · ${n}`, 'blue', { fill: true, show: 1, ...(i + 2 <= last ? { hide: i + 2 } : {}) })), slab('pr', 3.4, 0.1, 1.75, 0.9, z('打印机', 'printer'), 'ink', { thick: true }), ...list.flatMap(({ who, n }, i) => { const when = only(i + 2, last); return [p('arrow', `g${i}`, { x: 1.1, y: 0.1, x2: 2.55, y2: 0.1, tone: 'hot', thick: true, ...when }), slab(`o${i}`, 3.4, -0.75, 1.3, 0.5, `${who} · ${n}`, 'hot', { fill: true, ...when })] }),
        line(0, 0, -2.4, z('三个程序都要打印', 'several programs want to print').replace('三个', `${N} 个`)), line(1, 0, -2.4, z('先写到硬盘上，马上接着干自己的', 'write to disk, then carry on at once')), ...list.map(({ who }, i) => line(i + 2, 0, -2.4, z(`打印机取出 ${who} 的来打`, `the printer takes ${who}’s job`), i === N - 1)),
        p('read', 'pages', { is: list.reduce((a, b) => a + b.n, 0), text: z('一共要打（页）', 'pages in all'), show: last }), p('read', 'wait', { is: 0, text: z('程序要等打印机吗', 'do the programs wait'), options: z('不用，交到硬盘就走|要', 'no: they leave it on disk|yes').split('|'), show: 1, ask: true }),
      ]
    },
  }),
  material<Record<string, never>>({
    name: 'boot-steps', title: ['按下开机键以后', 'After the power button'], course: 'operating systems',
    cue: /(?:操作系统|系统|开机|电脑|计算机)(?:的)?(?:启动|引导|开机)(?:过程|流程)?|启动过程|\bBIOS\b|\bUEFI\b|引导(?:程序|扇区|加载)|\bMBR\b|boot(?:ing)? (?:process|sequence|loader|sector)|bootloader|bootstrap(?:ping)? (?:a |the )?(?:os|computer|kernel)|power-on self/i,
    shows: 'six things in order from power to the first process, each with where its code sits at that moment: in a chip, at the start of the disk, or in memory',
    inputs: {}, end: BOOT.length - 1,
    parts: (_, z) => [
      p('space', 'sheet', { x: [-4.4, 4.4], y: [-3.4, 2.7] }), ...BOOT.flatMap(([, , at, atEn, cn, en], i) => { const y = 2.2 - i * 0.82; return [slab(`b${i}`, -1.6, y, 2.5, 0.6, z(cn, en), 'muted'), slab(`h${i}`, -1.6, y, 2.5, 0.6, z(cn, en), 'hot', { fill: true, thick: true, ...only(i, BOOT.length - 1) }), p('text', `w${i}`, { x: 0.4, y: neat(y), side: 'right', text: z(`在${at}`, atEn), tone: 'blue', ...(i ? { show: i } : {}) }), ...(i ? [p('arrow', `a${i}`, { x: -1.6, y: neat(y + 0.52), x2: -1.6, y2: neat(y + 0.32), tone: 'ink' })] : [])] }),
      ...BOOT.map(([cn, en], i) => line(i, 0, -2.75, z(cn, en), i === BOOT.length - 1)), p('read', 'why', { is: 0, text: z('为什么要一棒接一棒', 'why one after another'), options: z('小的叫醒大的', 'small wakes big').split('|'), show: BOOT.length - 1, ask: true }),
    ],
  }),
  material<Record<string, never>>({
    name: 'driver-layers', title: ['读一块硬盘，要穿过几层', 'The layers between a program and a device'], course: 'operating systems',
    cue: /(?:设备)?驱动(?:程序)?(?:的)?(?:层次|分层|作用|程序)|I\/?O\s*(?:软件|系统)?(?:的)?(?:层次|分层|软件层)|设备(?:无关|独立)性|device driver|I\/O (?:software )?layers?|device[- ]independent/i,
    shows: 'five layers from the program down to the hardware, with a request going down one layer at a time and the answer coming back up through an interrupt',
    inputs: {}, end: DRIVE.length - 1,
    parts: (_, z) => {
      const Y = (i: number): number => 2 - i * 0.9, last = DRIVE.length - 1
      return [
        p('space', 'sheet', { x: [-4.2, 4.2], y: [-3.3, 2.6] }), ...LAYERS.map(([cn, en], i) => slab(`l${i}`, 0, Y(i), 4, 0.66, z(cn, en), i === 4 ? 'ink' : 'muted')), ...DRIVE.map(([at], k) => slab(`h${k}`, 0, Y(at), 4, 0.66, z(LAYERS[at]![0], LAYERS[at]![1]), 'hot', { fill: true, thick: true, ...only(k, last) })), p('arrow', 'dn', { x: -2.6, y: neat(Y(0)), x2: -2.6, y2: neat(Y(4)), tone: 'blue', thick: true, show: 1 }), p('text', 'dt', { x: -3.3, y: 0.2, text: z('请求', 'ask'), tone: 'blue', show: 1 }), p('arrow', 'up', { x: 2.6, y: neat(Y(4)), x2: 2.6, y2: neat(Y(0)), tone: 'green', thick: true, show: 4 }), p('text', 'ut', { x: 3.35, y: 0.2, text: z('回答', 'reply'), tone: 'green', show: 4 }), ...DRIVE.map(([, cn, en], k) => line(k, 0, -2.7, z(cn, en), k === last)),
        p('read', 'new', { is: 2, text: z('换一块新硬盘，只要换', 'a new disk needs a new'), options: LAYERS.map(([cn, en]) => z(cn, en)), show: last, ask: true }),
      ]
    },
  }),
  material<{ links: string[]; from: string }>({
    name: 'link-state', title: ['链路状态：人手一张全图，自己算最短路', 'Link-state routing'], course: 'networks',
    cue: /链路状态|\bOSPF\b|(?:洪泛|泛洪)(?:法)?.{0,8}(?:链路|路由)?|IS-?IS|link[- ]state|(?:flood(?:ing)?|LSA).{0,14}(?:rout|link)|shortest path first/i,
    shows: 'a small network: first a router knows only its own links, then all links are told to all, then it works out its own tree of shortest ways and the table that says which neighbour to send to',
    inputs: { links: { value: ['A-B 2', 'A-E 9', 'B-C 1', 'B-D 4', 'C-D 2', 'D-E 3'], most: 12, is: 'links with their cost, such as "A-B 3"' }, from: { value: 'A', is: 'the router whose table is worked out' } }, end: 3,
    check: ({ links, from }) => { const { bad, names, links: all } = linksOf(links); return bad ? badLink(bad) : names.length > 6 ? 'at most six routers' : !names.includes(from) ? `${from} is not one of the routers` : all.some(({ w, oneWay }) => w <= 0 || oneWay) ? 'links go both ways and have a cost above 0' : [...pathsFrom(from, names, all).values()].some(({ far }) => !Number.isFinite(far)) ? 'the network is in two separate pieces' : undefined },
    parts: ({ links, from }, z) => {
      const { names, links: all } = linksOf(links), spots = ring(names, 1.65, -2.2, 0.35), ways = pathsFrom(from, names, all), others = names.filter((n) => n !== from), y = (i: number): number => neat(1.3 - i * 0.62), road = (id: string, a: string, b: string, tone: string, more: More): Part => edge(id, spots, { a, b, w: 0, oneWay: false }, { tone, thick: true, ...more }), head = (id: string, x: number, text: string): Part => p('text', id, { x, y: 1.95, text, tone: 'muted', show: 3 })
      return [
        p('space', 'sheet', { x: [-4.5, 4.3], y: [-2.9, 2.6] }), ...all.flatMap(({ a, b }, i) => [...(a === from || b === from ? [road(`k${i}`, a, b, 'blue', { hide: 1 })] : []), road(`f${i}`, a, b, 'green', { show: 1, hide: 2 })]), ...others.map((n, i) => road(`t${i}`, n, ways.get(n)!.from, 'hot', { show: 2 })), ...web(spots, all, true), head('h1', 1.05, z('去哪', 'to')), head('h2', 2.35, z('先给谁', 'via')), head('h3', 3.65, z('多远', 'cost')), ...others.flatMap((n, i) => { const w = ways.get(n)!; return [slab(`a${i}`, 1.05, y(i), 0.9, 0.52, n, 'muted', { show: 3 }), slab(`b${i}`, 2.35, y(i), 1.1, 0.52, w.hop, 'hot', { show: 3, fill: true }), slab(`c${i}`, 3.65, y(i), 1, 0.52, said(w.far), 'muted', { show: 3 })] }),
        line(0, 0, -2.4, z(`${from} 只知道自己连着谁`, `${from} knows only its own links`)), line(1, 0, -2.4, z('大家把自己的连线告诉所有人', 'everyone tells everyone its links')), line(2, 0, -2.4, z(`${from} 自己算出最短路（橙）`, `${from} works out its shortest ways`)), line(3, 0, -2.4, z('抄成一张表：去哪，先交给谁', 'written as a table: to whom first'), true), p('read', 'far', { is: Math.max(...others.map((n) => ways.get(n)!.far)), text: z(`离 ${from} 最远的有多远`, `farthest from ${from}`), show: 2, ask: true }),
      ]
    },
  }),
  material<{ wide: number; f: number; per: number }>({
    name: 'bus-turns', title: ['总线：一条路，大家轮着用', 'A shared bus'], course: 'computer organization',
    cue: /^.{0,6}总线.{0,6}$|总线(?:的)?(?:仲裁|带宽|宽度|位宽|周期|事务|标准|时序|定时|占用)|(?:系统|地址|数据|控制|共享)总线|(?:申请|争用|抢占?|占用)总线|(?:地址|数据|控制)线(?:有)?(?:几|多少)|(?:system|address|data|control|shared) bus\b|\bbus (?:arbitration|bandwidth|width|transaction|cycle)|(?:链式|计数器定时)查询/i,
    shows: 'processor, memory and devices hanging on one shared set of wires: one asks, is allowed, sends an address and the data crosses; width and speed of the wires give how much can cross',
    inputs: { wide: num(32, 1, 4096, ['数据线几根', 'data lines'], { step: 8, unit: 'bit' }), f: num(100, 0.001, 1e5, ['时钟', 'clock'], { step: 10, unit: 'MHz' }), per: num(1, 0.01, 16, ['每个时钟传几次', 'transfers per clock'], { step: 1 }) }, end: 3,
    parts: ({ wide, f, per }, z) => {
      const all = [[-3, 1.6, 'CPU', 'CPU'], [0, 1.6, 'DMA', 'DMA'], [3, 1.6, '仲裁器', 'arbiter'], [-2, -1, '内存', 'memory'], [1.5, -1, '硬盘', 'disk']] as const, bus = 0.3, mark = (k: number, i: number, tone: string): Part => slab(`m${k}_${i}`, all[i]![0], all[i]![1], 1.9, 0.75, z(all[i]![2], all[i]![3]), tone, { fill: true, thick: true, ...only(k, 3) }), flow = (id: string, x: number, y: number, x2: number, y2: number, tone: string, k: number): Part => p('arrow', id, { x, y, x2, y2, tone, thick: true, ...only(k, 3) })
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-2.9, 2.5] }), slab('bus', 0, bus, 8.6, 0.3, '', 'blue', { fill: true }), ...all.flatMap(([x, y, cn, en], i) => [slab(`d${i}`, x, y, 1.9, 0.75, z(cn, en), 'muted'), p('line', `s${i}`, { x, y: y > 0 ? 1.22 : -0.62, x2: x, y2: y > 0 ? 0.45 : 0.15, tone: 'muted' })]), mark(0, 0, 'hot'), flow('r', -1.95, 1.95, 1.95, 1.95, 'hot', 0), mark(1, 2, 'green'), flow('g', 1.95, 1.3, -1.95, 1.3, 'green', 1), mark(2, 0, 'hot'), mark(2, 3, 'blue'), flow('a1', -3.2, 1.2, -3.2, 0.48, 'hot', 2), flow('a2', -2, 0.12, -2, -0.58, 'hot', 2), mark(3, 3, 'hot'), flow('b1', -2, -0.6, -2, 0.12, 'hot', 3), flow('b2', -3.2, 0.48, -3.2, 1.2, 'hot', 3),
        ...BUS.map(([cn, en], k) => line(k, 0, -2.3, z(cn, en), k === 3)), p('read', 'B', { is: tidy(wide / 8 * f * per), text: z('带宽 = 位宽÷8×时钟×次数', 'bandwidth = width ÷ 8 × clock × times'), unit: 'MB/s', ask: true }),
      ]
    },
  }),
  material<{ a: number; b: number; op: string; bits: number }>({
    name: 'alu-unit', title: ['运算器：两个数进去，一个结果和几个标志出来', 'The arithmetic unit'], course: 'computer organization',
    cue: /运算器|算术逻辑(?:单元|部件)|\bALU\b|(?:运算|算术|CPU).{0,6}标志位|状态寄存器|(?:溢出|进位|零)标志|\bZF\b|arithmetic.{0,6}logic unit|(?:overflow|carry|zero) flags?/i,
    shows: 'two numbers in binary going into the unit, the chosen operation, the result in binary, and the four flags it raises: zero, negative, carry and overflow',
    inputs: { a: num(100, -128, 255, ['甲', 'first'], INT), b: num(50, -128, 255, ['乙', 'second'], INT), op: { value: 'add', pick: ['add', 'sub', 'and', 'or', 'xor'] }, bits: num(8, 4, 8, ['几位', 'bits'], INT) },
    check: ({ a, b, bits }) => ([a, b].some((v) => v < -(2 ** (bits - 1)) || v >= 2 ** bits) ? `a number does not fit in ${bits} bits` : undefined),
    parts: ({ a, b, op, bits }, z) => {
      const M = 2 ** bits, [x, y] = [((a % M) + M) % M, ((b % M) + M) % M], raw = op === 'add' ? x + y : op === 'sub' ? x - y : op === 'and' ? x & y : op === 'or' ? x | y : x ^ y, r = ((raw % M) + M) % M, top = (v: number): number => (v >= M / 2 ? 1 : 0), as = (v: number): number => (top(v) ? v - M : v), math = op === 'add' || op === 'sub', CF = math ? (op === 'add' ? Number(raw >= M) : Number(x < y)) : 0, OF = math ? Number(op === 'add' ? top(x) === top(y) && top(r) !== top(x) : top(x) !== top(y) && top(r) !== top(x)) : 0, two = (v: number): string => v.toString(2).padStart(bits, '0'), sign = { add: '+', sub: '−', and: z('与', 'AND'), or: z('或', 'OR'), xor: z('异或', 'XOR') }[op]!, flags = [['ZF', Number(r === 0)], ['SF', top(r)], ['CF', CF], ['OF', OF]] as const
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-2.7, 2.7] }), slab('A', -2.1, 2.1, 2.6, 0.62, two(x), 'blue', { fill: true }), slab('B', 2.1, 2.1, 2.6, 0.62, two(y), 'green', { fill: true }), p('arrow', 'ia', { x: -1.5, y: 1.72, x2: -1.5, y2: 1.18, tone: 'blue', thick: true }), p('arrow', 'ib', { x: 1.5, y: 1.72, x2: 1.5, y2: 1.18, tone: 'green', thick: true }), p('poly', 'alu', { points: ['-2.6,1.1', '-0.4,1.1', '0,0.6', '0.4,1.1', '2.6,1.1', '1.5,-0.5', '-1.5,-0.5'], fill: true, thick: true, tone: 'ink' }), p('text', 'op', { x: 0, y: 0.1, text: sign, tone: 'hot' }), p('arrow', 'o', { x: 0, y: -0.55, x2: 0, y2: -1.1, tone: 'hot', thick: true }), slab('R', 0, -1.45, 2.6, 0.62, two(r), 'hot', { fill: true }), ...flags.map(([name, v], i) => slab(`f${i}`, 3.5, 0.95 - i * 0.62, 1.3, 0.5, `${name} ${v}`, v ? 'hot' : 'muted', { fill: !!v })),
        p('read', 'u', { is: r, text: z('当无符号数看', 'read as unsigned') }), p('read', 's', { is: as(r), text: z('当有符号数看', 'read as signed'), ask: true }), p('read', 'say', { is: math ? OF * 2 + CF : 0, text: z('结果', 'the result'), options: math ? z('都对|无符号的不对了（CF）|有符号的不对了（OF）|怎么看都不对（CF、OF）', 'is right|is wrong if unsigned (CF)|is wrong if signed (OF)|is wrong either way (CF, OF)').split('|') : [z('一位对一位算，不进位', 'bit by bit, no carry')] }),
      ]
    },
  }),
  material<{ ins: string; ns: number }>({
    name: 'multi-cycle', title: ['多周期：一条指令分几拍，部件可以反复用', 'One instruction, several beats'], course: 'computer organization',
    cue: /(?:多|单)(?:周期|时钟周期)(?:的)?(?:控制|处理器|CPU|数据通路|实现)?|指令.{0,6}(?:几拍|分.{0,3}拍)|multi-?cycle|single-?cycle (?:cpu|processor|datapath|implementation)/i,
    shows: 'three parts of the processor against beats of the clock: which part an instruction uses in each beat, memory and adder used more than once; short instructions finish early',
    inputs: { ins: { value: 'lw', pick: Object.keys(BEATS) }, ns: num(2, 0.01, 1000, ['一拍多长', 'one beat'], { step: 0.5, unit: 'ns' }) }, end: ({ ins }) => BEATS[ins]!.length - 1,
    parts: ({ ins, ns }, z) => {
      const own = BEATS[ins]!, last = own.length - 1, X = (i: number): number => -1.9 + i * 1.35, Y = (r: number): number => 1.4 - r * 1.05, rows = z('存储器|寄存器|运算器', 'RAM|regs|ALU').split('|')
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-2.8, 2.5] }), ...rows.flatMap((t, r) => [p('text', `r${r}`, { x: -4.2, y: neat(Y(r)), side: 'right', text: t, tone: 'ink' }), p('line', `g${r}`, { x: -2.6, y: neat(Y(r) - 0.52), x2: 4.2, y2: neat(Y(r) - 0.52), tone: 'muted', thin: true })]), ...range(5).map((i) => p('text', `t${i}`, { x: neat(X(i)), y: 2.2, text: String(i + 1), tone: i > last ? 'muted' : 'ink' })), p('text', 'th', { x: -4.2, y: 2.2, side: 'right', text: z('第几拍', 'beat'), tone: 'muted' }), ...own.map(([r, cn, en], i) => slab(`b${i}`, X(i), Y(r), 1.25, 0.7, z(cn, en), r === 0 ? 'blue' : r === 1 ? 'green' : 'hot', { fill: true, thick: true, ...(i ? { show: i } : {}) })), ...own.map(([r, , en], i) => line(i, 0, -2.1, i === last ? z(`${ins} 用 ${own.length} 拍，做完就换下一条`, `${ins} takes ${own.length} beats, then the next starts`) : z(`这一拍用${rows[r]}`, `${en}, ${BEAT[en]}: uses the ${rows[r]}`), i === last)),
        p('read', 'n', { is: own.length, text: z('几拍', 'beats'), show: last }), p('read', 't', { is: tidy(own.length * ns), text: z('多周期要', 'takes'), unit: 'ns', show: last, ask: true }), p('read', 'one', { is: tidy(5 * ns), text: z('单周期都按最慢的算', 'single-cycle: always the slowest'), unit: 'ns', show: last }),
      ]
    },
  }),
  material<{ ins: string }>({
    name: 'micro-program', title: ['微程序：每条指令，背后是一小段微指令', 'Microprogrammed control'], course: 'computer organization',
    cue: /微(?:程序|指令|命令|操作)|控制存储器|(?:组合逻辑|硬布线)控制|microprogram|micro-?(?:code|instruction|operation)|control store|hard-?wired control/i,
    shows: 'a small memory of rows, each row the signals for one beat and where to go next: three rows fetch any instruction, then it jumps to the rows of this one and comes back to the start',
    inputs: { ins: { value: 'ADD', pick: Object.keys(MICRO) } }, end: 5,
    parts: ({ ins }, z) => {
      const base = { LOAD: 8, ADD: 12, STORE: 16 }[ins]!, rows = [...FETCH.map(([a, b, c], i) => ({ at: i, a, b, c, next: i < 2 ? String(i + 1) : z('看指令', 'opcode') })), ...MICRO[ins]!.map(([a, b, c], i) => ({ at: base + i, a, b, c, next: i < 2 ? String(base + i + 1) : '0' }))], y = (i: number): number => neat(1.55 - i * 0.62 - (i > 2 ? 0.28 : 0))
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-3.3, 2.7] }), ...([[-3.1, z('地址', 'address')], [-0.5, z('这一拍做什么', 'this beat')], [3, z('下一条', 'next')]] as const).map(([x, t], i) => p('text', `h${i}`, { x, y: 2.15, text: t, tone: 'muted' })), ...rows.flatMap(({ at, a, next }, i) => { const cell = (id: string, x: number, w: number, text: string): Part[] => [slab(`${id}${i}`, x, y(i), w, 0.54, text, 'muted'), slab(`${id}h${i}`, x, y(i), w, 0.54, text, i < 3 ? 'blue' : 'hot', { fill: true, thick: true, ...only(i, 5) })]; return [...cell('a', -3.1, 1.2, String(at)), ...cell('b', -0.5, 3.6, a), ...cell('c', 3, 1.9, next)] }), ...rows.map(({ b, c }, i) => line(i, 0, -2.7, i === 5 ? z(`${b}，回到 0 取下一条`, `${c}, then back to 0`) : z(b, c), i === 5)),
        p('read', 'n', { is: 6, text: z('这条指令一共几条微指令', 'micro-steps for this one'), show: 5, ask: true }), p('read', 'pro', { is: 0, text: z('改指令只要', 'to change an instruction'), options: z('改这张表，但比硬连线慢', 'change the table').split('|'), show: 5 }),
      ]
    },
  }),
]
