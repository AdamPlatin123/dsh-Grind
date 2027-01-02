/** 操作系统：几个程序抢东西、内存怎么分、文件放在哪。都是程序真的走一遍，换一组数过程跟着换。 */
import { line, neat, num, p, range, rowOf, wordWide } from './kit-parts.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

const INT = { step: 1 } as const
const whole = (list: readonly number[], least = 0): boolean => list.every((v) => Number.isInteger(v) && v >= least)

interface Access { readonly who: number; readonly read: boolean; readonly come: number; readonly from: number; readonly to: number }
/** 读的可以一起，写的只能自己。`fair`：按先来后到，写的在等，后来的读的也排在后面。 */
export function lockRun(kinds: readonly string[], come: readonly number[], long: readonly number[], fair: boolean): Access[] {
  const done: Access[] = [], wait = kinds.map((kind, who) => ({ who, read: /^r/i.test(kind), come: come[who]!, long: long[who]! })).sort((a, b) => a.come - b.come)
  let t = Math.min(...come)
  while (wait.length && done.length < 20) {
    const busy = done.filter(({ to }) => to > t), here = wait.filter((one) => one.come <= t)
    const next = here.find((one, i) => (one.read ? busy.every(({ read }) => read) : !busy.length) && (!fair || !here.slice(0, i).some(({ read }) => !read) && (one.read || i === 0 || here.slice(0, i).every(({ read }) => !read))) && (fair || one.read || !here.some(({ read }) => read)))
    if (next) { done.push({ who: next.who, read: next.read, come: next.come, from: t, to: t + next.long }); wait.splice(wait.indexOf(next), 1); continue }
    const times = [...busy.map(({ to }) => to), ...wait.map((one) => one.come).filter((v) => v > t)]
    t = Math.min(...times)
  }
  return done
}

/** 空闲块里挑一块放：先碰到的、剩得最少的、最大的。 */
export function holeRun(holes: readonly number[], asks: readonly number[], how: string): { left: number[]; took: number[] }[] {
  let left = [...holes]
  return asks.map((ask, k) => {
    const can = left.flatMap((v, i) => (v >= ask ? [i] : [])), at = how === 'first' ? can[0] : [...can].sort((a, b) => (how === 'best' ? left[a]! - left[b]! : left[b]! - left[a]!) || a - b)[0]
    left = left.map((v, i) => (i === at ? v - ask : v))
    return { left, took: [k, at ?? -1] }
  })
}

interface Slice { readonly who: number; readonly level: number; readonly from: number; readonly to: number }
/** 多级反馈队列：新来的进第 1 级，时间片用完降一级。同时到齐，所以不用管抢占。 */
export function feedbackRun(burst: readonly number[], quanta: readonly number[]): Slice[] {
  const queues: number[][] = quanta.map(() => []), left = [...burst], out: Slice[] = []
  burst.forEach((_, i) => queues[0]!.push(i))
  let t = 0
  for (;;) {
    const level = queues.findIndex(({ length }) => length > 0)
    if (level < 0) return out
    const who = queues[level]!.shift()!, run = Math.min(left[who]!, quanta[level]!)
    out.push({ who, level, from: t, to: t + run }); t += run; left[who]! -= run
    if (left[who]! > 0) queues[Math.min(level + 1, quanta.length - 1)]!.push(who)
  }
}

export const SHARE: readonly Material[] = [
  material<{ kinds: string[]; come: number[]; long: number[]; how: string }>({
    name: 'read-write-lock', title: ['读者和写者：谁能一起，谁得等', 'Readers and writers'], course: 'operating systems',
    cue: /读者.{0,4}写者|读写锁|共享锁|排他锁|写者优先|读者优先|readers?.{0,5}writers?|read[- ]write lock|shared lock|exclusive lock/i,
    shows: 'one lane per thread along time: readers run side by side, a writer runs alone, dashed while waiting. Compare letting readers pass with first come, first served',
    inputs: { kinds: { value: ['r', 'r', 'w', 'r'], most: 6, is: 'r or w for each one' }, come: { value: [0, 1, 2, 3], most: 6, is: 'when each arrives' }, long: { value: [4, 4, 3, 4], most: 6, is: 'how long each needs' }, how: { value: 'readers first', pick: ['readers first', 'fair'] } },
    end: ({ kinds }) => kinds.length,
    check: ({ kinds, come, long }) => (kinds.length !== come.length || come.length !== long.length ? 'kinds, come and long have one entry each' : kinds.some((one) => !/^[rw]/i.test(one)) ? 'kinds are r or w' : come.some((v) => v < 0) || long.some((v) => v <= 0) ? 'times are not negative and every length is above 0' : undefined),
    parts: ({ kinds, come, long, how }, z) => {
      const runs = lockRun(kinds, come, long, how === 'fair'), n = kinds.length, T = Math.max(...runs.map(({ to }) => to)), W = 8.2, x = (t: number): number => neat(t / T * W), last = runs.length, count = { r: 0, w: 0 }
      const names = kinds.map((kind) => { const read = /^r/i.test(kind); return (read ? z('读 ', 'R') : z('写 ', 'W')) + String(read ? (count.r += 1) : (count.w += 1)) }), wait = runs.filter(({ read }) => !read).reduce((sum, one) => sum + one.from - one.come, 0)
      return [
        p('space', 'sheet', { x: [-1.3, W + 0.4], y: [-n - 1.15, 0.6] }), ...names.map((name, i) => p('text', `n${i}`, { x: -0.2, y: -i, side: 'left', text: name, tone: 'ink' })),
        ...runs.flatMap(({ who, read, come: at, from, to }, k) => [...(from > at ? [p('line', `w${who}`, { x: x(at), y: -who, x2: x(from), y2: -who, dash: true, tone: 'muted', show: k + 1 })] : []), p('box', `b${who}`, { x: neat((x(from) + x(to)) / 2), y: -who, w: neat(x(to) - x(from)), h: 0.66, square: true, fill: true, tone: read ? 'blue' : 'hot', text: read ? z('读', 'read') : z('写', 'write'), show: k + 1 })]),
        p('line', 'time', { x: 0, y: -n + 0.35, x2: W, y2: -n + 0.35, tone: 'ink' }), ...[...new Set([0, ...runs.flatMap(({ from, to }) => [from, to])])].map((t, i) => p('text', `t${i}`, { x: x(t), y: -n, text: String(t), tone: 'muted' })),
        line(0, W / 2, -n - 0.7, z('读的能一起，写的只能自己', 'readers together, a writer alone')), ...runs.map(({ who, read, come: at, from }, k) => line(k + 1, W / 2, -n - 0.7, from > at ? z(`${names[who]} 等了 ${from - at}`, `${names[who]} waited ${from - at}`) : read && runs.some((one) => one.who !== who && one.read && one.from <= from && one.to > from) ? z(`${names[who]} 来了就能一起读`, `${names[who]} joins at once`) : z(`${names[who]} 没人占着，马上开始`, `${names[who]} starts at once`), k + 1 === last)),
        p('read', 'wait', { is: neat(wait), text: z('写的一共等了', 'writers waited in all'), show: last, ask: true }), p('read', 'all', { is: T, text: z('全部做完', 'all done at'), show: last }),
      ]
    },
  }),
  material<{ n: number; fix: string }>({
    name: 'dining-round', title: ['哲学家进餐：绕成一圈就谁也吃不了', 'Dining philosophers'], course: 'operating systems',
    cue: /哲学家|循环等待|死锁(?:的)?(?:产生|条件|预防)|dining philosophers?|circular wait|deadlock (?:prevention|conditions?)/i,
    shows: 'people round a table with one chopstick between each two: everybody takes the left one and waits for the right, and the arrows close into a ring. Change the rule and the ring breaks',
    inputs: { n: num(5, 3, 7, ['几个人', 'people'], INT), fix: { value: 'none', pick: ['none', 'one fewer', 'last one starts right'] } }, end: 2,
    parts: ({ n, fix }, z) => {
      const way = (i: number): number => Math.PI / 2 - 2 * Math.PI * i / n, at = (i: number, r: number): { x: number; y: number } => ({ x: neat(r * Math.cos(way(i))), y: neat(r * Math.sin(way(i))) })
      // 第 i 根筷子在第 i 人和第 i+1 人中间。先拿左手边的（i），再要右手边的（i−1）
      const first = (i: number): number => (fix === 'last one starts right' && i === n - 1 ? n - 2 : i), held = range(n).flatMap((i): number[] => (fix === 'one fewer' && i === n - 1 ? [] : [i])), owner = new Map<number, number>()
      for (const i of held) if (!owner.has(first(i))) owner.set(first(i), i)
      const second = (i: number): number => (first(i) === i ? (i + n - 1) % n : i), eats = held.filter((i) => owner.get(first(i)) === i && !owner.has(second(i))), stuck = !eats.length
      return [
        p('space', 'sheet', { x: [-3.4, 3.4], y: [-3.5, 2.95] }), p('circle', 'table', { x: 0, y: 0, r: 1.15, tone: 'muted' }),
        ...range(n).flatMap((i) => { const a = at(i, 2.25); return [p('circle', `p${i}`, { ...a, r: 0.42, fill: held.includes(i), tone: held.includes(i) ? 'blue' : 'muted' }), ...(eats.includes(i) ? [p('circle', `e${i}`, { ...a, r: 0.42, fill: true, tone: 'green', show: 2 })] : []), p('text', `n${i}`, { ...a, text: String(i + 1), tone: 'ink' })] }),
        ...range(n).flatMap((i) => { const mid = way(i) - Math.PI / n, who = owner.get(i), bar = (id: string, r0: number, r1: number, turn: number, more: object): Part => p('line', id, { x: neat(r0 * Math.cos(mid + turn)), y: neat(r0 * Math.sin(mid + turn)), x2: neat(r1 * Math.cos(mid + turn)), y2: neat(r1 * Math.sin(mid + turn)), thick: true, ...more }); return who === undefined ? [bar(`s${i}`, 1.3, 1.95, 0, { tone: 'ink' })] : [bar(`s${i}`, 1.3, 1.95, 0, { tone: 'ink', hide: 1 }), bar(`h${i}`, 1.35, 2, (who === i ? 1 : -1) * Math.PI / n * 0.55, { tone: 'hot', show: 1 })] }),
        ...held.filter((i) => owner.get(first(i)) === i && owner.has(second(i))).map((i) => { const a = at(i, 2.25), b = at(owner.get(second(i))!, 2.25), far = Math.hypot(b.x - a.x, b.y - a.y), [ux, uy] = [(b.x - a.x) / far, (b.y - a.y) / far]; return p('arrow', `w${i}`, { x: neat(a.x + ux * 0.46), y: neat(a.y + uy * 0.46), x2: neat(b.x - ux * 0.52), y2: neat(b.y - uy * 0.52), dash: true, tone: 'violet', bend: first(i) === i ? -0.3 : 0.3, show: 2 }) }),
        line(0, 0, -3.05, z('两人中间一根，要两根才能吃', 'one between each two, you need both')), line(1, 0, -3.05, fix === 'one fewer' ? z(`只许 ${n - 1} 个人坐下来拿`, `only ${n - 1} may sit down and reach`) : fix === 'none' ? z('每个人都先拿左手边那根', 'everyone takes the left one') : z(`${n} 号反过来，先拿右边的，没拿到`, `number ${n} starts with the right one: taken`)),
        line(2, 0, -3.05, stuck ? z('人人等着旁边的人，绕成一圈：死锁', 'everyone waits for the next: a ring, deadlock') : z(`${eats.map((i) => i + 1).join('、')} 号两根都有，吃完就放下`, `number ${eats.map((i) => i + 1).join(', ')} has both, eats and puts them back`), true),
        p('read', 'stuck', { is: stuck ? 1 : 0, text: z('会不会死锁', 'deadlock'), options: z('不会|会', 'no|yes').split('|'), show: 2, ask: true }),
      ]
    },
  }),
  material<{ pages: number; write: number }>({
    name: 'copy-on-write', title: ['写时复制：不改就共用，要改才抄一份', 'Copy on write'], course: 'operating systems',
    cue: /写时(?:复制|拷贝)|\bCOW\b|\bfork\b|copy[- ]on[- ]write/i,
    shows: 'after fork the two page tables point at the same frames; when the child writes one page, only that page is copied',
    inputs: { pages: num(4, 2, 6, ['几页', 'pages'], INT), write: num(3, 1, 6, ['子进程改第几页', 'child writes page'], INT) }, end: 2,
    check: ({ pages, write }) => (write > pages ? 'there is no such page' : undefined),
    parts: ({ pages, write }, z) => {
      const y = (i: number): number => neat(-i * 0.9), w = write - 1, low = y(pages)
      return [
        p('space', 'sheet', { x: [-4.3, 4.3], y: [low - 1.1, 1.05] }), ...([['father', -3.2, z('父进程', 'parent')], ['child', 3.2, z('子进程', 'child')], ['ram', 0, z('内存', 'memory')]] as const).map(([id, x, text]) => p('text', `h_${id}`, { x, y: 0.72, text, tone: 'ink' })),
        ...range(pages).flatMap((i) => [p('box', `a${i}`, { x: -3.2, y: y(i), w: 1.5, h: 0.72, square: true, text: z(`第 ${i + 1} 页`, `page ${i + 1}`), tone: 'blue', fill: true }), p('box', `b${i}`, { x: 3.2, y: y(i), w: 1.5, h: 0.72, square: true, text: z(`第 ${i + 1} 页`, `page ${i + 1}`), tone: 'violet', fill: true, show: 1 }), p('box', `f${i}`, { x: 0, y: y(i), w: 1.5, h: 0.72, square: true, text: z(`内容 ${i + 1}`, `data ${i + 1}`), tone: 'green', fill: true }),
          p('arrow', `p${i}`, { x: -2.4, y: y(i), x2: -0.8, y2: y(i), tone: 'blue' }), p('arrow', `q${i}`, { x: 2.4, y: y(i), x2: 0.8, y2: y(i), tone: 'violet', show: 1, ...(i === w ? { hide: 2 } : {}) })]),
        p('box', 'copy', { x: 0, y: low, w: 1.5, h: 0.72, square: true, text: z('改过的', 'changed'), tone: 'hot', fill: true, show: 2 }), p('arrow', 'new', { x: 2.4, y: y(w), x2: 0.85, y2: low, tone: 'hot', thick: true, show: 2 }),
        line(0, 0, low - 0.72, z('父进程自己的几页', "the parent's pages")), line(1, 0, low - 0.72, z('fork 以后指着同一份，只准读', 'after fork: the same frames, read only')), line(2, 0, low - 0.72, z(`子进程要改第 ${write} 页，只抄这一页`, `the child writes page ${write}: only that is copied`), true),
        p('read', 'frames', { is: pages + 1, text: z('一共占几块内存', 'frames used in all'), show: 2, ask: true }), p('read', 'saved', { is: pages - 1, text: z('少抄了几页', 'pages not copied'), show: 2 }),
      ]
    },
  }),
  material<{ call: string }>({
    name: 'into-kernel', title: ['系统调用：从用户态进内核再回来', 'A system call goes into the kernel'], course: 'operating systems',
    cue: /系统调用|用户态|内核态|(?:陷入|trap)(?:内核|指令)|特权指令|模式切换|system calls?|user mode|kernel mode|privileged instruction/i,
    shows: 'two bands, user mode above and kernel mode below: the program runs, traps down, the kernel does the work and comes back up',
    inputs: { call: { value: 'read()', opt: true, is: 'the call, such as read()' } }, end: 4,
    parts: ({ call }, z) => [
      p('space', 'sheet', { x: [-4.7, 4.7], y: [-3.85, 2.45] }), p('box', 'user', { x: 0, y: 1.2, w: 9.2, h: 2, square: true, tone: 'blue' }), p('box', 'kernel', { x: 0, y: -1.7, w: 9.2, h: 2.1, square: true, tone: 'hot' }), p('text', 'nU', { x: -4.4, y: 1.82, side: 'right', text: z('用户态：不能直接碰硬件', 'user mode: no direct hardware'), tone: 'blue' }), p('text', 'nK', { x: -4.4, y: -2.4, side: 'right', text: z('内核态：什么都能做', 'kernel mode: may do anything'), tone: 'hot' }),
      p('box', 'a', { x: -3.05, y: 0.85, w: 2.8, h: 0.7, text: z(`调用 ${call}`, `calls ${call}`), tone: 'blue', fill: true, show: 1 }), p('arrow', 'down', { x: -3.2, y: 0.38, x2: -2.2, y2: -0.98, tone: 'ink', thick: true, show: 2 }), p('text', 'trap', { x: -2.3, y: -0.22, side: 'right', text: z('陷入，存好现场', 'trap, save registers'), tone: 'ink', show: 2 }),
      p('box', 'b', { x: -1.6, y: -1.4, w: 2.9, h: 0.7, text: z('查是哪个调用', 'which call?'), tone: 'hot', fill: true, show: 2 }), p('arrow', 'on', { x: -0.1, y: -1.4, x2: 0.5, y2: -1.4, tone: 'ink', show: 3 }), p('box', 'c', { x: 1.75, y: -1.4, w: 2.4, h: 0.7, text: z('去读硬盘', 'reads disk'), tone: 'hot', fill: true, show: 3 }),
      p('arrow', 'up', { x: 2.4, y: -1, x2: 3.1, y2: 0.42, tone: 'ink', thick: true, show: 4 }), p('box', 'd', { x: 3.2, y: 0.85, w: 2.1, h: 0.7, text: z('拿到结果', 'result'), tone: 'blue', fill: true, show: 4 }),
      line(0, 0, -3.3, z('程序平时在上面跑', 'programs normally run up here')), line(1, 0, -3.3, z('它自己读不了硬盘，得请内核来', 'it cannot read the disk, it has to ask')), line(2, 0, -3.3, z('一条陷入指令，CPU 换到内核态', 'one trap instruction switches the CPU')), line(3, 0, -3.3, z('内核替它做', 'the kernel does it')), line(4, 0, -3.3, z('恢复现场，回到用户态接着跑', 'registers back, user mode again'), true),
      p('read', 'switches', { is: 2, text: z('一共换了几次状态', 'mode switches'), show: 4, ask: true }),
    ],
  }),
  material<{ holes: number[]; asks: number[]; how: string }>({
    name: 'fit-holes', title: ['连续分配：新来的放进哪个空闲块', 'Fitting into the free holes'], course: 'operating systems',
    cue: /连续分配|(?:首次|最佳|最坏|最先|最差|循环首次)适应|(?:内存|外部|内部|内|外)碎片|碎片整理|空闲分区|动态分区|(?:first|best|worst)[- ]fit|(?:memory|external|internal) fragmentation|contiguous allocation/i,
    shows: 'the free holes side by side, as wide as their size; each step one request goes into the hole the rule picks, and the leftover stays as a smaller hole',
    inputs: { holes: { value: [100, 500, 200, 300, 600], most: 7, is: 'sizes of the free holes, in order' }, asks: { value: [212, 417, 112, 426], most: 5, is: 'sizes asked for, in order' }, how: { value: 'best', pick: ['first', 'best', 'worst'] } },
    end: ({ asks }) => asks.length,
    check: ({ holes, asks }) => ([...holes, ...asks].some((v) => v <= 0) ? 'sizes are above 0' : Math.max(...holes) / Math.min(...holes) > 40 ? 'the holes differ too much in size to be drawn together' : undefined),
    parts: ({ holes, asks, how }, z) => {
      const runs = holeRun(holes, asks, how), gap = 0.25, W = 9, all = holes.reduce((a, b) => a + b, 0), k = (W - gap * (holes.length - 1)) / all, start = holes.map((_, i) => neat(holes.slice(0, i).reduce((a, b) => a + b, 0) * k + i * gap)), rule = z({ first: '第一个够大的', best: '够大里最小的', worst: '最大的' }[how]!, { first: 'the first that is big enough', best: 'the smallest that is big enough', worst: 'the largest' }[how]!), failed = runs.filter(({ took }) => took[1]! < 0).length
      const used = (i: number, upto: number): number => runs.slice(0, upto).reduce((sum, { took }, j) => sum + (took[1] === i ? asks[j]! : 0), 0)
      return [
        p('space', 'sheet', { x: [-0.3, W + 0.3], y: [-2.1, 2.45] }), ...holes.map((size, i) => p('box', `h${i}`, { x: neat(start[i]! + size * k / 2), y: 0, w: neat(size * k), h: 1.1, square: true, tone: 'muted' })),
        ...range(runs.length + 1).flatMap((s) => holes.flatMap((size, i) => { const left = size - used(i, s), before = s ? size - used(i, s - 1) : -1, until = range(runs.length + 1).find((t) => t > s && size - used(i, t) !== left); return left === before || left <= 0 ? [] : [p('text', `s${s}_${i}`, { x: neat(start[i]! + (size - left / 2) * k), y: -0.85, text: String(left), tone: 'muted', show: s, ...(until === undefined ? {} : { hide: until }) })] })),
        ...runs.flatMap(({ took }, j) => { const i = took[1]!, s = j + 1, before = i < 0 ? 0 : used(i, j); if (i < 0) return []; const x = neat(start[i]! + (before + asks[j]! / 2) * k), w = neat(asks[j]! * k), tight = w < wordWide([String(asks[j])]) + 0.2, slab = (id: string, more: object): Part[] => [p('box', id, { x, y: 0, w, h: 1.1, square: true, text: tight ? '' : String(asks[j]), fill: true, ...more }), ...(tight ? [p('text', `n${id}`, { x, y: 0.6, side: 'above', text: String(asks[j]), ...more })] : [])]; return [...slab(`a${j}`, { tone: 'hot', show: s, ...(s === runs.length ? {} : { hide: s + 1 }) }), ...(s === runs.length ? [] : slab(`d${j}`, { tone: 'blue', show: s + 1 }))] }),
        p('text', 'rule', { x: W / 2, y: 2, text: z(`规矩：挑${rule}`, `rule: ${rule}`), tone: 'muted' }), line(0, W / 2, -1.6, z('灰的是空着的，下面写多大', 'grey is free, its size below')),
        ...runs.map(({ took }, j) => line(j + 1, W / 2, -1.6, took[1]! < 0 ? z(`要 ${asks[j]}：没有一块够大，放不下`, `${asks[j]}: no hole is big enough`) : z(`要 ${asks[j]}：放进第 ${took[1]! + 1} 块`, `${asks[j]} goes into hole ${took[1]! + 1}`), j + 1 === runs.length)),
        p('read', 'failed', { is: failed, text: z('几个放不下', 'requests that do not fit'), show: runs.length, ask: true }), p('read', 'free', { is: all - runs.reduce((sum, { took }, j) => sum + (took[1]! < 0 ? 0 : asks[j]!), 0), text: z('加起来还空着', 'still free in all'), show: runs.length }),
      ]
    },
  }),
  material<{ table: string[]; seg: number; offset: number }>({
    name: 'segment-table', title: ['分段：段号查表，偏移别超过段长', 'Segments: base plus offset'], course: 'operating systems',
    cue: /分段(?:存储|管理|和分页|与分页|机制|地址|式)|段表|段页式|基址.{0,6}界限|越界.{0,6}(?:中断|地址)|segment(?:ation| table)|base and limit/i,
    shows: 'a segment number picks a row with base and length, the offset is checked against the length, and base plus offset is marked in memory',
    inputs: { table: { value: ['1000 600', '4200 400', '2200 1000'], most: 5, is: 'one entry per segment, "base length"' }, seg: num(2, 0, 4, ['段号', 'segment'], INT), offset: num(350, 0, 1e6, ['段内偏移', 'offset'], INT) }, end: 2,
    check: ({ table, seg }) => (table.some((one) => { const row = rowOf(one); return row.length !== 2 || !whole(row) || row[1] === 0 }) ? 'every entry is "base length"' : seg >= table.length ? 'the table has no such segment' : undefined),
    parts: ({ table, seg, offset }, z) => {
      const rows = table.map(rowOf), [base, limit] = rows[seg]! as [number, number], ok = offset < limit, top = Math.max(...rows.map(([b, l]) => b! + l!)), H = 4.6, y = (a: number): number => neat(2.1 - a / top * H)
      return [
        p('space', 'sheet', { x: [-5, 4.4], y: [-3.9, 3] }), ...z('段号|起点|长度', 'no.|base|length').split('|').map((text, c) => p('text', `h${c}`, { x: -4.05 + c * 1.55, y: 2.55, text, tone: 'muted' })), ...rows.flatMap((row, i) => [i, ...row].map((v, c) => p('box', `r${i}_${c}`, { x: -4.05 + c * 1.55, y: 1.85 - i * 0.78, w: 1.5, h: 0.7, square: true, text: String(v), tone: 'blue', ...(i === seg ? { hide: 1 } : {}) }))), ...[seg, base, limit].map((v, c) => p('box', `pick${c}`, { x: -4.05 + c * 1.55, y: 1.85 - seg * 0.78, w: 1.5, h: 0.7, square: true, text: String(v), tone: 'hot', fill: true, show: 1 })),
        p('box', 'ram', { x: 2.1, y: neat((y(0) + y(top)) / 2), w: 1.7, h: H, square: true, tone: 'ink' }), p('text', 'h2', { x: 2.1, y: 2.55, text: z('内存', 'memory'), tone: 'muted' }), ...rows.map(([b, l], i) => p('box', `m${i}`, { x: 2.1, y: neat((y(b!) + y(b! + l!)) / 2), w: 1.7, h: neat(l! / top * H), square: true, fill: true, tone: 'blue', text: l! / top * H > 0.42 ? z(`段 ${i}`, `seg ${i}`) : '' })),
        ...(ok ? [p('arrow', 'to', { x: -0.2, y: 1.85 - seg * 0.78, x2: 1.2, y2: y(base + offset), tone: 'hot', show: 2 }), p('line', 'spot', { x: 1.25, y: y(base + offset), x2: 2.95, y2: y(base + offset), tone: 'hot', thick: true, show: 2 }), p('text', 'where', { x: 3, y: y(base + offset), side: 'right', text: String(base + offset), tone: 'hot', show: 2 })] : []),
        line(0, -0.3, -3.4, z(`要第 ${seg} 段里偏移 ${offset} 的地方`, `segment ${seg}, offset ${offset}`)), line(1, -0.3, -3.4, ok ? z(`${offset} < ${limit}，没超过段长`, `${offset} < ${limit}: inside the segment`) : z(`${offset} 不小于 ${limit}，超出去了`, `${offset} is not below ${limit}: outside`)), line(2, -0.3, -3.4, ok ? z(`${base} + ${offset} = ${base + offset}`, `${base} + ${offset} = ${base + offset}`) : z('越界，操作系统拦下来', 'out of bounds: the system stops it'), true),
        ...(ok ? [p('read', 'address', { is: base + offset, text: z('物理地址', 'physical address'), show: 2, ask: true })] : [p('read', 'bad', { is: 1, text: z('这次访问', 'this access'), options: z('可以|越界', 'is fine|is out of bounds').split('|'), show: 2, ask: true })]),
      ]
    },
  }),
  material<{ refs: number[]; window: number; t: number }>({
    name: 'working-set', title: ['工作集：最近这一段用过哪几页', 'The working set'], course: 'operating systems',
    cue: /工作集|抖动(?!.{0,6}(?:时钟|触点|信号))|颠簸|working set|thrashing/i,
    shows: 'the pages asked for in a row with a window of the last few. The different pages inside it are the working set; drag the window along',
    inputs: { refs: { value: [2, 6, 1, 5, 7, 7, 7, 7, 5, 1, 6, 2, 3, 4], most: 16, is: 'pages in the order they are asked for' }, window: num(5, 1, 12, ['窗口多长', 'window'], INT), t: num(10, 1, 16, ['看到第几次', 'up to reference'], INT) },
    check: ({ refs, t }) => (t > refs.length ? 'there are fewer references than that' : !whole(refs) ? 'pages are whole numbers' : undefined),
    parts: ({ refs, window, t }, z) => {
      const from = Math.max(0, t - window), set = [...new Set(refs.slice(from, t))].sort((a, b) => a - b), n = refs.length
      return [
        p('space', 'sheet', { x: [-0.8, n - 0.2], y: [-2.9, 1.4] }), ...refs.map((v, i) => p('box', `c${i}`, { x: i, y: 0, w: 0.9, h: 0.9, square: true, text: String(v), tone: i >= from && i < t ? 'hot' : 'muted', fill: i >= from && i < t })), p('box', 'win', { x: neat((from + t - 1) / 2), y: 0, w: t - from + 0.16, h: 1.2, square: true, tone: 'ink' }), p('text', 'nWin', { x: neat((from + t - 1) / 2), y: 0.65, side: 'above', text: z(`最近 ${t - from} 次`, `last ${t - from}`), tone: 'ink' }),
        ...set.map((v, i) => p('box', `s${i}`, { x: neat((n - 1) / 2 + i - (set.length - 1) / 2), y: -1.6, w: 0.9, h: 0.9, square: true, text: String(v), tone: 'green', fill: true, secret: true })), p('text', 'say', { x: (n - 1) / 2, y: -2.5, text: z('给的页框比这还少，就会不停地换页', 'with fewer frames than this it keeps swapping'), tone: 'muted' }),
        p('read', 'size', { is: set.length, text: z('工作集有几页', 'pages in the working set'), ask: true }),
      ]
    },
  }),
  material<{ burst: number[]; quanta: number[]; names: string[] }>({
    name: 'feedback-queues', title: ['多级反馈队列：用不完就降一级', 'Multilevel feedback queues'], course: 'operating systems',
    cue: /多级(?:反馈)?队列|\bMLFQ\b|反馈队列|multilevel feedback|feedback queues?/i,
    shows: 'three queues with longer and longer time slices, top first: a job that uses its slice up drops a level. Short jobs leave early, long ones sink. All jobs arrive together',
    inputs: { burst: { value: [3, 9, 1, 14], most: 5, is: 'how long each job needs' }, quanta: { value: [2, 4, 8], most: 4, is: 'time slice of each level, top first' }, names: { value: ['A', 'B', 'C', 'D', 'E'], most: 5, opt: true, is: 'their names' } },
    end: ({ burst, quanta }) => feedbackRun(burst, quanta).length,
    check: ({ burst, quanta, names }) => ([...burst, ...quanta].some((v) => v <= 0) ? 'times are above 0' : feedbackRun(burst, quanta).length > 16 ? 'that takes more than 16 turns; use longer slices' : names.length < burst.length ? 'a name for every job' : undefined),
    parts: ({ burst, quanta, names }, z) => {
      const runs = feedbackRun(burst, quanta), T = runs.at(-1)!.to, W = 9, x = (t: number): number => neat(t / T * W), n = quanta.length, last = runs.length, tones = ['blue', 'hot', 'green', 'violet', 'ink'] as const, done = burst.map((_, i) => Math.max(...runs.filter(({ who }) => who === i).map(({ to }) => to)))
      return [
        p('space', 'sheet', { x: [-2.1, W + 0.4], y: [-n * 1.1 - 1.1, 1.2] }), ...quanta.flatMap((q, i) => [p('text', `q${i}`, { x: -0.15, y: -i * 1.1, side: 'left', text: z(`${i + 1} 级：${q}`, `L${i + 1}: ${q}`), tone: 'ink' }), p('line', `l${i}`, { x: 0, y: neat(-i * 1.1 - 0.42), x2: W, y2: neat(-i * 1.1 - 0.42), tone: 'muted' })]),
        ...runs.map(({ who, level, from, to }, k) => p('box', `r${k}`, { x: neat((x(from) + x(to)) / 2), y: neat(-level * 1.1), w: neat(Math.max(0.1, x(to) - x(from))), h: 0.76, square: true, text: x(to) - x(from) < 0.5 ? '' : names[who]!, tone: tones[who]!, fill: true, show: k + 1 })),
        ...burst.map((_, i) => p('text', `d${i}`, { x: x(done[i]!), y: 0.5, side: 'above', text: z(`${names[i]} 完`, `${names[i]} done`), tone: tones[i]!, show: runs.findIndex(({ to }) => to === done[i]) + 1 })),
        line(0, W / 2, -n * 1.1 - 0.5, z('左边的数是这一级一次能跑多久', 'the number is the time slice of that level')), ...runs.map(({ who, level, from, to }, k) => line(k + 1, W / 2, -n * 1.1 - 0.5, to === done[who] ? z(`${names[who]} 跑 ${to - from} 就做完了`, `${names[who]} runs ${to - from} and is done`) : level + 1 < n ? z(`${names[who]} 跑满 ${to - from} 还没完，降到 ${level + 2} 级`, `${names[who]} uses all ${to - from}, drops to level ${level + 2}`) : z(`${names[who]} 跑满 ${to - from}，回这一级队尾`, `${names[who]} uses all ${to - from}, back of this queue`), k + 1 === last)),
        p('read', 'mean', { is: neat(done.reduce((a, b) => a + b, 0) / burst.length), text: z('平均周转时间', 'average turnaround'), show: last, ask: true }), p('read', 'all', { is: T, text: z('全部做完', 'all done at'), show: last }),
      ]
    },
  }),
  material<{ how: string; table: string[]; start: number; name: string }>({
    name: 'file-blocks', title: ['文件的块放在哪，怎么找全', 'Where the blocks of a file are'], course: 'operating systems',
    cue: /文件分配表|\bFAT(?:12|16|32)?\b|(?:链接|索引|连续)(?:分配|结构|文件)|索引节点|\binode\b|盘块|file allocation table|(?:linked|indexed) allocation|disk blocks? of a file/i,
    shows: 'the disk as a grid of blocks. In a FAT every row holds the number of the next block; follow the chain one block per step. An index block holds all the numbers at once',
    inputs: { how: { value: 'fat', pick: ['fat', 'index'] }, table: { value: ['217:618', '618:339', '339:end'], most: 8, is: 'for fat "block:next" and "block:end"; for index just the block numbers in order' }, start: num(217, 0, 1e6, ['第一块', 'first block'], { ...INT, opt: true, unsaid: Number.NaN }), name: { value: 'test.txt', opt: true, is: 'file name' } },
    end: ({ table }) => table.length,
    check: ({ how, table }) => (how === 'fat' && table.some((one) => !/^\s*\d+\s*[:：]\s*(?:\d+|end|-1)\s*$/i.test(one)) ? 'rows look like "217:618" or "339:end"' : undefined),
    parts: ({ how, table, start, name }, z) => {
      const next = new Map(table.map((one) => { const [a, b] = one.split(/[:：]/); return [a!.trim(), (b ?? '').trim()] as const })), first = Number.isFinite(start) && next.has(String(start)) ? String(start) : table[0]!.split(/[:：]/)[0]!.trim(), chain: string[] = []
      for (let at: string | undefined = first; at !== undefined && next.has(at) && !chain.includes(at); at = how === 'fat' ? next.get(at) : undefined) chain.push(at)
      const all = how === 'fat' ? chain : table.map((one) => one.trim()), n = all.length, per = 4, rows = Math.ceil(n / per), gap = 2.15, bx = (i: number): number => neat((Math.floor(i / per) % 2 ? per - 1 - i % per : i % per) * gap), by = (i: number): number => -Math.floor(i / per) * 1.75, low = by((rows - 1) * per) - 1.9
      return [
        p('space', 'sheet', { x: [-1.1, 3 * gap + 1.1], y: [low, 2.25] }), p('box', 'file', { x: 1.5 * gap, y: 1.7, w: 5.8, h: 0.72, text: how === 'fat' ? z(`${name}：从 ${first} 开始`, `${name}: starts at ${first}`) : z(`${name}：索引块里有 ${n} 个号`, `${name}: index block, ${n} numbers`), tone: 'violet', fill: true }),
        ...all.flatMap((block, i) => [p('box', `b${i}`, { x: bx(i), y: by(i), w: 1.5, h: 1, square: true, text: z(`块 ${block}`, `no. ${block}`), note: how === 'fat' ? (/^\d+$/.test(next.get(block) ?? '') ? `→ ${next.get(block)}` : z('到头', 'end')) : z(`第 ${i + 1} 段`, `part ${i + 1}`), tone: 'blue', fill: true, show: how === 'fat' ? i + 1 : i + 1 }),
          p('arrow', `a${i}`, how === 'index' ? { x: 1.5 * gap, y: 1.34, x2: bx(i), y2: by(i) + 0.55, tone: 'hot', show: i + 1, ...(i >= per ? { dash: true } : {}) } : i === 0 ? { x: 0.9, y: 1.34, x2: bx(0), y2: 0.55, tone: 'hot', show: 1 } : by(i) === by(i - 1) ? { x: bx(i - 1) + Math.sign(bx(i) - bx(i - 1)) * 0.78, y: by(i), x2: bx(i) - Math.sign(bx(i) - bx(i - 1)) * 0.82, y2: by(i), tone: 'hot', show: i + 1 } : { x: bx(i), y: by(i - 1) - 0.52, x2: bx(i), y2: by(i) + 0.55, tone: 'hot', show: i + 1 })]),
        line(0, 1.5 * gap, low + 0.55, how === 'fat' ? z('目录里只记着第一块', 'the directory only knows the first block') : z('目录里记着索引块', 'the directory knows the index block')), ...all.map((block, i) => line(i + 1, 1.5 * gap, low + 0.55, how === 'fat' ? (i + 1 === n ? z(`${block} 后面没有了，文件到头`, `nothing after ${block}: end of file`) : z(`表里 ${block} 那格写着 ${next.get(block)}`, `row ${block} of the table says ${next.get(block)}`)) : z(`第 ${i + 1} 个号是 ${block}，一步就到`, `number ${i + 1} is ${block}: one jump`), i + 1 === n)),
        p('read', 'count', { is: n, text: how === 'fat' ? z('读到最后一块要跟几步', 'steps to the last block') : z('一共几块', 'blocks in the file'), show: n, ask: true }),
      ]
    },
  }),
  material<{ bits: string; need: number }>({
    name: 'free-bitmap', title: ['位图：哪些块空着，一位管一块', 'A bitmap of free blocks'], course: 'operating systems',
    cue: /位(?:示)?图.{0,8}(?:空闲|盘块|块|内存|磁盘)|空闲(?:块|空间).{0,6}位(?:示)?图|空闲块(?:管理|链|表)|bitmap.{0,16}(?:free|block|disk)|free[- ]space (?:bitmap|management)/i,
    shows: 'one bit per block, 1 taken and 0 free, in rows of eight; the first run of zeros long enough for the request lights up',
    inputs: { bits: { value: '1101001000111000', is: 'the bits, 1 taken, 0 free' }, need: num(3, 1, 12, ['要连着几块', 'blocks in a row'], INT) }, end: 1,
    check: ({ bits }) => (!/^[01]{4,40}$/.test(bits) ? 'bits are 4 to 40 zeros and ones' : undefined),
    parts: ({ bits, need }, z) => {
      const at = bits.indexOf('0'.repeat(need)), rows = Math.ceil(bits.length / 8), low = -(rows - 1) - 1.6, inside = (i: number): boolean => at >= 0 && i >= at && i < at + need
      return [
        p('space', 'sheet', { x: [-1.3, 7.7], y: [low, 0.8] }), ...range(rows).map((r) => p('text', `r${r}`, { x: -0.65, y: -r, side: 'left', text: String(r * 8), tone: 'muted' })), ...[...bits].map((b, i) => p('box', `b${i}`, { x: i % 8, y: -Math.floor(i / 8), w: 0.92, h: 0.92, square: true, text: b, tone: b === '1' ? 'blue' : 'muted', fill: b === '1', ...(inside(i) ? { hide: 1 } : {}) })), ...range(bits.length).filter(inside).map((i) => p('box', `f${i}`, { x: i % 8, y: -Math.floor(i / 8), w: 0.92, h: 0.92, square: true, text: '0', tone: 'hot', fill: true, show: 1 })),
        line(0, 3.2, low + 0.6, z('1 占着，0 空着，左边是这行第一块的号', '1 taken, 0 free; row starts at the left number')), line(1, 3.2, low + 0.6, at < 0 ? z(`没有连着 ${need} 个 0`, `no ${need} zeros in a row`) : z(`从第 ${at} 块起连着 ${need} 个 0`, `${need} zeros in a row from block ${at}`), true),
        ...(at < 0 ? [] : [p('read', 'at', { is: at, text: z('从第几块开始给', 'given from block'), show: 1, ask: true })]), p('read', 'free', { is: [...bits].filter((b) => b === '0').length, text: z('一共空着几块', 'free blocks in all'), show: 1, ...(at < 0 ? { ask: true } : {}) }),
      ]
    },
  }),
  material<{ threads: number }>({
    name: 'thread-share', title: ['一个进程几个线程：哪些共用，哪些各有各的', 'What threads share'], course: 'operating systems',
    cue: /线程.{0,12}(?:共享|共用|资源|栈|区别|进程)|进程.{0,8}线程|多线程模型|threads? (?:share|of a process|and process)|process(?:es)? (?:and|vs\.?) threads?|shared by (?:all )?threads/i,
    shows: 'one process as a frame: code, data and open files at the top for everybody, and under it a stack, registers and a place in the code for every thread',
    inputs: { threads: num(3, 1, 4, ['几个线程', 'threads'], INT) },
    parts: ({ threads }, z) => {
      const w = 8.4 / threads, x = (i: number): number => neat((i + 0.5) * w)
      return [
        p('space', 'sheet', { x: [-0.4, 8.8], y: [-4, 2.3] }), p('box', 'process', { x: 4.2, y: -0.85, w: 8.9, h: 5.9, square: true, tone: 'ink' }), ...z('代码|全局数据、堆|打开的文件', 'code|globals, heap|open files').split('|').map((text, i) => p('box', `s${i}`, { x: neat((i + 0.5) * 2.8), y: 1.25, w: 2.6, h: 0.9, square: true, text, tone: 'green', fill: true })), p('text', 'nS', { x: 4.2, y: 0.42, text: z('↑ 大家共用', '↑ shared by all'), tone: 'green' }),
        ...range(threads).flatMap((i) => [p('box', `t${i}`, { x: x(i), y: -1.7, w: neat(w - 0.24), h: 3.3, square: true, tone: 'blue' }), p('text', `n${i}`, { x: x(i), y: -0.42, text: z(`线程 ${i + 1}`, `thread ${i + 1}`), tone: 'blue' }), ...z('栈|寄存器|走到哪', 'stack|registers|where it is').split('|').map((text, k) => p('box', `b${i}_${k}`, { x: x(i), y: neat(-1.1 - k * 0.8), w: neat(Math.min(3, w - 0.5)), h: 0.66, square: true, text, tone: 'hot', fill: true }))]),
        p('read', 'stacks', { is: threads, text: z('一共几个栈', 'stacks in all'), ask: true }), p('read', 'heaps', { is: 1, text: z('堆有几个', 'heaps') }),
      ]
    },
  }),
  material<{ C: number; T: number; P: number; blocks: number; how: string }>({
    name: 'double-buffer', title: ['单缓冲和双缓冲：读一块处理一块要多久', 'Single and double buffer'], course: 'operating systems',
    cue: /(?:单|双|循环)缓冲|缓冲区(?!溢出)|(?:single|double|circular) buffer/i,
    shows: 'three lanes along time, reading into the buffer, moving to the program and working on it, block after block. With one buffer the next read has to wait until it is empty',
    inputs: { T: num(100, 1, 1000, ['读一块', 'read one block'], { step: 1, unit: 'μs' }), C: num(5, 0, 1000, ['搬一次', 'move it'], { step: 1, unit: 'μs' }), P: num(50, 1, 1000, ['处理一块', 'work on it'], { step: 1, unit: 'μs' }), blocks: num(3, 2, 5, ['几块', 'blocks'], INT), how: { value: 'single', pick: ['single', 'double'] } },
    parts: ({ C, T, P, blocks, how }, z) => {
      const read: [number, number][] = [], move: [number, number][] = [], work: [number, number][] = [], room = how === 'single' ? 1 : 2
      for (let i = 0; i < blocks; i += 1) { const from = Math.max(read[i - 1]?.[1] ?? 0, move[i - room]?.[1] ?? 0); read.push([from, from + T]); const m = Math.max(from + T, work[i - 1]?.[1] ?? 0); move.push([m, m + C]); work.push([m + C, m + C + P]) }
      const all = work.at(-1)![1], W = 8.2, x = (t: number): number => neat(t / all * W), tones = ['blue', 'hot', 'green', 'violet', 'ink'] as const
      const lane = (id: string, list: readonly [number, number][], y: number): Part[] => list.flatMap(([a, b], i) => (b - a <= 0 ? [] : [p('box', `${id}${i}`, { x: neat((x(a) + x(b)) / 2), y, w: neat(Math.max(0.06, x(b) - x(a))), h: 0.72, square: true, fill: true, tone: tones[i]!, text: x(b) - x(a) > 0.5 ? String(i + 1) : '' })]))
      return [
        p('space', 'sheet', { x: [-1.5, W + 0.4], y: [-3.4, 0.7] }), ...z('读进来|搬过去|处理', 'read|move|work').split('|').map((text, i) => p('text', `n${i}`, { x: -0.15, y: -i, side: 'left', text, tone: 'ink' })), ...lane('r', read, 0), ...lane('m', move, -1), ...lane('w', work, -2), p('line', 'time', { x: 0, y: -2.55, x2: W, y2: -2.55, tone: 'ink' }), p('text', 't0', { x: 0, y: -2.95, text: '0', tone: 'muted' }), p('text', 't1', { x: W, y: -2.95, side: 'left', text: `{${all}} μs`, tone: 'muted', secret: true }),
        p('read', 'all', { is: all, text: z(`${blocks} 块一共`, `${blocks} blocks take`), unit: 'μs', ask: true }), p('read', 'each', { is: how === 'single' ? Math.max(T, P) + C : Math.max(T, C + P), text: z('后面每块平均', 'each further block'), unit: 'μs' }),
      ]
    },
  }),
  material<{ paths: string[]; find: string }>({
    name: 'path-tree', title: ['一层套一层：沿着路径往下找', 'Following a path down a tree'], course: 'operating systems',
    cue: /目录(?:树|结构|项)|文件路径|绝对路径|相对路径|路径解析|\bDOM\b.{0,4}(?:树|结构|节点|tree|node)|(?:HTML|网页).{0,8}(?:嵌套|树)|directory tree|file path|DOM tree|absolute path|path resolution/i,
    shows: 'a tree built from paths, such as folders and files or nested tags; the way to one of them lights up a level per step',
    inputs: { paths: { value: ['home/ann/notes.txt', 'home/ann/pic.png', 'home/bob', 'etc/hosts'], most: 8, is: 'paths with /, without the first one' }, find: { value: 'home/ann/notes.txt', is: 'the one to walk to' } },
    end: ({ find }) => find.replace(/^\/|\/$/g, '').split('/').length,
    check: ({ paths, find }) => { const clean = paths.map((one) => one.replace(/^\/|\/$/g, '')), want = find.replace(/^\/|\/$/g, ''); return clean.some((one) => one.split('/').length > 4 || one.split('/').some((w) => !w)) ? 'at most four names in a path, none empty' : !clean.some((one) => one === want || one.startsWith(want + '/')) ? 'find has to be one of the paths' : undefined },
    parts: ({ paths, find }, z) => {
      const clean = paths.map((one) => one.replace(/^\/|\/$/g, '')).sort(), want = find.replace(/^\/|\/$/g, '').split('/'), all = [...new Set(clean.flatMap((one) => one.split('/').map((_, i, list) => list.slice(0, i + 1).join('/'))))]
      const kids = (path: string): string[] => all.filter((one) => (path ? one.startsWith(path + '/') && !one.slice(path.length + 1).includes('/') : !one.includes('/'))), row = new Map<string, number>(); let n = 0
      const walk = (path: string): number => { const under = kids(path); const at = under.length ? under.map(walk).reduce((a, b) => a + b, 0) / under.length : n++; row.set(path, at); return at }
      walk('')
      const deep = (path: string): number => (path ? path.split('/').length : 0), most = Math.max(...all.map(deep)), gap = 9.2 / (most + 0.75), x = (path: string): number => neat(deep(path) * gap), step = 0.92, y = (path: string): number => neat(-row.get(path)! * step), w = Math.min(2.5, gap * 0.9), on = (path: string): number => { const list = path.split('/'); return path === '' ? 0 : list.every((one, i) => want[i] === one) ? list.length : -1 }
      const box = (path: string, id: string, more: object): Part => p('box', id, { x: x(path), y: y(path), w: path ? w : 1.15, h: 0.68, square: true, text: path ? path.split('/').at(-1)! : z('根', 'root'), ...more })
      return [
        p('space', 'sheet', { x: [-0.7, x(all.find((one) => deep(one) === most)!) + w / 2 + 0.25], y: [-(n - 1) * step - 0.6, 0.6] }),
        ...all.flatMap((path, i) => { const up = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '', s = on(path), from = { x: neat(x(up) + (up ? w / 2 : 0.575)), y: y(up), x2: neat(x(path) - w / 2), y2: y(path) }; return [p('line', `l${i}`, { ...from, tone: 'muted' }), ...(s > 0 ? [p('line', `m${i}`, { ...from, tone: 'hot', thick: true, show: s })] : []), box(path, `b${i}`, { tone: 'blue', ...(s > 0 ? { hide: s } : {}) }), ...(s > 0 ? [box(path, `h${i}`, { tone: 'hot', fill: true, show: s })] : [])] }),
        box('', 'root', { tone: 'hot', fill: true }), p('read', 'deep', { is: want.length, text: z('从根往下走几层', 'levels below the root'), show: want.length, ask: true }),
      ]
    },
  }),
]
