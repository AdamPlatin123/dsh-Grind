/** 计算机网络：路怎么找。路由器、交换机、自治系统都由程序真的算一遍，换一张拓扑，结果跟着换。 */
import { badLink, linksOf, node, ring, web } from './kit-links.js';
import { line, neat, num, p, range } from './kit-parts.js';
import { material } from './kit-types.js';
const INT = { step: 1 };
const LINKS = (value, most, is = 'links with their length, such as "A-B 3"') => ({ value, most, is });
/** 每一轮把自己的表告诉邻居，听来的更近就改。直到没人再改。 */
export function vectorRun(names, links) {
    const n = names.length, near = (i, j) => Math.min(Infinity, ...links.filter(({ a, b }) => (a === names[i] && b === names[j]) || (b === names[i] && a === names[j])).map(({ w }) => w));
    const first = range(n).map((i) => range(n).map((j) => (i === j ? 0 : near(i, j)))), rounds = [first];
    for (let round = 0; round < n + 1; round += 1) {
        const old = rounds.at(-1), next = old.map((row, i) => row.map((d, j) => Math.min(d, ...range(n).filter((k) => k !== i).map((k) => near(i, k) + old[k][j]))));
        if (next.every((row, i) => row.every((d, j) => d === old[i][j])))
            break;
        rounds.push(next);
    }
    return rounds;
}
/** 号最小的当根，每台留一条离根最近的路，别的线先不用。一样近时挑号小的邻居。 */
export function spanRun(names, links) {
    const root = names[0], far = new Map([[root, 0]]);
    for (let round = 0; round < names.length; round += 1)
        for (const { a, b, w } of links)
            for (const [x, y] of [[a, b], [b, a]]) {
                const d = (far.get(x) ?? Infinity) + w;
                if (d < (far.get(y) ?? Infinity))
                    far.set(y, d);
            }
    const keep = new Set();
    for (const name of names) {
        if (name === root)
            continue;
        const ways = links.flatMap(({ a, b, w }, i) => (a === name || b === name ? [{ i, peer: a === name ? b : a, d: (far.get(a === name ? b : a) ?? Infinity) + w }] : [])).filter(({ d }) => d === far.get(name)).sort((x, y) => names.indexOf(x.peer) - names.indexOf(y.peer));
        if (ways[0])
            keep.add(ways[0].i);
    }
    return { root, far, keep };
}
export const ROUTE = [
    material({
        name: 'trace-route', title: ['traceroute：一站一站问出路', 'traceroute asks hop by hop'], course: 'networks',
        cue: /traceroute|tracert|\bTTL\b(?=.{0,10}(?:跳|减|路由|超时|expire|hop|router))|(?:IP|数据报).{0,12}\bTTL\b|生存时间.{0,8}(?:减|到 0|IP)|\bICMP\b|time[- ]to[- ]live/i,
        shows: 'routers in a row: a probe with TTL 1 dies at the first and its ICMP note comes back, TTL 2 gets one further, and so on until the target answers',
        inputs: { hops: num(3, 1, 5, ['中间几台路由器', 'routers on the way'], INT) }, end: ({ hops }) => hops + 1,
        parts: ({ hops }, z) => {
            const n = hops + 2, gap = 8.4 / (n - 1), x = (i) => neat(i * gap), w = Math.min(1.3, gap * 0.72);
            return [
                p('space', 'sheet', { x: [-0.9, 9.3], y: [-2.6, 1.9] }), ...range(n - 1).map((i) => p('line', `l${i}`, { x: x(i) + w / 2, y: 0, x2: x(i + 1) - w / 2, y2: 0, tone: 'muted' })),
                ...range(n).map((i) => p('box', `r${i}`, { x: x(i), y: 0, w, h: 0.72, text: i === 0 ? z('我', 'me') : i === n - 1 ? z('目标', 'end') : `R${i}`, tone: i === 0 ? 'violet' : i === n - 1 ? 'green' : 'blue', fill: true })),
                ...range(hops + 1, 1).flatMap((k) => {
                    const on = { show: k, ...(k === hops + 1 ? {} : { hide: k + 1 }) };
                    return [
                        p('arrow', `go${k}`, { x: 0, y: 1, x2: x(k), y2: 1, text: `TTL = ${k}`, tone: 'hot', thick: true, ...on }), p('box', `at${k}`, { x: x(k), y: 0, w: w + 0.16, h: 0.88, tone: 'hot', ...on }), p('arrow', `back${k}`, { x: x(k), y: -0.95, x2: 0, y2: -0.95, text: k > hops ? z('到了', 'reached') : z('ICMP 超时', 'ICMP expired'), tone: 'green', ...on }),
                        p('text', `say${k}`, { x: 4.2, y: -2.15, text: k > hops ? z('目标自己回话，问完了', 'the target itself answers: done') : z(`过一站减 1，到 R${k} 成了 0，它报上地址`, `minus 1 per hop: 0 at R${k}, it sends its address`), tone: 'ink', ...on }),
                    ];
                }),
                p('read', 'sent', { is: hops + 1, text: z('要发几种 TTL', 'TTL values needed'), show: hops + 1, ask: true }),
            ];
        },
    }),
    material({
        name: 'file-swarm', title: ['人越多：服务器发，还是大家互相传', 'Server or peers, as more people come'], course: 'networks',
        cue: /\bP2P\b|对等(?:网络|方式|连接)|BitTorrent|种子下载|peer[- ]to[- ]peer|文件分发|file distribution/i,
        shows: 'time to give a file to N people: straight up when one server sends every copy, levelling off when the peers pass pieces on. Drag N',
        inputs: { F: num(8000, 1, 1e6, ['文件大小', 'file size'], { step: 100, unit: 'Mbit' }), us: num(100, 1, 1e5, ['服务器上传', 'server upload'], { step: 1, unit: 'Mbit/s' }), u: num(10, 0.1, 1e4, ['每人上传', 'upload per peer'], { step: 1, unit: 'Mbit/s' }), d: num(50, 0.1, 1e5, ['每人下载', 'download per peer'], { step: 1, unit: 'Mbit/s' }), N: num(30, 1, 100, ['几个人要', 'people'], { step: 1 }) },
        parts: ({ F, us, u, d }, z) => {
            const cs = (n) => Math.max(n * F / us, F / d), top = cs(100) * 1.08;
            return [
                p('axes', 'plane', { x: [0, 108], y: [0, neat(top)], xLabel: z('人数', 'people'), yLabel: z('时间 / s', 'time / s') }), p('curve', 'server', { y: 'max(x*F/us,F/d)', from: 1, to: 104, tone: 'hot', thick: true }), p('curve', 'peers', { y: 'max(F/us,F/d,x*F/(us+x*u))', from: 1, to: 104, tone: 'green', thick: true }),
                p('text', 'nS', { x: 70, y: neat(cs(70)), side: 'left', text: z('服务器一份份发', 'server sends all'), tone: 'hot' }), p('text', 'nP', { x: 84, y: neat(Math.max(F / us, F / d, 84 * F / (us + 84 * u))), side: 'above', text: z('互相传', 'peers share'), tone: 'green' }),
                p('dot', 'a', { x: 'N', y: 'max(N*F/us,F/d)', tone: 'hot', move: ['N'] }), p('dot', 'b', { x: 'N', y: 'max(F/us,F/d,N*F/(us+N*u))', tone: 'green' }),
                p('read', 'cs', { is: 'max(N*F/us,F/d)', text: z('服务器一份份发', 'server sends all'), unit: 's' }), p('read', 'p2p', { is: 'max(F/us,F/d,N*F/(us+N*u))', text: z('互相传', 'peers share'), unit: 's', ask: true }),
            ];
        },
    }),
    material({
        name: 'vlan-ports', title: ['VLAN：同一台交换机，分成几个网', 'VLANs on one switch'], course: 'networks',
        cue: /\bVLANs?\b|虚拟局域网|广播域|virtual LAN|broadcast domain/i,
        shows: 'one switch with a VLAN number on every port: a broadcast from one port reaches only the ports with the same number',
        inputs: { vlans: { value: ['10', '10', '20', '10', '20', '30'], most: 8, is: 'VLAN number of each port, left to right' }, from: num(1, 1, 8, ['从第几个口广播', 'broadcast from port'], INT) }, end: 1,
        check: ({ vlans, from }) => (from > vlans.length ? 'there is no such port' : undefined),
        parts: ({ vlans, from }, z) => {
            const n = vlans.length, W = 9, x = (i) => neat((i + 0.5) * W / n), kinds = [...new Set(vlans)], tone = (v) => ['blue', 'violet', 'green', 'ink'][kinds.indexOf(v) % 4], mine = vlans[from - 1], got = vlans.flatMap((v, i) => (v === mine && i !== from - 1 ? [i] : []));
            return [
                p('space', 'sheet', { x: [-0.3, W + 0.3], y: [-3.5, 1.6] }), p('box', 'switch', { x: W / 2, y: 0.62, w: W, h: 1.35, square: true, text: '', tone: 'ink' }), p('text', 'name', { x: W / 2, y: 0.9, text: z('交换机', 'switch'), tone: 'ink' }),
                ...vlans.flatMap((v, i) => [p('box', `o${i}`, { x: x(i), y: 0.24, w: 0.82, h: 0.5, square: true, text: v, tone: tone(v), fill: true }), p('line', `w${i}`, { x: x(i), y: 0, x2: x(i), y2: -1.5, tone: 'muted' }), p('thing', `h${i}`, { what: 'laptop', x: x(i), y: -1.9, size: Math.min(1, W / n * 0.8) })]),
                p('arrow', 'up', { x: x(from - 1) - 0.14, y: -1.4, x2: x(from - 1) - 0.14, y2: -0.05, tone: 'hot', thick: true, show: 1 }), ...got.map((i) => p('arrow', `to${i}`, { x: x(i), y: -0.05, x2: x(i), y2: -1.4, tone: 'hot', thick: true, show: 1 })),
                line(0, W / 2, -3, z('口上的数字是它属于哪个 VLAN', 'the number on a port is its VLAN')), line(1, W / 2, -3, got.length ? z(`只送到同是 ${mine} 的口，别的收不到`, `only ports of VLAN ${mine} get it, no others`) : z(`没有别的口在 ${mine}，谁也收不到`, `no other port is in VLAN ${mine}: nobody gets it`), true),
                p('read', 'got', { is: got.length, text: z('几台收得到', 'machines that get it'), show: 1, ask: true }),
            ];
        },
    }),
    material({
        name: 'break-loops', title: ['生成树协议：把绕圈的线先停掉', 'Spanning tree: switch off the loops'], course: 'networks',
        cue: /生成树协议|\bR?STP\b(?!\s*算法)|广播风暴|根(?:桥|网桥|交换机)|spanning tree protocol|broadcast storm|root bridge/i,
        shows: 'switches joined in loops: the smallest number becomes the root, every other switch keeps its one cheapest way there, and the links left over are blocked',
        inputs: { links: LINKS(['1-2', '1-3', '2-3', '2-4', '3-4'], 10, 'links between switches, named by their number, with a cost if it matters, such as "1-2 4"') }, end: 3,
        check: ({ links }) => { const { bad, names, links: all } = linksOf(links); return bad ? badLink(bad) : names.length > 7 ? 'at most seven switches' : spanRun(names, all).far.size < names.length ? 'every switch has to be joined to the others' : undefined; },
        parts: ({ links }, z) => {
            const { names, links: all } = linksOf(links), { root, far, keep } = spanRun(names, all), weighted = all.some(({ w }) => w !== 1), cut = all.length - keep.size, spots = ring(names, 2);
            return [
                p('space', 'sheet', { x: [-4.3, 4.3], y: [-3.5, 2.9] }),
                ...web(spots, all, weighted, { node: (name) => (name === root ? { hide: 1 } : {}), edge: (_, i) => (keep.has(i) ? { hide: 2 } : { hide: 3 }) }),
                ...web(spots, all.filter((_, i) => keep.has(i)), false, {}).filter(({ id }) => id.startsWith('e')).map((one) => ({ ...one, id: 'k' + one.id, tone: 'green', thick: true, show: 2 })),
                ...web(spots, all.filter((_, i) => !keep.has(i)), false, {}).filter(({ id }) => id.startsWith('e')).flatMap((one) => [{ ...one, id: 'x' + one.id, tone: 'hot', dash: true, show: 3 }, p('text', 'c' + one.id, { x: neat((Number(one.x) + Number(one.x2)) / 2), y: neat((Number(one.y) + Number(one.y2)) / 2), text: '✕', big: true, tone: 'hot', show: 3 })]),
                ...node('root', spots.get(root), root, { tone: 'hot', show: 1 }),
                line(0, 0, -3.05, z('有圈：广播会一直转下去', 'there is a loop: a broadcast goes round for ever')), line(1, 0, -3.05, z(`号最小的 ${root} 当根`, `the smallest number, ${root}, is the root`)), line(2, 0, -3.05, z('每台只留一条离根最近的路', 'each keeps its one cheapest way to the root')), line(3, 0, -3.05, z(`剩下 ${cut} 条先停掉，坏了别的再启用`, `${cut} left over: blocked, kept as spares`), true),
                p('read', 'cut', { is: cut, text: z('停掉几条线', 'links blocked'), show: 3, ask: true }), p('read', 'far', { is: Math.max(...far.values()), text: z('离根最远的一台花费', 'largest cost to the root'), show: 3 }),
            ];
        },
    }),
    material({
        name: 'distance-tables', title: ['距离向量：听邻居说，一轮轮改自己的表', 'Distance vector, round by round'], course: 'networks',
        cue: /距离[- ]?(?:向量|矢量)|\bRIP\b|路由表.{0,10}(?:更新|交换|收敛)|distance[- ]vector/i,
        shows: 'a small network above a table of who is how far from whom; every step each router hears its neighbours and the cells that got shorter light up, until nothing changes',
        inputs: { links: LINKS(['A-B 1', 'B-C 2', 'C-D 1', 'A-C 7'], 9) },
        end: ({ links }) => { const { names, links: all } = linksOf(links); return vectorRun(names, all).length - 1; },
        check: ({ links }) => { const { bad, names, links: all } = linksOf(links); return bad ? badLink(bad) : names.length > 5 ? 'at most five routers' : all.some(({ w, oneWay }) => w <= 0 || oneWay) ? 'links go both ways and have a length above 0' : undefined; },
        parts: ({ links }, z) => {
            const { names, links: all } = linksOf(links), rounds = vectorRun(names, all), n = names.length, last = rounds.length - 1, spots = ring(names, 1.5, -3, 0.2), x = (j) => neat(0.9 + j * 0.84), y = (i) => neat(1.35 - i * 0.72), shown = (v) => (Number.isFinite(v) ? String(neat(v)) : '∞');
            return [
                p('space', 'sheet', { x: [-5.1, Math.max(3.6, x(n - 1) + 0.6)], y: [-2.9, 2.5] }), ...web(spots, all, true),
                ...names.flatMap((name, i) => [p('text', `c${i}`, { x: x(i), y: 2, text: name, tone: 'ink' }), p('text', `r${i}`, { x: 0.15, y: y(i), text: name, tone: 'ink' })]),
                ...rounds.flatMap((table, k) => table.flatMap((row, i) => row.flatMap((v, j) => {
                    const fresh = k > 0 && rounds[k - 1][i][j] !== v, goes = rounds.findIndex((one, m) => m > k && one[i][j] !== v), lit = fresh && k < last;
                    return k > 0 && !fresh ? [] : [...(lit ? [p('box', `h${k}_${i}_${j}`, { x: x(j), y: y(i), w: 0.8, h: 0.68, square: true, text: shown(v), tone: 'hot', fill: true, show: k, hide: k + 1 })] : []), p('box', `v${k}_${i}_${j}`, { x: x(j), y: y(i), w: 0.8, h: 0.68, square: true, text: shown(v), tone: i === j ? 'muted' : fresh && k === last ? 'hot' : 'blue', fill: fresh && k === last, show: lit ? k + 1 : k, ...(goes < 0 ? {} : { hide: goes }) })];
                }))),
                line(0, -0.6, -2.45, z('开头只知道直接连着的邻居', 'at first each knows only its neighbours'), last === 0), ...range(last, 1).map((k) => line(k, -0.6, -2.45, k === last ? z(`第 ${k} 轮以后没有人再改`, `after round ${k} nothing changes any more`) : z(`第 ${k} 轮：经过邻居更近，就改`, `round ${k}: shorter through a neighbour, so change it`), k === last)),
                p('read', 'rounds', { is: last, text: z('几轮以后不再变', 'rounds until it settles'), show: last, ask: true }),
            ];
        },
    }),
    material({
        name: 'as-route', title: ['BGP：经过的自治系统越少越好', 'BGP picks the shortest AS path'], course: 'networks',
        cue: /\bBGP\b|自治系统|边界网关|\bAS[- ]?PATH\b|autonomous systems?|border gateway/i,
        shows: 'the same destination announced along several chains of autonomous systems, drawn as rows; with no policy in the way the shortest chain is taken',
        inputs: { paths: { value: ['AS2 AS5 AS9', 'AS3 AS9', 'AS4 AS6 AS7 AS9'], most: 4, is: 'one AS path per entry, from the neighbour to the target' } }, end: 1,
        check: ({ paths }) => (paths.some((one) => one.trim().split(/\s+/).length > 5) ? 'at most five systems on a path' : undefined),
        parts: ({ paths }, z) => {
            const rows = paths.map((one) => one.trim().split(/\s+/)), least = Math.min(...rows.map(({ length }) => length)), best = rows.findIndex(({ length }) => length === least), most = Math.max(...rows.map(({ length }) => length)), gap = 7.2 / most, n = rows.length, y = (i) => neat((n - 1) / 2 * 1.3 - i * 1.3), low = y(n - 1) - 1.55;
            const draw = (row, i, id, more) => row.flatMap((name, j) => { const at = neat(1.1 + (j + 0.5) * gap), w = Math.min(1.25, gap * 0.72); return [p('arrow', `${id}a${i}_${j}`, { x: j ? neat(at - gap + w / 2) : 0.62, y: j ? y(i) : neat(y(i) * 0.3), x2: neat(at - w / 2 - 0.05), y2: y(i), tone: 'muted', ...more }), p('box', `${id}b${i}_${j}`, { x: at, y: y(i), w, h: 0.72, text: name, tone: 'blue', fill: true, ...more })]; });
            return [
                p('space', 'sheet', { x: [-0.9, 8.6], y: [low, y(0) + 0.8] }), ...rows.flatMap((row, i) => draw(row, i, 'p', {})), ...draw(rows[best], best, 'q', { tone: 'green', show: 1 }), p('box', 'me', { x: 0, y: 0, w: 1.2, h: 0.8, text: z('我这边', 'us'), tone: 'violet', fill: true }),
                line(0, 3.9, low + 0.5, z('同一个目的地，邻居们报来几条路', 'neighbours announce several ways there')), line(1, 3.9, low + 0.5, z(`第 ${best + 1} 条只经过 ${least} 个，选它`, `way ${best + 1} crosses only ${least}: take it`), true), p('read', 'least', { is: least, text: z('选中的路经过几个自治系统', 'systems on the chosen path'), show: 1, ask: true }),
            ];
        },
    }),
    material({
        name: 'cell-handover', title: ['手机走着走着换基站', 'Changing towers on the move'], course: 'networks',
        cue: /越区切换|小区切换|(?:基站|无线|Wi-?Fi|移动).{0,6}切换|漫游|基站|hand-?over|hand-?off|cell tower/i,
        shows: 'signal of two towers along the way between them: one falls, the other rises, and the phone changes only when the new one is stronger by a margin, so it does not flip back and forth. Drag the phone',
        inputs: { gap: num(2, 0.5, 20, ['两个基站相距', 'distance between towers'], { step: 0.5, unit: 'km' }), margin: num(3, 0, 12, ['强多少才换', 'margin'], { step: 1, unit: 'dB' }), x: num(0.7, 0.1, 19.9, ['手机走到', 'phone at'], { step: 0.05, unit: 'km', opt: true, unsaid: (given) => given.gap * 0.35 }) },
        parts: ({ gap, margin }, z) => {
            const a = (x) => `(-60-35*log(max(${x},${neat(gap * 0.02)})*${neat(10 / gap)}))`, turn = neat(gap * 10 ** (margin / 35) / (1 + 10 ** (margin / 35)));
            return [
                p('let', 's', { is: `min(x,${neat(gap * 0.98)})` }), p('axes', 'plane', { x: [0, neat(gap * 1.02)], y: [-103, -32], xLabel: z('离左边基站 / km', 'from the left tower / km'), yLabel: z('信号 / dBm', 'signal / dBm') }),
                p('curve', 'A', { y: `-60-35*log(max(x,${neat(gap * 0.02)})*${neat(10 / gap)})`, from: neat(gap * 0.02), to: neat(gap * 0.98), tone: 'blue', thick: true }), p('curve', 'B', { y: `-60-35*log(max(${gap}-x,${neat(gap * 0.02)})*${neat(10 / gap)})`, from: neat(gap * 0.02), to: neat(gap * 0.98), tone: 'green', thick: true }),
                p('text', 'nA', { x: neat(gap * 0.13), y: -40, text: z('左边的', 'left'), tone: 'blue' }), p('text', 'nB', { x: neat(gap * 0.87), y: -40, text: z('右边的', 'right'), tone: 'green' }), p('line', 'turn', { x: turn, y: -103, x2: turn, y2: -36, dash: true, tone: 'hot' }), p('text', 'nT', { x: turn, y: -36, side: 'above', text: z('在这里换', 'changes here'), tone: 'hot', secret: true }),
                p('dot', 'phone', { x: 's', y: `if(s<${turn},${a('s')},${a(`${gap}-s`)})`, tone: 'hot', move: ['x'] }), p('read', 'turn', { is: turn, text: z('走到哪里换', 'changes at'), unit: 'km', ask: true }), p('read', 'on', { is: `if(s<${turn},0,1)`, text: z('现在连着', 'now on'), options: z('左边的基站|右边的基站', 'the left tower|the right tower').split('|') }),
            ];
        },
    }),
];
//# sourceMappingURL=kit-route.js.map