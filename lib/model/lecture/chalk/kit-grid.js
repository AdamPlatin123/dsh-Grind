/** 电机和电力第二批：启动方式、电压调节、电网接线、短路电流、继电保护、接地与漏电、线路模型、潮流。 */
import { metric } from './kit-charge.js';
import { during, line, neat, num, p, range, said, through } from './kit-parts.js';
import { capacitor, ground, inductor, joint, resistor, wire } from './kit-symbols.js';
import { material } from './kit-types.js';
const tidy = (v, n = 5) => { const t = Number(v.toPrecision(n)); return Math.abs(t) < 1e-12 ? 0 : neat(t); };
const short = (v, n = 4) => said(String(Number(v.toPrecision(n))));
const add = (a, b) => [a[0] + b[0], a[1] + b[1]], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], div = (a, b) => { const d = b[0] ** 2 + b[1] ** 2; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; }, conj = (a) => [a[0], -a[1]], size = (a) => Math.hypot(a[0], a[1]), turn = (a) => Math.atan2(a[1], a[0]) * 180 / Math.PI;
/** 短路处的电流：三相、单相接地、两相、两相接地，标幺值。 */
export function faultOf(how, X1, X2, X0, E) {
    if (how === 'three-phase')
        return { I1: E / X1, I: E / X1 };
    if (how === 'one phase to ground') {
        const I1 = E / (X1 + X2 + X0);
        return { I1, I: 3 * I1 };
    }
    if (how === 'two phases') {
        const I1 = E / (X1 + X2);
        return { I1, I: Math.sqrt(3) * I1 };
    }
    const par = X2 * X0 / (X2 + X0), I1 = E / (X1 + par);
    return { I1, I: Math.sqrt(3) * Math.sqrt(1 - X2 * X0 / (X2 + X0) ** 2) * I1 };
}
/** π 形线路：知道末端，倒推首端。电压是线电压 kV，功率 MW、Mvar。 */
export function sendEnd(r, x, b, len, U2, P, Q) {
    const V2 = [U2 / Math.sqrt(3), 0], I2 = conj(div([P / 3, Q / 3], V2)), half = [0, b * 1e-6 * len / 2], Iz = add(I2, mul(V2, half)), V1 = add(V2, mul(Iz, [r * len, x * len]));
    return { U1: [V1[0] * Math.sqrt(3), V1[1] * Math.sqrt(3)], I2, loss: 3 * size(Iz) ** 2 * r * len, charge: b * 1e-6 * len * U2 * U2 };
}
/** 牛顿法算潮流：1 号母线电压 1∠0，别的母线给出用掉的 P、Q（标幺）。算不拢返回 undefined。 */
export function flowOf(n, lines, loads) {
    const V = range(n).map(() => [1, 0]), inject = (i) => lines.reduce((s, l) => { if (l.a !== i && l.b !== i)
        return s; const j = l.a === i ? l.b : l.a; return add(s, mul(V[i], conj(div(sub(V[i], V[j]), [l.r, l.x])))); }, [0, 0]), miss = () => range(n - 1, 1).flatMap((i) => { const s = inject(i); return [s[0] + loads[i][0], s[1] + loads[i][1]]; }), m = 2 * (n - 1);
    for (let it = 0; it < 30; it += 1) {
        const f = miss();
        if (Math.max(...f.map(Math.abs)) < 1e-10)
            return { V, flows: lines.map((l) => { const I = div(sub(V[l.a], V[l.b]), [l.r, l.x]); return { from: mul(V[l.a], conj(I)), to: mul(V[l.b], conj(I)) }; }) };
        const J = range(m).map(() => new Array(m + 1).fill(0));
        for (const c of range(m)) {
            const i = 1 + Math.floor(c / 2), part = c % 2, h = 1e-7;
            V[i][part] += h;
            const g = miss();
            V[i][part] -= h;
            for (const q of range(m))
                J[q][c] = (g[q] - f[q]) / h;
        }
        for (const q of range(m))
            J[q][m] = -f[q];
        for (const c of range(m)) {
            const at = range(m - c, c).reduce((best, q) => (Math.abs(J[q][c]) > Math.abs(J[best][c]) ? q : best), c);
            if (Math.abs(J[at][c]) < 1e-12)
                return undefined;
            [J[c], J[at]] = [J[at], J[c]];
            for (const q of range(m))
                if (q !== c) {
                    const k = J[q][c] / J[c][c];
                    for (let w = c; w <= m; w += 1)
                        J[q][w] -= k * J[c][w];
                }
        }
        for (const c of range(m))
            V[1 + Math.floor(c / 2)][c % 2] += J[c][m] / J[c][c];
    }
    return undefined;
}
const readLines = (list) => { const all = list.map((one) => /^\s*([1-6])\s*[-–]\s*([1-6])\s+(\d*\.?\d+)\s+(\d*\.?\d+)\s*$/.exec(one)); return all.some((m) => !m || m[1] === m[2] || Number(m[3]) + Number(m[4]) === 0) ? undefined : all.map((m) => ({ a: Number(m[1]) - 1, b: Number(m[2]) - 1, r: Number(m[3]), x: Number(m[4]) })); };
const readLoads = (list) => { const all = list.map((one) => one.trim().replace(/−/g, '-').split(/[\s,，]+/).map(Number)); return all.some((v) => v.length !== 3 || !v.every(Number.isFinite) || !Number.isInteger(v[0]) || v[0] < 2 || v[0] > 6) ? undefined : all.map((v) => ({ at: v[0] - 1, s: [v[1], v[2]] })); };
export const GRID = [
    material({
        name: 'start-ways', title: ['电机怎么启动：电流要小，力气要够', 'Ways to start a motor'], course: 'electric power',
        cue: /(?:启动|起动)(?:方式|方法)|(?:直接|全压|降压|软)(?:启动|起动)|自耦(?:变压器)?.{0,4}(?:启动|起动|降压)|软启动器|(?:star[- ]delta|soft|direct[- ]on[- ]line|reduced[- ]voltage|autotransformer) start|motor start(?:ing|er)/i,
        shows: 'for each way of starting, the current taken from the line and the turning force at standstill, with the force the load needs marked: lowering the voltage cuts both',
        inputs: { Is: num(6, 1, 15, ['直接启动电流是额定的几倍', 'starting current, times rated'], { step: 0.5 }), Ts: num(1.8, 0.1, 5, ['直接启动转矩是额定的几倍', 'starting torque, times rated'], { step: 0.1 }), load: num(0.7, 0, 5, ['负载启动要的转矩', 'torque the load needs, times rated'], { step: 0.1 }), tap: num(0.73, 0.3, 1, ['自耦变压器抽头', 'autotransformer tap'], { step: 0.05, opt: true, unsaid: 0.73 }) },
        parts: ({ Is, Ts, load, tap }, z) => {
            const ways = [[z('直接', 'direct'), 1, 1], [z('星三角', 'star-delta'), 1 / 3, 1 / 3], [z('自耦', 'auto-tr.'), tap * tap, tap * tap], [z('串电抗', 'reactor'), tap, tap * tap]], ku = 6.2 / Is, kt = 6.2 / Math.max(Ts, load), h = 0.36;
            return [
                p('space', 'sheet', { x: [-2.1, 8], y: [-7.9, 1.1] }), p('line', 'base', { x: 0, y: 0.8, x2: 0, y2: -6.2, tone: 'ink' }), ...ways.flatMap(([name, i, t], k) => { const y = -k * 1.8; return [p('text', `n${k}`, { x: -0.15, y: neat(y - 0.05), side: 'left', text: name, tone: 'ink' }), p('box', `i${k}`, { x: neat(Is * i * ku / 2), y: neat(y + 0.36), w: neat(Is * i * ku), h, square: true, fill: true, tone: 'hot' }), p('text', `ni${k}`, { x: neat(Is * i * ku + 0.12), y: neat(y + 0.36), side: 'right', text: short(Is * i, 3), tone: 'hot' }), p('box', `t${k}`, { x: neat(Ts * t * kt / 2), y: neat(y - 0.42), w: neat(Ts * t * kt), h, square: true, fill: true, tone: 'blue' }), p('text', `nt${k}`, { x: neat(Ts * t * kt + 0.12), y: neat(y - 0.42), side: 'right', text: short(Ts * t, 3) + (Ts * t < load ? z('  转不动', '  too weak') : ''), tone: 'blue' })]; }),
                ...(load > 0 ? [p('line', 'need', { x: neat(load * kt), y: 0.8, x2: neat(load * kt), y2: -6.2, tone: 'green', dash: true }), p('text', 'nn', { x: neat(load * kt), y: -6.6, text: z('负载要这么多', 'the load needs this'), tone: 'green' })] : []), p('text', 'key', { x: 3, y: -7.4, text: z('橙：从电网要的电流，蓝：转矩', 'orange: line current, blue: torque'), tone: 'ink' }),
                p('read', 'sd', { is: tidy(Is / 3, 3), text: z('星三角时电流', 'star-delta current'), unit: z('倍', '×') }), p('read', 'sdt', { is: tidy(Ts / 3, 3), text: z('转矩', 'torque'), unit: z('倍', '×') }), p('read', 'ok', { is: 0, text: z('带得动的', 'able to start'), options: [ways.filter(([, , t]) => Ts * t >= load).map(([name]) => name).join(z('、', ', ')) || z('一个也没有', 'none')], ask: true }),
            ];
        },
    }),
    material({
        name: 'volt-drop', title: ['电压调节：线路末端掉了多少，怎么补', 'Holding up the voltage at the end of a line'], course: 'electric power',
        cue: /电压(?:调节|调整|损耗|降落|偏差|偏移|质量)|调压(?:措施|方式|分接头)|(?:有载|分接头)调压|末端电压|voltage (?:regulation|drop (?:along|in|on)|profile)|tap chang/i,
        shows: 'the voltage sliding down along the line to the customer, with the allowed band drawn in, and how a tap at the start or a capacitor at the end brings it back',
        inputs: { U: num(10, 0.1, 1000, ['额定电压', 'rated voltage'], { step: 1, unit: 'kV' }), R: num(2, 0, 1e4, ['线路电阻', 'line resistance'], { step: 0.5, unit: 'Ω' }), X: num(3, 0, 1e4, ['线路电抗', 'line reactance'], { step: 0.5, unit: 'Ω' }), P: num(2, 0, 1e5, ['负荷有功', 'load P'], { step: 0.5, unit: 'MW' }), Q: num(1.5, -1e5, 1e5, ['负荷无功', 'load Q'], { step: 0.5, unit: 'Mvar' }), Qc: num(0, 0, 1e5, ['末端并的电容', 'capacitor at the end'], { step: 0.5, unit: 'Mvar', opt: true, unsaid: 0 }), tap: num(0, -10, 10, ['首端抬高', 'raise at the start'], { step: 2.5, unit: '%', opt: true, unsaid: 0 }) }, end: 1,
        check: ({ U, R, X, P, Q, Qc }) => (Math.max(Math.abs(P * R + Q * X), Math.abs(P * R + (Q - Qc) * X)) / U > U * 0.4 ? 'the voltage would change by more than 40% along this line: these numbers do not go together' : undefined),
        parts: ({ U, R, X, P, Q, Qc, tap }, z) => {
            const d0 = (P * R + Q * X) / U, d1 = (P * R + (Q - Qc) * X) / U, fix = Qc > 0 || tap !== 0, s = U * (1 + tap / 100), e0 = U - d0, e1 = s - d1, lo = Math.min(e0, e1, U * 0.93), hi = Math.max(s, e0, e1, U * 1.07), pad = (hi - lo) * 0.2, show = fix ? { show: 1 } : {};
            return [
                p('axes', 'plane', { x: [0, 1.06], y: [neat(lo - pad), neat(hi + pad)], xLabel: z('沿线走', 'along the line'), yLabel: 'kV', bare: true }), p('poly', 'band', { points: through([[0, U * 0.93], [1, U * 0.93], [1, U * 1.07], [0, U * 1.07]]), fill: true, tone: 'green' }), p('line', 'rated', { x: 0, y: U, x2: 1, y2: U, dash: true, tone: 'green' }), p('text', 'nb', { x: 0.03, y: neat(U * 1.07 + pad * 0.35), side: 'right', text: z('允许 ±7%', 'allowed ±7%'), tone: 'green' }), p('line', 'v0', { x: 0, y: U, x2: 1, y2: neat(e0), tone: fix ? 'muted' : 'hot', thick: true }), p('dot', 'e0', { x: 1, y: neat(e0), tone: fix ? 'muted' : 'hot' }), ...(fix ? [p('line', 'v1', { x: 0, y: neat(s), x2: 1, y2: neat(e1), tone: 'hot', thick: true, show: 1 }), p('dot', 'e1', { x: 1, y: neat(e1), tone: 'hot', show: 1 })] : []),
                p('read', 'd0', { is: tidy(d0, 4), text: z('掉了 (PR+QX)/U', 'drop (PR+QX)/U'), unit: 'kV' }), p('read', 'e0', { is: tidy(e0), text: z('末端', 'at the end'), unit: 'kV' }), ...(fix ? [p('read', 'e1', { is: tidy(e1), text: z('调过以后末端', 'at the end afterwards'), unit: 'kV', ...show, ask: true })] : []), p('read', 'ok', { is: Math.abs((fix ? e1 : e0) / U - 1) <= 0.07 ? 0 : 1, text: z('合格吗', 'within limits'), options: z('合格|不合格', 'yes|no').split('|'), ...show }),
            ];
        },
    }),
    material({
        name: 'feed-lines', title: ['电网怎么接：断了一处，谁家停电', 'How a grid is wired'], course: 'electric power',
        cue: /(?:电力系统|电网|供电|配电|主|电气)(?:主)?接线|(?:单|双)母线|(?:放射|辐射|环|链)(?:式|形|网)(?:供电|接线|电网)|(?:供电|配电|输电|电网).{0,12}(?:放射|辐射|环|链)(?:式|形|网)|(?:双电源|双回路|环网)供电|供电可靠性|(?:radial|ring|loop) (?:feed|network|distribution)|one-line diagram|single[- ]line diagram|busbar/i,
        shows: 'one source and the customers strung along a line: when a piece is cut out, a plain line loses everybody behind it, a ring can feed them from the other side',
        inputs: { how: { value: 'ring', pick: ['radial', 'ring'] }, n: num(4, 2, 6, ['几户', 'customers'], { step: 1 }), cut: num(2, 1, 7, ['第几段坏了', 'which piece fails'], { step: 1 }) }, end: ({ how }) => (how === 'ring' ? 3 : 2),
        check: ({ how, n, cut }) => (cut > n + (how === 'ring' ? 1 : 0) ? 'there is no such piece of line' : undefined),
        parts: ({ how, n: many, cut: at }, z) => {
            const n = Math.round(many), cut = Math.round(at), ring = how === 'ring', gap = 7.6 / n, X = (i) => neat(-3.4 + gap * (i + 0.5)), open = ring ? Math.ceil(n / 2) + 1 : 99, last = ring ? 3 : 2, seg = range(n + (ring ? 1 : 0)).map((i) => { const from = i ? X(i - 1) : -4, to = i < n ? X(i) : 4.4; return [from, to]; }), live = (bad, tie) => { const on = new Array(n).fill(false); for (let i = 0; i < n && i + 1 !== bad && !(ring && !tie && i + 1 === open); i += 1)
                on[i] = true; if (ring)
                for (let i = n; i > 0 && i + 1 !== bad && !(!tie && i + 1 === open); i -= 1)
                    on[i - 1] = true; return on; }, states = [live(0, false), live(cut, false).map((v, i) => v && !(ring && ((cut < open && i < open - 1) || (cut > open && i >= open - 1)))), live(cut, false), live(cut, true)];
            const only = (k) => { const d = during(k, last); return { ...(k ? { show: k } : {}), ...(d.hide ? { hide: d.hide } : {}) }; };
            if (!ring)
                states[1] = new Array(n).fill(false);
            return [
                p('space', 'sheet', { x: [-4.9, 4.9], y: [-3.4, ring ? 3 : 1.9] }), p('circle', 'G', { x: -4, y: ring ? 1.9 : 0.9, r: 0.42, fill: true, tone: 'green', text: '' }), p('text', 'nG', { x: -4, y: ring ? 1.9 : 0.9, text: z('电', 'G'), tone: 'ink' }), wire('g1', [`-4,${ring ? 1.48 : 0.48}`, '-4,0'], { thick: true }), ...(ring ? [wire('g2', ['-3.58,1.9', '4.4,1.9', '4.4,0'], { thick: true })] : []), ...seg.map(([a, b], i) => p('line', `s${i}`, { x: a, y: 0, x2: b, y2: 0, tone: 'ink', thick: true })), ...range(n).map((i) => p('line', `d${i}`, { x: X(i), y: 0, x2: X(i), y2: -0.75, tone: 'ink' })), ...range(last + 1).flatMap((k) => states[k].map((on, i) => p('box', `h${k}_${i}`, { x: X(i), y: -1.1, w: neat(Math.min(1.1, gap * 0.75)), h: 0.7, fill: true, tone: on ? 'hot' : 'muted', text: on ? z('亮', 'on') : z('黑', 'off'), ...only(k) }))),
                ...(ring ? [p('text', 'tie', { x: neat((seg[open - 1][0] + seg[open - 1][1]) / 2), y: 0.5, text: z('断开', 'open'), tone: 'blue', hide: 3 }), p('circle', 'to', { x: neat((seg[open - 1][0] + seg[open - 1][1]) / 2), y: 0, r: 0.16, tone: 'blue', hide: 3 }), ...(cut === open ? [] : [p('circle', 'tc', { x: neat((seg[open - 1][0] + seg[open - 1][1]) / 2), y: 0, r: 0.16, fill: true, tone: 'green', show: 3 }), p('text', 'tn', { x: neat((seg[open - 1][0] + seg[open - 1][1]) / 2), y: 0.5, text: z('合上', 'closed'), tone: 'green', show: 3 })])] : []), p('text', 'bad', { x: neat((seg[cut - 1][0] + seg[cut - 1][1]) / 2), y: 0, text: '×', big: true, tone: 'hot', show: 1 }),
                line(0, 0, -2.6, ring ? z('两头都接着电源，中间断开着', 'fed from both ends, open in the middle') : z('一根线，一户接一户', 'one line, customer after customer')), line(1, 0, -2.6, z(`第 ${cut} 段坏了，那一侧先跳闸`, `piece ${cut} fails: its side trips`)), line(2, 0, -2.6, z('把坏的那段切出去，前面的先亮', 'the bad piece is cut out, those before it return'), !ring), ...(ring ? [line(3, 0, -2.6, cut === open ? z('坏的就是断开处，谁也不受影响', 'the open piece failed: nobody is affected') : z('合上中间的开关，从另一边送过来', 'close the middle switch: fed from the other side'), true)] : []),
                p('read', 'off', { is: states[2].filter((v) => !v).length, text: z('切出去后还黑着', 'still dark after cutting it out'), unit: z('户', ''), show: 2, ...(ring ? {} : { ask: true }) }), ...(ring ? [p('read', 'end', { is: states[3].filter((v) => !v).length, text: z('最后还黑着', 'dark in the end'), unit: z('户', ''), show: 3, ask: true })] : []),
            ];
        },
    }),
    material({
        name: 'fault-current', title: ['短路电流：三个网络怎么接到一起', 'Short-circuit current'], course: 'electric power',
        cue: /短路(?:电流|计算|容量|故障)|(?:单相接地|两相|三相|两相接地)(?:短路|故障)|序网(?:络)?|标幺(?:值|制)?|short[- ]circuit (?:current|calc|capacity)|fault (?:current|calc|analysis)|sequence networks?|per[- ]unit (?:system|value|impedance|quantit)|(?:line|phase)[- ]to[- ](?:ground|line) fault/i,
        shows: 'the positive, negative and zero networks as three reactances, joined the way the fault joins them, and the current that follows',
        inputs: { how: { value: 'one phase to ground', pick: ['three-phase', 'one phase to ground', 'two phases', 'two phases to ground'] }, X1: num(0.2, 0.0001, 100, ['正序电抗', 'positive reactance'], { step: 0.05 }), X2: num(0.2, 0.0001, 100, ['负序电抗', 'negative reactance'], { step: 0.05, opt: true, unsaid: (v) => v.X1, need: ({ how }) => how !== 'three-phase' }), X0: num(0.1, 0.0001, 100, ['零序电抗', 'zero reactance'], { step: 0.05, opt: true, unsaid: (v) => v.X1, need: ({ how }) => String(how).endsWith('ground') }), S: num(100, 0.001, 1e6, ['基准容量', 'base power'], { step: 10, unit: 'MVA' }), U: num(115, 0.1, 2000, ['基准电压', 'base voltage'], { step: 5, unit: 'kV' }) },
        parts: ({ how, X1, X2, X0, S, U }, z) => {
            const { I1, I } = faultOf(how, X1, X2, X0, 1), base = S / Math.sqrt(3) / U, one = how === 'one phase to ground', two = how === 'two phases', three = how === 'three-phase', top = 1.4, low = -1.4, tag = (id, x, y, name, v, tone, side) => p('text', `${id}n`, { x, y, side, text: `${name} ${short(v)}`, tone });
            const flat = (id, x, y, name, v, tone) => [...inductor(id, x, y, '', false, { tone, thick: true }), tag(id, x, neat(y + 0.35), name, v, tone, 'above')], tall = (id, x, name, v, tone, left = false) => [...inductor(id, x, 0, '', true, { tone, thick: true }), wire(`${id}a`, [`${x},${top}`, `${x},0.6`]), wire(`${id}b`, [`${x},-0.6`, `${x},${low}`]), tag(id, neat(x + (left ? -0.35 : 0.4)), 0, name, v, tone, left ? 'left' : 'right')];
            return [
                p('space', 'sheet', { x: [-4.7, 4.9], y: [-3.1, 2.4] }), p('circle', 'E', { x: -3.7, y: 0, r: 0.42, fill: true, tone: 'ink' }), p('text', 'nE', { x: -3.7, y: 0, text: 'E', tone: 'ink' }), wire('w1', [`-3.7,0.42`, `-3.7,${top}`, `-2.2,${top}`]), ...flat('p', -1.6, top, z('正序', 'pos.'), X1, 'hot'), wire('w2', [`-1,${top}`, `${three ? 1.5 : one ? 2.4 : two ? 1.5 : 3.1},${top}`]), ...(three ? [wire('sh', [`1.5,${top}`, `1.5,${low}`], { tone: 'violet', thick: true }), p('text', 'nsh', { x: 1.7, y: 0, side: 'right', text: z('短路', 'the fault'), tone: 'violet' })] : one ? tall('n', 2.4, z('负序', 'neg.'), X2, 'blue') : [...tall('n', two ? 1.5 : 0.9, z('负序', 'neg.'), X2, 'blue', !two), ...(two ? [] : tall('o', 3.1, z('零序', 'zero'), X0, 'green'))]),
                ...(one ? [wire('w3', [`2.4,${low}`, `0.2,${low}`]), ...flat('o', -0.4, low, z('零序', 'zero'), X0, 'green'), wire('w4', [`-1,${low}`, `-3.7,${low}`, '-3.7,-0.42'])] : [wire('w3', [`${two || three ? 1.5 : 3.1},${low}`, `-3.7,${low}`, '-3.7,-0.42'])]),
                p('text', 'say', { x: 0, y: -2.6, text: one ? z('单相接地：三个网络串起来', 'one phase to ground: all three in series') : two ? z('两相短路：正序和负序并着', 'two phases: positive and negative in parallel') : three ? z('三相短路：只有正序', 'three phases: the positive one alone') : z('两相接地：三个网络并着', 'two phases to ground: all three in parallel'), tone: 'ink' }),
                p('read', 'I1', { is: tidy(I1, 4), text: z('正序电流（标幺）', 'positive current, p.u.') }), p('read', 'I', { is: tidy(I, 4), text: z('短路电流（标幺）', 'fault current, p.u.'), ask: true }), p('read', 'kA', { is: tidy(I * base, 4), text: z('实际', 'in real terms'), unit: 'kA' }),
            ];
        },
    }),
    material({
        name: 'relay-steps', title: ['继电保护：近处先跳，远处等一等', 'Protection in steps'], course: 'electric power',
        cue: /继电保护|(?:三段式|电流|距离|过(?:电)?流|速断)保护|(?:速断|定时限|反时限)|保护(?:的)?(?:选择性|动作|配合|整定)|(?:protective|protection) relay|(?:distance|overcurrent) (?:relay|protection)|relay (?:coordination|setting)|time grading/i,
        shows: 'two relays along a line and how long each waits for a fault at each distance: the near one acts at once over most of its own piece, later ones stand behind it as a reserve',
        inputs: { L1: num(50, 0.1, 1e4, ['第一段线路', 'first line'], { step: 5, unit: 'km' }), L2: num(40, 0.1, 1e4, ['第二段线路', 'second line'], { step: 5, unit: 'km' }), fault: num(60, 0, 2e4, ['故障离起点', 'fault, from the start'], { step: 5, unit: 'km' }), t2: num(0.5, 0.05, 10, ['第Ⅱ段等多久', 'wait of step II'], { step: 0.1, unit: 's', opt: true, unsaid: 0.5 }), t3: num(1.5, 0.1, 20, ['第Ⅲ段等多久', 'wait of step III'], { step: 0.1, unit: 's', opt: true, unsaid: 1.5 }) },
        check: ({ L1, L2, fault, t2, t3 }) => (fault > L1 + L2 ? 'the fault lies beyond both lines' : t3 <= t2 ? 'step III has to wait longer than step II' : undefined),
        parts: ({ L1, L2, fault, t2, t3 }, z) => {
            const all = L1 + L2, a1 = 0.85 * L1, a2 = L1 + 0.35 * L2, b1 = L1 + 0.85 * L2, tA = fault <= a1 ? 0 : fault <= a2 ? t2 : t3, late = Math.max(0.02, t3 - t2), tB = fault < L1 ? NaN : fault <= b1 ? 0 : t2, first = Number.isFinite(tB) && tB < tA ? 'B' : 'A', hi = t3 * 1.25;
            return [
                p('axes', 'plane', { x: [0, neat(all * 1.04)], y: [0, neat(hi)], xLabel: 'km', yLabel: z('等多久 / s', 'wait / s') }), p('poly', 'A', { points: through([[0, hi * 0.012], [a1, hi * 0.012], [a1, t2], [a2, t2], [a2, t3], [all, t3]]), open: true, thick: true, tone: 'blue' }), p('poly', 'B', { points: through([[L1, hi * 0.03], [b1, hi * 0.03], [b1, t2], [all, t2]]), open: true, thick: true, tone: 'green' }), p('line', 'mB', { x: L1, y: 0, x2: L1, y2: neat(hi), tone: 'muted', dash: true }), p('text', 'nA', { x: neat(all * 0.02), y: neat(hi * 0.94), side: 'right', text: z('A 处（蓝）', 'relay A (blue)'), tone: 'blue' }), p('text', 'nB', { x: neat(L1 + all * 0.02), y: neat(hi * 0.94), side: 'right', text: z('B 处（绿）', 'relay B (green)'), tone: 'green' }), p('line', 'f', { x: fault, y: 0, x2: fault, y2: neat(tA || hi * 0.1), tone: 'hot', dash: true }), p('dot', 'fA', { x: fault, y: neat(tA), tone: 'hot' }), ...(Number.isFinite(tB) ? [p('dot', 'fB', { x: fault, y: neat(tB), tone: 'hot' })] : []),
                p('read', 'who', { is: first === 'A' ? 0 : 1, text: z('该跳的是', 'the one to trip'), options: [z('A 处', 'A'), z('B 处', 'B')], ask: true }), p('read', 'when', { is: tidy(first === 'A' ? tA : tB), text: z('多久以后', 'after'), unit: 's' }), ...(Number.isFinite(tB) ? [p('read', 'next', { is: tidy(Math.max(tA, tB)), text: z('它不跳，另一处在', 'if it fails, the other after'), unit: 's' })] : [p('read', 'late', { is: tidy(late), text: z('Ⅱ、Ⅲ段相差', 'II and III apart by'), unit: 's' })]),
            ];
        },
    }),
    material({
        name: 'leak-guard', title: ['接地和漏电保护：外壳带电了，谁来救你', 'Earthing and residual-current protection'], course: 'electric power',
        cue: /漏电(?:保护|开关|断路|事故|(?!流|压|极|阻|导))|(?:保护|安全|重复)接地|接地(?:保护|电阻|线)|(?:保护|工作)?接零|触电|(?:人体|跨步|接触)(?:触电|电压|电阻)|\bRC(?:D|CB|BO)\b|(?:protective )?earthing|residual[- ]current|ground[- ]fault|electric shock|leakage current/i,
        shows: 'a machine whose live wire touches its case and a person touching it: without an earth wire all the leak goes through the person, with one nearly all goes round, and the guard notices what does not come back',
        inputs: { how: { value: 'no earth wire', pick: ['no earth wire', 'with earth wire'] }, U: num(220, 1, 1000, ['相电压', 'phase voltage'], { step: 10, unit: 'V' }), leak: num(500, 1, 1e7, ['漏电处的电阻', 'resistance of the leak'], { step: 100, unit: 'Ω', opt: true, unsaid: 500 }), body: num(1500, 100, 1e6, ['人体电阻', 'body resistance'], { step: 100, unit: 'Ω', opt: true, unsaid: 1500 }), earth: num(4, 0.01, 1e5, ['接地电阻', 'earth resistance'], { step: 1, unit: 'Ω', opt: true, unsaid: 4 }) }, end: 1,
        parts: ({ how, U, leak, body, earth }, z) => {
            const pe = how === 'with earth wire', low = pe ? body * earth / (body + earth) : body, all = U / (leak + low), man = all * low / body, trip = all >= 0.03, bad = man > 0.03;
            return [
                p('space', 'sheet', { x: [-4.9, 4.9], y: [-3.9, 2.9] }), p('line', 'L', { x: -4.6, y: 2.2, x2: 1, y2: 2.2, tone: 'hot', thick: true }), p('text', 'nL', { x: -4.6, y: 2.6, side: 'right', text: z('火线', 'live'), tone: 'hot' }), p('line', 'N', { x: -4.6, y: 1.4, x2: 0.2, y2: 1.4, tone: 'blue', thick: true }), p('text', 'nN', { x: -4.6, y: 1, side: 'right', text: z('零线', 'neutral'), tone: 'blue' }), p('box', 'rcd', { x: -2, y: 1.8, w: 1, h: 1.5, square: true, tone: 'green', show: 1 }), p('text', 'nr', { x: -2, y: 0.65, text: z('漏电开关', 'RCD'), tone: 'green', show: 1 }), p('box', 'case', { x: 0.6, y: -0.2, w: 2.2, h: 1.7, square: true, fill: true, tone: 'muted', text: z('机器外壳', 'metal case') }), wire('l2', ['1,2.2', '1,0.65'], { tone: 'hot', thick: true }), wire('n2', ['0.2,1.4', '0.2,0.65'], { tone: 'blue', thick: true }), p('text', 'zap', { x: 1.45, y: 0.95, side: 'right', text: z('碰壳漏电', 'touches the case'), tone: 'hot' }),
                p('circle', 'head', { x: 3.3, y: 0.15, r: 0.28, tone: 'ink' }), p('line', 'body', { x: 3.3, y: -0.13, x2: 3.3, y2: -1.3, tone: 'ink' }), p('line', 'arm', { x: 3.3, y: -0.45, x2: 1.72, y2: -0.45, tone: 'ink' }), p('line', 'leg1', { x: 3.3, y: -1.3, x2: 2.95, y2: -2.2, tone: 'ink' }), p('line', 'leg2', { x: 3.3, y: -1.3, x2: 3.65, y2: -2.2, tone: 'ink' }), p('line', 'floor', { x: -4.6, y: -2.2, x2: 4.6, y2: -2.2, tone: 'muted', thick: true }), ...(pe ? [wire('pe', ['-0.1,-1.05', '-0.1,-2.2'], { tone: 'green', thick: true }), ...ground('pg', -0.1, -2.35, { tone: 'green' }), p('text', 'npe', { x: -0.3, y: -1.15, side: 'left', text: z('接地线', 'earth wire'), tone: 'green' })] : []),
                p('arrow', 'im', { x: 2.5, y: -0.75, x2: 2.95, y2: -1.75, tone: 'hot', thick: !pe }), p('text', 'nim', { x: 3.75, y: -0.9, side: 'right', text: metric(man, 'A'), tone: 'hot' }), ...(pe ? [p('arrow', 'ie', { x: 0.3, y: -1.15, x2: 0.3, y2: -2.1, tone: 'hot', thick: true }), p('text', 'nie', { x: -0.3, y: -1.85, side: 'left', text: metric(all - man, 'A'), tone: 'hot' })] : []),
                line(0, 0, -3.4, pe ? z('大部分从接地线走，人身上只有一点', 'nearly all takes the earth wire') : z('漏的电全从人身上过', 'all of the leak goes through the person')), line(1, 0, -3.4, trip ? z('进和出差到 30 mA 以上，马上断开', 'in and out differ by 30 mA: it cuts off') : z('差得不到 30 mA，它不动作', 'less than 30 mA apart: it stays on'), true), p('read', 'man', { is: 0, text: z('流过人的', 'through the person'), options: [metric(man, 'A')] }), p('read', 'safe', { is: bad ? 1 : 0, text: z('危险吗', 'dangerous'), options: z('不到 30 mA|很危险', 'below 30 mA|very').split('|') }), p('read', 'diff', { is: 0, text: z('没回来的', 'not coming back'), options: [metric(all, 'A')], show: 1 }), p('read', 'trip', { is: trip ? 0 : 1, text: z('漏电开关', 'the RCD'), options: z('跳|不跳', 'trips|stays').split('|'), show: 1, ask: true }),
            ];
        },
    }),
    material({
        name: 'line-pi', title: ['输电线路的 π 形模型', 'The π model of a transmission line'], course: 'electric power',
        cue: /(?:输电)?线路(?:的)?(?:等效|等值|模型|参数)|[πΠ]\s*(?:形|型)(?:等效|等值|电路|模型)|(?:空载|轻载).{0,8}(?:末端)?(?:电压)?(?:升高|抬高)|充电(?:功率|无功)|(?:transmission )?line (?:model|parameters)|(?:pi|π)[- ](?:model|equivalent)|ferranti|line charging/i,
        shows: 'the line as a resistance and reactance in series with half of its capacitance at each end, and the voltages at the two ends as arrows: with no load the far end can be the higher one',
        inputs: { len: num(200, 1, 1000, ['线路长', 'length'], { step: 10, unit: 'km' }), r: num(0.08, 0, 10, ['每公里电阻', 'resistance per km'], { step: 0.01, unit: 'Ω/km' }), x: num(0.4, 0.001, 10, ['每公里电抗', 'reactance per km'], { step: 0.01, unit: 'Ω/km' }), b: num(2.8, 0, 100, ['每公里电纳', 'susceptance per km'], { step: 0.1, unit: 'μS/km' }), U2: num(220, 1, 1500, ['末端电压', 'voltage at the far end'], { step: 10, unit: 'kV' }), P: num(150, 0, 1e5, ['末端有功', 'P at the far end'], { step: 10, unit: 'MW' }), Q: num(50, -1e5, 1e5, ['末端无功', 'Q at the far end'], { step: 10, unit: 'Mvar' }) },
        check: (v) => { const { U1 } = sendEnd(v.r, v.x, v.b, v.len, v.U2, v.P, v.Q); return size(U1) > 2 * v.U2 || Math.abs(turn(U1)) > 80 ? 'that is more than this line can carry: take less power or a shorter line' : undefined; },
        parts: ({ len, r, x, b, U2, P, Q }, z) => {
            const { U1, loss, charge } = sendEnd(r, x, b, len, U2, P, Q), u1 = size(U1), d = turn(U1), k = 7.2 / Math.max(u1, U2), t = { in: 'top' }, far = d > 4;
            return [
                p('space', 'top', { x: [-4.7, 4.7], y: [-2.5, 2.1] }), wire('a', ['-4.2,1.1', '-1.9,1.1'], t), ...resistor('R', -1.4, 1.1, `${short(r * len)} Ω`, false, t), wire('b', ['-0.9,1.1', '0.3,1.1'], t), ...inductor('X', 0.9, 1.1, `${short(x * len)} Ω`, false, t), wire('c', ['1.5,1.1', '4.2,1.1'], t), ...[-2.9, 2.6].flatMap((cx, i) => [wire(`d${i}`, [`${cx},1.1`, `${cx},0.02`], t), ...capacitor(`C${i}`, cx, -0.1, '', true, t), wire(`e${i}`, [`${cx},-0.22`, `${cx},-1.3`], t), joint(`j${i}`, cx, 1.1, t), joint(`k${i}`, cx, -1.3, t)]), p('text', 'nC0', { x: -2.45, y: -0.5, side: 'right', text: `${short(b * len / 2)} μS`, tone: 'ink', ...t }), p('text', 'nC1', { x: 2.15, y: -0.5, side: 'left', text: `${short(b * len / 2)} μS`, tone: 'ink', ...t }), wire('f', ['-4.2,-1.3', '4.2,-1.3'], t), p('text', 'n1', { x: -4.2, y: -0.1, text: 'U₁', big: true, tone: 'hot', ...t }), p('text', 'n2', { x: 4.2, y: -0.1, text: 'U₂', big: true, tone: 'blue', ...t }), p('text', 'say', { x: 0, y: -2.05, text: z('电容分两半，一头一半', 'the capacitance split, half at each end'), tone: 'ink', ...t }),
                p('space', 'low', { x: [-0.9, 9], y: [neat(Math.min(-0.9, k * U1[1] - 0.6)), neat(Math.max(1.2, k * U1[1] + 0.9))] }), p('arrow', 'U2', { x: 0, y: 0, x2: neat(k * U2), y2: 0, tone: 'blue', thick: true, in: 'low' }), p('text', 'nU2', { x: neat(k * U2 * 0.6), y: -0.4, text: 'U₂', tone: 'blue', in: 'low' }), p('arrow', 'U1', { x: 0, y: 0, x2: neat(k * U1[0]), y2: neat(k * U1[1]), tone: 'hot', thick: true, in: 'low' }), p('text', 'nU1', { x: neat(k * U1[0] * 0.6), y: neat(k * U1[1] * 0.6 + 0.42), text: 'U₁', tone: 'hot', in: 'low' }), ...(far ? [p('arc', 'ang', { x: 0, y: 0, r: 2.2, from: 0, to: neat(d), tone: 'green', text: 'δ', in: 'low' })] : []),
                p('read', 'U1', { is: tidy(u1), text: z('首端要', 'needed at the start'), unit: 'kV', ask: true }), p('read', 'd', { is: tidy(d, 4), text: z('角差 δ', 'angle δ'), unit: '°' }), p('read', 'loss', { is: tidy(loss, 4), text: z('路上丢掉', 'lost on the way'), unit: 'MW' }), p('read', 'Qc', { is: tidy(charge, 4), text: z('线路自己发的无功', 'made by the line itself'), unit: 'Mvar' }),
            ];
        },
    }),
    material({
        name: 'power-routes', title: ['潮流：电从哪条线走，各处电压多少', 'Load flow'], course: 'electric power',
        cue: /潮流(?:计算|分布|方程|分析)?|牛顿[-–]?拉夫(?:逊|森).{0,8}(?:潮流|电)|(?:PQ|PV|平衡)\s*节点|节点导纳|功率分布|(?:load|power) flow(?! of heat)|slack bus|newton[- ]raphson.{0,16}(?:power|load)|bus admittance/i,
        shows: 'every bus with its voltage and every line with the power on it and which way it goes: power splits over all the ways open to it, and the voltage sinks away from the source',
        inputs: { lines: { value: ['1-2 0.02 0.06', '1-3 0.08 0.24', '2-3 0.06 0.18'], most: 8, is: 'one line each: "from-to r x" in per unit; bus 1 is the source held at 1.0' }, loads: { value: ['2 0.2 0.1', '3 0.45 0.15'], most: 5, is: 'what each bus uses: "bus P Q" in per unit, minus for one that gives' } },
        check: ({ lines, loads }) => { const l = readLines(lines), d = readLoads(loads); if (!l)
            return 'write each line as "1-2 0.02 0.06": two buses 1 to 6, r, x'; if (!d)
            return 'write each load as "2 0.2 0.1": bus 2 to 6, P, Q'; const n = Math.max(...l.flatMap((q) => [q.a, q.b]), ...d.map((q) => q.at)) + 1, on = new Set([0]); for (const _ of range(n))
            for (const q of l) {
                if (on.has(q.a))
                    on.add(q.b);
                if (on.has(q.b))
                    on.add(q.a);
            } if (on.size < n)
            return 'some bus is not connected to bus 1'; const S = range(n).map((i) => d.filter((q) => q.at === i).reduce((s, q) => add(s, q.s), [0, 0])), f = flowOf(n, l, S); return !f || f.V.some((v) => size(v) < 0.5) ? 'the lines cannot carry that much: no voltages fit' : undefined; },
        parts: ({ lines, loads }, z) => {
            const l = readLines(lines), d = readLoads(loads), n = Math.max(...l.flatMap((q) => [q.a, q.b]), ...d.map((q) => q.at)) + 1, S = range(n).map((i) => d.filter((q) => q.at === i).reduce((s, q) => add(s, q.s), [0, 0])), { V, flows } = flowOf(n, l, S), R = 2.4, spot = range(n).map((i) => { const a = (n === 2 ? 180 : 90) - 360 * i / n; return [R * 1.15 * Math.cos(a * Math.PI / 180), R * Math.sin(a * Math.PI / 180)]; }), lost = flows.reduce((s, f) => s + f.from[0] - f.to[0], 0), least = range(n).reduce((m, i) => (size(V[i]) < size(V[m]) ? i : m), 0), lows = Math.min(...spot.map(([, y]) => y));
            return [
                p('space', 'sheet', { x: n > 3 ? [-5.6, 5.6] : [-5, 5], y: [neat(lows - 1.9), 3.9] }), ...l.flatMap((q, i) => { const back = flows[i].from[0] < 0, [A, B] = back ? [spot[q.b], spot[q.a]] : [spot[q.a], spot[q.b]], len = Math.hypot(B[0] - A[0], B[1] - A[1]), [u, v] = [(B[0] - A[0]) / len, (B[1] - A[1]) / len], val = back ? -flows[i].to[0] : flows[i].from[0], [mx, my] = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], out = mx * -v + my * u >= 0 ? 1 : -1; return [p('arrow', `l${i}`, { x: neat(A[0] + u * 0.55), y: neat(A[1] + v * 0.55), x2: neat(B[0] - u * 0.6), y2: neat(B[1] - v * 0.6), tone: 'hot', thick: Math.abs(val) > 0.2 }), p('text', `f${i}`, { x: neat(mx - v * 0.4 * out), y: neat(my + u * 0.4 * out), text: short(val, 3), tone: 'hot', ...(Math.abs(v) > 0.4 ? { side: -v * out > 0 ? 'right' : 'left' } : {}) })]; }),
                ...range(n).flatMap((i) => { const [x, y] = spot[i], down = y < 0 ? -1 : 1; return [p('circle', `b${i}`, { x: neat(x), y: neat(y), r: 0.5, fill: true, tone: i ? 'blue' : 'green' }), p('text', `n${i}`, { x: neat(x), y: neat(y), text: String(i + 1), big: true, tone: 'ink' }), p('text', `v${i}`, { x: neat(x + (Math.abs(y) < 1 ? Math.sign(x) * 1.2 : 0)), y: neat(y + down * 0.9), text: `${size(V[i]).toFixed(3)}∠${short(turn(V[i]), 2)}°`, tone: 'blue' })]; }), p('text', 'say', { x: 0, y: neat(lows - 1.6), text: z('橙色是线上的有功，蓝字是电压', 'orange: power on each line, blue: voltages'), tone: 'ink' }),
                p('read', 'src', { is: tidy(l.reduce((s, q, i) => s + (q.a === 0 ? flows[i].from[0] : q.b === 0 ? -flows[i].to[0] : 0), 0), 4), text: z('1 号要送出', 'bus 1 has to send') }), p('read', 'lost', { is: tidy(lost, 3), text: z('线上丢掉', 'lost in the lines') }), p('read', 'low', { is: least, text: z('电压最低的是', 'lowest voltage at'), options: range(n).map((i) => z(`${i + 1} 号`, `bus ${i + 1}`)), ask: true }),
            ];
        },
    }),
];
//# sourceMappingURL=kit-grid.js.map