/** 数据结构：东西在内存里怎么摆，插进去、拿出来时谁跟着动。 */
import { line, neat, num, p, range } from './kit-parts.js';
import { material } from './kit-types.js';
const INT = { step: 1 };
/** 树状数组：第 i 格管住以 i 结尾、长 lowbit(i) 的一段。 */
export const lowbit = (i) => i & -i;
export const fenwickWalk = (i) => { const out = []; for (let at = i; at > 0; at -= lowbit(at))
    out.push(at); return out; };
/** 计数排序、基数排序的每一趟：按哪一位分，分完的样子。 */
export function radixRun(list) {
    const most = String(Math.max(...list)).length, out = [];
    let now = [...list];
    for (let d = 0; d < most; d += 1) {
        const buckets = range(10).map((b) => now.filter((v) => Math.floor(v / 10 ** d) % 10 === b));
        now = buckets.flat();
        out.push({ digit: d, buckets, after: now });
    }
    return out;
}
/** 希尔排序：按每个间隔各做一遍插入排序。 */
export function shellRun(list, gaps) {
    const now = [...list];
    return gaps.map((gap) => {
        for (let i = gap; i < now.length; i += 1)
            for (let j = i; j >= gap && now[j - gap] > now[j]; j -= gap)
                [now[j - gap], now[j]] = [now[j], now[j - gap]];
        return [...now];
    });
}
/** B 树一个个插，满了就从中间分开、中间那个往上提。`m` 是最多几个孩子。 */
export function bTree(keys, m) {
    let root = { keys: [], kids: [] }, splits = 0;
    const put = (at, key) => {
        const spot = at.keys.findIndex((k) => key < k), i = spot < 0 ? at.keys.length : spot;
        if (at.kids.length) {
            const grown = put(at.kids[i], key);
            if (!grown)
                return undefined;
            at.keys.splice(i, 0, grown.up);
            at.kids.splice(i + 1, 0, grown.right);
        }
        else
            at.keys.splice(i, 0, key);
        if (at.keys.length < m)
            return undefined;
        const mid = Math.floor((m - 1) / 2), up = at.keys[mid], right = { keys: at.keys.splice(mid + 1), kids: at.kids.splice(mid + 1) };
        at.keys.pop();
        splits += 1;
        return { up, right };
    };
    for (const key of keys) {
        const grown = put(root, key);
        if (grown)
            root = { keys: [grown.up], kids: [root, grown.right] };
    }
    return { root, splits };
}
export const STORES = [
    material({
        name: 'array-address', title: ['数组：为什么第几个都一步就到', 'Why any array item is one step away'], course: 'data structures',
        cue: /(?:数组|顺序表).{0,8}(?:随机(?:访问|存取)|地址|下标|连续|存储)|(?:random access|address).{0,10}array|array (?:index|address|layout)/i,
        shows: 'the items of an array side by side in memory with the address under each; the address of one item is the start plus index times size',
        inputs: { base: num(1000, 0, 1e6, ['开头的地址', 'start address'], INT), size: num(4, 1, 64, ['一个占几个字节', 'bytes per item'], INT), n: num(6, 2, 10, ['几个元素', 'items'], INT), i: num(3, 0, 9, ['要第几个（从 0 数）', 'index wanted'], INT) },
        check: ({ n, i }) => (i >= n ? 'that index is past the end' : undefined),
        parts: ({ base, size, n, i }, z) => [
            p('space', 'sheet', { x: [-0.75, n - 0.25], y: [-1.9, 1.5] }), ...range(n).flatMap((k) => [p('box', `c${k}`, { x: k, y: 0, w: 0.94, h: 0.9, square: true, text: `a[${k}]`, tone: k === i ? 'hot' : 'blue', fill: k === i }), ...(n <= 6 || k % 2 === i % 2 ? [p('text', `a${k}`, { x: k, y: -0.8, text: k === i ? `{base+${k}*size}` : String(base + k * size), tone: k === i ? 'hot' : 'muted', secret: k === i })] : [])]),
            ...(i > 0 ? [p('dim', 'skip', { x: -0.47, y: 0.72, x2: i - 0.47, y2: 0.72, text: z(`跳过 ${i} 个，每个 ${size} 字节`, `skip ${i}, ${size} bytes each`), tone: 'violet' })] : []), p('text', 'say', { x: (n - 1) / 2, y: -1.5, text: z('算一下就知道在哪，不用一个个数过去', 'one sum gives the place, no walking along'), tone: 'muted' }),
            p('read', 'address', { is: 'base+i*size', text: z(`a[${i}] 的地址`, `address of a[${i}]`), ask: true }),
        ],
    }),
    material({
        name: 'linked-nodes', title: ['链表：插进去、删掉，只改几根线', 'A linked list: change a few links'], course: 'data structures',
        cue: /链表|(?:前驱|后继)(?:指针|结点|节点)|哨兵结点|linked list|doubly[- ]linked|circular list/i,
        shows: 'boxes joined by arrows, single, double or closed into a ring; step by step the new node gets its links first and then the old link moves, or a node is skipped over',
        inputs: { shape: { value: 'single', pick: ['single', 'double', 'circular'] }, values: { value: ['A', 'B', 'C'], most: 5, is: 'the nodes in order' }, act: { value: 'insert', pick: ['insert', 'delete'] }, place: num(1, 1, 5, ['插在第几个后面／删第几个', 'insert after / delete number'], INT), value: { value: 'X', opt: true, is: 'the new one' } }, end: 2,
        check: ({ values, place: at, act }) => (values.length < 2 ? 'at least two nodes' : at > values.length ? 'there is no such node' : act === 'delete' && values.length < 3 ? 'keep at least two nodes after deleting' : undefined),
        parts: ({ shape, values, act, place: at, value }, z) => {
            const n = values.length, gap = Math.min(2.4, 9.2 / n), w = Math.min(1.1, gap * 0.56), x = (i) => neat((i - (n - 1) / 2) * gap), i = at - 1, both = shape === 'double', round = shape === 'circular', add = act === 'insert', end = i === n - 1, dy = both ? 0.16 : 0, low = -2.1;
            const cut = (k) => (add ? k === i : k === i || k === i - 1), hop = (id, from, to, more) => [p('arrow', id, { x: neat(x(from) + w / 2), y: dy, x2: neat(x(to) - w / 2 - 0.04), y2: dy, tone: 'ink', ...more }), ...(both ? [p('arrow', `${id}b`, { x: neat(x(to) - w / 2), y: -dy, x2: neat(x(from) + w / 2 + 0.04), y2: -dy, tone: 'muted', ...more })] : [])];
            const loop = (id, from, to, more) => [p('poly', id, { points: [`${neat(x(from) + w / 2)},0`, `${neat(x(from) + w / 2 + 0.28)},0`, `${neat(x(from) + w / 2 + 0.28)},1.05`, `${neat(x(to) - w / 2 - 0.28)},1.05`, `${neat(x(to) - w / 2 - 0.28)},0`], open: true, tone: 'ink', ...more }), p('arrow', `${id}a`, { x: neat(x(to) - w / 2 - 0.28), y: 0, x2: neat(x(to) - w / 2 - 0.02), y2: 0, tone: 'ink', ...more })];
            const mid = neat(end ? x(i) + gap * 0.5 : (x(i) + x(i + 1)) / 2), changed = add ? (both ? (end ? 2 : 4) : end && !round ? 1 : 2) : both ? (end || i === 0 ? 1 : 2) : i === 0 && !round ? 0 : 1, right = neat(x(n - 1) + w / 2 + (add && end ? gap * 0.62 : 0.5)), wide = Math.max(4.4, right);
            return [
                p('space', 'sheet', { x: [-Math.max(4.4, -x(0) + w / 2 + 0.5), wide], y: [low - 1, round || !add ? 1.5 : 0.95] }),
                ...values.map((v, k) => p('box', `n${k}`, { x: x(k), y: 0, w, h: 0.8, square: true, text: v, tone: 'blue', fill: true, ...(!add && k === i ? { hide: 2 } : {}) })), ...(!add ? [p('box', 'gone', { x: x(i), y: 0, w, h: 0.8, square: true, text: values[i], dash: true, tone: 'muted', show: 2 })] : []),
                ...range(n - 1).flatMap((k) => hop(`l${k}`, k, k + 1, cut(k) ? { hide: 2 } : {})), ...(round ? loop('back', n - 1, 0, (add && end) || (!add && (i === 0 || end)) ? { hide: 2 } : {}) : []),
                ...(add ? [
                    p('box', 'fresh', { x: mid, y: -1.45, w, h: 0.8, square: true, text: value, tone: 'hot', fill: true, show: 1 }),
                    ...(!end ? [p('arrow', 'next', { x: neat(mid + w * 0.3), y: -1.03, x2: neat(x(i + 1) - w * 0.2), y2: -0.44, tone: 'hot', thick: true, show: 1 })] : round ? [p('arrow', 'next', { x: neat(mid - w / 2), y: -1.45, x2: neat(x(0)), y2: -0.44, tone: 'hot', thick: true, show: 1 })] : []),
                    p('arrow', 'prev', { x: neat(x(i) + w * 0.2), y: -0.42, x2: neat(mid - w * 0.3), y2: -1.02, tone: 'green', thick: true, show: 2 }),
                    ...(both ? [p('arrow', 'prevB', { x: neat(mid - w * 0.48), y: -1.1, x2: neat(x(i) - w * 0.02), y2: -0.44, tone: 'hot', show: 1 }), ...(!end ? [p('arrow', 'nextB', { x: neat(x(i + 1) + w * 0.05), y: -0.42, x2: neat(mid + w * 0.5), y2: -1.1, tone: 'green', show: 2 })] : [])] : []),
                ] : i > 0 && !end ? [p('arrow', 'skip', { x: neat(x(i - 1) + w * 0.2), y: 0.42, x2: neat(x(i + 1) - w * 0.2), y2: 0.44, tone: 'green', thick: true, bend: 0.3, show: 2 }), ...(both ? [p('arrow', 'skipB', { x: neat(x(i + 1) - w * 0.2), y: -0.42, x2: neat(x(i - 1) + w * 0.2), y2: -0.44, tone: 'green', bend: 0.3, show: 2 })] : [])] : round ? (i === 0 ? loop('ring', n - 1, 1, { tone: 'green', thick: true, show: 2 }) : loop('ring', n - 2, 0, { tone: 'green', thick: true, show: 2 })) : []),
                line(0, 0, low - 0.55, add ? z(`要把 ${value} 插到 ${values[i]} 后面`, `put ${value} after ${values[i]}`) : z(`要删掉 ${values[i]}`, `take out ${values[i]}`)),
                line(1, 0, low - 0.55, add ? (end && !round && !both ? z(`先准备好 ${value}，它后面没有了`, `make ${value} ready: nothing follows it`) : z(`先把 ${value} 自己的线接好`, `first connect ${value}'s own links`)) : i === 0 ? z(`${values[0]} 是第一个，后面那个接替它`, `${values[0]} is the first: the next one takes over`) : z(`先找到它前面的 ${values[i - 1]}`, `find ${values[i - 1]}, the one before`)),
                line(2, 0, low - 0.55, add ? z(`再让 ${values[i]} 指向 ${value}，顺序反了会断`, `then ${values[i]} points to ${value}; the other order loses the rest`) : i > 0 && !end ? z(`${values[i - 1]} 直接指向 ${values[i + 1]}`, `${values[i - 1]} points straight to ${values[i + 1]}`) : i > 0 ? z(`${values[i - 1]} 成了最后一个`, `${values[i - 1]} is the last one now`) : z(`${values[1]} 成了第一个`, `${values[1]} is the first one now`), true),
                ...(add ? [p('read', 'links', { is: changed, text: z('一共接了几根线', 'links set'), show: 2, ask: true })] : [p('read', 'moves', { is: 0, text: z('别的元素要挪几个', 'other items that move'), show: 2, ask: true })]),
            ];
        },
    }),
    material({
        name: 'packed-matrix', title: ['特殊矩阵：只存一半，怎么找到第几个', 'Packing a triangular matrix'], course: 'data structures',
        cue: /矩阵.{0,6}压缩(?:存储)?|(?:对称|三角|稀疏|三对角|带状)矩阵.{0,8}(?:存储|压缩|下标|数组)|packed (?:matrix|storage)|(?:symmetric|triangular) matrix.{0,14}(?:stor|array|index)/i,
        shows: 'a symmetric or lower triangular matrix where only the lower half is stored, row after row in one array; one entry lights up in both, with its place in the array. Row and column count from 1',
        inputs: { n: num(5, 3, 6, ['几阶', 'order'], INT), shape: { value: 'symmetric', pick: ['symmetric', 'lower'] }, i: num(4, 1, 6, ['第几行', 'row'], INT), j: num(2, 1, 6, ['第几列', 'column'], INT) }, end: 1,
        check: ({ n, shape, i, j }) => (i > n || j > n ? 'row and column are within the matrix' : shape === 'lower' && j > i ? 'above the diagonal of a lower triangular matrix there are only zeros' : undefined),
        parts: ({ n, shape, i, j }, z) => {
            const r = Math.max(i, j), c = Math.min(i, j), k = (r * (r - 1)) / 2 + c - 1, all = (n * (n + 1)) / 2, s = Math.min(0.9, 4.2 / n), W = Math.min(0.62, 9 / all), x0 = -(n - 1) * s / 2, low = -n * s - 0.9, per = Math.min(all, 11), rows = Math.ceil(all / per), q = 9 / per, ax = (t) => neat(-4.5 + (t % per + 0.5) * q), ay = (t) => neat(low - Math.floor(t / per) * (q + 0.12));
            return [
                p('space', 'sheet', { x: [-4.8, 4.8], y: [neat(ay(all - 1) - q - 0.95), 0.75] }), ...range(n).flatMap((a) => range(n).map((b) => p('box', `m${a}_${b}`, { x: neat(x0 + b * s), y: neat(-a * s), w: neat(s * 0.94), h: neat(s * 0.94), square: true, text: b <= a ? String((a * (a + 1)) / 2 + b) : shape === 'lower' ? '0' : '', tone: b <= a ? 'blue' : 'muted', fill: b <= a }))),
                p('box', 'mine', { x: neat(x0 + (c - 1) * s), y: neat(-(r - 1) * s), w: neat(s * 0.94), h: neat(s * 0.94), square: true, text: String(k), tone: 'hot', fill: true, show: 1, secret: true }), ...(i < j ? [p('box', 'twin', { x: neat(x0 + (j - 1) * s), y: neat(-(i - 1) * s), w: neat(s * 0.94), h: neat(s * 0.94), square: true, text: '', tone: 'hot', dash: true, show: 1 })] : []),
                ...range(all).map((t) => p('box', `a${t}`, { x: ax(t), y: ay(t), w: neat(q * 0.94), h: neat(q * 0.8), square: true, text: String(t), tone: 'blue', fill: false })), p('box', 'spot', { x: ax(k), y: ay(k), w: neat(q * 0.94), h: neat(q * 0.8), square: true, text: String(k), tone: 'hot', fill: true, show: 1, secret: true }),
                line(0, 0, ay(all - 1) - q * 0.5 - 0.55, z('一行行接着放进一个数组，数字是下标', 'row after row into one array; the numbers are indexes')), line(1, 0, ay(all - 1) - q * 0.5 - 0.55, i < j ? z(`(${i}, ${j}) 和 (${j}, ${i}) 相等，找下面那个`, `(${i}, ${j}) equals (${j}, ${i}): use the lower one`) : z(`前面 ${r - 1} 行有 ${(r * (r - 1)) / 2} 个，这行再数 ${c} 个`, `${(r * (r - 1)) / 2} in the rows above, then ${c} in this row`), true),
                p('read', 'index', { is: k, text: z('在数组里的下标', 'index in the array'), show: 1, ask: true }), p('read', 'room', { is: all, text: z('一共存几个', 'entries stored'), show: 1 }),
            ];
        },
    }),
    material({
        name: 'fenwick', title: ['树状数组：几段加起来就是前缀和', 'Fenwick tree: a prefix from a few pieces'], course: 'data structures',
        cue: /树状数组|二叉索引树|fenwick|binary indexed tree|lowbit/i,
        shows: 'bars over the array showing which stretch each cell of the tree adds up; a prefix sum walks left, one bar per step',
        inputs: { list: { value: [3, 2, 5, 1, 4, 6, 2, 7], most: 12, is: 'the numbers' }, i: num(7, 1, 12, ['求前几个的和', 'sum of the first'], INT) }, end: ({ i }) => fenwickWalk(i).length,
        check: ({ list, i }) => (i > list.length ? 'there are fewer numbers than that' : list.length < 2 ? 'at least two numbers' : undefined),
        parts: ({ list, i }, z) => {
            const n = list.length, walk = fenwickWalk(i), sum = (k) => range(lowbit(k), k - lowbit(k)).reduce((s, t) => s + list[t], 0), high = (k) => neat(1 + Math.log2(lowbit(k)) * 0.95), top = Math.max(...range(n, 1).map(high)), total = neat(walk.reduce((s, k) => s + sum(k), 0)), wide = Math.min(1, n / 9);
            return [
                p('space', 'sheet', { x: [Math.min(0.35, (n + 1) / 2 - 4.4), Math.max(n + 0.65, (n + 1) / 2 + 4.4)], y: [-1.85, top + 0.65] }), ...list.flatMap((v, k) => [p('box', `v${k}`, { x: k + 1, y: 0, w: 0.94, h: 0.8, square: true, text: String(v), tone: 'muted' }), p('text', `n${k}`, { x: k + 1, y: -0.72, text: String(k + 1), tone: 'muted' })]),
                ...range(n, 1).flatMap((k) => { const s = walk.indexOf(k), mid = neat(k - (lowbit(k) - 1) / 2), bar = (id, more) => p('box', id, { x: mid, y: high(k), w: neat(lowbit(k) - 0.06 * wide), h: 0.76, square: true, text: String(neat(sum(k))), ...more }); return [bar(`t${k}`, { tone: 'blue', ...(s >= 0 ? { hide: s + 1 } : {}) }), ...(s >= 0 ? [bar(`w${k}`, { tone: 'hot', fill: true, show: s + 1 })] : [])]; }),
                line(0, (n + 1) / 2, -1.45, z('上面每块是它盖住的那几个数的和', 'each bar is the sum of what it covers')), ...walk.map((k, s) => line(s + 1, (n + 1) / 2, -1.45, k - lowbit(k) > 0 ? z(`拿第 ${k} 块：${neat(sum(k))}，再往左去 ${k - lowbit(k)}`, `take bar ${k}: ${neat(sum(k))}, then on to ${k - lowbit(k)}`) : z(`拿第 ${k} 块：${neat(sum(k))}，到头了`, `take bar ${k}: ${neat(sum(k))}, done`), s + 1 === walk.length)),
                p('read', 'sum', { is: total, text: z(`前 ${i} 个的和`, `sum of the first ${i}`), show: walk.length, ask: true }), p('read', 'pieces', { is: walk.length, text: z('加了几块', 'bars added'), show: walk.length }),
            ];
        },
    }),
    material({
        name: 'gap-sort', title: ['希尔排序：先隔得远地排，再越排越近', 'Shell sort: far apart first, then closer'], course: 'data structures',
        cue: /希尔排序|缩小增量|shell ?sort|diminishing increment/i,
        shows: 'the list after each pass, with the items one gap apart in one colour; big gaps move things far, and the last pass with gap 1 has little left to do',
        inputs: { list: { value: [49, 38, 65, 97, 76, 13, 27, 50], most: 10, is: 'the numbers' }, gaps: { value: [4, 2, 1], most: 4, is: 'the gaps, last one 1' } }, end: ({ gaps }) => gaps.length,
        check: ({ list, gaps }) => (list.length < 4 ? 'at least four numbers' : gaps.at(-1) !== 1 ? 'the last gap is 1' : gaps.some((g, i) => !Number.isInteger(g) || g < 1 || g >= list.length || (i > 0 && g >= gaps[i - 1])) ? 'gaps are whole, get smaller, and stay below the number of items' : undefined),
        parts: ({ list, gaps }, z) => {
            const runs = [list, ...shellRun(list, gaps)], n = list.length, tones = ['blue', 'hot', 'green', 'violet', 'ink'], h = 1.05, w = Math.min(1, 7.8 / n), x = (k) => neat(k * w);
            return [
                p('space', 'sheet', { x: [-1.95, neat((n - 0.4) * w)], y: [-(runs.length - 1) * h - 1.5, 0.65] }),
                ...runs.flatMap((row, r) => [p('text', `g${r}`, { x: -0.62, y: -r * h, side: 'left', text: r ? z(`隔 ${gaps[r - 1]}`, `gap ${gaps[r - 1]}`) : z('原来', 'start'), tone: 'ink', show: r }), ...row.map((v, k) => p('box', `v${r}_${k}`, { x: x(k), y: -r * h, w: neat(w * 0.93), h: 0.78, square: true, text: String(v), tone: r < gaps.length && gaps[r] > 1 ? tones[k % gaps[r] % 5] : 'blue', fill: r === runs.length - 1, show: r }))]),
                line(0, x((n - 1) / 2) - 0.6, -(runs.length - 1) * h - 1.05, z(`隔 ${gaps[0]} 个的是一组，各组自己排`, `items ${gaps[0]} apart are one group, sorted on their own`)), ...gaps.map((g, k) => line(k + 1, x((n - 1) / 2) - 0.6, -(runs.length - 1) * h - 1.05, k + 1 === gaps.length ? z('隔 1 就是普通插入排序，已经快好了', 'gap 1 is plain insertion sort, nearly done already') : z(`隔 ${g} 排完，接着隔 ${gaps[k + 1]}`, `gap ${g} is done, next gap ${gaps[k + 1]}`), k + 1 === gaps.length)),
            ];
        },
    }),
    material({
        name: 'bucket-pass', title: ['基数排序：按个位、十位一趟趟分桶', 'Radix sort: drop into buckets digit by digit'], course: 'data structures',
        cue: /基数排序|计数排序|桶排序|分配.{0,2}收集|radix sort|counting sort|bucket sort/i,
        shows: 'ten buckets 0 to 9; each step drops the numbers in by one digit, last digit first, and reads them out from left to right. One-digit numbers need a single pass, which is counting sort',
        inputs: { list: { value: [278, 109, 63, 930, 589, 184, 505, 269], most: 10, is: 'whole numbers from 0 to 999' } }, end: ({ list }) => String(Math.max(...list)).length,
        check: ({ list }) => (list.some((v) => !Number.isInteger(v) || v < 0 || v > 999) ? 'whole numbers from 0 to 999' : radixRun(list).some(({ buckets }) => buckets.some((one) => one.length > 5)) ? 'more than five numbers fall into one bucket; use fewer equal digits' : undefined),
        parts: ({ list }, z) => {
            const runs = radixRun(list), n = list.length, last = runs.length, deep = Math.max(...runs.flatMap(({ buckets }) => buckets.map(({ length }) => length))), q = 0.94, x = (b) => neat(b * q), lx = (k) => neat(4.5 * q + (k - (n - 1) / 2) * Math.min(0.94, 9 / n)), floor = -1.1 - deep * 0.56, names = z('个位|十位|百位', 'ones|tens|hundreds').split('|');
            return [
                p('space', 'sheet', { x: [-0.6, 9 * q + 0.6], y: [floor - 2.9, 0.65] }), ...list.map((v, k) => p('box', `s${k}`, { x: lx(k), y: 0, w: 0.9, h: 0.66, square: true, text: String(v), tone: 'ink' })),
                ...range(10).flatMap((b) => [p('line', `f${b}`, { x: x(b) - 0.4, y: floor, x2: x(b) + 0.4, y2: floor, tone: 'muted' }), p('text', `n${b}`, { x: x(b), y: floor - 0.38, text: String(b), tone: 'violet' })]),
                ...runs.flatMap(({ buckets, after }, r) => { const see = { show: r + 1, ...(r + 1 === last ? {} : { hide: r + 2 }) }; return [...buckets.flatMap((one, b) => one.map((v, k) => p('box', `b${r}_${b}_${k}`, { x: x(b), y: neat(floor + 0.34 + k * 0.56), w: 0.86, h: 0.52, square: true, text: String(v), tone: 'blue', fill: true, ...see }))), ...after.map((v, k) => p('box', `a${r}_${k}`, { x: lx(k), y: floor - 1.35, w: 0.9, h: 0.66, square: true, text: String(v), tone: r + 1 === last ? 'hot' : 'ink', fill: r + 1 === last, ...see })), line(r + 1, 4.5 * q, floor - 2.4, r + 1 === last ? z(`按${names[r]}分完再收，排好了`, `collected by ${names[r]}: sorted`) : z(`按${names[r]}分桶，再从左到右收回来`, `drop by ${names[r]}, collect left to right`), r + 1 === last)]; }),
                line(0, 4.5 * q, floor - 2.4, z('不比大小，只看每一位是几', 'nothing is compared, only digits are read')), p('read', 'passes', { is: last, text: z('一共分几趟', 'passes'), show: last, ask: true }),
            ];
        },
    }),
    material({
        name: 'b-tree', title: ['B 树：一个结点放好几个，所以很矮', 'A B-tree: many keys in a node, so it stays low'], course: 'data structures',
        cue: /B\s*[-－+＋]?\s*树|多路(?:平衡)?(?:查找|搜索)树|\bB[- ]?\+?[- ]?trees?\b|multiway search tree/i,
        shows: 'the tree that results from inserting the keys one after another, a full node splitting and sending its middle key up; then the way down to one key, a level per step',
        inputs: { keys: { value: [10, 20, 30, 40, 50, 60, 70, 80, 90], most: 15, is: 'keys in the order they are inserted' }, m: num(3, 3, 6, ['几阶（最多几个孩子）', 'order (most children)'], INT), find: num(60, -1e6, 1e6, ['要找哪个', 'key to find'], INT) },
        end: ({ keys, m, find }) => { let at = bTree(keys, m).root, k = 0; while (at) {
            k += 1;
            if (at.keys.includes(find))
                break;
            const spot = at.keys.findIndex((one) => find < one);
            at = at.kids[spot < 0 ? at.keys.length : spot];
        } return k; },
        check: ({ keys, m }) => (new Set(keys).size !== keys.length ? 'every key only once' : keys.length < 2 ? 'at least two keys' : (() => { let leaves = 0; const walk = (at) => { if (at.kids.length)
            at.kids.forEach(walk);
        else
            leaves += at.keys.length + 0.6; }; walk(bTree(keys, m).root); return leaves > 17; })() ? 'too many keys at the bottom to draw; use fewer keys' : undefined),
        parts: ({ keys, m, find }, z) => {
            const { root } = bTree(keys, m), q = 0.62, place = new Map();
            let right = 0, levels = 0;
            const walk = (at, deep) => { levels = Math.max(levels, deep + 1); const w = at.keys.length * q; if (!at.kids.length) {
                place.set(at, { x: right + w / 2, deep });
                right += w + 0.34;
                return right - 0.34 - w / 2;
            } const xs = at.kids.map((kid) => walk(kid, deep + 1)), x = (xs[0] + xs.at(-1)) / 2; place.set(at, { x, deep }); return x; };
            walk(root, 0);
            const W = right - 0.34, y = (deep) => -deep * 1.5, way = [];
            let at = root, found = false;
            while (at) {
                way.push(at);
                if (at.keys.includes(find)) {
                    found = true;
                    break;
                }
                const spot = at.keys.findIndex((k) => find < k);
                at = at.kids[spot < 0 ? at.keys.length : spot];
            }
            const all = [...place.entries()], low = y(levels - 1) - 1.35, mid = W / 2;
            return [
                p('space', 'sheet', { x: [Math.min(-0.3, mid - 4.3), Math.max(W + 0.3, mid + 4.3)], y: [low - 0.5, 0.6] }),
                ...all.flatMap(([one, { x, deep }], i) => { const s = way.indexOf(one), left = x - one.keys.length * q / 2; return [...(s >= 0 ? [p('box', `w${s}`, { x: neat(x), y: y(deep), w: neat(one.keys.length * q + 0.2), h: 0.88, square: true, fill: true, tone: 'hot', show: s + 1 })] : []), ...one.keys.map((k, t) => p('box', `k${i}_${t}`, { x: neat(left + (t + 0.5) * q), y: y(deep), w: q, h: 0.66, square: true, text: String(k), tone: s >= 0 && k === find ? 'hot' : 'blue', fill: true })), ...one.kids.map((kid, t) => { const to = place.get(kid), on = s >= 0 && way[s + 1] === kid, go = { x: neat(left + t * q), y: y(deep) - 0.33, x2: neat(to.x), y2: y(deep + 1) + 0.33 }; return p('line', `l${i}_${t}`, { ...go, tone: on ? 'hot' : 'muted', ...(on ? { thick: true } : {}) }); })]; }),
                line(0, mid, low, z(`${m} 阶：一个结点最多 ${m - 1} 个数`, `order ${m}: at most ${m - 1} keys in a node`)), ...way.map((one, s) => line(s + 1, mid, low, one.keys.includes(find) ? z(`第 ${s + 1} 层找到 ${find}`, `${find} found on level ${s + 1}`) : s + 1 === way.length ? z(`到底了也没有 ${find}`, `${find} is not in the tree`) : z(`${find} ${find < one.keys[0] ? `比 ${one.keys[0]} 小，走最左边` : find > one.keys.at(-1) ? `比 ${one.keys.at(-1)} 大，走最右边` : `在 ${one.keys.filter((k) => k < find).at(-1)} 和 ${one.keys.find((k) => k > find)} 之间`}`, `${find} ${find < one.keys[0] ? `is below ${one.keys[0]}: far left` : find > one.keys.at(-1) ? `is above ${one.keys.at(-1)}: far right` : `lies between ${one.keys.filter((k) => k < find).at(-1)} and ${one.keys.find((k) => k > find)}`}`), s + 1 === way.length)),
                p('read', 'reads', { is: way.length, text: z('读了几个结点', 'nodes read'), show: way.length, ask: true }), p('read', 'levels', { is: levels, text: z('树有几层', 'levels'), show: way.length }), ...(found ? [] : [p('read', 'none', { is: 0, text: z(`${find} 在不在`, `is ${find} there`), options: z('不在|在', 'no|yes').split('|'), show: way.length })]),
            ];
        },
    }),
];
//# sourceMappingURL=kit-stores.js.map