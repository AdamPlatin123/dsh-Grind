/** 组成原理：校验、磁盘、存储器怎么拼、写回内存、乘法怎么做、一条指令在五大部件里怎么走。 */
import { line, neat, num, p, range } from './kit-parts.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

const INT = { step: 1 } as const

/** 校验位放在 1、2、4、8 这几个位置，第 k 个管住编号里第 k 位是 1 的那些。编号从 1 起。 */
export function hamming(data: string): { code: number[]; checks: number[] } {
  const checks: number[] = []
  let total = data.length
  for (let c = 1; c <= total + 0; c *= 2) { checks.push(c); total += 1 }
  const code = Array.from({ length: total + 1 }, () => 0)
  let at = 0
  for (let i = 1; i <= total; i += 1) if (!checks.includes(i)) code[i] = Number(data[at++])
  for (const c of checks) code[c] = range(total, 1).reduce((sum, i) => (i !== c && i & c ? sum ^ code[i]! : sum), 0)
  return { code, checks }
}
const syndrome = (code: readonly number[], checks: readonly number[]): number => checks.reduce((sum, c) => sum + (range(code.length - 1, 1).reduce((x, i) => (i & c ? x ^ code[i]! : x), 0) ? c : 0), 0)

/** 每个条带每块盘上放什么。`P`、`Q` 是校验。 */
export function raidRows(level: string, disks: number, rows: number): string[][] {
  let n = 0
  return range(rows).map((r) => {
    if (level === '0') return range(disks).map(() => `A${++n}`)
    if (level === '1') { n += 1; return range(disks).map(() => `A${n}`) }
    if (level === '10') return range(disks).map((d) => (d % 2 ? `A${n}` : `A${++n}`))
    const parity = disks - 1 - r % disks, second = level === '6' ? (parity + disks - 1) % disks : -1
    return range(disks).map((d) => (d === parity ? 'P' : d === second ? 'Q' : `A${++n}`))
  })
}

interface Write { readonly op: string; readonly block: string; readonly hit: boolean; readonly memory: number; readonly lines: readonly { block: string; dirty: boolean }[]; readonly back?: string | undefined }
/** 一串读写，看写直达和写回各写了几次内存。两行 Cache，换最久没用的。 */
export function writeRun(ops: readonly string[], how: string, lines: number): Write[] {
  let held: { block: string; dirty: boolean }[] = [], memory = 0
  return ops.map((one) => {
    const write = /^w/i.test(one), block = one.slice(1).trim(), hit = held.some((l) => l.block === block), old = held.find((l) => l.block === block) ?? { block, dirty: false }
    let back: string | undefined
    held = held.filter((l) => l.block !== block)
    if (!hit && held.length >= lines) { const gone = held.shift()!; if (gone.dirty) { memory += 1; back = gone.block } }
    held = [...held, { block, dirty: how === 'back' ? old.dirty || write : false }]
    if (write && how === 'through') memory += 1
    return { op: write ? 'w' : 'r', block, hit, memory, lines: held, back }
  })
}

export const STACK: readonly Material[] = [
  material<{ data: string; wrong: number }>({
    name: 'hamming-code', title: ['海明码：哪一位错了，它自己说出来', 'Hamming code points at the wrong bit'], course: 'computer organization',
    cue: /海明|汉明码|纠错码|校验位|hamming|error[- ]correcting/i,
    shows: 'data bits and check bits at positions 1, 2, 4, 8; each step shows which positions one check covers, then a flipped bit is found by adding the checks that fail',
    inputs: { data: { value: '1011', is: 'the data bits' }, wrong: num(6, 0, 15, ['第几位传错了（0 是没错）', 'position that flips (0 = none)'], { ...INT, opt: true, unsaid: 0 }) },
    end: ({ data }) => hamming(data).checks.length + 1,
    check: ({ data, wrong }) => (!/^[01]{2,11}$/.test(data) ? 'data is 2 to 11 bits' : wrong > hamming(data).code.length - 1 ? 'there is no such position' : undefined),
    parts: ({ data, wrong }, z) => {
      const { code, checks } = hamming(data), n = code.length - 1, got = code.map((b, i) => (i === wrong && wrong > 0 ? b ^ 1 : b)), bad = syndrome(got, checks), last = checks.length + 1, mid = (n + 1) / 2
      return [
        p('space', 'sheet', { x: [Math.min(0.2, mid - 4.3), Math.max(n + 0.8, mid + 4.3)], y: [-checks.length * 0.8 - 2.2, 1.45] }), ...range(n, 1).flatMap((i) => [p('text', `n${i}`, { x: i, y: 0.85, text: String(i), tone: 'muted' }), p('box', `b${i}`, { x: i, y: 0, w: 0.92, h: 0.92, square: true, text: String(code[i]), tone: checks.includes(i) ? 'violet' : 'blue', fill: true, ...(i === wrong ? { hide: last } : {}) })]),
        ...checks.flatMap((c, k) => range(n, 1).filter((i) => i & c).map((i) => p('dot', `c${k}_${i}`, { x: i, y: neat(-0.95 - k * 0.8), tone: i === c ? 'violet' : 'blue', show: k + 1 }))), ...checks.map((c, k) => p('line', `l${k}`, { x: c, y: neat(-0.95 - k * 0.8), x2: Math.max(...range(n, 1).filter((i) => i & c)), y2: neat(-0.95 - k * 0.8), tone: 'muted', show: k + 1 })),
        ...(wrong > 0 ? [p('box', 'flip', { x: wrong, y: 0, w: 0.92, h: 0.92, square: true, text: String(got[wrong]), tone: 'hot', fill: true, show: last }), ...checks.flatMap((c, k) => (wrong & c ? [p('text', `x${k}`, { x: c - 0.32, y: neat(-0.95 - k * 0.8), side: 'left', text: '✗', big: true, tone: 'hot', show: last })] : []))] : []),
        line(0, mid, -checks.length * 0.8 - 1.55, z('紫的是校验位，在 1、2、4、8 号', 'violet: check bits at 1, 2, 4, 8')), ...checks.map((c, k) => line(k + 1, mid, -checks.length * 0.8 - 1.55, z(`${c} 号管这几位，1 的个数要是双数`, `check ${c} covers these: an even number of 1s`))),
        line(last, mid, -checks.length * 0.8 - 1.55, wrong > 0 ? z(`对不上的加起来：${checks.filter((c) => wrong & c).join(' + ')} = ${bad}`, `add the checks that fail: ${checks.filter((c) => wrong & c).join(' + ')} = ${bad}`) : z('每组都对得上，没有错', 'every check fits: no error'), true),
        p('read', 'bad', { is: bad, text: z('错的是第几位（0 是没错）', 'wrong position (0 = none)'), show: last, ask: true }), p('read', 'checks', { is: checks.length, text: z('校验位几个', 'check bits'), show: last }),
      ]
    },
  }),
  material<{ level: string; disks: number; lost: number }>({
    name: 'raid-stripes', title: ['RAID：数据分在几块盘上，坏一块怎么办', 'RAID: spreading data over disks'], course: 'computer organization',
    cue: /\bRAID\b|磁盘阵列|条带化|镜像盘|disk array|striping/i,
    shows: 'the disks side by side with what each stripe puts where: plain stripes, mirrors, or parity that moves round. Break one disk and see whether everything can be worked out again',
    inputs: { level: { value: '5', pick: ['0', '1', '5', '6', '10'] }, disks: num(4, 2, 6, ['几块盘', 'disks'], INT), lost: num(2, 0, 6, ['坏第几块（0 是没坏）', 'disk that breaks (0 = none)'], { ...INT, opt: true, unsaid: 0 }) }, end: 1,
    check: ({ level, disks, lost }) => (lost > disks ? 'there is no such disk' : level === '5' && disks < 3 ? 'RAID 5 needs three disks' : level === '6' && disks < 4 ? 'RAID 6 needs four disks' : level === '10' && disks % 2 ? 'RAID 10 needs an even number of disks' : level === '10' && disks < 4 ? 'RAID 10 needs four disks' : undefined),
    parts: ({ level, disks, lost }, z) => {
      const rows = raidRows(level, disks, 4), gap = 8.4 / disks, w = Math.min(1.5, gap * 0.78), x = (d: number): number => neat((d + 0.5) * gap), use = ({ 0: disks, 1: 1, 5: disks - 1, 6: disks - 2, 10: disks / 2 } as Record<string, number>)[level]!, safe = level !== '0', kind = (text: string): string => (text === 'P' || text === 'Q' ? 'violet' : 'blue')
      return [
        p('space', 'sheet', { x: [-0.2, 8.6], y: [-4.5, 1.5] }), ...range(disks).flatMap((d) => [p('text', `n${d}`, { x: x(d), y: 0.95, text: z(`盘 ${d + 1}`, `disk ${d + 1}`), tone: d + 1 === lost ? 'hot' : 'ink' }), ...rows.map((row, r) => p('box', `b${r}_${d}`, { x: x(d), y: -r * 0.9, w, h: 0.78, square: true, text: row[d]!, tone: kind(row[d]!), fill: true, ...(d + 1 === lost ? { hide: 1 } : {}) }))]),
        ...(lost ? [...rows.map((row, r) => p('box', `g${r}`, { x: x(lost - 1), y: -r * 0.9, w, h: 0.78, square: true, text: safe ? row[lost - 1]! : '', dash: true, tone: safe ? 'green' : 'hot', show: 1 }))] : []),
        line(0, 4.2, -3.95, level === '0' ? z('只拆开放，没有备份', 'split only, no spare copy') : level === '1' ? z('每块盘都是一样的', 'every disk is the same') : level === '10' ? z('两块一对，互为备份', 'pairs that copy each other') : z(`${level === '6' ? 'P、Q' : 'P'} 是校验，轮流放在各块盘上`, `${level === '6' ? 'P and Q are' : 'P is'} parity, a different disk each row`)),
        line(1, 4.2, -3.95, !lost ? z(`能装 ${use} 块盘的数据`, `room for ${use} disk${use === 1 ? '' : 's'} of data`) : !safe ? z(`盘 ${lost} 的数据找不回来了`, `disk ${lost} is gone for good`) : level === '1' || level === '10' ? z(`盘 ${lost} 坏了，从另一份抄回来`, `disk ${lost} breaks: copied from its twin`) : z(`盘 ${lost} 坏了，用同一行别的块算回来`, `disk ${lost} breaks: worked out from its row`), true),
        p('read', 'use', { is: use, text: z('真正装数据的有几块盘那么多', 'disks worth of data'), show: 1, ask: true }), ...(lost ? [p('read', 'safe', { is: safe ? 1 : 0, text: z(`坏一块（盘 ${lost}）`, `disk ${lost} breaks`), options: z('数据丢了|还救得回来', 'data is lost|nothing is lost').split('|'), show: 1 })] : []),
      ]
    },
  }),
  material<{ words: number; bits: number; toWords: number; toBits: number }>({
    name: 'chip-array', title: ['存储器扩展：小芯片拼成大内存', 'Building a memory from small chips'], course: 'computer organization',
    cue: /(?:字|位|字位)扩展|存储器(?:的)?扩展|存储(?:器)?芯片|片选|(?:word|bit) expansion|memory (?:chips?|expansion)|chip select/i,
    shows: 'the grid of chips: side by side for more bits in a word, stacked for more words, with the address lines that pick the row',
    inputs: { words: num(1, 0.25, 1024, ['一片有几 K 个字', 'K words per chip'], { step: 0.25 }), bits: num(4, 1, 32, ['一片每个字几位', 'bits per chip'], INT), toWords: num(4, 0.25, 4096, ['要几 K 个字', 'K words wanted'], { step: 0.25 }), toBits: num(8, 1, 64, ['每个字要几位', 'bits wanted'], INT) },
    check: ({ words, bits, toWords, toBits }) => (!Number.isInteger(toWords / words) || !Number.isInteger(toBits / bits) ? 'the wanted size has to be a whole number of chips each way' : toWords / words > 8 || toBits / bits > 8 ? 'more than 8 chips one way is too many to draw' : undefined),
    parts: ({ words, bits, toWords, toBits }, z) => {
      const rows = toWords / words, cols = toBits / bits, w = Math.min(1.9, 6.6 / cols), h = Math.min(0.85, 4.2 / rows), x = (c: number): number => neat((c - (cols - 1) / 2) * w), y = (r: number): number => neat(((rows - 1) / 2 - r) * h), H = rows * h / 2, inside = Math.log2(words * 1024), pick = Math.log2(rows), small = w < 1.4 || h < 0.6
      return [
        p('space', 'sheet', { x: [-4.9, 4.4], y: [neat(-H - 1), neat(H + 1)] }), ...range(rows).flatMap((r) => range(cols).map((c) => p('box', `c${r}_${c}`, { x: x(c), y: y(r), w: neat(w * 0.9), h: neat(h * 0.86), square: true, text: small ? String(r * cols + c + 1) : `${words}K×${bits}`, tone: r % 2 ? 'violet' : 'blue', fill: true }))),
        p('dim', 'wide', { x: neat(x(0) - w * 0.45), y: neat(H + 0.25), x2: neat(x(cols - 1) + w * 0.45), y2: neat(H + 0.25), text: z(`${toBits} 位`, `${toBits} bits`), tone: 'green' }), ...(rows > 1 ? range(rows).map((r) => p('text', `s${r}`, { x: neat(x(0) - w / 2 - 0.1), y: y(r), side: 'left', text: z(`选第 ${r} 组`, `row ${r}`), tone: 'hot' })) : []),
        p('text', 'say', { x: 0, y: neat(-H - 0.55), text: z(`横着 ${cols} 片凑够位数，竖着 ${rows} 组凑够字数`, `${cols} across for the bits, ${rows} down for the words`), tone: 'muted' }),
        p('read', 'chips', { is: rows * cols, text: z('一共几片', 'chips in all'), ask: true }), ...(Number.isInteger(inside) && Number.isInteger(pick) ? [p('read', 'inside', { is: inside, text: z('片内地址线', 'address lines into a chip') }), p('read', 'pick', { is: pick, text: z('片选用几根', 'lines that pick the row') })] : []),
      ]
    },
  }),
  material<{ rpm: number; seek: number; sectors: number; want: number }>({
    name: 'disk-access', title: ['读一次硬盘：找道、等它转过来、再读', 'One disk access: seek, wait, read'], course: 'computer organization',
    cue: /(?:磁盘|硬盘)(?:的)?(?:结构|存取|访问|读写|旋转)|磁道|扇区|柱面|寻道(?:时间)?|旋转(?:延迟|等待)|(?:seek|rotational) (?:time|latency|delay)|disk (?:access|geometry|structure)|sectors? per track|cylinder/i,
    shows: 'a platter from above with its tracks and sectors: the arm moves to the track, the wanted sector turns round to the head, then it is read. The three times add up',
    inputs: { rpm: num(7200, 1000, 20000, ['每分钟转几圈', 'rpm'], { step: 100 }), seek: num(9, 0, 50, ['平均寻道', 'average seek'], { step: 0.5, unit: 'ms' }), sectors: num(400, 4, 5000, ['一条磁道几个扇区', 'sectors per track'], INT), want: num(1, 1, 5000, ['要读几个扇区', 'sectors to read'], { ...INT, opt: true }) }, end: 3,
    parts: ({ rpm, sectors, want }, z) => {
      const turn = 60000 / rpm, R = 2.1, track = 1.5, part = Math.min(0.9, want / sectors), arc = Math.max(20, 360 * part), far = 110
      const ray = (i: number): Part => { const a = i * Math.PI / 6; return p('line', `s${i}`, { x: neat(0.35 * Math.cos(a)), y: neat(0.35 * Math.sin(a)), x2: neat(R * Math.cos(a)), y2: neat(R * Math.sin(a)), tone: 'muted', thin: true }) }
      return [
        p('space', 'sheet', { x: [-2.9, 4.6], y: [-3.2, 2.5] }), ...[0.35, 0.9, track, R].map((r, i) => p('circle', `t${i}`, { x: 0, y: 0, r, tone: i === 3 ? 'ink' : 'muted' })), ...range(12).map(ray),
        p('arc', 'want0', { x: 0, y: 0, r: track, from: far, to: far + arc, tone: 'hot', thick: true, hide: 2 }), p('arc', 'want1', { x: 0, y: 0, r: track, from: 0, to: arc, tone: 'hot', thick: true, show: 2, hide: 3 }), p('arc', 'want2', { x: 0, y: 0, r: track, from: -arc, to: 0, tone: 'green', thick: true, show: 3 }), p('arc', 'spin', { x: 0, y: 0, r: 2.32, from: 165, to: 95, arrow: true, tone: 'blue' }),
        p('line', 'arm0', { x: 4.2, y: -1.6, x2: 2.45, y2: 0, tone: 'ink', thick: true, hide: 1 }), p('dot', 'h0', { x: 2.4, y: 0, tone: 'ink', hide: 1 }), p('line', 'arm1', { x: 4.2, y: -1.6, x2: track + 0.05, y2: 0, tone: 'ink', thick: true, show: 1 }), p('dot', 'h1', { x: track, y: 0, tone: 'ink', show: 1 }), p('text', 'nArm', { x: 3.9, y: -1.9, side: 'below', text: z('磁头臂', 'arm'), tone: 'ink' }),
        line(0, 0.8, -2.85, z('橙色是要读的那一段', 'orange: what we want')), line(1, 0.8, -2.85, z('先把磁头移到那条磁道', 'first move the head to the track')), line(2, 0.8, -2.85, z('再等它转到磁头下面，平均半圈', 'then wait, half a turn on average')), line(3, 0.8, -2.85, z('转过去的同时读出来', 'read it as it passes by'), true),
        p('read', 'wait', { is: neat(turn / 2), text: z('平均等半圈', 'half a turn'), unit: 'ms', show: 2 }), p('read', 'pass', { is: neat(turn * want / sectors), text: z('读的时间', 'reading'), unit: 'ms', show: 3 }), p('read', 'all', { is: `seek+${neat(turn / 2 + turn * want / sectors)}`, text: z('一共', 'in all'), unit: 'ms', show: 3, ask: true }),
      ]
    },
  }),
  material<{ ops: string[]; how: string; lines: number }>({
    name: 'write-policy', title: ['写 Cache：马上写内存，还是换出去时再写', 'Write-through and write-back'], course: 'computer organization',
    cue: /写直达|写穿|写回(?:法|策略|式|缓存|方式)|(?:缓存|[Cc]ache|脏).{0,20}写回|写回.{0,16}(?:缓存|主存|内存|[Cc]ache)|全写法|回写法|脏位|写策略|write[- ](?:through|back|policy)|dirty bit/i,
    shows: 'reads and writes one per step, what the cache holds with its dirty marks, and how many times memory has been written so far',
    inputs: { ops: { value: ['wA', 'wA', 'wB', 'rA', 'rC', 'wC'], most: 10, is: 'r or w and the block, such as "wA"' }, how: { value: 'back', pick: ['back', 'through'] }, lines: num(2, 1, 4, ['Cache 有几行', 'cache lines'], { ...INT, opt: true }) },
    end: ({ ops }) => ops.length,
    check: ({ ops }) => { const odd = ops.find((one) => !/^[rw]\s*\S{1,3}$/i.test(one)); return odd ? `"${odd}" has to look like "wA" or "rB"` : undefined },
    parts: ({ ops, how, lines }, z) => {
      const runs = writeRun(ops, how, lines), n = ops.length, last = n, gap = Math.min(1, 9 / n)
      return [
        p('space', 'sheet', { x: [-0.3, 9.3], y: [-3.6, 1.1] }), ...runs.flatMap(({ op, block }, i) => { const x = neat(4.5 + (i - (n - 1) / 2) * gap), text = z(op === 'w' ? '写' : '读', op === 'w' ? 'W' : 'R') + block, box = (id: string, more: object): Part => p('box', id, { x, y: 0.45, w: neat(gap * 0.92), h: 0.72, square: true, text, ...more }); return [box(`o${i}`, { tone: 'muted', hide: i + 1 }), box(`n${i}`, { tone: 'hot', fill: true, show: i + 1, ...(i + 1 === n ? {} : { hide: i + 2 }) }), ...(i + 1 < n ? [box(`p${i}`, { tone: 'blue', show: i + 2 })] : [])] }),
        p('text', 'nC', { x: 2.1, y: -0.55, text: 'Cache', tone: 'ink' }), ...range(lines).map((i) => p('box', `e${i}`, { x: 2.1, y: neat(-1.2 - i * 0.62 * Math.min(1, 2.6 / lines)), w: 2.6, h: neat(0.58 * Math.min(1, 2.6 / lines)), square: true, tone: 'muted' })),
        ...runs.flatMap(({ lines: held }, k) => held.map(({ block, dirty }, i) => p('box', `l${k}_${i}`, { x: 2.1, y: neat(-1.2 - i * 0.62 * Math.min(1, 2.6 / lines)), w: 2.6, h: neat(0.58 * Math.min(1, 2.6 / lines)), square: true, text: dirty ? z(`${block}（改过）`, `${block} dirty`) : block, tone: dirty ? 'hot' : 'blue', fill: true, show: k + 1, ...(k + 1 === n ? {} : { hide: k + 2 }) }))),
        p('text', 'nM', { x: 6.9, y: -0.55, text: z('写内存的次数', 'writes to memory'), tone: 'ink' }), p('text', 'm0', { x: 6.9, y: -1.4, text: '0', big: true, tone: 'muted', hide: 1 }), ...runs.map(({ memory }, k) => p('text', `m${k + 1}`, { x: 6.9, y: -1.4, text: String(memory), big: true, tone: memory > (runs[k - 1]?.memory ?? 0) ? 'hot' : 'blue', show: k + 1, ...(k + 1 === n ? {} : { hide: k + 2 }) })),
        line(0, 4.5, -3.15, how === 'back' ? z('写回：只改 Cache，记个脏标记', 'write-back: change the cache, mark it dirty') : z('写直达：改 Cache 的同时改内存', 'write-through: cache and memory together')), ...runs.map(({ op, block, hit, back }, k) => line(k + 1, 4.5, -3.15, back ? z(`${back} 改过，被换出去，这时才写内存`, `${back} is dirty and leaves: now it is written`) : op === 'r' ? z(`读 ${block}：${hit ? '在 Cache 里' : '不在，从内存取'}`, `read ${block}: ${hit ? 'in the cache' : 'fetched from memory'}`) : how === 'back' ? z(`写 ${block}：只改 Cache`, `write ${block}: the cache only`) : z(`写 ${block}：内存也写一次`, `write ${block}: memory too`), k + 1 === n)),
        p('read', 'writes', { is: runs.at(-1)!.memory, text: z('一共写了几次内存', 'writes to memory'), show: last, ask: true }),
      ]
    },
  }),
  material<{ a: string; b: string }>({
    name: 'shift-add', title: ['二进制乘法：看一位，加一次，移一位', 'Binary multiplication by shift and add'], course: 'computer organization',
    cue: /(?:二进制|原码|补码).{0,6}乘法|乘法器|移位相加|(?:binary|shift[- ]and[- ]add) multipl|multiplier circuit/i,
    shows: 'the written multiplication in binary: for each 1 of the lower number a shifted copy of the upper one, for each 0 a row of zeros, then the sum',
    inputs: { a: { value: '1011', is: 'binary, up to 6 bits' }, b: { value: '1101', is: 'binary, up to 6 bits' } }, end: ({ b }) => b.length + 1,
    check: ({ a, b }) => (![a, b].every((one) => /^[01]{1,6}$/.test(one)) ? 'a and b are 1 to 6 binary digits' : undefined),
    parts: ({ a, b }, z) => {
      const n = a.length + b.length, h = 0.66, total = (parseInt(a, 2) * parseInt(b, 2)).toString(2), put = (id: string, text: string, right: number, y: number, more: object): Part[] => [...text].map((c, i) => p('text', `${id}_${i}`, { x: right - (text.length - 1 - i), y, text: c, ...more })), last = b.length + 1, low = -(b.length + 2) * h
      return [
        p('space', 'sheet', { x: [Math.min(-1, n / 2 - 4.6), Math.max(n, n / 2 + 4)], y: [low - 1.5, 0.6] }), ...put('a', a, n - 1, 0, { tone: 'ink' }), ...put('b', b, n - 1, -h, { tone: 'violet' }), p('text', 'times', { x: n - 1 - Math.max(a.length, b.length) - 0.3, y: -h, text: '×', tone: 'ink' }), p('line', 'u', { x: -0.4, y: -1.5 * h, x2: n - 0.5, y2: -1.5 * h, tone: 'muted' }),
        ...[...b].reverse().flatMap((bit, k) => put(`r${k}`, bit === '1' ? a : '0'.repeat(a.length), n - 1 - k, -(k + 2) * h, { tone: bit === '1' ? 'blue' : 'muted', show: k + 1 })), p('line', 'v', { x: -0.4, y: -(b.length + 1.5) * h, x2: n - 0.5, y2: -(b.length + 1.5) * h, tone: 'muted', show: last }), ...put('s', total, n - 1, low, { tone: 'hot', show: last, secret: true }),
        line(0, (n - 1) / 2, low - 1, z(`${parseInt(a, 2)} × ${parseInt(b, 2)}，从下面那个数的最右边看起`, `${parseInt(a, 2)} × ${parseInt(b, 2)}, starting from the right`)), ...[...b].reverse().map((bit, k) => line(k + 1, (n - 1) / 2, low - 1, bit === '1' ? z(`这一位是 1：抄一遍，左移 ${k} 位`, `this bit is 1: copy it, shifted by ${k}`) : z('这一位是 0：加 0', 'this bit is 0: add nothing'))), line(last, (n - 1) / 2, low - 1, z('全加起来', 'add them all up'), true),
        p('read', 'product', { is: parseInt(a, 2) * parseInt(b, 2), text: z('积（十进制）', 'product in decimal'), show: last, ask: true }),
      ]
    },
  }),
  material<{ op: string; a: number; b: number }>({
    name: 'five-parts', title: ['冯·诺依曼结构：一条指令在五个部件里走一遍', 'One instruction through the five parts'], course: 'computer organization',
    cue: /冯[·•. ]?诺[依伊]曼|五大部件|存储程序|取指.{0,8}(?:译码|执行|周期)|(?:计算机|主机)(?:的)?(?:基本)?(?:组成|结构)(?!原理)|von Neumann|stored[- ]program|fetch[- ](?:decode|execute)/i,
    shows: 'control unit, arithmetic unit, memory, input and output: fetch the instruction, decode it, bring the numbers, work them out, put the result back',
    inputs: { op: { value: '+', pick: ['+', '−', '×'] }, a: num(7, -999, 999, ['第一个数', 'first number'], { ...INT, opt: true }), b: num(5, -999, 999, ['第二个数', 'second number'], { ...INT, opt: true }) }, end: 5,
    parts: ({ op, a, b }, z) => {
      const out = op === '+' ? a + b : op === '×' ? a * b : a - b, box = (id: string, x: number, y: number, w: number, h: number, text: string, more: object): Part => p('box', id, { x, y, w, h, square: true, text, fill: true, ...more }), hop = (id: string, k: number, x: number, y: number, x2: number, y2: number, text: string, side: string): Part[] => [p('arrow', id, { x, y, x2, y2, tone: 'hot', thick: true, show: k, hide: k + 1 }), p('text', `${id}t`, { x: (x + x2) / 2, y: (y + y2) / 2, side, text, tone: 'hot', show: k, hide: k + 1 })]
      return [
        p('space', 'sheet', { x: [-5, 5], y: [-3.95, 3.15] }), p('box', 'cpu', { x: -0.1, y: 0.75, w: 3.7, h: 3.35, square: true, tone: 'muted', dash: true }), p('text', 'nCpu', { x: -1.75, y: 2.8, side: 'right', text: 'CPU', tone: 'muted' }), box('control', -0.1, 1.55, 2.5, 0.85, z('控制器', 'control'), { tone: 'violet', hide: 2 }), box('control3', -0.1, 1.55, 2.5, 0.85, z('控制器', 'control'), { tone: 'violet', show: 3 }), box('alu', -0.1, -0.2, 2.5, 0.85, z('运算器', 'arithmetic'), { tone: 'blue', hide: 4 }), box('alu5', -0.1, -0.2, 2.5, 0.85, z('运算器', 'arithmetic'), { tone: 'blue', show: 5 }),
        box('memory', -0.1, -2.35, 3.7, 1.1, z('存储器', 'memory'), { tone: 'green', note: z('指令和数都在这', 'instructions, data') }), box('input', -3.9, -2.35, 1.9, 0.9, z('输入', 'input'), { tone: 'muted' }), box('output', 3.9, -2.35, 1.9, 0.9, z('输出', 'output'), { tone: 'muted' }), p('arrow', 'i', { x: -2.9, y: -2.35, x2: -2, y2: -2.35, tone: 'muted' }), p('arrow', 'o', { x: 1.8, y: -2.35, x2: 2.9, y2: -2.35, tone: 'muted' }),
        p('poly', 'f1', { points: ['-1.5,-1.8', '-2.6,-1.8', '-2.6,1.55', '-1.45,1.55'], open: true, tone: 'hot', thick: true, show: 1, hide: 2 }), p('arrow', 'f2', { x: -2, y: 1.55, x2: -1.4, y2: 1.55, tone: 'hot', thick: true, show: 1, hide: 2 }), p('text', 'f3', { x: -2.7, y: 0.4, side: 'left', text: z('取指令', 'fetch'), tone: 'hot', show: 1, hide: 2 }),
        box('think', -0.1, 1.55, 2.5, 0.85, z(`译码：做 ${op}`, `do: ${op}`), { tone: 'hot', show: 2, hide: 3 }), ...hop('load', 3, 0.4, -1.78, 0.4, -0.66, z(`取数 ${a} 和 ${b}`, `brings ${a} and ${b}`), 'right'), box('work', -0.1, -0.2, 2.5, 0.85, `${a} ${op} ${b < 0 ? `(${b})` : b} = ${out}`.replace(/-/g, '−'), { tone: 'hot', show: 4, hide: 5, secret: true }), ...hop('store', 5, 0.4, -0.66, 0.4, -1.76, z(`存回 ${out}`, `stores ${out}`).replace(/-/g, '−'), 'right').map((one) => ({ ...one, hide: undefined })),
        line(0, 0, -3.5, z('程序和数据先放进存储器', 'program and data are put in memory first')), line(1, 0, -3.5, z('控制器从存储器取来一条指令', 'the control unit fetches one instruction')), line(2, 0, -3.5, z('译码：弄清楚要干什么', 'decode: find out what to do')), line(3, 0, -3.5, z('把要算的数送进运算器', 'the numbers go to the arithmetic unit')), line(4, 0, -3.5, z('运算器算出来', 'the arithmetic unit works it out')), line(5, 0, -3.5, z('结果存回去，接着取下一条', 'the result goes back, then the next one'), true),
        p('read', 'out', { is: out, text: z('存回去的是', 'stored'), show: 5, ask: true }),
      ]
    },
  }),
  material<{ half: number; refresh: number; least: number }>({
    name: 'dram-leak', title: ['DRAM 为什么要刷新', 'Why DRAM has to be refreshed'], course: 'computer organization',
    cue: /\bDRAM\b|\bSRAM\b|动态(?:随机|存储|RAM)|静态(?:随机|存储|RAM)|刷新(?:周期|间隔|方式)|(?:dynamic|static) RAM|refresh (?:cycle|interval)/i,
    shows: 'the charge of one DRAM cell leaking away and topped up at every refresh, above the line below which a 1 is read as 0. An SRAM cell stays flat. Drag the refresh time',
    inputs: { half: num(60, 5, 500, ['多久漏掉一半', 'half leaks away in'], { step: 5, unit: 'ms' }), refresh: num(64, 1, 500, ['隔多久刷新一次', 'refresh every'], { step: 1, unit: 'ms' }), least: num(40, 10, 90, ['剩百分之几以上才认得出 1', 'a 1 needs at least'], { step: 1, unit: '%', opt: true }) },
    parts: ({ refresh }, z) => [
      p('axes', 'plane', { x: [0, neat(refresh * 3.15)], y: [0, 118], xLabel: 't / ms', yLabel: z('电荷 / %', 'charge / %') }), p('line', 'sram', { x: 0, y: 106, x2: neat(refresh * 3), y2: 106, tone: 'green', thick: true }), p('text', 'nS', { x: neat(refresh * 2.4), y: 106, side: 'above', text: z('SRAM：一直在', 'SRAM: stays'), tone: 'green' }),
      ...range(3).flatMap((k) => [p('curve', `c${k}`, { y: `100*2^(-(x-${k}*refresh)/half)`, from: `${k}*refresh`, to: `${k + 1}*refresh`, tone: 'blue', thick: true }), p('line', `r${k}`, { x: `${k + 1}*refresh`, y: '100*2^(-refresh/half)', x2: `${k + 1}*refresh`, y2: 100, tone: 'violet', dash: true })]), p('line', 'least', { x: 0, y: 'least', x2: neat(refresh * 3), y2: 'least', tone: 'hot', dash: true }), p('text', 'nL', { x: neat(refresh * 1.5), y: 'least', side: 'below', text: z('再低就读成 0', 'below this it reads 0'), tone: 'hot' }), p('dot', 'when', { x: 'refresh', y: '100*2^(-refresh/half)', tone: 'violet', move: ['refresh'] }),
      p('read', 'left', { is: '100*2^(-refresh/half)', text: z('刷新前还剩', 'left before a refresh'), unit: '%' }), p('read', 'longest', { is: 'half*log2(100/least)', text: z('最多隔多久就得刷新', 'longest time between refreshes'), unit: 'ms', ask: true }),
    ],
  }),
]
