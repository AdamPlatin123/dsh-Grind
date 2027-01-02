/** 信号和控制第二批：冲激与阶跃、FIR 与 IIR、超前校正、离散控制、可控可观、信号流图。 */
import { cross, gainAt, margins, phaseOf } from './kit-control.js';
import { during, line, neat, num, p, range, rowOf, said, through } from './kit-parts.js';
import { material } from './kit-types.js';
const tidy = (v, n = 5) => { const t = Number(v.toPrecision(n)); return Math.abs(t) < 1e-12 ? 0 : neat(t); };
const short = (v, n = 4) => said(String(Number(v.toPrecision(n))));
/** 差分方程 y[n] = Σ b x[n−k] + Σ a y[n−k] 的冲激响应。 */
export function echo(b, a, n) { const y = []; for (const i of range(n))
    y.push((b[i] ?? 0) + a.reduce((s, c, k) => s + c * (y[i - k - 1] ?? 0), 0)); return y; }
/** 一列列消元数出秩。 */
export function rankOf(rows) { const m = rows.map((r) => [...r]); let rank = 0; for (let c = 0; c < (m[0]?.length ?? 0) && rank < m.length; c += 1) {
    const at = range(m.length - rank, rank).reduce((best, i) => (Math.abs(m[i][c]) > Math.abs(m[best][c]) ? i : best), rank);
    if (Math.abs(m[at][c]) < 1e-9)
        continue;
    [m[at], m[rank]] = [m[rank], m[at]];
    for (let i = rank + 1; i < m.length; i += 1) {
        const k = m[i][c] / m[rank][c];
        m[i] = m[i].map((v, j) => v - k * m[rank][j]);
    }
    rank += 1;
} return rank; }
const times = (A, v) => A.map((r) => r.reduce((s, x, j) => s + x * v[j], 0));
/** [B AB …] 和 [C; CA; …] 的秩。 */
export function reach(A, B, C) { const n = A.length, T = A[0].map((_, j) => A.map((r) => r[j])), chain = (M, v) => range(n - 1).reduce((all) => [...all, times(M, all.at(-1))], [[...v]]); return { ctrl: rankOf(chain(A, B)), obs: rankOf(chain(T, C)) }; }
/** 梅森公式：所有前向通路、所有回路、Δ 和总增益。 */
export function mason(n, arrows, end) {
    const loops = [], paths = [];
    const walk = (at, goal, seen, g, keep, least) => { for (const a of arrows.filter((one) => one.from === at)) {
        if (a.to === goal)
            keep([...seen], g * a.g);
        else if (!seen.includes(a.to) && a.to >= least)
            walk(a.to, goal, [...seen, a.to], g * a.g, keep, least);
    } };
    for (const s of range(n))
        walk(s, s, [s], 1, (nodes, g) => loops.push({ nodes, g }), s + 1);
    walk(0, end, [0], 1, (nodes, g) => paths.push({ nodes: [...nodes, end], g }), 0);
    const det = (list) => { const go = (i, used, g) => (i === list.length ? g : go(i + 1, used, g) + (list[i].nodes.some((x) => used.includes(x)) ? 0 : go(i + 1, [...used, ...list[i].nodes], -g * list[i].g))); return go(0, [], 1); };
    const delta = det(loops), full = paths.map((q) => ({ ...q, rest: det(loops.filter((l) => !l.nodes.some((x) => q.nodes.includes(x)))) }));
    return { paths: full, loops, delta, T: full.reduce((s, q) => s + q.g * q.rest, 0) / delta };
}
const edgesOf = (list) => { const names = [], arrows = []; for (const one of list) {
    const m = /^\s*(\S+)\s+(\S+)\s+([-−]?\d+(?:\.\d+)?)\s*$/.exec(one);
    if (!m)
        return undefined;
    for (const s of [m[1], m[2]])
        if (!names.includes(s))
            names.push(s);
    arrows.push({ from: names.indexOf(m[1]), to: names.indexOf(m[2]), g: Number(m[3].replace('−', '-')) });
} return { names, arrows }; };
export const STEER = [
    material({
        name: 'squeeze-pulse', title: ['冲激和阶跃：把一个脉冲越挤越窄', 'From a pulse to an impulse'], course: 'signals and control',
        cue: /(?:单位)?(?:冲激|脉冲)(?:函数|信号)|狄拉克|(?:单位)?阶跃(?:函数|信号)|冲激.{0,4}阶跃|[δu]\s*\(\s*t|筛选(?:性质|特性)|(?:unit )?impulse(?: function)?(?! response)|dirac|delta function|(?:unit )?step function|heaviside|sifting/i,
        shows: 'a pulse squeezed narrower and taller with the same area, and under it the running total: as the pulse turns into an impulse, the slope of the total turns into a clean step',
        inputs: { A: num(1, 0.001, 1e6, ['面积（强度）', 'area (strength)'], { step: 0.5 }), t0: num(1, -100, 100, ['出现的时刻', 'when it comes'], { step: 0.5, opt: true, unsaid: 0 }) }, end: 3,
        parts: ({ A, t0 }, z) => {
            const ws = [2, 1, 0.5], H = A * 2.3, [a, b] = [neat(t0 - 2), neat(t0 + 2.6)], only = (k) => ({ ...(k ? { show: k } : {}), ...(k < 3 ? { hide: k + 1 } : {}) });
            return [
                p('axes', 'up', { x: [a, b], y: [0, neat(H * 1.15)], xLabel: 't', yLabel: '' }), ...ws.map((w, k) => p('poly', `p${k}`, { points: through([[t0 - w / 2, 0], [t0 - w / 2, A / w], [t0 + w / 2, A / w], [t0 + w / 2, 0]]), fill: true, tone: 'hot', thick: true, in: 'up', ...only(k) })), p('arrow', 'imp', { x: t0, y: 0, x2: t0, y2: neat(H * 0.95), tone: 'hot', thick: true, in: 'up', show: 3 }), p('text', 'ni', { x: neat(t0 + 0.12), y: neat(H * 0.85), side: 'right', text: A === 1 ? 'δ' : `${short(A)}δ`, big: true, tone: 'hot', in: 'up', show: 3 }),
                p('axes', 'low', { x: [a, b], y: [0, neat(A * 1.3)], xLabel: 't', yLabel: z('累计面积', 'area so far') }), ...ws.map((w, k) => p('poly', `s${k}`, { points: through([[a, 0], [t0 - w / 2, 0], [t0 + w / 2, A], [b, A]]), open: true, thick: true, tone: 'blue', in: 'low', ...only(k) })), p('poly', 'step', { points: through([[a, 0], [t0, 0], [t0, A], [b, A]]), open: true, thick: true, tone: 'blue', in: 'low', show: 3 }),
                ...ws.flatMap((w, k) => [p('read', `h${k}`, { is: tidy(A / w), text: z(`宽 ${w} 时高`, `width ${w}, height`), ...only(k) })]), p('read', 'area', { is: tidy(A), text: z('面积一直是', 'the area stays') }), p('read', 'rel', { is: 0, text: z('冲激累加得到', 'the impulse adds up to'), options: z('阶跃', 'a step').split('|'), show: 3, ask: true }),
            ];
        },
    }),
    material({
        name: 'echo-taps', title: ['FIR 和 IIR：响几下就停，还是一直拖着', 'FIR and IIR filters'], course: 'signals and control',
        cue: /\b(?:FIR|IIR)\b|(?:有限|无限)(?:长)?(?:冲激|脉冲|单位)|(?:非)?递归(?:型)?滤波|差分方程|数字滤波器|(?:finite|infinite) impulse response|(?:non-?)?recursive filter|difference equation|digital filter/i,
        shows: 'what comes out after a single 1 goes in: with no feedback it is the list of coefficients and then nothing; with feedback every output feeds the next, so it never quite ends',
        inputs: { b: { value: [1], most: 8, is: 'coefficients on the input: x[n], x[n−1], …' }, a: { value: '0.7', opt: true, unsaid: '', is: 'coefficients on earlier outputs y[n−1], y[n−2], …; leave out for none' } },
        check: ({ a }) => (rowOf(a).some((v) => !Number.isFinite(v)) || rowOf(a).length > 4 ? 'write the feedback coefficients as up to 4 numbers' : undefined),
        parts: ({ b, a: text }, z) => {
            const a = rowOf(text), N = Math.max(12, b.length + 4), y = echo(b, a, N), far = echo(b, a, 400), back = a.length > 0, hi = Math.max(0, ...y) * 1.2, lo = Math.min(0, ...y) * 1.2, pad = Math.max(hi, -lo, 1e-9), dies = Math.abs(far.at(-1)) < Math.abs(Math.max(...far.slice(0, 40).map(Math.abs))) * 1e-3 || far.every((v) => v === 0), sum = far.reduce((s, v) => s + v, 0), term = (c, s, first) => `${c < 0 ? (first ? '−' : '− ') : first ? '' : '+ '}${Math.abs(c) === 1 ? '' : short(Math.abs(c))}${s}`, words = [...b.map((c, k) => [c, `x[n${k ? `−${k}` : ''}]`]), ...a.map((c, k) => [c, `y[n−${k + 1}]`])].filter(([c]) => c !== 0);
            return [
                p('space', 'top', { x: [-4.6, 4.6], y: [back ? -2.1 : -1.3, 1.7] }), p('arrow', 'in', { x: -4, y: 0, x2: -2.5, y2: 0, tone: 'blue', thick: true }), p('text', 'nx', { x: -3.9, y: 0.45, text: 'x[n]', tone: 'blue' }), p('box', 'B', { x: -1.7, y: 0, w: 1.5, h: 0.9, square: true, fill: true, tone: 'blue', text: 'b', in: 'top' }), p('arrow', 'mid', { x: -0.9, y: 0, x2: 0.3, y2: 0, tone: 'ink' }), p('circle', 'S', { x: 0.7, y: 0, r: 0.35, tone: 'ink' }), p('text', 'Sp', { x: 0.7, y: 0, text: '+', tone: 'ink' }), p('arrow', 'out', { x: 1.1, y: 0, x2: 4, y2: 0, tone: 'hot', thick: true }), p('text', 'ny', { x: 3.8, y: 0.45, text: 'y[n]', tone: 'hot' }), ...(back ? [p('poly', 'bk', { points: ['2.8,0', '2.8,-1.5', '2.5,-1.5'], open: true, tone: 'green', thick: true }), p('box', 'Ab', { x: 1.75, y: -1.5, w: 1.5, h: 0.9, square: true, fill: true, tone: 'green', text: 'a' }), p('poly', 'bk2', { points: ['1,-1.5', '0.7,-1.5'], open: true, tone: 'green', thick: true }), p('arrow', 'bk3', { x: 0.7, y: -1.5, x2: 0.7, y2: -0.4, tone: 'green', thick: true })] : []), p('text', 'eq', { x: 0, y: 1.25, text: `y[n] = ${words.slice(0, 3).map(([c, s], i) => term(c, s, i === 0)).join(' ')}${words.length > 3 ? ' + …' : ''}`, tone: 'ink' }),
                p('axes', 'low', { x: [-0.6, N], y: [neat(lo - pad * 0.06), neat(hi || 1)], xLabel: 'n', yLabel: 'h[n]' }), ...y.flatMap((v, i) => [...(Math.abs(v) > pad * 1e-3 ? [p('line', `l${i}`, { x: i, y: 0, x2: i, y2: neat(v), tone: 'hot', thick: true, in: 'low' })] : []), p('dot', `d${i}`, { x: i, y: neat(v), tone: 'hot', in: 'low' })]),
                p('read', 'which', { is: back ? 1 : 0, text: z('这是', 'this is'), options: ['FIR', 'IIR'], ask: true }), p('read', 'long', { is: back ? 1 : 0, text: z('响多久', 'it lasts'), options: back ? ['', z('一直拖着', 'for ever')] : [z(`${b.length} 拍就停`, `${b.length} steps`), ''] }), p('read', 'stable', { is: dies ? 0 : 1, text: z('停得住吗', 'does it settle'), options: z('停得住，稳|停不住，不稳', 'yes: stable|no: unstable').split('|') }), ...(dies ? [p('read', 'dc', { is: tidy(sum), text: z('直流放大', 'gain at zero frequency') })] : []),
            ];
        },
    }),
    material({
        name: 'lead-fix', title: ['超前校正：在要紧的地方把相位抬起来', 'Lead compensation'], course: 'signals and control',
        cue: /(?:超前|滞后|串联|滞后[-–]?超前|系统)?校正(?:装置|网络|环节)?(?!液|值|表)|相位超前|(?:lead|lag)(?:[- ]lag)? (?:compensat|network|controller)|compensator design|phase lead/i,
        shows: 'gain and phase before and after one added piece: the phase is lifted most just where the new gain curve crosses zero, and the margin there grows',
        inputs: { K: num(20, 0.001, 1e6, ['增益 K', 'gain K'], { step: 1 }), lag: { value: [2], most: 3, is: 'corner frequencies of the poles in rad/s' }, whole: num(1, 0, 2, ['几个积分 1/s', 'integrators 1/s'], { step: 1, opt: true, unsaid: 1 }), add: num(40, 5, 65, ['想多抬几度', 'degrees to lift'], { step: 5, unit: '°' }) },
        check: ({ lag, K, whole }) => (lag.some((w) => !(w > 0)) ? 'corner frequencies are positive' : margins({ K, lag, lead: [], whole: Math.round(whole) }).wc === undefined ? 'the gain never crosses 0 dB, so there is no margin to mend: take a bigger K' : undefined),
        parts: ({ K, lag, whole, add }, z) => {
            const loop = { K, lag, lead: [], whole: Math.round(whole) }, s = Math.sin(add * Math.PI / 180), alpha = (1 + s) / (1 - s), up = 10 * Math.log10(alpha), { wc, pm } = margins(loop), x0 = Math.log10(wc), xm = cross((x) => gainAt(loop, x) + up, x0 - 0.5, x0 + 4), wm = 10 ** xm, fixed = { K, lag: [...lag, wm * Math.sqrt(alpha)], lead: [wm / Math.sqrt(alpha)], whole: loop.whole }, after = phaseOf(fixed, xm) + 180, [from, to] = [Math.floor(x0 - 1), Math.ceil(xm + 0.9)], xs = range(121).map((i) => from + (to - from) * i / 120);
            const g0 = xs.map((x) => gainAt(loop, x)), g1 = xs.map((x) => gainAt(fixed, x)), h0 = xs.map((x) => phaseOf(loop, x)), h1 = xs.map((x) => phaseOf(fixed, x)), pts = (ys) => through(xs.map((x, i) => [x, ys[i]]));
            return [
                p('axes', 'up', { x: [from, to], y: [neat(Math.min(...g0) - 5), neat(Math.max(...g0) + 8)], xLabel: 'lg ω', yLabel: 'dB' }), p('poly', 'a0', { points: pts(g0), open: true, tone: 'muted', dash: true, in: 'up' }), p('poly', 'a1', { points: pts(g1), open: true, tone: 'blue', thick: true, in: 'up' }), p('dot', 'c0', { x: neat(x0), y: 0, tone: 'muted', in: 'up' }), p('dot', 'c1', { x: neat(xm), y: 0, tone: 'hot', in: 'up' }),
                p('axes', 'low', { x: [from, to], y: [neat(Math.min(-190, ...h0) - 8), neat(Math.max(...h1) + 10)], xLabel: 'lg ω', yLabel: '°' }), p('poly', 'b0', { points: pts(h0), open: true, tone: 'muted', dash: true, in: 'low' }), p('poly', 'b1', { points: pts(h1), open: true, tone: 'blue', thick: true, in: 'low' }), p('line', 'half', { x: from, y: -180, x2: to, y2: -180, tone: 'muted', dash: true, in: 'low' }), p('line', 'm0', { x: neat(x0), y: -180, x2: neat(x0), y2: neat(phaseOf(loop, x0)), tone: 'muted', thick: true, in: 'low' }), p('line', 'm1', { x: neat(xm), y: -180, x2: neat(xm), y2: neat(after - 180), tone: 'hot', thick: true, in: 'low' }),
                p('read', 'pm0', { is: tidy(pm, 4), text: z('原来的裕度', 'margin before'), unit: '°' }), p('read', 'pm1', { is: tidy(after, 4), text: z('校正以后', 'after'), unit: '°', ask: true }), p('read', 'al', { is: tidy(alpha, 4), text: z('两个转折相差 α', 'corners apart by α') }), p('read', 'wc', { is: tidy(wm, 4), text: z('新的穿越频率', 'new crossover'), unit: 'rad/s' }),
            ];
        },
    }),
    material({
        name: 'hold-and-look', title: ['离散控制：隔一会儿才看一眼', 'Control with a sampling time'], course: 'signals and control',
        cue: /离散(?:时间)?控制|(?:采样|计算机|数字)控制(?:系统|器)?|零阶保持|采样周期.{0,8}(?:稳定|控制|选)|(?:digital|sampled[- ]data|discrete[- ]time) control|zero[- ]order hold/i,
        shows: 'a controller that measures only every T and holds its output in between: with a short T the result glides in, with a long one it overshoots, and beyond a limit it swings ever wider',
        inputs: { K: num(4, 0.01, 1000, ['控制器增益 K', 'controller gain K'], { step: 0.5 }), tau: num(1, 1e-4, 1e6, ['对象的时间常数', 'time constant of the plant'], { step: 0.5, unit: 's' }), T: num(0.3, 1e-5, 1e6, ['采样周期 T', 'sampling time T'], { step: 0.1, unit: 's' }) },
        parts: ({ K, tau, T }, z) => {
            const a = Math.exp(-T / tau), pole = a - K * (1 - a), n = Math.max(6, Math.min(20, Math.round(5 * tau / T))), most = K > 1 ? tau * Math.log((K + 1) / (K - 1)) : Infinity, ys = [0], us = [];
            for (const _ of range(n)) {
                const y = ys.at(-1), u = K * (1 - y);
                us.push(u);
                ys.push(a * y + (1 - a) * u);
            }
            const fine = range(n).flatMap((k) => range(8).map((i) => { const s = T * i / 8, e = Math.exp(-s / tau); return [k * T + s, e * ys[k] + (1 - e) * us[k]]; })), end = n * T, goal = K / (1 + K), span = (v) => { const [lo, hi] = [Math.min(0, ...v), Math.max(0, ...v)], d = (hi - lo) * 0.12; return [neat(lo - (lo < 0 ? d : 0)), neat(hi + d)]; };
            return [
                p('axes', 'up', { x: [0, neat(end)], y: span([...fine.map((q) => q[1]), 1]), xLabel: 's', yLabel: z('输出', 'output') }), p('line', 'want', { x: 0, y: 1, x2: neat(end), y2: 1, tone: 'muted', dash: true, in: 'up' }), p('poly', 'y', { points: through(fine), open: true, thick: true, tone: 'blue', in: 'up' }), ...ys.slice(0, n).map((y, k) => p('dot', `d${k}`, { x: neat(k * T), y: neat(y), tone: 'hot', in: 'up' })),
                p('axes', 'low', { x: [0, neat(end)], y: span(us), xLabel: 's', yLabel: z('控制量', 'control') }), p('poly', 'u', { points: through(us.flatMap((u, k) => [[k * T, u], [(k + 1) * T, u]])), open: true, thick: true, tone: 'hot', in: 'low' }),
                p('read', 'pole', { is: tidy(pole, 4), text: z('极点 z', 'pole z'), ask: true }), p('read', 'so', { is: Math.abs(pole) >= 1 ? 2 : pole < 0 ? 1 : 0, text: z('所以', 'so it'), options: z('稳稳滑过去|来回摆着停下|越摆越大', 'glides in|swings, then settles|swings ever wider').split('|') }), ...(Number.isFinite(most) ? [p('read', 'most', { is: tidy(most, 4), text: z('T 最长只能到', 'T has to stay below'), unit: 's' })] : []), ...(Math.abs(pole) < 1 ? [p('read', 'goal', { is: tidy(goal, 4), text: z('最后停在', 'it ends at') })] : []),
            ];
        },
    }),
    material({
        name: 'reach-and-see', title: ['可控和可观：推得动吗，看得见吗', 'Controllable and observable'], course: 'signals and control',
        cue: /(?:能|可)控(?:性|标准|与|和|、)|(?:能|可)观(?:测)?(?:性|标准|与|和|、)|状态(?:空间|反馈|观测器|方程)|(?:un)?controllab|(?:un)?observab|state[- ]space|state (?:feedback|observer)/i,
        shows: 'each state as a circle with the arrows that reach it from the input and leave it for the output: a state no arrow path can reach cannot be steered, one with no way out cannot be seen',
        inputs: { A: { value: ['-1 0', '1 -2'], most: 3, is: 'rows of A, 2 or 3' }, B: { value: [0, 1], most: 3, is: 'B, one number per state' }, C: { value: [0, 1], most: 3, is: 'C, one number per state' } }, end: 2,
        check: ({ A, B, C }) => { const m = A.map(rowOf), n = m.length; return n < 2 || m.some((r) => r.length !== n || !r.every(Number.isFinite)) ? 'write A as 2 rows of 2 numbers or 3 rows of 3' : B.length !== n || C.length !== n ? `B and C need ${n} numbers each` : undefined; },
        parts: ({ A, B, C }, z) => {
            const m = A.map(rowOf), n = m.length, { ctrl, obs } = reach(m, B, C), Y = (i) => neat(((n - 1) / 2 - i) * (n === 2 ? 2.6 : 2.1)), spread = (start, go) => { const on = [...start]; for (const _ of range(n))
                for (const i of range(n))
                    if (on[i])
                        for (const j of range(n))
                            if (go(i, j))
                                on[j] = true; return on; }, hit = spread(B.map((v) => v !== 0), (i, j) => m[j][i] !== 0), seen = spread(C.map((v) => v !== 0), (i, j) => m[i][j] !== 0), R = 0.5, H = Y(0) + 1.1;
            const go = (id, x, y, x2, y2, text, tone, at = 0.5) => { const d = Math.hypot(x2 - x, y2 - y), [u, v] = [(x2 - x) / d, (y2 - y) / d]; return [p('arrow', id, { x: neat(x + u * R), y: neat(y + v * R), x2: neat(x2 - u * (R + 0.05)), y2: neat(y2 - v * (R + 0.05)), tone }), p('text', `${id}t`, { x: neat(x + (x2 - x) * at - v * 0.32), y: neat(y + (y2 - y) * at + u * 0.32), text, tone })]; };
            return [
                p('space', 'sheet', { x: [-4.3, 4.3], y: [neat(-H - 0.9), neat(H)] }), p('circle', 'u', { x: -3.3, y: 0, r: R, fill: true, tone: 'blue' }), p('text', 'nu', { x: -3.3, y: 0, text: 'u', tone: 'ink' }), p('circle', 'y', { x: 3.3, y: 0, r: R, fill: true, tone: 'green' }), p('text', 'ny', { x: 3.3, y: 0, text: 'y', tone: 'ink' }), ...range(n).flatMap((i) => [p('circle', `s${i}`, { x: 0, y: Y(i), r: R, tone: 'ink' }), ...(hit[i] ? [p('circle', `h${i}`, { x: 0, y: Y(i), r: R * 0.98, fill: true, tone: 'blue', show: 1, hide: 2 })] : []), ...(seen[i] ? [p('circle', `v${i}`, { x: 0, y: Y(i), r: R * 0.98, fill: true, tone: 'green', show: 2 })] : []), p('text', `n${i}`, { x: 0, y: Y(i), text: `x${'₁₂₃'[i]}`, tone: 'ink' })]),
                ...B.flatMap((v, i) => (v ? go(`b${i}`, -3.3, 0, 0, Y(i), short(v), 'blue') : [])), ...C.flatMap((v, i) => (v ? go(`c${i}`, 0, Y(i), 3.3, 0, short(v), 'green') : [])), ...range(n).flatMap((i) => range(n).flatMap((j) => { const v = m[i][j]; if (!v || i === j)
                    return []; const s = m[j][i] ? 0.18 : 0, dir = Math.sign(Y(i) - Y(j)), x = neat(-dir * s), skip = Math.abs(i - j) > 1; return [p('arrow', `a${i}${j}`, { x, y: neat(Y(j) + dir * R), x2: x, y2: neat(Y(i) - dir * (R + 0.05)), tone: 'hot', ...(skip ? { bend: 0.35 } : {}) }), p('text', `a${i}${j}t`, { x: neat(x - dir * (skip ? 1 : 0.35)), y: neat((Y(i) + Y(j)) / 2), text: short(v), tone: 'hot' })]; })),
                line(0, 0, neat(-H - 0.5), z('蓝进绿出，橙的是状态之间', 'blue in, green out, orange in between')), line(1, 0, neat(-H - 0.5), ctrl === n ? z('输入推得动每一个状态', 'the input can move every state') : z('没填色的，或拆不开的，推不动', 'not every state can be steered')), line(2, 0, neat(-H - 0.5), obs === n ? z('从输出能看出每一个状态', 'the output tells every state') : z('有的状态从输出看不出来', 'some state never shows at the output'), true),
                p('read', 'ctrl', { is: ctrl, text: z(`[B AB${n > 2 ? ' A²B' : ''}] 的秩`, `rank of [B AB${n > 2 ? ' A²B' : ''}]`), show: 1 }), p('read', 'canC', { is: ctrl === n ? 0 : 1, text: z('可控吗', 'controllable'), options: z('可控|不可控', 'yes|no').split('|'), show: 1, ask: true }), p('read', 'obs', { is: obs, text: z(`[C; CA${n > 2 ? '; CA²' : ''}] 的秩`, `rank of [C; CA${n > 2 ? '; CA²' : ''}]`), show: 2 }), p('read', 'canO', { is: obs === n ? 0 : 1, text: z('可观吗', 'observable'), options: z('可观|不可观', 'yes|no').split('|'), show: 2 }),
            ];
        },
    }),
    material({
        name: 'flow-lines', title: ['信号流图和梅森公式', 'Signal-flow graphs and Mason’s rule'], course: 'signals and control',
        cue: /信号流图|梅森|梅逊|mason(?:['’]s)?|signal[- ]flow graph|(?:前向通路|互不接触)/i,
        shows: 'the signals as points and the gains on the arrows between them: the ways from the first point to the last, the loops on the way, and the whole gain put together from both',
        inputs: { arrows: { value: ['R E 1', 'E A 2', 'A C 5', 'C E -1', 'A E -0.5'], most: 12, is: 'one arrow each: "from to gain"; the first point named is the input, the last one named the output unless an arrow leaves it only backwards' } }, end: 2,
        check: ({ arrows }) => { const v = edgesOf(arrows); if (!v)
            return 'write each arrow as "R E 1": from, to, gain'; if (v.names.length < 2 || v.names.length > 7)
            return 'use 2 to 7 points'; if (v.arrows.some((a) => a.from === a.to))
            return 'an arrow from a point to itself cannot be drawn here: put its gain on a loop of two'; const q = mason(v.names.length, v.arrows, v.names.length - 1); return q.paths.length === 0 ? `there is no way from ${v.names[0]} to ${v.names.at(-1)}` : Math.abs(q.delta) < 1e-12 ? 'these loops make the gain endless' : undefined; },
        parts: ({ arrows }, z) => {
            const { names, arrows: all } = edgesOf(arrows), n = names.length, { paths, loops, delta, T } = mason(n, all, n - 1), gap = 8.4 / (n - 1), X = (i) => neat(-4.2 + gap * i), near = (a) => a.to === a.from + 1, far = Math.max(1, ...all.filter((a) => a.to > a.from && !near(a)).map((a) => a.to - a.from)), back = Math.max(0, ...all.filter((a) => a.to < a.from).map((a) => a.from - a.to)), rise = (k) => 0.75 + k * 0.45, top = all.some((a) => a.to > a.from && !near(a)) ? rise(far) + 0.6 : 0.9, low = back ? -rise(back) - 0.6 : -0.9;
            const draw = (id, a, tone, more, named) => { const [x, x2] = [X(a.from), X(a.to)]; if (near(a))
                return [p('arrow', id, { x: neat(x + 0.16), y: 0, x2: neat(x2 - 0.2), y2: 0, tone, ...more }), ...(named ? [p('text', `${id}t`, { x: neat((x + x2) / 2), y: 0.38, text: short(a.g), tone })] : [])]; const s = a.to > a.from ? 1 : -1, h = s * rise(Math.abs(a.to - a.from)), pts = range(25).map((i) => { const t = 0.04 + 0.92 * i / 24; return [x + (x2 - x) * t, h * 4 * t * (1 - t) * 0.999]; }), m = pts[13], k = pts[12]; return [p('poly', id, { points: through(pts), open: true, tone, ...more }), p('arrow', `${id}h`, { x: neat(k[0]), y: neat(k[1]), x2: neat(m[0]), y2: neat(m[1]), tone, ...more }), ...(named ? [p('text', `${id}t`, { x: neat((x + x2) / 2), y: neat(h + s * 0.36), text: short(a.g), tone })] : [])]; };
            const along = (nodes, loop) => range(loop ? nodes.length : nodes.length - 1).map((i) => all.find((a) => a.from === nodes[i] && a.to === nodes[(i + 1) % nodes.length])), lit = (list, loop) => [...new Set(list.flatMap((q) => along(q.nodes, loop)))];
            return [
                p('space', 'sheet', { x: [-4.8, 4.8], y: [neat(low - 1.4), neat(top)] }), ...all.flatMap((a, i) => draw(`g${i}`, a, a.to > a.from ? 'blue' : 'green', {}, true)), ...lit(paths, false).flatMap((a, i) => draw(`p${i}`, a, 'hot', { thick: true, show: 1, hide: 2 }, false)), ...lit(loops, true).flatMap((a, i) => draw(`l${i}`, a, 'hot', { thick: true, show: 2 }, false)), ...names.flatMap((s, i) => [p('circle', `n${i}`, { x: X(i), y: 0, r: 0.14, fill: true, tone: 'ink' }), p('text', `t${i}`, { x: X(i), y: -0.5, text: s, tone: 'ink' })]),
                line(0, 0, neat(low - 0.9), z('点是信号，箭头上是放大几倍', 'points are signals, arrows their gains')), line(1, 0, neat(low - 0.9), z(`从头到尾有 ${paths.length} 条路`, `${paths.length} way(s) from first to last`)), line(2, 0, neat(low - 0.9), loops.length ? z(`绕回来的圈有 ${loops.length} 个`, `${loops.length} loop(s) come back round`) : z('没有绕回来的圈', 'no loops'), true),
                p('read', 'P', { is: 0, text: z('每条路的增益', 'gain of each way'), options: [paths.map((q) => short(q.g)).join(', ')], show: 1 }), ...(loops.length ? [p('read', 'L', { is: 0, text: z('每个圈的增益', 'gain of each loop'), options: [loops.map((q) => short(q.g)).join(', ')], show: 2 })] : []), p('read', 'D', { is: tidy(delta), text: 'Δ', show: 2 }), p('read', 'T', { is: tidy(T), text: z('总增益 ΣPΔₖ/Δ', 'whole gain ΣPΔₖ/Δ'), show: 2, ask: true }),
            ];
        },
    }),
];
//# sourceMappingURL=kit-steer.js.map