/** 数字电路第二批：SR 锁存器、三态门和总线、ROM 与 PLA、存储单元、数制转换、TTL 与非门、状态图。 */
import { shape } from './kit-gates.js';
import { during, line, neat, num, p, range, said } from './kit-parts.js';
import { capacitor, ground, joint, resistor, transistor, wire } from './kit-symbols.js';
import { material } from './kit-types.js';
const bits = (s, lo, hi) => /^[01]+$/.test(s) && s.length >= lo && s.length <= hi;
/** 第 k 步才出现、下一步就换掉。第 0 步一开始就在。 */
const only = (k, last) => { const d = during(k, last); return { ...(k ? { show: k } : {}), ...(d.hide ? { hide: d.hide } : {}) }; };
/** 锁存器从 q、qn 出发，来了一组输入后停在哪。与非门的输入是低电平有效。 */
export function latchTo(nor, s, r, q, qn) { for (let i = 0; i < 4; i += 1) {
    q = Number(nor ? !(r || qn) : !(s && qn));
    qn = Number(nor ? !(s || q) : !(r && q));
} return [q, qn]; }
/** `F1 = AB + A'C` 这样几行读成与阵列和或阵列；rom 时每个最小项一行。 */
export function planeOf(lines, rom) {
    const read = lines.map((one) => /^\s*([A-Za-z]\w*)\s*=\s*(.+)$/.exec(one)), sums = read.map((m) => m?.[2].split('+').map((t) => t.replace(/[\s·*]/g, '').replace(/[’′]/g, "'")));
    if (read.some((m) => !m) || sums.some((s) => !s || s.some((t) => !/^(?:[A-Z]'?)+$/.test(t))))
        return undefined;
    const vars = [...new Set(sums.flatMap((s) => s.flatMap((t) => [...t].filter((c) => c !== "'"))))].sort(), fits = (t, m) => [...t.matchAll(/([A-Z])('?)/g)].every(([, v, no]) => ((m >> (vars.length - 1 - vars.indexOf(v))) & 1) === (no ? 0 : 1));
    if (rom) {
        const all = range(2 ** vars.length);
        return { vars, terms: all.map((m) => vars.map((v, i) => ((m >> (vars.length - 1 - i)) & 1 ? v : `${v}'`)).join('')), outs: read.map((m, i) => ({ name: m[1], terms: all.filter((a) => sums[i].some((t) => fits(t, a))) })) };
    }
    const tidyTerm = (t) => [...new Set([...t.matchAll(/[A-Z]'?/g)].map((m) => m[0]))].sort().join(''), terms = [...new Set(sums.flatMap((s) => s.map(tidyTerm)))];
    return { vars, terms, outs: read.map((m, i) => ({ name: m[1], terms: sums[i].map((t) => terms.indexOf(tidyTerm(t))) })) };
}
export const holds = (term, values) => [...term.matchAll(/([A-Z])('?)/g)].every(([, v, no]) => values.get(v) === (no ? 0 : 1));
const DIGITS = '0123456789ABCDEF';
/** 整数部分除，小数部分乘；小数最多算 8 位。 */
export function toBase(n, b) {
    const down = [], up = [];
    let whole = Math.floor(n), f = Number((n - whole).toFixed(10));
    do {
        down.push({ n: whole, q: Math.floor(whole / b), r: whole % b });
        whole = Math.floor(whole / b);
    } while (whole);
    while (f > 1e-9 && up.length < 8) {
        const to = Number((f * b).toFixed(10)), d = Math.floor(to + 1e-9);
        up.push({ f, to, d });
        f = Number((to - d).toFixed(10));
    }
    return { down, up, text: [...down].reverse().map((v) => DIGITS[v.r]).join('') + (up.length ? '.' + up.map((v) => DIGITS[v.d]).join('') : '') };
}
const movesOf = (list) => { const all = list.map((one) => /^\s*(\S+)\s+(\S+)\s+(\S.*?)\s*$/.exec(one)); return all.some((m) => !m) ? undefined : all.map((m) => ({ from: m[1], to: m[2], label: m[3] })); };
export const LATCHES = [
    material({
        name: 'cross-latch', title: ['SR 锁存器：两个门互相咬住，就记住了', 'The SR latch'], course: 'digital logic',
        cue: /锁存器|(?:基本|与非|或非).{0,4}(?:RS|SR)|交叉耦合|(?:置位|复位).{0,4}(?:端|输入)|(?:SR|RS|set[- ]?reset|cross[- ]coupled|NOR|NAND) latch|\blatch(?:es)?\b/i,
        shows: 'two gates, each fed by the output of the other, with the 1s lit at every step: a push on S sets it, a push on R clears it, and with neither the loop holds what it had',
        inputs: { how: { value: 'NOR', pick: ['NOR', 'NAND'], opt: true }, S: { value: '01000', is: 'S one after another; for NAND these are the active-low S′' }, R: { value: '00010', is: 'R one after another, just as many; for NAND R′' }, start: num(0, 0, 1, ['一开始 Q', 'Q at the start'], { step: 1, opt: true, unsaid: 0 }) }, end: ({ S }) => Math.max(0, S.length - 1),
        check: ({ how, S, R }) => { if (!bits(S, 1, 8) || !bits(R, 1, 8) || S.length !== R.length)
            return 'write 1 to 8 bits for S and as many for R'; const bad = how === 'NAND' ? '0' : '1', hold = how === 'NAND' ? '1' : '0', i = range(S.length - 1).find((k) => S[k] === bad && R[k] === bad && S[k + 1] === hold && R[k + 1] === hold); return i === undefined ? undefined : 'after both inputs were active at once, letting both go leaves the result to chance: change that step'; },
        parts: ({ how, S, R, start }, z) => {
            const nor = how === 'NOR', n = S.length, last = n - 1, op = nor ? 'nor' : 'nand', gx = 0.9, [T, B] = [1.25, -1.25], L = gx - 0.72, O = gx + 0.88;
            let [q, qn] = [Math.round(start), 1 - Math.round(start)];
            const runs = range(n).map((k) => { const s = Number(S[k]), r = Number(R[k]); [q, qn] = latchTo(nor, s, r, q, qn); return { s, r, q, qn }; }), [topIn, lowIn] = nor ? ['R', 'S'] : ['S′', 'R′'], lit = (id, k, v, pts) => wire(`${id}${k}`, pts, { ...(v ? { tone: 'hot', thick: true } : { tone: 'muted' }), ...only(k, last) });
            const say = ({ s, r, q: now, qn: not }) => { const [a, b] = nor ? [s, r] : [1 - s, 1 - r]; return a && b ? z(`两个都推：Q 和 Q′ 都是 ${now}，不许这样`, `both pushed: both outputs are ${now}, not allowed`) : a ? z('推一下 S：Q 变成 1', 'S pushed: Q becomes 1') : b ? z('推一下 R：Q 变成 0', 'R pushed: Q becomes 0') : z(`都不推：互相顶着，还是 ${now}`, `neither: they hold each other at ${now}`) + (not === now ? '' : ''); };
            return [
                p('space', 'sheet', { x: [-3.2, 4.3], y: [-4.6, 2.3] }), ...runs.flatMap(({ s, r, q: now, qn: not }, k) => { const [a, b] = nor ? [r, s] : [s, r]; return [lit('a', k, a, [`-2,${T + 0.21}`, `${L},${T + 0.21}`]), lit('b', k, b, [`-2,${B - 0.21}`, `${L},${B - 0.21}`]), lit('x', k, not, [`${O},${B}`, `2.5,${B}`, '2.5,-0.45', '-0.35,0.45', `-0.35,${T - 0.21}`, `${L},${T - 0.21}`]), lit('y', k, now, [`${O},${T}`, `2.5,${T}`, '2.5,0.45', '-0.35,-0.45', `-0.35,${B + 0.21}`, `${L},${B + 0.21}`]), lit('o', k, now, [`2.5,${T}`, `3.3,${T}`]), lit('u', k, not, [`2.5,${B}`, `3.3,${B}`]), p('text', `va${k}`, { x: -2.1, y: T + 0.21, side: 'left', text: `${topIn} = ${a}`, tone: a ? 'hot' : 'ink', ...only(k, last) }), p('text', `vb${k}`, { x: -2.1, y: B - 0.21, side: 'left', text: `${lowIn} = ${b}`, tone: b ? 'hot' : 'ink', ...only(k, last) }), p('text', `vq${k}`, { x: 3.4, y: T, side: 'right', text: `Q = ${now}`, tone: now ? 'hot' : 'ink', ...only(k, last) }), p('text', `vn${k}`, { x: 3.4, y: B, side: 'right', text: `Q′ = ${not}`, tone: not ? 'hot' : 'ink', ...only(k, last) }), p('text', `say${k}`, { x: 0.55, y: -2.35, text: say(runs[k]), tone: 'ink', ...only(k, last) })]; }),
                joint('j1', 2.5, T), joint('j2', 2.5, B), ...shape('g1', op, [gx, T], false, true, {}, z), ...shape('g2', op, [gx, B], false, true, {}, z), ...runs.flatMap(({ q: now }, k) => [p('box', `c${k}`, { x: neat(0.55 + (k - last / 2) * 0.8), y: -3.4, w: 0.76, h: 0.6, square: true, text: String(now), fill: true, tone: now ? 'hot' : 'muted', ...(k ? { show: k } : {}) })]), p('text', 'nc', { x: 0.55, y: -4.2, text: z('一步步下来的 Q', 'Q, step by step'), tone: 'muted' }),
                p('read', 'end', { is: q, text: z('最后 Q', 'Q at the end'), ...(last ? { show: last } : {}), ask: true }),
            ];
        },
    }),
    material({
        name: 'shared-bus', title: ['三态门和总线：大家共用一根线，一次只许一个说话', 'Three-state gates on a shared bus'], course: 'digital logic',
        cue: /三态(?:门|缓冲|输出)|高阻(?:态|状态)?|(?:共用|共享|数据)?总线.{0,8}(?:三态|冲突|争用|仲裁)|(?:three|tri)[- ]?state|high[- ]impedance|bus (?:contention|driver)|shared bus/i,
        shows: 'several devices hung on one wire, each through a gate that can let go: the one that is switched on decides the level, the others are as good as cut off; two at once fight',
        inputs: { data: { value: '101', is: 'the bit each device holds, 2 to 5 devices' }, turns: { value: [1, 2, 3], most: 6, is: 'who is switched on at each step, by number; 0 for nobody, 12 for devices 1 and 2 together' } }, end: ({ turns }) => Math.max(0, turns.length - 1),
        check: ({ data, turns }) => (!bits(data, 2, 5) ? 'write one bit for each of 2 to 5 devices' : turns.some((t) => t !== 0 && ![...String(t)].every((d) => Number(d) >= 1 && Number(d) <= data.length)) ? 'a turn names a device that is not there' : undefined),
        parts: ({ data, turns }, z) => {
            const n = data.length, last = turns.length - 1, gap = 8.4 / n, X = (i) => neat(-4.2 + gap * (i + 0.5)), steps = turns.map((t) => { const on = t === 0 ? [] : [...new Set([...String(t)].map((d) => Number(d) - 1))], vals = new Set(on.map((i) => data[i])); return { on, bus: on.length === 0 ? 'Z' : vals.size > 1 ? '×' : data[on[0]] }; });
            return [
                p('space', 'sheet', { x: [-4.8, 4.9], y: [-3.7, 2.6] }), ...range(n).flatMap((i) => [p('box', `d${i}`, { x: X(i), y: -1.9, w: 1.2, h: 0.8, fill: true, tone: 'blue', text: `${i + 1}: ${data[i]}` }), p('poly', `t${i}`, { points: [`${neat(X(i) - 0.42)},-0.55`, `${neat(X(i) + 0.42)},-0.55`, `${X(i)},0.25`], tone: 'ink' }), wire(`w${i}`, [`${X(i)},-1.5`, `${X(i)},-0.55`]), wire(`u${i}`, [`${X(i)},0.25`, `${X(i)},1.3`], { tone: 'muted', dash: true })]),
                ...steps.flatMap(({ on, bus }, k) => [p('line', `bus${k}`, { x: -4.5, y: 1.3, x2: 4.2, y2: 1.3, thick: true, tone: bus === 'Z' ? 'muted' : bus === '×' ? 'violet' : bus === '1' ? 'hot' : 'blue', ...only(k, last) }), p('text', `v${k}`, { x: 4.35, y: 1.3, side: 'right', text: bus, big: true, tone: bus === 'Z' ? 'muted' : bus === '×' ? 'violet' : bus === '1' ? 'hot' : 'blue', ...only(k, last) }), ...on.flatMap((i) => [p('poly', `f${k}_${i}`, { points: [`${neat(X(i) - 0.42)},-0.55`, `${neat(X(i) + 0.42)},-0.55`, `${X(i)},0.25`], fill: true, tone: 'hot', ...only(k, last) }), p('arrow', `a${k}_${i}`, { x: X(i), y: 0.27, x2: X(i), y2: 1.25, thick: true, tone: 'hot', ...only(k, last) })]), p('text', `say${k}`, { x: 0, y: -3.2, text: bus === 'Z' ? z('没人接通：线悬着，谁也不管', 'nobody on: the wire floats') : bus === '×' ? z('两个一起，一个要 1 一个要 0：打架', 'two at once, one wants 1, one 0: a fight') : z(`只有 ${on.map((i) => i + 1).join('、')} 号接通，线上就是它的 ${bus}`, `only ${on.map((i) => i + 1).join(', ')} is on: the wire carries its ${bus}`), tone: 'ink', ...only(k, last) })]), p('text', 'nb', { x: -4.5, y: 1.85, side: 'right', text: z('总线', 'bus'), tone: 'ink' }),
                p('read', 'all', { is: 0, text: z('线上先后是', 'on the wire, in turn'), options: [steps.map((s) => s.bus).join(' ')], ...(last ? { show: last } : {}), ask: true }),
            ];
        },
    }),
    material({
        name: 'dot-arrays', title: ['ROM 和 PLA：在格子上点点，就成了逻辑', 'Logic as dots on two arrays'], course: 'digital logic',
        cue: /\bROM\b|\bE?E?PROM\b|\bPLA\b|\bPAL\b|\bPLD\b|可编程(?:逻辑|阵列|器件)|(?:与|或)(?:门)?阵列|查找表.{0,8}(?:逻辑|FPGA)|read[- ]only memory|programmable logic|(?:AND|OR)[- ](?:array|plane)/i,
        shows: 'rows are products, columns are inputs and outputs: a dot joins them. A ROM has a row for every address, a PLA only the rows it needs; the input asked about lights its rows',
        inputs: { how: { value: 'PLA', pick: ['PLA', 'ROM'] }, functions: { value: ["F = AB + A'C", "G = AB + BC'"], most: 4, is: "sums of products, ' for not" }, now: { value: 'A=1 B=1 C=0', opt: true, unsaid: '', is: 'an input to try' } }, end: ({ now }) => (now ? 2 : 1),
        check: ({ how, functions }) => { const v = planeOf(functions, how === 'ROM'); return !v ? "write each function as a sum of products, like F = AB + A'C" : v.vars.length > (how === 'ROM' ? 3 : 4) ? `too many inputs to draw: at most ${how === 'ROM' ? 3 : 4}` : v.terms.length > 8 ? 'too many product rows to draw: at most 8' : undefined; },
        parts: ({ how, functions, now }, z) => {
            const v = planeOf(functions, how === 'ROM'), n = v.vars.length, m = v.terms.length, cols = 2 * n, cx = (i) => i * 0.72, ox = (i) => cols * 0.72 + 0.75 + i * 0.95, y = (k) => -k * 0.66, right = ox(v.outs.length - 1) + 0.5, low = y(m - 1) - 0.55, vals = new Map([...now.matchAll(/([A-Z])\s*=\s*([01])/g)].map((q) => [q[1], Number(q[2])])), tried = v.vars.every((a) => vals.has(a)), lit = tried ? range(m).filter((k) => holds(v.terms[k], vals)) : [];
            return [
                p('space', 'sheet', { x: [-0.7, neat(Math.max(right + 0.5, 5))], y: [neat(low - 2.1), 1.5] }), ...v.vars.flatMap((a, i) => [0, 1].map((no) => p('text', `i${i}${no}`, { x: neat(cx(2 * i + no)), y: 0.95, text: no ? `${a}'` : a, tone: 'blue' }))), ...range(cols).map((i) => p('line', `c${i}`, { x: neat(cx(i)), y: 0.55, x2: neat(cx(i)), y2: neat(low), tone: 'blue' })), ...range(m).map((k) => p('line', `r${k}`, { x: -0.4, y: neat(y(k)), x2: neat(right), y2: neat(y(k)), tone: 'muted' })), ...v.terms.flatMap((t, k) => [...t.matchAll(/([A-Z])('?)/g)].map(([, a, no]) => p('dot', `d${k}${a}`, { x: neat(cx(2 * v.vars.indexOf(a) + (no ? 1 : 0))), y: neat(y(k)), tone: 'blue' }))),
                ...v.outs.flatMap((o, i) => [p('line', `o${i}`, { x: neat(ox(i)), y: 0.55, x2: neat(ox(i)), y2: neat(low), tone: 'hot', show: 1 }), p('text', `no${i}`, { x: neat(ox(i)), y: neat(low - 0.4), text: o.name, tone: 'hot', show: 1 }), ...o.terms.map((k) => p('dot', `q${i}_${k}`, { x: neat(ox(i)), y: neat(y(k)), tone: 'hot', show: 1 }))]), ...lit.map((k) => p('line', `L${k}`, { x: -0.4, y: neat(y(k)), x2: neat(right), y2: neat(y(k)), tone: 'green', thick: true, show: 2 })), p('line', 'mid', { x: neat(cx(cols - 1) + 0.55), y: 1.1, x2: neat(cx(cols - 1) + 0.55), y2: neat(low - 0.2), tone: 'muted', dash: true }),
                line(0, neat((right - 0.5) / 2), neat(low - 1.3), z('左边：一行是一个乘积，有点的就要', 'left: each row a product of its dots')), ...(tried ? [line(1, neat((right - 0.5) / 2), neat(low - 1.3), z('右边：一列把点到的几行加起来', 'right: each column adds its rows')), line(2, neat((right - 0.5) / 2), neat(low - 1.3), z(`${v.vars.map((a) => `${a}=${vals.get(a)}`).join(' ')} 时亮的是绿行`, `green: the rows lit by ${v.vars.map((a) => `${a}=${vals.get(a)}`).join(' ')}`), true)] : [line(1, neat((right - 0.5) / 2), neat(low - 1.3), z('右边：一列把点到的几行加起来', 'right: each column adds its rows'), true)]),
                p('read', 'rows', { is: m, text: z('要几行', 'rows needed') }), p('read', 'dots', { is: v.outs.reduce((s, o) => s + o.terms.length, 0), text: z('右边几个点', 'dots on the right'), show: 1 }), ...(tried ? [p('read', 'out', { is: 0, text: z('输出', 'outputs'), options: [v.outs.map((o) => `${o.name}=${o.terms.some((k) => lit.includes(k)) ? 1 : 0}`).join('  ')], show: 2, ask: true })] : []),
            ];
        },
    }),
    material({
        name: 'bit-cell', title: ['内存的一个格子：锁住，还是存一点电', 'One cell of memory'], course: 'digital logic',
        cue: /\b[SD]RAM\b|RAM\s*(?:单元|的存储|基本)|(?:静态|动态)\s*(?:随机|存储|RAM|MOS)|六管|存储(?:单元|元)|位线|(?:static|dynamic) (?:RAM|memory)|(?:SRAM|DRAM|memory) cell|(?:word|bit)[- ]?line|6T\b|1T1C/i,
        shows: 'static: two inverters holding each other, reached through two switches; dynamic: a drop of charge behind one switch that leaks and must be topped up. The word line opens the switch',
        inputs: { how: { value: 'static', pick: ['static', 'dynamic'] }, bit: num(1, 0, 1, ['存的是', 'bit stored'], { step: 1 }) }, end: 1,
        parts: ({ how, bit }, z) => {
            const one = Math.round(bit), still = how === 'static', a = one ? 'hot' : 'muted', b = one ? 'muted' : 'hot', say = (k, cn, en) => line(k, 0, -2.95, z(cn, en), k === 1);
            if (still)
                return [
                    p('space', 'sheet', { x: [-4.9, 4.9], y: [-3.3, 2.7] }), ...[[0.62, '▷'], [-0.62, '◁']].map(([y], i) => p('poly', `inv${i}`, { points: i ? ['0.55,-1', '0.55,-0.24', '-0.45,-0.62'] : ['-0.55,0.24', '-0.55,1', '0.45,0.62'], fill: true, tone: 'blue', ...(y ? {} : {}) })), p('circle', 'o0', { x: 0.55, y: 0.62, r: 0.09, tone: 'blue' }), p('circle', 'o1', { x: -0.55, y: -0.62, r: 0.09, tone: 'blue' }), wire('l1', ['-0.55,0.62', '-1.5,0.62', '-1.5,-0.62', '-0.64,-0.62'], { tone: a, thick: true }), wire('r1', ['0.64,0.62', '1.5,0.62', '1.5,-0.62', '0.55,-0.62'], { tone: b, thick: true }), p('text', 'q', { x: -1.15, y: 0, text: String(one), big: true, tone: a === 'muted' ? 'ink' : a }), p('text', 'qn', { x: 1.15, y: 0, text: String(1 - one), big: true, tone: b === 'muted' ? 'ink' : b }),
                    ...[-1, 1].flatMap((s, i) => [wire(`s${i}`, [`${s * 1.5},0`, `${s * 2.1},0`]), p('line', `ch${i}`, { x: s * 2.1, y: 0, x2: s * 3, y2: 0, tone: 'muted', dash: true, hide: 1 }), p('line', `cg${i}`, { x: s * 2.1, y: 0, x2: s * 3, y2: 0, tone: 'green', thick: true, show: 1 }), p('line', `gt${i}`, { x: s * 2.2, y: 0.25, x2: s * 2.9, y2: 0.25, tone: 'ink', thick: true }), wire(`gw${i}`, [`${s * 2.55},0.25`, `${s * 2.55},1.7`]), joint(`gj${i}`, s * 2.55, 1.7), wire(`bw${i}`, [`${s * 3},0`, `${s * 3.7},0`]), p('line', `bl${i}`, { x: s * 3.7, y: 1.4, x2: s * 3.7, y2: -1.9, tone: 'blue', thick: true })]), p('line', 'wl', { x: -4.5, y: 1.7, x2: 4.5, y2: 1.7, tone: 'green', thick: true }), p('text', 'nw', { x: 0, y: 2.1, text: z('字线', 'word line'), tone: 'green' }), p('text', 'nb0', { x: -3.7, y: -2.2, text: z('位线', 'bit line'), tone: 'blue' }), p('text', 'nb1', { x: 3.7, y: -2.2, text: z('位线（反）', 'bit line, inverted'), tone: 'blue' }), p('text', 'v0', { x: -4.1, y: -0.9, text: String(one), big: true, tone: a === 'muted' ? 'ink' : a, show: 1 }), p('text', 'v1', { x: 4.1, y: -0.9, text: String(1 - one), big: true, tone: b === 'muted' ? 'ink' : b, show: 1 }),
                    say(0, '开关断着：两个反相器互相顶着，一直记得', 'switches off: the pair holds the bit'), say(1, '字线一抬，开关通了，两边位线读出来', 'word line up: the bit lines read it'), p('read', 'n', { is: 6, text: z('一格要几只管子', 'transistors per cell') }), p('read', 'keep', { is: 0, text: z('要不要刷新', 'refresh'), options: z('不用', 'not needed').split('|'), ask: true }),
                ];
            return [
                p('space', 'sheet', { x: [-4.9, 4.9], y: [-3.3, 2.7] }), p('line', 'bl', { x: -2.6, y: 2.2, x2: -2.6, y2: -1.9, tone: 'blue', thick: true }), p('text', 'nb', { x: -2.6, y: -2.2, text: z('位线', 'bit line'), tone: 'blue' }), p('line', 'wl', { x: -4.5, y: 1.7, x2: 4.3, y2: 1.7, tone: 'green', thick: true }), p('text', 'nw', { x: 3, y: 2.1, text: z('字线', 'word line'), tone: 'green' }), wire('w1', ['-2.6,0.2', '-1.1,0.2']), p('line', 'c0', { x: -1.1, y: 0.2, x2: 0.1, y2: 0.2, tone: 'muted', dash: true, hide: 1 }), p('line', 'c1', { x: -1.1, y: 0.2, x2: 0.1, y2: 0.2, tone: 'green', thick: true, show: 1 }), p('line', 'g', { x: -0.95, y: 0.48, x2: -0.05, y2: 0.48, tone: 'ink', thick: true }), wire('gw', ['-0.5,0.48', '-0.5,1.7']), joint('gj', -0.5, 1.7), wire('w2', ['0.1,0.2', '1.4,0.2', '1.4,-0.58']), ...capacitor('C', 1.4, -0.7, '', true), wire('w3', ['1.4,-0.82', '1.4,-1.5']), ...ground('gg', 1.4, -1.5), ...(one ? [p('text', 'plus', { x: 2.35, y: -0.35, text: '+ + +', tone: 'hot' }), p('arrow', 'leak', { x: 2, y: -0.9, x2: 3.2, y2: -1.5, tone: 'hot', dash: true }), p('text', 'nl', { x: 3.3, y: -1.9, text: z('慢慢漏掉', 'leaks away'), tone: 'hot' })] : [p('text', 'none', { x: 2.5, y: -0.6, text: z('没电', 'empty'), tone: 'muted' })]), p('arrow', 'out', one ? { x: 0.9, y: -0.15, x2: -2.2, y2: -0.15, tone: 'hot', thick: true, show: 1 } : { x: -2.2, y: -0.15, x2: 0.9, y2: -0.15, tone: 'blue', thick: true, show: 1 }),
                say(0, one ? '电容里有电就是 1，可它会漏' : '电容里没电就是 0', one ? 'charge in the capacitor means 1, but it leaks' : 'no charge in the capacitor means 0'), say(1, one ? '一读，电就流走了：读完要再写回去' : '一读，位线的电流进来：读完要写回去', 'reading moves the charge: it must be written back'), p('read', 'n', { is: 1, text: z('一格要几只管子', 'transistors per cell') }), p('read', 'keep', { is: 0, text: z('要不要刷新', 'refresh'), options: z('要，每几十毫秒补一次', 'every few tens of ms').split('|'), ask: true }),
            ];
        },
    }),
    material({
        name: 'divide-down', title: ['数制转换：一直除，倒着读余数', 'Changing base by dividing'], course: 'digital logic',
        cue: /数制(?:转换|之间)?|进制(?:数)?.{0,6}(?:转换|互换|换成|转成|变成)|(?:八|十六|8|16)\s*进制|除(?:二|2|基)取余|乘(?:二|2|基)取整|(?:convert|change).{0,24}(?:binary|octal|hexadecimal|base)|hexadecimal|octal|number bases?|repeated division/i,
        shows: 'the number divided by the base again and again with each remainder kept: read from the last to the first they are the digits. A part after the point is multiplied instead',
        inputs: { n: num(45, 0, 65535, ['十进制的数', 'decimal number'], { step: 1 }), base: { value: '2', pick: ['2', '8', '16'] } }, end: ({ n, base }) => { const v = toBase(n, Number(base)); return v.down.length + v.up.length; },
        check: ({ n, base }) => { const v = toBase(n, Number(base)); return v.down.length + v.up.length > 12 ? 'that takes more than 12 steps: take a smaller number, or base 16' : undefined; },
        parts: ({ n, base }, z) => {
            const b = Number(base), v = toBase(n, b), D = v.down.length, rows = D + v.up.length, h = 0.72, y = (k) => -k * h - (k >= D ? 0.35 : 0), end = rows, word = (d) => (d > 9 ? `${d} → ${DIGITS[d]}` : String(d));
            return [
                p('space', 'sheet', { x: [-3.9, 4.3], y: [neat(y(rows - 1) - 1.5), 1.1] }), p('text', 'hr', { x: 2, y: 0.75, text: v.up.length ? z('余数 / 整数', 'remainder / whole') : z('余数', 'remainder'), tone: 'hot' }), ...v.down.flatMap((s, k) => [p('text', `d${k}`, { x: 0.7, y: neat(y(k)), side: 'left', text: `${s.n} ÷ ${b} = ${s.q}`, tone: 'ink', show: k + 1 }), p('text', `r${k}`, { x: 2, y: neat(y(k)), text: word(s.r), big: true, tone: 'hot', show: k + 1 })]), ...v.up.flatMap((s, i) => { const k = D + i; return [p('text', `u${i}`, { x: 0.7, y: neat(y(k)), side: 'left', text: `${s.f} × ${b} = ${s.to}`, tone: 'ink', show: k + 1 }), p('text', `v${i}`, { x: 2, y: neat(y(k)), text: word(s.d), big: true, tone: 'green', show: k + 1 })]; }),
                ...(D > 1 ? [p('arrow', 'up', { x: 3.3, y: neat(y(D - 1)), x2: 3.3, y2: 0, tone: 'hot', thick: true, show: D })] : []), ...(v.up.length > 1 ? [p('arrow', 'dn', { x: 3.3, y: neat(y(D)), x2: 3.3, y2: neat(y(rows - 1)), tone: 'green', thick: true, show: end })] : []), p('text', 'say', { x: 0, y: neat(y(rows - 1) - 1), text: v.up.length ? z('整数倒着读，小数顺着读', 'whole part upwards, fraction downwards') : z('从最后一个余数往上读', 'read from the last remainder upwards'), tone: 'ink', show: end }),
                p('read', 'out', { is: 0, text: z(`${said(n)} 的 ${b} 进制`, `${n} in base ${b}`), options: [v.text], show: end, ask: true }),
            ];
        },
    }),
    material({
        name: 'ttl-inside', title: ['TTL 与非门里面：三级管子接力', 'Inside a TTL NAND gate'], course: 'digital logic',
        cue: /\bTTL\b|晶体管[-–]?晶体管逻辑|多发射极|图腾柱|推拉式输出|(?:74|54)LS?00|totem[- ]pole|multi[- ]?emitter|transistor[- ]transistor logic/i,
        shows: 'four transistors of the gate with the ones that conduct lit: any low input pulls the current away from the second, so the top output one is on; both high and the bottom one pulls the output down',
        inputs: { A: num(1, 0, 1, ['输入 A', 'input A'], { step: 1 }), B: num(1, 0, 1, ['输入 B', 'input B'], { step: 1 }) }, end: 1,
        parts: ({ A, B }, z) => {
            const low = Math.round(A) * Math.round(B) === 1, on = { tone: 'hot' }, off = { tone: 'muted' }, t2 = low ? on : off, t3 = low ? off : on, t4 = low ? on : off;
            return [
                p('space', 'sheet', { x: [-4.9, 4.7], y: [-4.1, 3.3] }), p('line', 'vcc', { x: -3.1, y: 2.7, x2: 2.9, y2: 2.7, tone: 'ink', thick: true }), p('text', 'nv', { x: 3, y: 2.7, side: 'right', text: '+5 V', tone: 'ink' }), ...resistor('Ra', -2.6, 1.7, '', true), p('text', 'nRa', { x: -2.9, y: 1.7, side: 'left', text: '4 kΩ', tone: 'ink' }), wire('a1', ['-2.6,2.7', '-2.6,2.2']), wire('a2', ['-2.6,1.2', '-2.6,0.32']), p('line', 'b1', { x: -3.05, y: 0.3, x2: -2.15, y2: 0.3, tone: low ? 'muted' : 'hot', thick: true }), p('arrow', 'eA', { x: -2.85, y: 0.3, x2: -3.5, y2: -0.35, tone: A ? 'muted' : 'hot' }), p('arrow', 'eB', { x: -2.6, y: 0.3, x2: -2.9, y2: -0.75, tone: B ? 'muted' : 'hot' }), wire('wA', ['-3.5,-0.35', '-4,-0.35']), wire('wB', ['-2.9,-0.75', '-4,-0.75', '-4,-1.1']), p('text', 'nA', { x: -4.1, y: -0.3, side: 'left', text: `A=${Math.round(A)}`, tone: A ? 'hot' : 'ink' }), p('text', 'nB', { x: -4, y: -1.35, text: `B=${Math.round(B)}`, tone: B ? 'hot' : 'ink' }), wire('c1', ['-2.3,0.3', '-1.8,-0.35', '-0.9,-0.35'], low ? { tone: 'hot', thick: true } : { tone: 'muted' }),
                ...transistor('T2', -0.4, -0.35, 1, false, t2), ...resistor('Rb', 0.1, 1.7, '', true), p('text', 'nRb', { x: -0.2, y: 1.7, side: 'left', text: '1.6 kΩ', tone: 'ink' }), wire('d1', ['0.1,2.7', '0.1,2.2']), wire('d2', ['0.1,1.2', '0.1,0.35']), joint('j1', 0.1, 0.75), wire('d3', ['0.1,0.75', '1.3,0.75'], low ? { tone: 'muted' } : { tone: 'hot', thick: true }), wire('e1', ['0.1,-1.05', '0.1,-1.9']), joint('j2', 0.1, -1.6), ...resistor('Rc', 0.1, -2.4, '', true), p('text', 'nRc', { x: -0.2, y: -2.4, side: 'left', text: '1 kΩ', tone: 'ink' }), wire('e2', ['0.1,-2.9', '0.1,-3.1']), ...ground('g1', 0.1, -3.1), wire('e3', ['0.1,-1.6', '1.3,-1.6'], low ? { tone: 'hot', thick: true } : { tone: 'muted' }),
                ...transistor('T3', 1.8, 0.75, 1, false, t3), ...transistor('T4', 1.8, -1.6, 1, false, t4), wire('f1', ['2.3,2.7', '2.3,1.45']), wire('f2', ['2.3,0.05', '2.3,-0.9']), joint('j3', 2.3, -0.4), wire('o', ['2.3,-0.4', '3.4,-0.4']), p('circle', 'O', { x: 3.47, y: -0.4, r: 0.07, tone: 'hot' }), p('text', 'nO', { x: 3.6, y: -0.4, side: 'right', text: `Y=${low ? 0 : 1}`, tone: 'hot', show: 1 }), wire('f3', ['2.3,-2.3', '2.3,-3.1']), ...ground('g2', 2.3, -3.1),
                line(0, 0, -3.85, low ? z('两个都高：电流走到第二只管子', 'both high: current reaches the second') : z('有一个低：电流从那个脚流走了', 'a low input drains the current away')), line(1, 0, -3.85, low ? z('下面那只通，把输出拉到低', 'the lower one pulls the output down') : z('上面那只通，把输出推到高', 'the upper one pushes the output up'), true), p('read', 'Y', { is: low ? 0 : 1, text: 'Y = (AB)′', show: 1, ask: true }), p('read', 'u', { is: 0, text: z('输出大约', 'the output is about'), options: [low ? '0.2 V' : '3.6 V'], show: 1 }),
            ];
        },
    }),
    material({
        name: 'state-map', title: ['状态图：现在在哪，来了什么，就去哪', 'A state diagram'], course: 'digital logic',
        cue: /状态(?:转换|转移)?图|状态机|有限(?:状态)?自动机|自动机|状态(?:转换|转移)(?:表)?(?!方程|概率|矩阵)|state (?:diagram|machine|graph|transition)|finite automat|\bFSM\b|\bDFA\b/i,
        shows: 'each state a circle, each arrow what has to come in to go on, and one run through it step by step: the same input can lead to different places, because it depends on where you are',
        inputs: { moves: { value: ['S0 S0 0', 'S0 S1 1', 'S1 S1 1', 'S1 S2 0', 'S2 S0 0', 'S2 S1 1'], most: 14, is: 'one arrow each: "from to what comes in"; add /output if there is one' }, begin: { value: 'S0', is: 'the state it starts in', opt: true, unsaid: '' }, path: { value: '1 0 1', is: 'what comes in, one after another', opt: true, unsaid: '' } }, end: ({ path }) => path.trim().split(/\s+/).filter(Boolean).length,
        check: ({ moves, begin, path }) => { const all = movesOf(moves); if (!all)
            return 'write each arrow as "from to what comes in"'; const names = new Set(all.flatMap((m) => [m.from, m.to])); if (names.size > 7)
            return 'at most 7 states'; if (begin && !names.has(begin))
            return `there is no state called ${begin}`; let at = begin || all[0].from; for (const one of path.trim().split(/\s+/).filter(Boolean)) {
            const go = all.find((m) => m.from === at && m.label.split('/')[0].split(/[,，]/).map((s) => s.trim()).includes(one));
            if (!go)
                return `from ${at} there is no arrow for ${one}`;
            at = go.to;
        } return undefined; },
        parts: ({ moves, begin, path }, z) => {
            const all = movesOf(moves), names = [...new Set(all.flatMap((m) => [m.from, m.to]))], n = names.length, R = n <= 3 ? 2 : 2.5, r = 0.62, spot = names.map((_, i) => { const a = (n === 2 ? 180 : 90) - 360 * i / n; return [R * Math.cos(a * Math.PI / 180) * 1.25, R * Math.sin(a * Math.PI / 180)]; }), merged = new Map();
            for (const m of all) {
                const key = `${m.from}>${m.to}`, old = merged.get(key);
                merged.set(key, old ? { ...old, label: `${old.label}, ${m.label}` } : m);
            }
            const ins = path.trim().split(/\s+/).filter(Boolean), last = ins.length, run = [begin || all[0].from], via = [];
            for (const one of ins) {
                const go = all.find((m) => m.from === run.at(-1) && m.label.split('/')[0].split(/[,，]/).map((s) => s.trim()).includes(one));
                via.push(`${go.from}>${go.to}`);
                run.push(go.to);
            }
            const arrows = (id, { from, to, label }, tone, more, named) => { const [x, y] = spot[names.indexOf(from)], d0 = Math.hypot(x, y) || 1; if (from === to) {
                const [u, v] = [x / d0, y / d0], [cx, cy] = [x + u * (r + 0.28), y + v * (r + 0.28)], a = Math.atan2(v, u) * 180 / Math.PI;
                return [p('arc', id, { x: neat(cx), y: neat(cy), r: 0.36, from: neat(a + 140), to: neat(a - 140), arrow: true, tone, ...more }), ...(named ? [p('text', `${id}t`, { x: neat(cx + u * 0.75), y: neat(cy + v * 0.6), text: label, tone, ...more })] : [])];
            } const [x2, y2] = spot[names.indexOf(to)], d = Math.hypot(x2 - x, y2 - y), [u, v] = [(x2 - x) / d, (y2 - y) / d], back = merged.has(`${to}>${from}`), s = back ? 0.2 : 0, [nx, ny] = [-v * s, u * s], [mx, my] = [(x + x2) / 2 + nx, (y + y2) / 2 + ny], out = back ? 1 : mx * -v + my * u >= 0 ? 1 : -1; return [p('arrow', id, { x: neat(x + u * r + nx), y: neat(y + v * r + ny), x2: neat(x2 - u * (r + 0.05) + nx), y2: neat(y2 - v * (r + 0.05) + ny), tone, ...more }), ...(named ? [p('text', `${id}t`, { x: neat(mx - v * 0.36 * out), y: neat(my + u * 0.36 * out), text: label, tone, ...(Math.abs(v) > 0.35 ? { side: -v * out > 0 ? 'right' : 'left' } : {}) })] : [])]; };
            const edges = [...merged.values()];
            return [
                p('space', 'sheet', { x: [-4.9, 4.9], y: [neat(-R - 1.9), neat(R + 1.3)] }), ...edges.flatMap((m, i) => arrows(`m${i}`, m, 'blue', {}, true)), ...names.flatMap((name, i) => [p('circle', `s${i}`, { x: neat(spot[i][0]), y: neat(spot[i][1]), r, tone: 'ink' })]), ...run.flatMap((name, k) => { const [x, y] = spot[names.indexOf(name)]; return [p('circle', `at${k}`, { x: neat(x), y: neat(y), r: r * 0.99, fill: true, tone: 'hot', ...only(k, last) }), ...(k ? arrows(`go${k}`, merged.get(via[k - 1]), 'hot', { thick: true, ...only(k, last) }, false) : [])]; }), ...names.map((name, i) => p('text', `n${i}`, { x: neat(spot[i][0]), y: neat(spot[i][1]), text: name, tone: 'ink' })),
                ...run.map((name, k) => p('text', `say${k}`, { x: 0, y: neat(-R - 1.5), text: k ? z(`来了「${ins[k - 1]}」：${run[k - 1]} → ${name}`, `“${ins[k - 1]}” comes in: ${run[k - 1]} → ${name}`) : z(`从「${name}」开始`, `it starts in “${name}”`), tone: 'ink', ...only(k, last) })), p('read', 'n', { is: n, text: z('几个状态', 'states') }), ...(last ? [p('read', 'end', { is: 0, text: z('最后停在', 'it ends in'), options: [run.at(-1)], show: last, ask: true })] : []),
            ];
        },
    }),
];
//# sourceMappingURL=kit-latches.js.map