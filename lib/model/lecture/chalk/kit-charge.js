/** 电磁学第二批：等势面、匀强电场、LC 振荡、电磁波谱、磁通量、感生电场、自感互感、回旋加速器、电源里外、电子漂移、霍尔效应。 */
import { line, neat, num, p, range, said, through } from './kit-parts.js';
import { material, NONE } from './kit-types.js';
const RAD = Math.PI / 180, E0 = 1.602176634e-19, C0 = 299792458, H = 6.62607015e-34;
const tidy = (v, n = 5) => { const t = Number(v.toPrecision(n)); return Math.abs(t) < 1e-15 ? 0 : neat(t); };
const PRE = [[1e15, 'P'], [1e12, 'T'], [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'μ'], [1e-9, 'n'], [1e-12, 'p']];
/** 带词头的量：0.0021 V 写成 2.1 mV。 */
export const metric = (v, unit) => { if (v === 0)
    return `0 ${unit}`; const [k, pre] = PRE.find(([at]) => Math.abs(v) >= at * 0.9995) ?? PRE.at(-1); return `${said(String(Number((v / k).toPrecision(4))))} ${pre}${unit}`; };
/** 6.24×10¹⁸ 这样写。 */
export const powers = (v) => { const [a, e] = v.toExponential(2).split('e'); return `${Number(a)}×10${[...String(Number(e))].map((d) => (d === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])).join('')}`; };
const plain = (v) => said(String(Number(v.toPrecision(4))));
export const pointsOf = (list) => { const all = list.map((one) => one.trim().split(/[\s,，]+/).map(Number)); return all.every((v) => v.length === 3 && v.every(Number.isFinite) && v[0] !== 0) ? all.map(([q, x, y]) => ({ q: q, x: x, y: y })) : undefined; };
/** nC、m：电势 V，电场 V/m。 */
export const potential = (all, x, y) => all.reduce((s, c) => s + 8.98755 * c.q / Math.hypot(x - c.x, y - c.y), 0);
export const field = (all, x, y) => all.reduce(([u, v], c) => { const r = Math.hypot(x - c.x, y - c.y), k = 8.98755 * c.q / r ** 3; return [u + k * (x - c.x), v + k * (y - c.y)]; }, [0, 0]);
/** 从一点出发描出一条等势线，绕回来或出了框就停。 */
function level(all, V, x0, y0, S) {
    const h = S / 90, go = (way) => {
        const pts = [];
        let [x, y] = [x0, y0];
        for (let i = 0; i < 1200; i += 1) {
            const [u, v] = field(all, x, y), e = Math.hypot(u, v);
            if (e < 1e-9)
                break;
            x += way * -v / e * h;
            y += way * u / e * h;
            for (let k = 0; k < 2; k += 1) {
                const [a, b] = field(all, x, y), e2 = a * a + b * b, d = potential(all, x, y) - V;
                if (e2 > 1e-12) {
                    x += a * d / e2;
                    y += b * d / e2;
                }
            }
            if (Math.abs(x) > S * 1.02 || Math.abs(y) > S * 1.02)
                break;
            pts.push([x, y]);
            if (i > 8 && Math.hypot(x - x0, y - y0) < h * 0.9)
                return { pts: [...pts, [x0, y0]], closed: true };
        }
        return { pts, closed: false };
    }, one = go(1);
    return one.closed ? [[x0, y0], ...one.pts] : [...go(-1).pts.reverse(), [x0, y0], ...one.pts];
}
/** 电磁波的几段，按波长从短到长；数是每段开头的波长（米）。 */
const BANDS = [
    { name: ['γ 射线', 'gamma'], from: 1e-14, use: ['放疗', 'radiotherapy'] }, { name: ['X 射线', 'X-ray'], from: 1e-11, use: ['拍片', 'X-ray pictures'] }, { name: ['紫外', 'UV'], from: 1e-8, use: ['消毒', 'disinfection'] }, { name: ['可见光', 'visible'], from: 3.8e-7, use: ['看见东西', 'seeing'] }, { name: ['红外', 'infrared'], from: 7.8e-7, use: ['热成像、遥控', 'heat cameras, remotes'] }, { name: ['微波', 'microwave'], from: 1e-3, use: ['雷达、Wi-Fi、微波炉', 'radar, Wi-Fi'] }, { name: ['无线电', 'radio'], from: 1, use: ['广播、对讲机', 'broadcasting'] },
];
export const CHARGE = [
    material({
        name: 'equal-lines', title: ['等势面和电场线', 'Equipotentials and field lines'], course: 'electromagnetism',
        cue: /等势(?:面|线)|(?:电)?偶极子(?!.{0,4}天线)|(?:点电荷|两个电荷).{0,8}电势|电势.{0,8}(?:叠加|点电荷|高低)|equipotential|electric dipole|potential (?:of|due to|around) (?:a |the |two )?(?:point )?charge/i,
        shows: 'rings of equal potential round the charges and field lines that cross them at right angles, always from high potential to low; close rings mean a strong field',
        inputs: { charges: { value: ['1 -2 0', '-1 2 0'], most: 4, is: 'one charge each: "nC x y", places in metres' }, P: { value: '0 1.5', is: 'a point to work out, "x y"', opt: true, unsaid: '' } }, end: 1,
        check: ({ charges, P }) => { const all = pointsOf(charges); return !all ? 'write each charge as "1 -2 0": nC, x, y, not zero' : all.some((a, i) => all.some((b, j) => j > i && Math.hypot(a.x - b.x, a.y - b.y) < 1e-6)) ? 'two charges sit on the same spot' : P.trim() && !(P.trim().split(/[\s,，]+/).length === 2 && P.trim().split(/[\s,，]+/).every((v) => Number.isFinite(Number(v)))) ? 'write the point as "0 1.5"' : P.trim() && all.some((a) => { const [x, y] = P.trim().split(/[\s,，]+/).map(Number); return Math.hypot(a.x - x, a.y - y) < 1e-6; }) ? 'the point sits right on a charge' : undefined; },
        parts: ({ charges, P }, z) => {
            const raw = pointsOf(charges), Q = P.trim() ? P.trim().split(/[\s,，]+/).map(Number) : undefined, xs = [...raw.map((c) => c.x), ...(Q ? [Q[0]] : [])], ys = [...raw.map((c) => c.y), ...(Q ? [Q[1]] : [])], mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2, W = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 1e-3), k = raw.length === 1 && !Q ? 1 : 4.2 / W, all = raw.map((c) => ({ q: c.q, x: (c.x - mx) * k, y: (c.y - my) * k })), S = 4.2, big = Math.max(...all.map((c) => Math.abs(c.q))), base = 8.98755 * big;
            const at = (x, y) => all.some((c) => Math.hypot(x - c.x, y - c.y) < 0.22), rings = [];
            for (const V of [0.35, 0.55, 0.9, 1.6].flatMap((f) => [f, -f]).map((f) => f * base).concat(all.some((c) => c.q > 0) && all.some((c) => c.q < 0) ? [0] : []))
                for (const c of all)
                    for (const way of [0, 90, 180, 270]) {
                        let last = NONE;
                        for (let r = 0.24; r < 2 * S; r += 0.04) {
                            const x = c.x + r * Math.cos(way * RAD + 0.01), y = c.y + r * Math.sin(way * RAD + 0.01);
                            if (Math.abs(x) > S || Math.abs(y) > S)
                                break;
                            const d = potential(all, x, y) - V;
                            if (Number.isFinite(last) && d * last < 0) {
                                if (!rings.some((one) => one.V === V && one.pts.some(([a, b]) => Math.hypot(a - x, b - y) < 0.13)))
                                    rings.push({ V, pts: level(all, V, x, y, S) });
                                break;
                            }
                            last = d;
                        }
                    }
            const lines = all.flatMap((c) => { const n = Math.max(4, Math.round(12 * Math.abs(c.q) / big)), plus = c.q > 0; if (!plus && all.some((o) => o.q > 0))
                return []; return range(n).map((i) => { const a = 2 * Math.PI * (i + 0.5) / n, pts = []; let [x, y] = [c.x + 0.22 * Math.cos(a), c.y + 0.22 * Math.sin(a)]; for (let s = 0; s < 700; s += 1) {
                pts.push([x, y]);
                const [u, v] = field(all, x, y), e = Math.hypot(u, v), w = plus ? 1 : -1;
                if (e < 1e-9)
                    break;
                const h = 0.05, [u2, v2] = field(all, x + w * u / e * h / 2, y + w * v / e * h / 2), e2 = Math.hypot(u2, v2);
                x += w * u2 / e2 * h;
                y += w * v2 / e2 * h;
                if (Math.abs(x) > S || Math.abs(y) > S || (s > 6 && at(x, y)))
                    break;
            } return plus ? pts : pts.reverse(); }); }).filter((q) => q.length > 3);
            const spot = Q && [(Q[0] - mx) * k, (Q[1] - my) * k], E = Q ? field(raw, ...Q) : undefined;
            return [
                p('space', 'sheet', { x: [-S, S], y: [-S - 0.7, S] }), ...rings.filter((one) => one.pts.length > 5).map(({ V, pts }, i) => p('poly', `r${i}`, { points: through(pts), open: true, tone: V > 0 ? 'hot' : V < 0 ? 'blue' : 'green', dash: true })), ...lines.flatMap((q, i) => { const m = Math.floor(Math.min(q.length - 2, q.length * 0.45)); return [p('poly', `f${i}`, { points: through(q), open: true, tone: 'muted', show: 1 }), p('arrow', `h${i}`, { x: neat(q[m][0]), y: neat(q[m][1]), x2: neat(q[m + 1][0]), y2: neat(q[m + 1][1]), tone: 'muted', show: 1 })]; }),
                ...all.flatMap((c, i) => [p('circle', `c${i}`, { x: neat(c.x), y: neat(c.y), r: 0.22, fill: true, tone: c.q > 0 ? 'hot' : 'blue' }), p('text', `s${i}`, { x: neat(c.x), y: neat(c.y), text: c.q > 0 ? '+' : '−', tone: 'ink' })]), ...(spot ? [p('dot', 'P', { x: neat(spot[0]), y: neat(spot[1]), text: 'P', tone: 'ink' })] : []),
                line(0, 0, neat(-S - 0.4), z('同一圈上电势一样高，挪动不费功', 'same height all along a ring: no work')), line(1, 0, neat(-S - 0.4), z('电场线垂直穿过它们，从高指向低', 'field lines cross them, high to low'), true),
                ...(Q && E ? [p('read', 'V', { is: 0, text: z('P 点电势', 'potential at P'), options: [metric(potential(raw, ...Q), 'V')], ask: true }), p('read', 'E', { is: 0, text: z('P 点场强', 'field at P'), options: [metric(Math.hypot(...E), 'V/m')], show: 1 })] : []),
            ];
        },
    }),
    material({
        name: 'even-field', title: ['匀强电场：电势一格一格往下走', 'A uniform field between two plates'], course: 'electromagnetism',
        cue: /匀强电场|均匀电场|电势差.{0,8}(?:场强|电场强度)|电势能|E\s*=\s*U\s*\/\s*d|电场力(?:做|所做的?)功|uniform (?:electric )?field|(?:electric )?potential energy of (?:a )?charge|work done by the (?:electric )?field|E\s*=\s*V\s*\/\s*d/i,
        shows: 'evenly spaced field lines between two plates with the potential falling the same amount every step, and what one charge gains or loses going from A to B',
        inputs: { U: num(100, 0.001, 1e9, ['两板电压 U', 'voltage U'], { step: 10, unit: 'V' }), d: num(5, 1e-4, 1e5, ['两板距离 d', 'gap d'], { step: 0.5, unit: 'cm' }), q: num(2, -1e6, 1e6, ['电荷 q', 'charge q'], { step: 0.5, unit: 'nC', opt: true, unsaid: 1 }), a: num(1, 0, 1e5, ['A 离正板', 'A from the + plate'], { step: 0.5, unit: 'cm', opt: true, unsaid: (v) => v.d * 0.2 }), b: num(4, 0, 1e5, ['B 离正板', 'B from the + plate'], { step: 0.5, unit: 'cm', opt: true, unsaid: (v) => v.d * 0.8 }) }, end: 1,
        check: ({ d, a, b, q }) => (a > d || b > d ? 'A and B have to lie between the plates' : q === 0 ? 'the charge cannot be zero' : undefined),
        parts: ({ U, d, q, a, b }, z) => {
            const k = 8 / d, E = U / (d / 100), at = (s) => U * (1 - s / d), W = q * (at(a) - at(b)), [xa, xb] = [neat(a * k), neat(b * k)], n = 5;
            return [
                p('space', 'sheet', { x: [-0.9, 8.9], y: [-2.9, 2.9] }), p('box', 'plus', { x: -0.14, y: 0, w: 0.28, h: 4, square: true, fill: true, tone: 'hot' }), p('box', 'minus', { x: 8.14, y: 0, w: 0.28, h: 4, square: true, fill: true, tone: 'blue' }), p('text', 'np', { x: -0.55, y: 0, text: '+', big: true, tone: 'hot' }), p('text', 'nm', { x: 8.55, y: 0, text: '−', big: true, tone: 'blue' }),
                ...[-1.6, -0.8, 0.8, 1.6].map((y, i) => p('arrow', `f${i}`, { x: 0.05, y, x2: 7.95, y2: y, tone: 'muted' })), ...range(n + 1).flatMap((i) => [...(i && i < n ? [p('line', `e${i}`, { x: neat(8 * i / n), y: -2, x2: neat(8 * i / n), y2: 2, dash: true, tone: 'green' })] : []), p('text', `v${i}`, { x: neat(8 * i / n), y: 2.4, text: plain(U * (1 - i / n)), tone: 'green' })]),
                p('dot', 'A', { x: xa, y: 0, text: 'A', tone: 'ink', ...(d <= 40 ? { move: ['a'] } : {}) }), p('dot', 'B', { x: xb, y: 0, text: 'B', tone: 'ink' }), ...(Math.abs(xa - xb) > 0.3 ? [p('arrow', 'go', { x: neat(xa + Math.sign(xb - xa) * 0.15), y: 0, x2: neat(xb - Math.sign(xb - xa) * 0.15), y2: 0, tone: 'hot', thick: true, show: 1 })] : []),
                line(0, 4, -2.45, z('绿字是电势（V），走同样远就降同样多', 'green: potential in V, equal steps down')), line(1, 4, -2.45, W > 0 ? z('电场帮它走，电势能变少', 'the field helps: it loses potential energy') : W < 0 ? z('顶着电场走，电势能变多', 'against the field: it gains energy') : z('电势没变，不用功', 'same potential, no work'), true),
                p('read', 'E', { is: 0, text: 'E = U/d', options: [metric(E, 'V/m')] }), p('read', 'Uab', { is: tidy(at(a) - at(b)), text: z('A 比 B 高', 'A is above B by'), unit: 'V', show: 1 }), p('read', 'W', { is: 0, text: z('电场力做的功', 'work by the field'), options: [metric(W * 1e-9, 'J')], show: 1, ask: true }),
            ];
        },
    }),
    material({
        name: 'lc-swing', title: ['LC 振荡：能量在电容和线圈之间来回', 'LC oscillation'], course: 'electromagnetism',
        cue: /\bLC\b.{0,6}(?:振荡|回路|电路)|电磁振荡|振荡(?:回路|电路)|LC (?:circuit|oscillat|tank)|electromagnetic oscillation|tank circuit/i,
        shows: 'five moments of one swing: the capacitor full, then the current at its most with the capacitor empty, then full the other way round; charge and current a quarter turn apart',
        inputs: { L: num(10, 1e-6, 1e6, ['电感 L', 'inductance L'], { step: 1, unit: 'mH' }), C: num(1, 1e-9, 1e9, ['电容 C', 'capacitance C'], { step: 0.1, unit: 'μF' }), U: num(10, 1e-3, 1e6, ['开始的电压', 'starting voltage'], { step: 1, unit: 'V', opt: true, unsaid: 10 }) }, end: 4,
        parts: ({ L, C, U }, z) => {
            const l = L * 1e-3, c = C * 1e-6, T = 2 * Math.PI * Math.sqrt(l * c), I = U * Math.sqrt(c / l), step = (i) => ({ ...(i ? { show: i } : {}), ...(i < 4 ? { hide: i + 1 } : {}) }), full = [0, 2, 4], run = [1, 3];
            const coilArcs = (id, more) => p('curve', id, { t: [0, 1], x: '5+0.34*abs(sin(4*pi*t))', y: '1-2*t', tone: 'ink', ...more, in: 'top' });
            return [
                p('space', 'top', { x: [-2.1, 8.1], y: [-2.9, 2.5] }), p('poly', 'w1', { points: ['1,0.2', '1,1.7', '5,1.7', '5,1'], open: true, tone: 'ink', in: 'top' }), p('poly', 'w2', { points: ['1,-0.2', '1,-1.7', '5,-1.7', '5,-1'], open: true, tone: 'ink', in: 'top' }), p('line', 'pu', { x: 0.45, y: 0.2, x2: 1.55, y2: 0.2, tone: 'ink', thick: true, in: 'top' }), p('line', 'pd', { x: 0.45, y: -0.2, x2: 1.55, y2: -0.2, tone: 'ink', thick: true, in: 'top' }), coilArcs('coil', { thick: true }), p('text', 'nC', { x: 1.75, y: 0, side: 'right', text: 'C', tone: 'muted', in: 'top' }), p('text', 'nL', { x: 4.8, y: 0, side: 'left', text: 'L', tone: 'muted', in: 'top' }),
                ...full.flatMap((i) => [p('text', `a${i}`, { x: 1, y: 0.5, text: i === 2 ? '− − −' : '+ + +', tone: i === 2 ? 'blue' : 'hot', in: 'top', ...step(i) }), p('text', `b${i}`, { x: 1, y: -0.52, text: i === 2 ? '+ + +' : '− − −', tone: i === 2 ? 'hot' : 'blue', in: 'top', ...step(i) })]),
                ...run.flatMap((i) => [p('arrow', `i${i}`, i === 1 ? { x: 2.2, y: 1.7, x2: 3.8, y2: 1.7, tone: 'green', thick: true, in: 'top', ...step(i) } : { x: 3.8, y: 1.7, x2: 2.2, y2: 1.7, tone: 'green', thick: true, in: 'top', ...step(i) }), ...[5.75, 6.15].map((x, j) => p('arrow', `B${i}${j}`, i === 1 ? { x, y: 0.9, x2: x, y2: -0.9, tone: 'violet', in: 'top', ...step(i) } : { x, y: -0.9, x2: x, y2: 0.9, tone: 'violet', in: 'top', ...step(i) }))]),
                ...[z('电容充满，全是电场能', 'capacitor full: all electric energy'), z('放空了，电流最大，全是磁场能', 'empty, current greatest: all magnetic'), z('电流不肯停，反过来充满', 'the current runs on: charged the other way'), z('又放空，电流反着最大', 'empty again, current the other way'), z('回到开头，接着来', 'back to the start, and again')].map((s, i) => p('text', `say${i}`, { x: 3, y: -2.5, text: s, tone: 'ink', in: 'top', ...step(i) })),
                p('axes', 'low', { x: [0, 1.08], y: [-1.25, 1.25], xLabel: 't / T', yLabel: '', bare: true }), p('curve', 'q', { y: 'cos(2*pi*x)', from: 0, to: 1.05, tone: 'hot', thick: true, in: 'low' }), p('curve', 'i', { y: 'sin(2*pi*x)', from: 0, to: 1.05, tone: 'green', thick: true, in: 'low' }), p('text', 'nq', { x: 0.07, y: 1.12, text: z('电荷', 'charge'), side: 'right', tone: 'hot', in: 'low' }), p('text', 'ni', { x: 0.33, y: 1.02, text: z('电流', 'current'), side: 'right', tone: 'green', in: 'low' }), ...range(5).map((i) => p('line', `now${i}`, { x: i / 4, y: -1.15, x2: i / 4, y2: 1.15, dash: true, tone: 'ink', in: 'low', ...step(i) })),
                p('read', 'T', { is: 0, text: z('周期 2π√(LC)', 'period 2π√(LC)'), options: [metric(T, 's')], ask: true }), p('read', 'f', { is: 0, text: z('频率', 'frequency'), options: [metric(1 / T, 'Hz')] }), p('read', 'I', { is: 0, text: z('最大电流', 'greatest current'), options: [metric(I, 'A')], show: 1 }),
            ];
        },
    }),
    material({
        name: 'wave-spectrum', title: ['电磁波谱：同一种波，只是长短不同', 'The electromagnetic spectrum'], course: 'electromagnetism',
        cue: /电磁波谱|电磁波(?:的)?(?:分类|种类|频率|波长|家族)|(?:γ|X)\s*射线.{0,12}(?:紫外|红外|微波|波长)|(?:红外|紫外)(?:线)?.{0,8}(?:波长|频率)|无线电波|electromagnetic spectrum|(?:gamma|x-?rays?).{0,20}(?:ultraviolet|infrared|microwave)|radio waves?.{0,12}(?:frequency|wavelength|microwave)/i,
        shows: 'the whole family laid out by wavelength, every step ten times longer, with visible light as one thin strip, and the band your own wave falls in',
        inputs: { wave: num(5.5e-7, 1e-14, 1e5, ['波长', 'wavelength'], { unit: 'm', opt: true, unsaid: NONE }), f: num(NONE, 1e3, 1e23, ['或者频率', 'or frequency'], { unit: 'Hz', opt: true }) },
        parts: ({ wave, f }, z) => {
            const w = Number.isFinite(f) ? C0 / f : wave, has = Number.isFinite(w), k = has ? Math.max(0, BANDS.findLastIndex((b) => b.from <= w)) : -1, u = 9 / BANDS.length, ends = [...BANDS.map((b) => b.from), 1e5], tones = ['violet', 'blue', 'violet', 'green', 'hot', 'blue', 'green'], at = has ? neat(u * (k + Math.min(1, Math.log(w / ends[k]) / Math.log(ends[k + 1] / ends[k])))) : 0;
            return [
                p('space', 'sheet', { x: [-0.3, 9.3], y: [-2.85, 2.1] }), ...BANDS.map((b, i) => p('poly', `b${i}`, { points: [`${neat(u * i)},-0.45`, `${neat(u * (i + 1))},-0.45`, `${neat(u * (i + 1))},0.45`, `${neat(u * i)},0.45`], fill: true, tone: tones[i] })), ...BANDS.flatMap((b, i) => [p('text', `n${i}`, { x: neat(u * (i + 0.5)), y: i % 2 ? 1.5 : 0.85, text: z(...b.name), tone: i === k ? 'hot' : 'ink' }), ...(i % 2 ? [p('line', `l${i}`, { x: neat(u * (i + 0.5)), y: 0.5, x2: neat(u * (i + 0.5)), y2: 1.1, tone: 'muted' })] : [])]),
                ...['10 pm', '10 nm', '380 nm', '780 nm', '1 mm', '1 m'].map((text, i) => p('text', `t${i}`, { x: neat(u * (i + 1)), y: i % 2 ? -1.45 : -0.85, text, tone: 'muted' })), p('arrow', 'way', { x: 8.6, y: -2, x2: 0.4, y2: -2, tone: 'ink' }), p('text', 'nw', { x: 4.5, y: -2.5, text: z('往左：频率高，一份光的能量大', 'left: higher frequency, more energy'), tone: 'ink' }), ...(has ? [p('line', 'here', { x: at, y: -0.56, x2: at, y2: 0.56, tone: 'hot', thick: true })] : []),
                ...(has ? [p('read', 'band', { is: 0, text: z('它是', 'this is'), options: [z(...BANDS[k].name)], ask: true }), p('read', 'use', { is: 0, text: z('用来', 'used for'), options: [z(...BANDS[k].use)] }), p('read', 'w', { is: 0, text: z('波长', 'wavelength'), options: [metric(w, 'm')] }), p('read', 'f', { is: 0, text: z('频率', 'frequency'), options: [metric(C0 / w, 'Hz')] }), p('read', 'E', { is: 0, text: z('一个光子', 'one photon'), options: [metric(H * C0 / w / E0, 'eV')] })] : [p('read', 'c', { is: 0, text: z('都一样快', 'all equally fast'), options: ['c = λf = 3×10⁸ m/s'] })]),
            ];
        },
    }),
    material({
        name: 'flux-tilt', title: ['磁通量：穿过线圈的磁感线有多少', 'Magnetic flux through a tilted loop'], course: 'electromagnetism',
        cue: /磁通量|磁通(?!密度|门)|穿过.{0,8}(?:线圈|线框|面积).{0,6}(?:磁感线|磁场)|magnetic flux|flux through (?:a|the) (?:loop|coil|surface)|weber\b/i,
        shows: 'a loop seen from its edge in an even field: straight across it catches the most lines, edge-on none, and the flux follows the cosine of the tilt',
        inputs: { B: num(0.5, 1e-9, 1e3, ['磁感应强度 B', 'field B'], { step: 0.1, unit: 'T' }), S: num(0.04, 1e-9, 1e6, ['面积 S', 'area S'], { step: 0.01, unit: 'm²' }), angle: num(60, 0, 180, ['法线和磁场的夹角 θ', 'angle θ between the normal and the field'], { step: 5, unit: '°' }), n: num(1, 1, 1e5, ['匝数', 'turns'], { step: 10, opt: true, unsaid: 1 }) },
        parts: ({ B, S, angle, n }, z) => {
            const t = angle * RAD, R = 1.55, [nx, ny] = [Math.cos(t), Math.sin(t)], [lx, ly] = [-Math.sin(t) * R, Math.cos(t) * R], F = B * S * Math.cos(t), ys = range(9).map((i) => -2 + i * 0.5), hit = (y) => Math.abs(y) <= Math.abs(ly) - 0.02, X = (y) => (Math.abs(ly) < 1e-9 ? 0 : lx * y / ly);
            return [
                p('space', 'top', { x: [-4.4, 4.4], y: [-2.4, 2.9] }), ...ys.flatMap((y, i) => (hit(y) ? [p('line', `a${i}`, { x: -4, y, x2: neat(X(y)), y2: y, tone: 'hot', in: 'top' }), p('arrow', `b${i}`, { x: neat(X(y)), y, x2: 4, y2: y, tone: 'hot', in: 'top' })] : [p('arrow', `a${i}`, { x: -4, y, x2: 4, y2: y, tone: 'muted', in: 'top' })])), p('line', 'loop', { x: neat(-lx), y: neat(-ly), x2: neat(lx), y2: neat(ly), tone: 'blue', thick: true, in: 'top' }), p('arrow', 'n', { x: 0, y: 0, x2: neat(nx * 1.3), y2: neat(ny * 1.3), tone: 'green', thick: true, in: 'top' }), ...(angle > 8 ? [p('arc', 'th', { x: 0, y: 0, r: 0.75, from: 0, to: angle, text: 'θ', tone: 'green', in: 'top' })] : []), p('text', 'nB', { x: -3.9, y: 2.5, text: 'B', side: 'right', big: true, tone: 'ink', in: 'top' }),
                p('axes', 'low', { x: [0, 180], y: [-1.25, 1.25], xLabel: 'θ / °', yLabel: 'Φ / BS' }), p('curve', 'law', { y: 'cosd(x)', thick: true, in: 'low' }), p('dot', 'here', { x: 'angle', y: 'cosd(angle)', tone: 'hot', move: ['angle'], in: 'low' }),
                p('read', 'F', { is: 0, text: 'Φ = BS·cos θ', options: [metric(tidy(F, 6), 'Wb')], ask: true }), p('read', 'most', { is: 0, text: z('最多能有', 'at most'), options: [metric(B * S, 'Wb')] }), ...(n > 1 ? [p('read', 'N', { is: 0, text: z(`${n} 匝一共`, `for ${n} turns`), options: [metric(tidy(F * n, 6), 'Wb')] })] : []),
            ];
        },
    }),
    material({
        name: 'swirl-field', title: ['感生电场：磁场一变，周围就有一圈圈电场', 'The electric field around a changing magnetic field'], course: 'electromagnetism',
        cue: /感生电(?:场|动势)|涡旋电场|涡流|电磁炉|电磁阻尼|induced electric field|eddy currents?|non[- ]?conservative electric field|electromagnetic braking|induction (?:cooker|hob)/i,
        shows: 'a round patch of field that is growing or shrinking, and the rings of electric field round it: stronger outwards up to the edge, weaker beyond it; a metal plate there gets ring currents',
        inputs: { R: num(10, 1e-3, 1e5, ['磁场区域半径 R', 'radius R of the patch'], { step: 1, unit: 'cm' }), rate: num(2, 1e-9, 1e6, ['磁场变化率 dB/dt', 'rate dB/dt'], { step: 0.5, unit: 'T/s' }), r: num(15, 1e-3, 1e6, ['看多远的地方 r', 'distance r asked about'], { step: 1, unit: 'cm' }), way: { value: 'growing', pick: ['growing', 'shrinking'], opt: true } },
        parts: ({ R, rate, r, way }, z) => {
            const E = (s) => (s <= R ? s * rate / 2 : R * R * rate / (2 * s)) / 100, k = 1.9 / R, up = way === 'growing', far = Math.max(r, R) * 1.45, rr = Math.min(3.6, r * k), rings = [0.95, 1.9, 2.75].filter((q) => Math.abs(q - rr) > 0.3);
            const ring = (id, s, tone, thick) => [p('circle', id, { x: 0, y: 0, r: neat(s), tone, ...(thick ? { thick: true } : {}) }), ...[0, 180].map((a) => p('arrow', `${id}h${a}`, { x: neat(s * Math.cos(a * RAD)), y: neat(s * Math.sin(a * RAD) - (a ? -1 : 1) * (up ? 1 : -1) * 0.12), x2: neat(s * Math.cos(a * RAD)), y2: neat(s * Math.sin(a * RAD) + (a ? -1 : 1) * (up ? 1 : -1) * 0.12), tone, ...(thick ? { thick: true } : {}) }))];
            return [
                p('space', 'top', { x: [-4.4, 4.4], y: [-4, 3.9] }), p('circle', 'patch', { x: 0, y: 0, r: 1.9, fill: true, tone: 'blue', in: 'top' }), ...range(5).flatMap((i) => range(5).map((j) => [(i - 2) * 0.75, (j - 2) * 0.75])).filter(([x, y]) => Math.hypot(x, y) < 1.65).map(([x, y], i) => p('text', `x${i}`, { x, y, text: '×', tone: 'blue', in: 'top' })), ...rings.flatMap((s, i) => ring(`g${i}`, s, 'muted', false).map((one) => ({ ...one, in: 'top' }))), ...ring('me', rr, 'hot', true).map((one) => ({ ...one, in: 'top' })),
                p('text', 'say', { x: 0, y: -3.75, text: up ? z('B 往里变大，电场逆时针转', 'B into the page growing: E runs anticlockwise') : z('B 往里变小，电场顺时针转', 'B into the page shrinking: E runs clockwise'), tone: 'ink', in: 'top' }),
                p('axes', 'low', { x: [0, neat(far)], y: [0, neat(E(R) * 1.25 * 1000)], xLabel: 'r / cm', yLabel: 'mV/m' }), p('poly', 'E', { points: through([...range(2).map((i) => [R * i, E(R * i) * 1000]), ...range(40, 1).map((i) => { const s = R + (far - R) * i / 40; return [s, E(s) * 1000]; })]), open: true, thick: true, in: 'low' }), p('line', 'edge', { x: R, y: 0, x2: R, y2: neat(E(R) * 1000), dash: true, tone: 'muted', in: 'low' }), p('dot', 'here', { x: r, y: neat(E(r) * 1000), tone: 'hot', in: 'low' }),
                p('read', 'E', { is: 0, text: z('那里的电场', 'field there'), options: [metric(E(r), 'V/m')], ask: true }), p('read', 'emf', { is: 0, text: z('沿这一圈的电动势', 'emf round that ring'), options: [metric(E(r) * 2 * Math.PI * r / 100, 'V')] }), p('read', 'law', { is: 0, text: z('它用的式子', 'from'), options: [r <= R ? 'E = (r/2)·dB/dt' : 'E = (R²/2r)·dB/dt'] }),
            ];
        },
    }),
    material({
        name: 'coil-kick', title: ['自感和互感：电流一变，线圈就顶回来', 'Self and mutual inductance'], course: 'electromagnetism',
        cue: /自感|互感|电感(?:线圈)?.{0,8}(?:阻碍|电动势|反抗)|通电自感|断电自感|self[- ]induct|mutual[- ]induct|back emf of (?:a|the) (?:coil|inductor)|inductor oppos/i,
        shows: 'the current through a coil above and the voltage it gives back below: steady current gives none, a faster change gives more, and always against the change',
        inputs: { L: num(50, 1e-6, 1e7, ['电感 L（或互感 M）', 'inductance L (or M)'], { step: 5, unit: 'mH' }), points: { value: ['0 0', '2 3', '5 3', '6 0'], most: 8, is: 'the current as corners "ms A"' }, what: { value: 'its own coil', pick: ['its own coil', 'the coil beside it'], opt: true } },
        check: ({ points }) => { const v = points.map((one) => one.trim().split(/[\s,，]+/).map(Number)); return v.length < 2 || v.some((q) => q.length !== 2 || !q.every(Number.isFinite)) ? 'write each corner as "2 3": milliseconds, amperes' : v.slice(1).some((q, i) => q[0] <= v[i][0]) ? 'the times have to go up' : undefined; },
        parts: ({ L, points, what }, z) => {
            const v = points.map((one) => one.trim().split(/[\s,，]+/).map(Number)), runs = v.slice(1).map(([t, i], k) => ({ a: v[k][0], b: t, e: -L * (i - v[k][1]) / (t - v[k][0]) })), [t0, t1] = [v[0][0], v.at(-1)[0]], is = v.map((q) => q[1]), es = runs.map((r) => r.e), box = (q) => { const lo = Math.min(0, ...q), hi = Math.max(0, ...q), h = Math.max(hi - lo, 1e-9); return [neat(lo - h * 0.18), neat(hi + h * 0.25)]; }, wide = (t1 - t0) * 0.06, most = runs.reduce((m, r) => (Math.abs(r.e) > Math.abs(m.e) ? r : m), runs[0]), side = what === 'the coil beside it';
            return [
                p('axes', 'up', { x: [t0, neat(t1 + wide)], y: box(is), xLabel: 'ms', yLabel: 'i / A' }), p('poly', 'i', { points: through(v), open: true, thick: true, in: 'up' }), p('axes', 'low', { x: [t0, neat(t1 + wide)], y: box(es), xLabel: 'ms', yLabel: 'e / V' }), ...runs.flatMap((r, i) => [p('poly', `e${i}`, { points: through([[r.a, 0], [r.a, r.e], [r.b, r.e], [r.b, 0]]), fill: Math.abs(r.e) > 1e-9, open: Math.abs(r.e) < 1e-9, tone: r.e < 0 ? 'blue' : 'hot', thick: true, in: 'low' })]),
                p('read', 'most', { is: 0, text: z('最大的一段', 'the largest'), options: [metric(most.e, 'V')], ask: true }), p('read', 'when', { is: 0, text: z('发生在', 'between'), options: [`${plain(most.a)}–${plain(most.b)} ms`] }), p('read', 'law', { is: 0, text: side ? z('旁边线圈上的', 'in the other coil') : z('线圈自己顶回来的', 'the coil gives back'), options: [side ? 'e = −M·Δi/Δt' : 'e = −L·Δi/Δt'] }),
            ];
        },
    }),
    material({
        name: 'cyclotron', title: ['回旋加速器：每过一次缝加一次速', 'The cyclotron'], course: 'electromagnetism',
        cue: /回旋加速器|粒子加速器.{0,6}(?:D\s*形|回旋)|D\s*形盒|cyclotron|dees?\b.{0,16}(?:magnet|accelerat)/i,
        shows: 'a particle going round inside two hollow halves: each time it crosses the gap it gains speed and its half circle gets wider, yet every half turn takes the same time',
        inputs: { B: num(1.5, 1e-6, 100, ['磁感应强度 B', 'field B'], { step: 0.1, unit: 'T' }), R: num(0.5, 1e-4, 1e4, ['D 形盒半径 R', 'radius R'], { step: 0.1, unit: 'm' }), U: num(50, 1e-4, 1e6, ['缝上的电压', 'voltage across the gap'], { step: 5, unit: 'kV', opt: true, unsaid: 50 }), what: { value: 'proton', pick: ['proton', 'deuteron', 'alpha'], opt: true } }, end: 1,
        check: ({ B, R, what }) => { const [q, m] = what === 'alpha' ? [2, 6.6446573e-27] : [1, what === 'deuteron' ? 3.3435838e-27 : 1.6726219e-27], E = (q * E0 * B * R) ** 2 / (2 * m); return E > 0.1 * m * C0 * C0 ? 'that would be close to the speed of light, where this simple picture stops working: take a smaller B or R' : undefined; },
        parts: ({ B, R, U, what }, z) => {
            const [q, m] = what === 'alpha' ? [2, 6.6446573e-27] : [1, what === 'deuteron' ? 3.3435838e-27 : 1.6726219e-27], f = q * E0 * B / (2 * Math.PI * m), E = (q * E0 * B * R) ** 2 / (2 * m) / E0, n = E / (q * U * 1000), N = 9, r = (i) => 3.15 * Math.sqrt((i + 1) / N), gap = 0.2;
            let x = -r(0) * 0.5;
            const arcs = range(N).map((i) => { const up = i % 2 === 0, s = up ? 1 : -1, c = x + s * r(i), pts = range(25).map((k) => { const a = Math.PI * k / 24; return [c - s * r(i) * Math.cos(a), s * (gap + r(i) * Math.sin(a))]; }); x = c + s * r(i); return pts; });
            const all = arcs.flat().map(([a]) => a), mid = (Math.min(...all) + Math.max(...all)) / 2, half = Math.max(3.45, (Math.max(...all) - Math.min(...all)) / 2 + 0.2), dee = (s) => `${gap * s}+${s}*${neat(half)}*sind(t)`, last = arcs.at(-1).at(-1), lastUp = N % 2 === 1;
            return [
                p('space', 'sheet', { x: [neat(mid - half - 0.9), neat(mid + half + 0.9)], y: [-4.6, 4.1] }), ...[1, -1].flatMap((s) => [p('curve', `d${s > 0 ? 'u' : 'l'}`, { t: [0, 180], x: `${neat(mid)}+${neat(half)}*cosd(t)`, y: dee(s), tone: 'ink' }), p('line', `c${s > 0 ? 'u' : 'l'}`, { x: neat(mid - half), y: gap * s, x2: neat(mid + half), y2: gap * s, tone: 'ink' })]), ...arcs.flatMap((pts, i) => [p('poly', `a${i}`, { points: through(pts), open: true, tone: i % 2 ? 'violet' : 'blue', thick: true }), ...(i < N - 1 ? [p('line', `g${i}`, { x: neat(pts.at(-1)[0]), y: neat(pts.at(-1)[1]), x2: neat(pts.at(-1)[0]), y2: neat(-pts.at(-1)[1]), tone: 'hot', thick: true })] : [])]), p('dot', 'S', { x: neat(arcs[0][0][0]), y: 0, tone: 'ink' }), p('arrow', 'out', { x: neat(last[0]), y: neat(last[1]), x2: neat(last[0]), y2: lastUp ? -1.3 : 1.3, tone: 'hot', thick: true, show: 1 }),
                line(0, neat(mid), -4.2, z('橙色的是过缝：只在这儿加速', 'orange: the gap, the only place it speeds up')), line(1, neat(mid), -4.2, z('越快圈越大，每半圈的时间却一样', 'faster, wider, yet the same time per half turn'), true),
                p('read', 'f', { is: 0, text: z('电压要换向的频率', 'frequency needed'), options: [metric(f, 'Hz')] }), p('read', 'E', { is: 0, text: z('出来时的能量', 'energy on leaving'), options: [metric(E, 'eV')], show: 1, ask: true }), p('read', 'n', { is: 0, text: z('大约过缝', 'gap crossings'), options: [z(`${Math.ceil(n)} 次`, `about ${Math.ceil(n)}`)], show: 1 }),
            ];
        },
    }),
    material({
        name: 'battery-inside', title: ['电源里外：电势在哪儿升，在哪儿降', 'Inside and outside a battery'], course: 'electromagnetism',
        cue: /(?:电源|电池)(?:的)?(?:内(?:部|外)?|内外)(?:电路|电阻|电压)|闭合电路(?:的)?(?:电势|欧姆)|全电路欧姆|路端电压|内(?:电)?压降|(?:battery|cell|source).{0,10}internal resistance|terminal (?:voltage|potential)|potential (?:around|round) (?:a|the) (?:circuit|loop)/i,
        shows: 'the height of the potential on one walk round the circuit: up inside the battery, a little lost to its own resistance, level along the wire, down through the resistor, back to where it started',
        inputs: { E: num(6, 0.001, 1e6, ['电动势 E', 'emf E'], { step: 0.5, unit: 'V' }), r: num(1, 0, 1e6, ['内阻 r', 'internal resistance r'], { step: 0.5, unit: 'Ω' }), R: num(5, 0.001, 1e7, ['外电阻 R', 'outside resistance R'], { step: 1, unit: 'Ω' }) }, end: 3,
        parts: ({ E, r, R }, z) => {
            const I = E / (R + r), U = I * R, h = E * 1.28, pts = [[0, 0], [2, E], [3.5, U], [5.3, U], [7.2, 0], [9, 0]], tones = ['green', 'hot', 'ink', 'blue', 'ink'], when = [0, 1, 2, 2, 3];
            return [
                p('axes', 'plane', { x: [-0.2, 9.4], y: [neat(-E * 0.2), neat(h)], bare: true, xLabel: z('沿着电路走一圈', 'once round the circuit'), yLabel: z('电势', 'potential') }), p('poly', 'bat', { points: [`0,0`, `3.5,0`, `3.5,${neat(E * 1.16)}`, `0,${neat(E * 1.16)}`], fill: true, tone: 'muted' }), p('text', 'nbat', { x: 1.1, y: neat(E * 1.08), text: z('电源里面', 'in the battery'), tone: 'muted' }), ...pts.slice(1).map(([x, y], i) => p('line', `s${i}`, { x: pts[i][0], y: neat(pts[i][1]), x2: x, y2: neat(y), tone: tones[i], thick: true, ...(when[i] ? { show: when[i] } : {}) })),
                p('text', 'nE', { x: 0.85, y: neat(E * 0.5), side: 'right', text: `+E = ${plain(E)} V`, tone: 'green' }), ...(r > 0 ? [p('text', 'nr', { x: 3.65, y: neat((E + U) / 2 + E * 0.03), side: 'right', text: `−Ir = ${plain(I * r)} V`, tone: 'hot', show: 1 })] : []), p('text', 'nR', { x: 6.35, y: neat(U * 0.5), side: 'right', text: `−IR = ${plain(U)} V`, tone: 'blue', show: 3 }), ...pts.map(([x, y], i) => p('dot', `d${i}`, { x, y: neat(y), tone: 'ink', ...(i > 1 ? { show: when[i - 1] } : {}) })),
                p('read', 'I', { is: tidy(I), text: 'I = E/(R + r)', unit: 'A' }), p('read', 'U', { is: tidy(U), text: z('两端的电压', 'terminal voltage'), unit: 'V', show: 1, ask: true }), p('read', 'eta', { is: tidy(100 * R / (R + r)), text: z('送到外面的', 'share delivered'), unit: '%', show: 3 }),
            ];
        },
    }),
    material({
        name: 'slow-drift', title: ['电流的微观样子：电子其实走得很慢', 'What a current is made of'], course: 'electromagnetism',
        cue: /电流(?:的)?(?:微观|本质|形成)|漂移(?:速度|速率)|自由电子.{0,8}(?:定向|移动)|I\s*=\s*n\s*[eq]\s*[vS]|drift (?:velocity|speed)|microscopic (?:view|picture|model) of (?:a |the )?current|free electrons? (?:mov|drift)/i,
        shows: 'electrons jittering every way in a wire while the whole crowd creeps the other way from the current; a slice as long as one second of creeping holds all that pass in that second',
        inputs: { I: num(1, 1e-9, 1e7, ['电流 I', 'current I'], { step: 0.5, unit: 'A' }), S: num(1, 1e-6, 1e7, ['截面积 S', 'cross-section S'], { step: 0.5, unit: 'mm²' }), n: num(8.5, 1e-15, 1e5, ['自由电子密度 n（×10²⁸）', 'free electrons n (×10²⁸)'], { step: 0.5, unit: '/m³', opt: true, unsaid: 8.5, is: 'copper by default' }) }, end: 1,
        parts: ({ I, S, n }, z) => {
            const v = I / (n * 1e28 * E0 * S * 1e-6), W = 8.6, dots = range(26).map((i) => { const u = Math.sin(i * 12.9898) * 43758.5453, w = Math.sin(i * 78.233 + 1) * 12543.123, a = (Math.sin(i * 3.7) + 1) * 180; return [0.5 + (u - Math.floor(u)) * (W - 1), -0.95 + (w - Math.floor(w)) * 1.9, a]; }).filter(([x, y], i, all) => all.slice(0, i).every(([a, b]) => Math.hypot(a - x, b - y) > 0.55));
            return [
                p('space', 'sheet', { x: [-0.7, 9.5], y: [-3.2, 2.7] }), p('line', 'top', { x: 0, y: 1.3, x2: W, y2: 1.3, tone: 'ink', thick: true }), p('line', 'low', { x: 0, y: -1.3, x2: W, y2: -1.3, tone: 'ink', thick: true }), ...[0, W].map((x, i) => p('curve', `e${i}`, { t: [0, 360], x: `${x}+0.38*cosd(t)`, y: '1.3*sind(t)', tone: 'ink' })), p('poly', 'slice', { points: ['5.4,-1.3', '8,-1.3', '8,1.3', '5.4,1.3'], fill: true, tone: 'green', show: 1 }), p('dim', 'len', { x: 5.4, y: -1.65, x2: 8, y2: -1.65, tone: 'green', show: 1 }), p('text', 'nlen', { x: 6.7, y: -2, text: 'v × 1 s', tone: 'green', show: 1 }),
                ...dots.flatMap(([x, y, a], i) => [p('circle', `q${i}`, { x: neat(x), y: neat(y), r: 0.13, fill: true, tone: 'blue' }), p('line', `j${i}`, { x: neat(x + 0.15 * Math.cos(a * RAD)), y: neat(y + 0.15 * Math.sin(a * RAD)), x2: neat(x + 0.42 * Math.cos(a * RAD)), y2: neat(y + 0.42 * Math.sin(a * RAD)), tone: 'muted', hide: 1 }), p('arrow', `v${i}`, { x: neat(x - 0.15), y: neat(y), x2: neat(x - 0.55), y2: neat(y), tone: 'hot', show: 1 })]),
                p('arrow', 'I', { x: 2.6, y: 2.05, x2: 5.8, y2: 2.05, tone: 'ink', thick: true }), p('text', 'nI', { x: 6, y: 2.05, side: 'right', text: 'I', big: true, tone: 'ink' }), line(0, 4.3, -2.75, z('没通电时：乱跑，哪边都不多', 'no current: every way, none wins')), line(1, 4.3, -2.75, z('通电以后：整群一起慢慢往回挪', 'with current: the whole crowd creeps back'), true),
                p('read', 'v', { is: 0, text: z('挪动的速度', 'creeping speed'), options: [metric(v, 'm/s')], show: 1, ask: true }), p('read', 'N', { is: 0, text: z('每秒过去', 'passing each second'), options: [z(`${powers(I / E0)} 个电子`, `${powers(I / E0)} electrons`)], show: 1 }), p('read', 'law', { is: 0, text: z('算法', 'from'), options: ['I = nevS'], show: 1 }),
            ];
        },
    }),
    material({
        name: 'hall-bar', title: ['霍尔效应：电荷被磁场推到一边', 'The Hall effect'], course: 'electromagnetism',
        cue: /霍尔(?:效应|电压|元件|片|电压|系数)|hall (?:effect|voltage|sensor|coefficient|probe)/i,
        shows: 'charges carrying the current through a flat strip get pushed to one edge by the field, until the voltage they build up there pushes back just as hard; its sign tells what carries the current',
        inputs: { I: num(10, 1e-6, 1e6, ['电流 I', 'current I'], { step: 1, unit: 'mA' }), B: num(0.5, 1e-6, 100, ['磁感应强度 B', 'field B'], { step: 0.1, unit: 'T' }), d: num(0.5, 1e-6, 1000, ['沿磁场方向的厚度 d', 'thickness d along the field'], { step: 0.1, unit: 'mm' }), n: num(1e22, 1e10, 1e31, ['载流子密度 n', 'carriers n'], { unit: '/m³' }), sign: { value: 'electrons', pick: ['electrons', 'holes'], opt: true } }, end: 2,
        parts: ({ I, B, d, n, sign }, z) => {
            const U = I * 1e-3 * B / (n * E0 * d * 1e-3), neg = sign === 'electrons', s = neg ? '−' : '+', tone = neg ? 'blue' : 'hot', way = neg ? -1 : 1, xs = [1.575, 3.225, 4.875, 6.525];
            return [
                p('space', 'sheet', { x: [-1.1, 9.3], y: [-3.3, 3] }), p('poly', 'bar', { points: ['0,-1.6', '8.2,-1.6', '8.2,1.6', '0,1.6'], fill: true, tone: 'muted' }), ...range(5).flatMap((i) => [-0.85, 0, 0.85].map((y, j) => p('text', `x${i}${j}`, { x: 0.75 + i * 1.65, y, text: '×', tone: 'green' }))), p('text', 'nB', { x: 8.75, y: 1.15, text: 'B', big: true, tone: 'green' }), p('arrow', 'I', { x: -0.9, y: 2.3, x2: 2, y2: 2.3, tone: 'ink', thick: true }), p('text', 'nI', { x: 2.2, y: 2.3, side: 'right', text: 'I', big: true, tone: 'ink' }),
                ...[1.6, 4.9].flatMap((x, i) => [p('circle', `q${i}`, { x, y: -0.45, r: 0.26, fill: true, tone }), p('text', `s${i}`, { x, y: -0.45, text: s, tone: 'ink' }), p('arrow', `v${i}`, { x: neat(x + way * 0.3), y: -0.45, x2: neat(x + way * 1.1), y2: -0.45, tone: 'ink' }), p('arrow', `F${i}`, { x, y: -0.17, x2: x, y2: 0.75, tone: 'hot', thick: true, show: 1 })]), ...xs.flatMap((x, i) => [p('text', `t${i}`, { x, y: 1.3, text: s, tone, big: true, show: 2 }), p('text', `u${i}`, { x, y: -1.3, text: neg ? '+' : '−', tone: neg ? 'hot' : 'blue', big: true, show: 2 })]),
                line(0, 4.1, -2.8, neg ? z('电子往回走，和电流反着', 'electrons move against the current') : z('空穴顺着电流走', 'holes move with the current')), line(1, 4.1, -2.8, z('磁场把它们往上边推', 'the field pushes them to the upper edge')), line(2, 4.1, -2.8, z('上下攒出电压，顶到两边打平', 'the voltage built up now balances that push'), true),
                p('read', 'U', { is: 0, text: 'U_H = IB/(nqd)', options: [metric(U, 'V')], show: 2, ask: true }), p('read', 'up', { is: neg ? 1 : 0, text: z('上边的电势', 'the upper edge is'), options: z('高|低', 'higher|lower').split('|'), show: 2 }),
            ];
        },
    }),
];
//# sourceMappingURL=kit-charge.js.map