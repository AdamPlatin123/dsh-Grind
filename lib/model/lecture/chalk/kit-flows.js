/** 流体、传热、材料补的：非稳态导热、热处理、管路阻力、晶胞、绕圆柱、弯管、明渠、对流换热、结晶、断口、烧结、复合材料、腐蚀、强化。 */
import { line, neat, num, p, range, said, through } from './kit-parts.js';
import { view } from './kit-space.js';
import { powers } from './kit-charge.js';
import { curvy, pen, smooth, sweep, tidy } from './kit-sketch.js';
import { material } from './kit-types.js';
const RAD = Math.PI / 180;
const fillOf = (id, pts, tone, more = {}) => p('poly', id, { points: through(pts), fill: true, tone, ...more });
/** 平板突然放进另一个温度里：每一个特征值 λ tan λ = Bi。 */
const roots = (Bi) => range(40).map((n) => { let [a, b] = [n * Math.PI, (n + 0.5) * Math.PI]; for (let i = 0; i < 60; i += 1) {
    const m = (a + b) / 2;
    if (m * Math.sin(m) * (n % 2 ? -1 : 1) < Bi * Math.cos(m) * (n % 2 ? -1 : 1))
        a = m;
    else
        b = m;
} return (a + b) / 2; });
export const soak = (Bi, Fo) => { const list = roots(Bi).map((l) => [l, 4 * Math.sin(l) / (2 * l + Math.sin(2 * l)) * Math.exp(-l * l * Fo)]); return (u) => (Fo <= 0 ? 1 : list.reduce((s, [l, c]) => s + c * Math.cos(l * u), 0)); };
/** 沿程阻力系数：层流 64/Re，湍流按柯列布鲁克公式迭代。 */
export const rub = (Re, rough) => { if (Re < 2300)
    return 64 / Re; let f = 0.03; for (let i = 0; i < 40; i += 1)
    f = (-2 * Math.log10(rough / 3.7 + 2.51 / (Re * Math.sqrt(f)))) ** -2; return f; };
const COOL = { water: [0.35, '水冷（淬火）', 'in water', '马氏体：最硬，也脆', 'martensite: hardest, brittle', 62], oil: [3, '油冷', 'in oil', '屈氏体加马氏体', 'fine pearlite + martensite', 50], air: [60, '空冷（正火）', 'in air', '索氏体：细片，又强又韧', 'fine pearlite: strong, tough', 30], furnace: [20000, '炉冷（退火）', 'in the furnace', '珠光体：粗片，软', 'coarse pearlite: soft', 18] };
const C_START = [[3.5, 705], [1.9, 670], [0.7, 620], [0, 550], [0.5, 450], [1.4, 350], [2.3, 280], [2.8, 240]], C_END = [[4.7, 705], [2.9, 670], [1.6, 620], [0.9, 550], [1.5, 450], [2.5, 350], [3.4, 280], [3.9, 240]];
const FLUIDS = { air: [1.6e-5, 0.0263, 0.707], water: [8.01e-7, 0.618, 5.42], oil: [8.39e-5, 0.14, 1050] };
/** 一块地按离哪颗种子最近来分。 */
export const shares = (seeds, box) => seeds.map(([x, y], i) => seeds.reduce((list, [u, v], j) => { if (i === j || !list.length)
    return list; const f = ([a, b]) => (a - (x + u) / 2) * (u - x) + (b - (y + v) / 2) * (v - y); return list.flatMap((q, k) => { const r = list[(k + 1) % list.length], [a, b] = [f(q), f(r)], cut = [q[0] + (r[0] - q[0]) * a / (a - b), q[1] + (r[1] - q[1]) * a / (a - b)]; return [...(a <= 0 ? [q] : []), ...(a * b < 0 ? [cut] : [])]; }); }, [...box]));
const BREAKS = { ductile: ['韧性断口：先缩颈，再断成杯和锥', 'ductile: it necks, then cup and cone', '断之前明显变细，有预兆', 'it thins first: a warning', 0], brittle: ['脆性断口：平平一刀，亮晶晶', 'brittle: flat and glittering', '几乎不变形，突然就断', 'no stretch: sudden', 1], fatigue: ['疲劳断口：一圈圈贝壳纹', 'fatigue: rings like a shell', '裂纹一点点长，最后一下断', 'the crack creeps, then snaps', 1] };
const RUSTS = { even: ['均匀腐蚀：整面一起变薄', 'even: the whole face thins', '看得见、算得出，最不吓人', 'easy to see and to allow for'], pits: ['点蚀：膜破了一个洞，往深里钻', 'pitting: a hole in the film', '面上几乎没事，里面穿了', 'looks fine, but goes right through'], crevice: ['缝隙腐蚀：缝里缺氧，专蚀缝里', 'crevice: no oxygen in the gap', '垫片、螺帽底下最容易', 'under washers and gaskets'], 'two metals': ['电偶腐蚀：两种金属挨着', 'two metals touching', '活泼的那块替另一块烂掉', 'the more active one is eaten'], stress: ['应力腐蚀：又拉又泡，裂开', 'stress: pulled while wet', '没什么锈，却突然断', 'little rust, sudden break'] };
const STOPS = { grains: ['细晶强化：晶界一道道拦着', 'fine grains: borders in the way', '又变强又变韧，只有它能', 'the only one that adds toughness too'], solute: ['固溶强化：混进大小不同的原子', 'solid solution: odd-sized atoms', '晶格被撑歪，位错走不顺', 'the lattice is bent out of shape'], tangles: ['加工硬化：位错太多，互相缠住', 'work hardening: slips tangle', '越敲越硬，也越脆', 'harder with each blow, and more brittle'], particles: ['第二相强化：小颗粒挡路', 'particles: hard specks in the way', '位错只好绕过去，留下一圈', 'the slip must bow round them'] };
export const FLOWS = [
    material({
        name: 'heat-soak', title: ['非稳态导热：热量一点点往里走', 'Heat soaking into a slab'], course: 'fluids, heat and materials',
        cue: /非稳态(?:导热|传热)?|(?:瞬态|不稳定)(?:导热|传热)|傅里叶数|毕渥数|(?:热透|烤透|烧透)|海斯勒|transient (?:conduction|heat)|unsteady (?:conduction|heat)|biot|fourier number|heisler/i,
        shows: 'the temperature across a slab some time after it is put somewhere hotter or colder: the faces change first, the middle last; move the time and see the curve flatten',
        inputs: { half: num(50, 0.01, 1e4, ['板厚的一半', 'half the thickness'], { step: 5, unit: 'mm' }), h: num(500, 0.1, 1e6, ['表面传热系数', 'surface coefficient'], { step: 50, unit: 'W/(m²·K)' }), k: num(45, 0.001, 1000, ['导热系数', 'conductivity'], { step: 1, unit: 'W/(m·K)' }), a: num(12, 1e-4, 1000, ['热扩散率', 'diffusivity'], { step: 1, unit: 'mm²/s' }), t: num(180, 0, 1e8, ['过了多久', 'time'], { step: 10, unit: 's' }), T0: num(25, -273, 5000, ['原来的温度', 'at the start'], { step: 5, unit: '°C' }), Tf: num(800, -273, 5000, ['外面的温度', 'outside'], { step: 50, unit: '°C' }) },
        check: ({ T0, Tf }) => (T0 === Tf ? 'inside and outside are equally hot: nothing happens' : undefined),
        parts: ({ half, h, k, a, t, T0, Tf }, z) => {
            const Bi = h * half / 1000 / k, Fo = a * t / (half * half), f = soak(Bi, Fo), T = (u) => Tf + (T0 - Tf) * f(u), lo = Math.min(T0, Tf), hi = Math.max(T0, Tf), pad = (hi - lo) * 0.16, one = (id, Fo2) => { const g = soak(Bi, Fo2); return pen(id, range(41).map((i) => [-1 + i / 20, Tf + (T0 - Tf) * g(-1 + i / 20)]), { tone: 'muted', dash: true }); };
            return [
                p('axes', 'plane', { x: [-1.35, 1.35], y: [neat(lo - pad), neat(hi + pad)], yLabel: '°C', bare: true }), p('box', 'sl', { x: 0, y: neat((lo + hi) / 2), w: 2, h: neat(hi - lo + pad), square: true, tone: 'muted', fill: true }), p('line', 'Tf', { x: -1.35, y: Tf, x2: 1.3, y2: Tf, tone: 'green', dash: true }), p('text', 'Tn', { x: 0.62, y: neat(Tf + (Tf > T0 ? -pad * 0.6 : pad * 0.6)), text: z(`外面 ${said(Tf)}`, `outside ${said(Tf)}`), tone: 'green' }), one('q1', Fo / 4), one('q2', Fo * 2.5), pen('now', range(41).map((i) => [-1 + i / 20, T(-1 + i / 20)]), { tone: 'hot', thick: true }), p('dot', 'mid', { x: 0, y: neat(T(0)), tone: 'hot' }), p('text', 'mn', { x: 0, y: neat(T(0) + (Tf > T0 ? 1 : -1) * pad * 0.6), text: z('正中', 'middle'), tone: 'hot' }),
                p('read', 'mid', { is: tidy(T(0)), text: z('正中现在', 'middle now'), unit: '°C', ask: true }), p('read', 'face', { is: tidy(T(1)), text: z('表面', 'face'), unit: '°C' }), p('read', 'Bi', { is: tidy(Bi, 3), text: 'Bi = hL/k' }), p('read', 'Fo', { is: tidy(Fo, 3), text: 'Fo = at/L²' }), p('read', 'say', { is: Bi < 0.1 ? 0 : 1, text: z('能当成里外一样热吗', 'treat it as evenly hot'), options: z('能，Bi 小于 0.1|不能', 'yes, Bi is under 0.1|no').split('|') }),
            ];
        },
    }),
    material({
        name: 'cooling-curves', title: ['热处理：冷得多快，决定变成什么', 'Heat treatment: how fast it cools'], course: 'fluids, heat and materials',
        cue: /热处理|C\s?曲线|TTT|CCT|过冷奥氏体|淬火|(?:退|正|回)火(?!车|箭|锅)|马氏体|贝氏体|临界冷却速度|heat treat|quench|anneal|normali[sz]ing|martensite|bainite|time.temperature.transformation/i,
        shows: 'temperature against time for steel with two C-shaped lines where austenite starts and finishes changing, and one cooling path through them: miss the nose and it turns to martensite',
        inputs: { how: { value: 'water', pick: Object.keys(COOL) } }, end: 1,
        parts: ({ how }, z) => {
            const [tau, cn, en, got, gotEn, hrc] = COOL[how], T = (x) => 20 + 780 * Math.exp(-(10 ** x) / tau), path = range(121).map((i) => [-1.2 + i * 6.2 / 120, T(-1.2 + i * 6.2 / 120)]).filter(([, y]) => y > 24), end = path.at(-1);
            return [
                p('axes', 'plane', { x: [-1.3, 5.2], y: [0, 1000], xLabel: 'lg t', yLabel: '°C' }), p('line', 'A1', { x: -1.3, y: 727, x2: 5.1, y2: 727, tone: 'muted', dash: true }), p('text', 'An', { x: 5.1, y: 772, side: 'left', text: z('奥氏体', 'austenite'), tone: 'muted' }), curvy('cs', C_START, { tone: 'blue', thick: true }), curvy('ce', C_END, { tone: 'green', thick: true }), p('text', 'sn', { x: 1.75, y: 290, side: 'left', text: z('开始变', 'starts'), tone: 'blue' }), p('text', 'en', { x: 3.1, y: 400, side: 'right', text: z('变完了', 'done'), tone: 'green' }), p('line', 'Ms', { x: -1.3, y: 230, x2: 5.1, y2: 230, tone: 'violet', dash: true }), p('text', 'Mn', { x: 3.1, y: 180, text: z('马氏体', 'martensite'), tone: 'violet' }), pen('go', path, { tone: 'hot', thick: true, show: 1 }), p('dot', 'ge', { x: neat(end[0]), y: neat(end[1]), tone: 'hot', show: 1 }),
                line(0, 2, 930, z('两条 C：开始变、变完了', 'two Cs: starts, done')), line(1, 2, 930, z(got, gotEn), true), p('read', 'how', { is: 0, text: z('这条线是', 'this path is'), options: [z(cn, en)], show: 1 }), p('read', 'hrc', { is: hrc, text: z('硬度大约 HRC', 'hardness about HRC'), show: 1, ask: true }),
            ];
        },
    }),
    material({
        name: 'pipe-loss', title: ['管路阻力：看雷诺数，也看管壁有多粗', 'Friction in a pipe'], course: 'fluids, heat and materials',
        cue: /管路(?:损失|阻力|计算|特性)|管道(?:阻力|损失|压降)|莫迪|穆迪|尼古拉兹|相对粗糙度|(?:摩擦|阻力)系数.{0,10}(?:雷诺|Re|粗糙)|柯列布鲁克|moody|friction factor chart|colebrook|relative roughness|pipe (?:loss|friction|pressure drop)/i,
        shows: 'the friction factor against the flow number on powers of ten, one line per roughness: it drops, then goes flat when only roughness matters; the dot is this pipe',
        inputs: { v: num(2, 0.0001, 200, ['流速', 'speed'], { step: 0.5, unit: 'm/s' }), d: num(100, 0.1, 2e4, ['管径', 'pipe'], { step: 10, unit: 'mm' }), L: num(50, 0.01, 1e6, ['管长', 'length'], { step: 10, unit: 'm' }), ks: num(0.2, 0, 100, ['管壁粗糙高度', 'wall roughness'], { step: 0.05, unit: 'mm' }), nu: num(1, 0.01, 1e5, ['运动黏度', 'kinematic viscosity'], { step: 0.1, unit: 'mm²/s' }), zeta: num(2, 0, 1000, ['弯头、阀门一共的系数', 'bends and valves, summed'], { step: 0.5, opt: true, unsaid: 0 }) },
        check: ({ d, ks }) => (ks > d * 0.05 ? 'the wall is too rough for this chart: keep the roughness under a twentieth of the pipe' : undefined),
        parts: ({ v, d, L, ks, nu, zeta }, z) => {
            const Re = v * d / nu * 1000, r = ks / d, f = rub(Re, r), head = v * v / 19.62, at = Math.min(7.9, Math.max(2.8, Math.log10(Re))), y = Math.min(0.098, f), curve = (id, rough, tone) => pen(id, range(51).map((i) => [3.6 + i * 0.086, rub(10 ** (3.6 + i * 0.086), rough)]), { tone, ...(tone === 'hot' ? { thick: true } : {}) });
            return [
                p('axes', 'plane', { x: [2.7, 8.2], y: [0, 0.1], xLabel: 'lg Re', yLabel: 'λ' }), pen('lam', range(21).map((i) => [2.81 + i * 0.0275, 64 / 10 ** (2.81 + i * 0.0275)]), { tone: 'green', thick: true }), ...([0, 0.001, 0.01, 0.03].map((q, i) => curve(`c${i}`, q, 'muted'))), curve('own', r, 'hot'), p('text', 'n0', { x: 8, y: 0.0035, side: 'left', text: z('光滑', 'smooth'), tone: 'muted' }), p('text', 'n3', { x: 8, y: 0.063, side: 'left', text: z('最粗：0.03', 'roughest: 0.03'), tone: 'muted' }), p('text', 'nl', { x: 3.5, y: 0.085, side: 'right', text: z('层流 64/Re', 'laminar 64/Re'), tone: 'green' }), p('line', 'dn', { x: neat(at), y: 0, x2: neat(at), y2: neat(y), tone: 'hot', dash: true }), p('dot', 'P', { x: neat(at), y: neat(y), tone: 'hot' }),
                p('read', 'Re', { is: 0, text: 'Re', options: [powers(tidy(Re, 3))] }), p('read', 'f', { is: tidy(f, 3), text: 'λ' }), p('read', 'hf', { is: tidy(f * L / (d / 1000) * head, 3), text: z('沿程损失', 'along the pipe'), unit: 'm', ask: true }), ...(zeta > 0 ? [p('read', 'hj', { is: tidy(zeta * head, 3), text: z('弯头阀门', 'bends, valves'), unit: 'm' })] : []),
            ];
        },
    }),
    material({
        name: 'crystal-cells', title: ['三种常见的金属晶体', 'Three common metal crystals'], course: 'fluids, heat and materials',
        cue: /(?:三|3)种(?:常见(?:的)?|典型(?:的)?)?(?:金属)?晶体结构|密排六方|六方最密|致密度|(?:密排|堆垛)(?:面|方向|顺序|层)|hexagonal close|close-?pack|packing (?:factor|efficiency)|\b(?:hcp|fcc|bcc)\b/i,
        shows: 'one cell of the crystal with its atoms: corners, face centres, a body centre or a middle layer, and from it the number per cell, the neighbours of each and how full the space is',
        inputs: { cell: { value: 'hcp', pick: ['fcc', 'bcc', 'hcp'] }, r: num(0.125, 0.01, 1, ['原子半径', 'atom radius'], { step: 0.005, unit: 'nm' }) },
        parts: ({ cell, r }, z) => {
            const { see, eye } = view(cell === 'hcp' ? 12 : 28, 16), S = cell === 'hcp' ? 1.25 : 2.4, deep = (q) => q[0] * eye[0] + q[1] * eye[1] + q[2] * eye[2], hex = (h) => range(6).map((i) => [S * Math.cos(i * 60 * RAD), S * Math.sin(i * 60 * RAD), h]), H = S * 1.9, cube = [0, 1].flatMap((i) => [0, 1].flatMap((j) => [0, 1].map((k) => [(i - 0.5) * S, (j - 0.5) * S, (k - 0.5) * S])));
            const atoms = cell === 'hcp' ? [...[H / 2, -H / 2].flatMap((h) => [...hex(h), [0, 0, h]].map((q) => [q, 'blue'])), ...range(3).map((i) => [[S / Math.sqrt(3) * Math.cos((30 + 120 * i) * RAD), S / Math.sqrt(3) * Math.sin((30 + 120 * i) * RAD), 0], 'hot'])] : [...cube.map((q) => [q, 'blue']), ...(cell === 'bcc' ? [[[0, 0, 0], 'hot']] : [0, 1, 2].flatMap((i) => [-S / 2, S / 2].map((d) => [[0, 1, 2].map((j) => (i === j ? d : 0)), 'hot'])))], list = [...atoms].sort((a, b) => deep(a[0]) - deep(b[0]));
            const edges = cell === 'hcp' ? [H / 2, -H / 2].flatMap((h) => hex(h).map((q, i, all) => [q, all[(i + 1) % 6]])).concat(hex(H / 2).map((q, i) => [q, hex(-H / 2)[i]])) : cube.flatMap((q, i) => cube.slice(i + 1).filter((w) => q.filter((v, j) => v !== w[j]).length === 1).map((w) => [q, w])), to = (q) => see(q), a = cell === 'fcc' ? 2 * Math.SQRT2 * r : cell === 'bcc' ? 4 * r / Math.sqrt(3) : 2 * r;
            return [
                p('space', 'sheet', { x: [-3.4, 3.4], y: [-2.3, 2.3] }), ...edges.map(([q, w], i) => { const [u, v] = [to(q), to(w)]; return p('line', `e${i}`, { x: neat(u[0]), y: neat(u[1]), x2: neat(v[0]), y2: neat(v[1]), tone: 'muted' }); }), ...list.map(([q, tone], i) => { const [x, y] = to(q); return p('circle', `a${i}`, { x: neat(x), y: neat(y), r: tone === 'hot' ? 0.24 : 0.2, fill: true, thick: true, tone }); }), p('text', 'n', { x: -3.3, y: 1.9, side: 'right', text: cell === 'fcc' ? z('面心立方', 'fcc') : cell === 'bcc' ? z('体心立方', 'bcc') : z('密排六方', 'hcp'), tone: 'ink' }),
                p('read', 'n', { is: cell === 'fcc' ? 4 : cell === 'bcc' ? 2 : 6, text: z('一个晶胞有几个原子', 'atoms per cell'), ask: true }), p('read', 'cn', { is: cell === 'bcc' ? 8 : 12, text: z('配位数', 'neighbours') }), p('read', 'full', { is: cell === 'bcc' ? 0.68 : 0.74, text: z('致密度', 'packing') }), p('read', 'a', { is: tidy(a), text: z('边长 a', 'edge a'), unit: 'nm' }), p('read', 'who', { is: ['fcc', 'bcc', 'hcp'].indexOf(cell), text: z('比如', 'such as'), options: z('铝、铜、γ 铁：好变形|α 铁、钨：较硬|镁、锌、钛：不好变形', 'Al, Cu, γ-Fe: easy to shape|α-Fe, W: harder|Mg, Zn, Ti: hard to shape').split('|') }),
            ];
        },
    }),
    material({
        name: 'stream-past', title: ['流线：挤得越密，流得越快', 'Streamlines round a cylinder'], course: 'fluids, heat and materials',
        cue: /(?<!边|主)流线(?!型车|形车|压缩)|(?:迹线|流函数|势流|势函数)|驻点(?!管)(?=.{0,10}(?:压|流|速度))|(?:流线|绕流|流体|气流|来流).{0,16}驻点|(?:绕|流过)(?:圆柱|球)|streamline(?!d)|stream function|potential flow|stagnation point|flow (?:past|around) a (?:cylinder|sphere)/i,
        shows: 'lines that the water follows round a cylinder: they spread in front where it slows, and crowd at the top where it runs fastest and the pressure is lowest; move the spot round the cylinder',
        inputs: { U: num(5, 0.001, 300, ['远处的流速', 'speed far away'], { step: 1, unit: 'm/s' }), rho: num(1000, 0.1, 2e4, ['流体密度', 'density'], { step: 100, unit: 'kg/m³' }), where: num(90, 0, 180, ['离正前方多少度', 'degrees from the front'], { step: 10, unit: '°' }) },
        parts: ({ U, rho, where }, z) => {
            const R = 1, y = (x, c) => { let [lo, hi] = [Math.sqrt(Math.max(0, R * R - x * x)), Math.abs(c) + 2]; for (let i = 0; i < 50; i += 1) {
                const m = (lo + hi) / 2, r2 = x * x + m * m;
                if (m * (1 - R * R / Math.max(r2, 1e-9)) < c)
                    lo = m;
                else
                    hi = m;
            } return (lo + hi) / 2; }, t = where * RAD, [px, py] = [-Math.cos(t), Math.sin(t)], v = 2 * U * Math.sin(t), cp = 1 - 4 * Math.sin(t) ** 2, g = 1.15 * Math.sin(t);
            return [
                p('space', 'sheet', { x: [-4.3, 4.3], y: [-2.6, 2.6] }), ...[0.12, 0.45, 0.85, 1.3, 1.8].flatMap((c, i) => [1, -1].map((s) => pen(`s${i}${s}`, range(61).map((k) => { const x = -4.2 + k * 0.14; return [x, s * y(x, c)]; }), { tone: 'blue' }))), ...[1.3, -1.3].map((c, i) => p('arrow', `w${i}`, { x: -4.2, y: neat(Math.sign(c) * y(-4.2, 1.3)), x2: -3.5, y2: neat(Math.sign(c) * y(-3.5, 1.3)), tone: 'blue', thick: true })), p('circle', 'cy', { x: 0, y: 0, r: R, fill: true, thick: true, tone: 'muted' }), p('dot', 'st', { x: -1, y: 0, tone: 'green' }), p('text', 'sn', { x: -1.15, y: 0, side: 'left', text: z('驻点', 'stops here'), tone: 'green' }), ...(g > 0.05 ? [p('arrow', 'v', { x: neat(px), y: neat(py), x2: neat(px + g * Math.sin(t)), y2: neat(py + g * Math.cos(t)), tone: 'hot', thick: true })] : []), p('dot', 'P', { x: neat(px), y: neat(py), tone: 'hot' }),
                p('read', 'v', { is: tidy(v), text: z('这里的流速 2U sinθ', 'speed here 2U sinθ'), unit: 'm/s', ask: true }), p('read', 'cp', { is: tidy(cp, 3), text: z('压强系数', 'pressure number') }), p('read', 'dp', { is: tidy(cp * rho * U * U / 2000), text: z('比远处的压强', 'against far away'), unit: 'kPa' }), p('read', 'd', { is: 0, text: z('不算黏性，前后压强', 'without stickiness, front and back'), options: z('一样大，推不动它', 'press alike: no drag').split('|') }),
            ];
        },
    }),
    material({
        name: 'bend-force', title: ['弯管受力：水拐弯，管子被往外推', 'The push on a pipe bend'], course: 'fluids, heat and materials',
        cue: /弯管(?:受力)?|弯头.{0,6}(?:受力|推力|支墩)|动量(?:方程|定理).{0,10}(?:流体|水|管|射流|弯)|(?:水|射流).{0,8}(?:冲击力|冲力)|支墩|(?:force|thrust) on (?:a |the )?(?:pipe )?(?:bend|elbow)|pipe (?:bend|elbow)|momentum equation.{0,14}(?:fluid|pipe|jet)/i,
        shows: 'water turning in a bend: the change of its direction plus the pressure at both ends give a push on the pipe, pointing to the outside of the bend',
        inputs: { Q: num(60, 0.001, 1e6, ['流量', 'flow'], { step: 5, unit: 'L/s' }), d: num(200, 1, 1e4, ['管径', 'pipe'], { step: 10, unit: 'mm' }), pr: num(150, 0, 1e5, ['管内压强（表压）', 'gauge pressure'], { step: 10, unit: 'kPa' }), turn: num(60, 5, 180, ['拐了多少度', 'turned by'], { step: 5, unit: '°' }), rho: num(1000, 0.1, 2e4, ['密度', 'density'], { step: 100, unit: 'kg/m³', opt: true, unsaid: 1000 }) },
        parts: ({ Q, d, pr, turn, rho }, z) => {
            const A = Math.PI * (d / 1000) ** 2 / 4, v = Q / 1000 / A, push = pr * 1000 * A + rho * Q / 1000 * v, t = turn * RAD, Fx = push * (1 - Math.cos(t)), Fy = -push * Math.sin(t), F = Math.hypot(Fx, Fy), R = 1.15, C = [0, R], arc = (q) => sweep(0, R, q, q, -90, -90 + turn, 20), tail = (q, L) => [q * Math.sin(t) + L * Math.cos(t), R - q * Math.cos(t) + L * Math.sin(t)], L = 1.5, wall = (q) => [[-2.9, R - q], ...arc(q), tail(q, L)], all = [...wall(R + 0.4), ...wall(R - 0.4)], [lo, hi] = [Math.min(...all.map((s) => s[1])), Math.max(...all.map((s) => s[1]))], mid = [C[0] + (R + 0.4) * Math.sin(t / 2), C[1] - (R + 0.4) * Math.cos(t / 2)], g = 1.3;
            return [
                p('space', 'sheet', { x: [-3.6, 3.9], y: [neat(Math.min(lo - 0.4, mid[1] - g * Math.cos(t / 2) - 0.5)), neat(hi + 0.7)] }), fillOf('wa', [...wall(R + 0.4), ...wall(R - 0.4).reverse()], 'blue'), pen('o', wall(R + 0.4), { thick: true }), pen('i', wall(R - 0.4), { thick: true }), p('arrow', 'v1', { x: -2.6, y: 0, x2: -1.5, y2: 0, tone: 'blue', thick: true }), p('arrow', 'v2', { x: neat(tail(R, 0.3)[0]), y: neat(tail(R, 0.3)[1]), x2: neat(tail(R, 1.4)[0]), y2: neat(tail(R, 1.4)[1]), tone: 'blue', thick: true }), p('text', 'vn', { x: -2.1, y: 0.75, text: `${said(tidy(v, 3))} m/s`, tone: 'blue' }), p('arrow', 'F', { x: neat(mid[0]), y: neat(mid[1]), x2: neat(mid[0] + g * Math.sin(t / 2)), y2: neat(mid[1] - g * Math.cos(t / 2)), tone: 'hot', thick: true }), p('text', 'Fn', { x: neat(mid[0] + g * Math.sin(t / 2) + 0.15), y: neat(mid[1] - g * Math.cos(t / 2) + 0.05), side: 'right', text: z('管子被推', 'push on pipe'), tone: 'hot' }),
                p('read', 'Fx', { is: tidy(Fx / 1000), text: z('顺着来水方向', 'along the inflow'), unit: 'kN' }), p('read', 'Fy', { is: tidy(Math.abs(Fy) / 1000), text: z('往外侧', 'outward'), unit: 'kN' }), p('read', 'F', { is: tidy(F / 1000), text: z('合起来', 'together'), unit: 'kN', ask: true }), p('read', 'm', { is: tidy(100 * rho * Q / 1000 * v / push, 3), text: z('其中靠拐弯的', 'share from turning'), unit: '%' }),
            ];
        },
    }),
    material({
        name: 'open-channel', title: ['明渠流：渠里的水流多快', 'Flow in an open channel'], course: 'fluids, heat and materials',
        cue: /明渠|水力半径|谢才|曼宁|(?:渠道|河道).{0,6}(?:流速|流量|断面)|弗劳德|(?:缓|急|临界)流|水跃|水力最优|open.channel|manning|ch(?:é|e)zy|hydraulic (?:radius|jump)|froude|subcritical|supercritical/i,
        shows: 'a channel cut across with water in it: the wetted edge holds the water back, the area lets it through; their ratio, the slope and the roughness give the speed',
        inputs: { b: num(3, 0, 1e4, ['底宽', 'bottom width'], { step: 0.5, unit: 'm' }), deep: num(1.5, 0.001, 200, ['水深', 'depth'], { step: 0.1, unit: 'm' }), m: num(1.5, 0, 10, ['边坡（横比竖）', 'side slope, run per rise'], { step: 0.5 }), n: num(0.025, 0.005, 0.3, ['糙率', 'roughness n'], { step: 0.005 }), S: num(0.4, 0.0001, 500, ['底坡', 'bed slope'], { step: 0.1, unit: '‰' }) },
        check: ({ b, m }) => (b === 0 && m === 0 ? 'the channel has no width: give a bottom width or a side slope' : undefined),
        parts: ({ b, deep, m, n, S }, z) => {
            const A = (b + m * deep) * deep, X = b + 2 * deep * Math.hypot(1, m), B = b + 2 * m * deep, R = A / X, v = R ** (2 / 3) * Math.sqrt(S / 1000) / n, Fr = v / Math.sqrt(9.81 * A / B), k = Math.min(6.4 / (B + 0.6 * m * deep), 2.6 / deep), [w, h] = [b * k / 2, deep * k], x = (y) => w + m * y, top = h * 1.3, y0 = -h / 2;
            return [
                p('space', 'sheet', { x: [-4.3, 4.3], y: [neat(y0 - 0.95), neat(y0 + top + 0.75)] }), fillOf('wa', [[-w, y0], [w, y0], [x(h), y0 + h], [-x(h), y0 + h]], 'blue'), pen('bd', [[-x(top) - 0.5, y0 + top], [-x(top), y0 + top], [-w, y0], [w, y0], [x(top), y0 + top], [x(top) + 0.5, y0 + top]], { thick: true }), pen('wet', [[-x(h), y0 + h], [-w, y0], [w, y0], [x(h), y0 + h]], { tone: 'hot', thick: true }), ...(b > 0 ? [p('dim', 'b', { x: neat(-w), y: neat(y0 - 0.3), x2: neat(w), y2: neat(y0 - 0.3), text: `${said(b)} m`, tone: 'ink' })] : []), p('dim', 'h', { x: 0, y: neat(y0), x2: 0, y2: neat(y0 + h), text: `${said(deep)} m`, tone: 'blue' }), p('text', 'wt', { x: 0, y: neat(y0 + top + 0.45), text: z('橙：水碰着的边（湿周）', 'orange: the wetted edge'), tone: 'hot' }),
                p('read', 'R', { is: tidy(R, 3), text: z('水力半径', 'hydraulic radius'), unit: 'm' }), p('read', 'v', { is: tidy(v, 3), text: z('流速', 'speed'), unit: 'm/s', ask: true }), p('read', 'Q', { is: tidy(A * v, 3), text: z('流量', 'flow'), unit: 'm³/s' }), p('read', 'Fr', { is: tidy(Fr, 3), text: 'Fr' }), p('read', 'say', { is: Fr < 0.999 ? 0 : Fr > 1.001 ? 1 : 2, text: z('这是', 'it is'), options: z('缓流|急流|临界流', 'slow (subcritical)|fast (supercritical)|critical').split('|') }),
            ];
        },
    }),
    material({
        name: 'plate-heat', title: ['对流换热：风吹过热板，带走多少热', 'Heat carried off by a flow'], course: 'fluids, heat and materials',
        cue: /(?:强制|自然|受迫)?对流(?:换热|传热|散热|系数)|(?:表面|对流)?(?:传热|换热)系数|努塞尔|普朗特数|热边界层|nusselt|prandtl number|(?:forced|natural|free) convection|convective heat|heat transfer coefficient|thermal boundary/i,
        shows: 'a flow running over a warm plate with a warm layer growing along it: where the layer is thin, at the front, heat leaves fastest; further on it leaves slower',
        inputs: { fluid: { value: 'air', pick: ['air', 'water', 'oil'] }, u: num(5, 0.0001, 300, ['流速', 'speed'], { step: 1, unit: 'm/s' }), L: num(0.5, 0.0001, 100, ['板长', 'plate length'], { step: 0.1, unit: 'm' }), dT: num(40, 0.01, 2000, ['板比流体热', 'plate hotter by'], { step: 5, unit: 'K' }) },
        parts: ({ fluid, u, L, dT }, z) => {
            const [nu, k, Pr] = FLUIDS[fluid], Re = u * L / nu, rough = Re > 5e5, Nu = (rough ? 0.037 * Re ** 0.8 - 871 : 0.664 * Math.sqrt(Re)) * Pr ** (1 / 3), h = Nu * k / L, x0 = -3.4, W = 6.9, y0 = -1, deep = (q) => 1.15 * Math.sqrt(q);
            return [
                p('space', 'sheet', { x: [-4.4, 4.4], y: [-2.3, 2.4] }), ...[0.3, 1, 1.7].map((y, i) => p('arrow', `u${i}`, { x: -4.3, y: neat(y0 + y * 0.9 + 0.35), x2: -3.5, y2: neat(y0 + y * 0.9 + 0.35), tone: 'blue', thick: true })), fillOf('ly', [[x0, y0], ...range(31).map((i) => [x0 + W * i / 30, y0 + deep(i / 30)]), [x0 + W, y0]], 'hot'), pen('ed', range(31).map((i) => [x0 + W * i / 30, y0 + deep(i / 30)]), { tone: 'hot' }), p('box', 'pl', { x: neat(x0 + W / 2), y: neat(y0 - 0.14), w: W, h: 0.28, square: true, fill: true, tone: 'ink' }), ...[0.05, 0.18, 0.36, 0.56, 0.78, 1].map((q, i) => { const g = Math.min(1.8, 0.48 / Math.sqrt(q)); return p('arrow', `h${i}`, { x: neat(x0 + W * q), y: y0, x2: neat(x0 + W * q), y2: neat(y0 + g), tone: 'green', thick: true }); }), p('text', 'n1', { x: -1.9, y: 1.4, side: 'right', text: z('箭头：带走热的快慢', 'arrows: how fast heat leaves'), tone: 'green' }), p('text', 'n2', { x: 1.9, y: 0.6, text: z('橙：被烤热的一层', 'orange: the warmed layer'), tone: 'hot' }), p('text', 'n3', { x: 0, y: -1.75, text: z('前头薄，散得快；后头厚，散得慢', 'thin in front: fast; thick behind: slow'), tone: 'ink' }),
                p('read', 'Re', { is: 0, text: 'Re', options: [powers(tidy(Re, 3))] }), p('read', 'Nu', { is: tidy(Nu, 3), text: 'Nu' }), p('read', 'h', { is: tidy(h, 3), text: z('平均传热系数', 'mean coefficient'), unit: 'W/(m²·K)', ask: true }), p('read', 'q', { is: tidy(h * dT, 3), text: z('每平方米带走', 'heat per square metre'), unit: 'W' }),
            ];
        },
    }),
    material({
        name: 'freezing-grains', title: ['凝固：从几颗小晶核，长成一块金属', 'How a metal freezes'], course: 'fluids, heat and materials',
        cue: /凝固|结晶(?:过程|的过程)?(?!水|度|紫|性)|(?:树)?枝晶|晶核|(?:形|成)核(?!反应|武器)|晶粒(?:大小|细化|长大)|过冷度|孕育(?:处理|剂)|solidif|dendrit|nucleation|grain (?:size|growth|refin)|undercooling/i,
        shows: 'a pool of melt where seeds appear, each grows arms its own way until they meet; where they meet are the grain borders. More seeds give smaller grains',
        inputs: { n: num(9, 3, 24, ['晶核个数', 'seeds'], { step: 1 }) }, end: 2,
        parts: ({ n }, z) => {
            const seeds = range(n).map((i) => [-3.1 + 6.2 * ((i * 0.618034 + 0.27) % 1), -1.15 + 2.9 * ((i + 0.5) / n)]), box = [[-3.6, -1.5], [3.6, -1.5], [3.6, 2.1], [-3.6, 2.1]], cells = shares(seeds, box), face = (i) => (i * 47 % 90) * RAD, size = Math.sqrt(26 / n), arm = Math.min(0.75, size * 0.36), tones = ['blue', 'green', 'violet', 'hot'];
            return [
                p('space', 'sheet', { x: [-4, 4], y: [-2.7, 2.4] }), p('box', 'pool', { x: 0, y: 0.3, w: 7.2, h: 3.6, square: true, tone: 'ink', thick: true }), p('box', 'melt', { x: 0, y: 0.3, w: 7.2, h: 3.6, square: true, tone: 'hot', fill: true, hide: 2 }), ...seeds.flatMap(([x, y], i) => [p('dot', `s${i}`, { x: neat(x), y: neat(y), tone: tones[i % 4], hide: 1 }), ...range(4).flatMap((q) => { const a = face(i) + q * Math.PI / 2, [c, s] = [Math.cos(a), Math.sin(a)], more = { tone: tones[i % 4], show: 1, hide: 2 }, at = (u, v) => [x + u * c - v * s, y + u * s + v * c]; return [pen(`a${i}_${q}`, [[x, y], at(arm, 0)], { thick: true, ...more }), pen(`b${i}_${q}`, [at(arm * 0.55 + 0.1, arm * 0.28), at(arm * 0.5, 0), at(arm * 0.55 + 0.1, -arm * 0.28)], more)]; })]), ...cells.flatMap((c, i) => [fillOf(`g${i}`, c, tones[i % 4], { show: 2 })]),
                line(0, 0, -2.2, z('冷到熔点以下，先冒出晶核', 'below melting, seeds appear')), line(1, 0, -2.2, z('各长各的，朝向都不一样', 'each grows its own way')), line(2, 0, -2.2, z('碰到一起，就是晶界', 'where they meet: borders'), true), p('read', 'n', { is: n, text: z('晶粒个数', 'grains'), show: 2 }), p('read', 'how', { is: 0, text: z('冷得快、加点细粉', 'faster cooling or added specks'), options: z('晶核多，晶粒细，更结实', 'more seeds, finer grains, stronger').split('|'), show: 2, ask: true }),
            ];
        },
    }),
    material({
        name: 'fracture-faces', title: ['看断口，猜它是怎么断的', 'Reading a broken surface'], course: 'fluids, heat and materials',
        cue: /断口|(?:韧性|脆性|延性|疲劳|解理|沿晶)断裂|韧窝|贝(?:壳|纹)(?:纹|线)|(?:韧脆|脆性)转变|fracture (?:surface|face)|(?:ductile|brittle|fatigue) (?:fracture|failure)|beach marks|cup.and.cone|dimples/i,
        shows: 'one of three broken bars: necked into a cup and a cone, snapped flat, or eaten by a slow crack that left rings like a shell before the last quick break',
        inputs: { how: { value: 'fatigue', pick: Object.keys(BREAKS) } },
        parts: ({ how }, z) => {
            const own = BREAKS[how], half = (s, edge, tone = 'muted') => fillOf(`h${s}`, [[s * 3.9, 0.9], ...edge.map(([x, y]) => [x, y]), [s * 3.9, -0.5]], tone, { thick: true });
            const set = {
                ductile: () => [half(-1, [[-1.9, 0.9], ...smooth([[-1.9, 0.9], [-1.2, 0.84], [-0.65, 0.62]]).slice(1), [-0.25, 0.68], [-0.55, 0.38], [-0.55, 0.02], [-0.25, -0.28], [-0.65, -0.22], ...smooth([[-0.65, -0.22], [-1.2, -0.44], [-1.9, -0.5]]).slice(1)]), half(1, [[1.9, 0.9], ...smooth([[1.9, 0.9], [1.3, 0.84], [0.8, 0.62]]).slice(1), [0.3, 0.38], [0.3, 0.02], [0.8, -0.22], ...smooth([[0.8, -0.22], [1.3, -0.44], [1.9, -0.5]]).slice(1)]), p('text', 'n1', { x: -1, y: 1.35, text: z('杯', 'cup'), tone: 'hot' }), p('text', 'n2', { x: 1.1, y: 1.35, text: z('锥', 'cone'), tone: 'hot' })],
                brittle: () => { const edge = range(9).map((i) => [(i % 2 ? 0.07 : -0.05), 0.9 - i * 0.175]); return [half(-1, edge.map(([x, y]) => [x - 0.3, y])), half(1, edge.map(([x, y]) => [x + 0.3, y])), ...range(4).map((i) => p('line', `g${i}`, { x: -0.1, y: neat(0.85 - i * 0.42), x2: 0.1, y2: neat(0.7 - i * 0.42), tone: 'hot' })), p('text', 'n1', { x: 0, y: 1.35, text: z('平的', 'flat'), tone: 'hot' })]; },
                fatigue: () => [p('circle', 'c', { x: 0, y: 0.45, r: 1.6, thick: true, tone: 'ink', fill: true }), ...[0.45, 0.85, 1.25, 1.65, 2.05].map((r, i) => { const d = 1.6, a = Math.acos(r / (2 * d)) / RAD; return pen(`r${i}`, sweep(-1.6, 0.45, r, r, -a, a, 20), { tone: 'blue', thick: i === 4 }); }), p('dot', 'o', { x: -1.6, y: 0.45, tone: 'hot' }), p('text', 'n1', { x: -1.75, y: 0.45, side: 'left', text: z('裂纹从这儿起', 'starts here'), tone: 'hot' }), p('text', 'n2', { x: 1.75, y: 1.3, side: 'right', text: z('最后断的', 'last to go'), tone: 'green' }), ...range(9).map((i) => p('dot', `q${i}`, { x: neat(0.72 + (i % 3) * 0.28), y: neat(0 + Math.floor(i / 3) * 0.42 + (i % 2) * 0.12), tone: 'green' }))],
            };
            return [p('space', 'sheet', { x: [-4.4, 4.4], y: [-2.9, 2.3] }), ...set[how](), p('text', 't1', { x: 0, y: -1.7, text: z(own[0], own[1]), tone: 'ink' }), p('text', 't2', { x: 0, y: -2.4, text: z(own[2], own[3]), tone: 'hot' }), p('read', 'w', { is: own[4], text: z('断之前看得出来吗', 'any warning'), options: z('看得出|看不出，更危险', 'yes|no: more dangerous').split('|'), ask: true })];
        },
    }),
    material({
        name: 'sinter-steps', title: ['陶瓷烧结：粉末怎么变成一整块', 'Sintering a ceramic'], course: 'fluids, heat and materials',
        cue: /陶瓷|烧结|气孔率|致密化|粉末冶金|(?:生|素)坯|sinter|ceramic|porosity|powder metallurgy|densif/i,
        shows: 'pressed powder heated below its melting point: the grains touch, necks grow between them, the gaps shrink to small pores; the fewer pores left, the stronger the piece',
        inputs: { pores: num(5, 0, 60, ['最后剩下的气孔', 'pores left'], { step: 1, unit: '%' }), full: num(400, 1, 5000, ['没有气孔时的强度', 'strength with no pores'], { step: 10, unit: 'MPa' }) }, end: 2,
        parts: ({ pores, full }, z) => {
            const grid = (d) => range(3).flatMap((j) => range(j % 2 ? 4 : 5).map((i) => [(i - (j % 2 ? 1.5 : 2)) * d, (1 - j) * d * 0.866 + 0.45])), R = 0.62, near = 1.1, hex = ([x, y], d) => range(6).map((i) => [x + d / Math.sqrt(3) * Math.cos((30 + 60 * i) * RAD), y + d / Math.sqrt(3) * Math.sin((30 + 60 * i) * RAD)]), last = 1.02, hole = Math.min(0.36, 0.05 + 0.055 * Math.sqrt(pores)), c1 = grid(near);
            return [
                p('space', 'sheet', { x: [-4, 4], y: [-2.3, 2.4] }), ...grid(R * 2).map(([x, y], i) => p('circle', `a${i}`, { x: neat(x), y: neat(y), r: R, fill: true, tone: 'blue', hide: 1 })), ...c1.flatMap((q, i) => [p('circle', `b${i}`, { x: neat(q[0]), y: neat(q[1]), r: 0.57, fill: true, tone: 'blue', show: 1, hide: 2 }), ...c1.slice(i + 1).filter((w) => Math.hypot(w[0] - q[0], w[1] - q[1]) < near * 1.05).map((w, j) => { const [mx, my] = [(q[0] + w[0]) / 2, (q[1] + w[1]) / 2], [u, v] = [-(w[1] - q[1]) / near * 0.2, (w[0] - q[0]) / near * 0.2]; return p('line', `k${i}_${j}`, { x: neat(mx - u), y: neat(my - v), x2: neat(mx + u), y2: neat(my + v), tone: 'hot', thick: true, show: 1, hide: 2 }); })]), ...grid(last).flatMap((q, i) => [p('poly', `c${i}`, { points: through(hex(q, last)), fill: true, tone: 'blue', show: 2 })]), ...(pores > 0 ? grid(last).filter((_, i) => i % 3 !== 1).map((q, i) => { const [x, y] = hex(q, last)[1]; return p('circle', `o${i}`, { x: neat(x), y: neat(y), r: neat(hole), tone: 'hot', fill: true, thick: true, show: 2 }); }) : []),
                line(0, 0, -1.9, z('压实的粉末，只是挨着', 'pressed powder just touches')), line(1, 0, -1.9, z('加热，没熔化，长出颈（橙）', 'heated, not melted: necks grow')), line(2, 0, -1.9, z('缝变成小气孔（橙），整体缩小', 'gaps shrink to pores (orange)'), true), p('read', 'den', { is: tidy(100 - pores), text: z('相对密度', 'relative density'), unit: '%', show: 2 }), p('read', 's', { is: tidy(full * Math.exp(-5 * pores / 100), 3), text: z('强度大约 σ₀e^(−5P)', 'strength about σ₀e^(−5P)'), unit: 'MPa', show: 2, ask: true }),
            ];
        },
    }),
    material({
        name: 'fibre-mix', title: ['复合材料：顺着纤维拉很硬，横着拉就不行', 'Fibres in a matrix'], course: 'fluids, heat and materials',
        cue: /复合材料|(?:碳|玻璃|玻)(?:纤维|纤)|纤维(?:增强|体积)|混合(?:法则|定律)|玻璃钢|composite (?:material|stiffness)|fib(?:re|er).?(?:reinforced|composite|volume)|rule of mixtures|carbon fib/i,
        shows: 'stiffness against the share of fibre, pulled along the fibres and pulled across them: along, the two simply add by share; across, the soft glue decides until there is very little of it',
        inputs: { Ef: num(230, 0.01, 2000, ['纤维的模量', 'fibre modulus'], { step: 10, unit: 'GPa' }), Em: num(3.5, 0.0001, 2000, ['基体的模量', 'matrix modulus'], { step: 0.5, unit: 'GPa' }), V: num(0.6, 0, 1, ['纤维占多少', 'share of fibre'], { step: 0.05 }) },
        parts: ({ Ef, Em, V }, z) => {
            const along = (x) => Ef * x + Em * (1 - x), across = (x) => 1 / (x / Ef + (1 - x) / Em), top = Math.max(Ef, Em), ys = (f) => range(81).map((i) => [i / 80, f(i / 80)]);
            return [
                p('axes', 'plane', { x: [0, 1.12], y: [0, neat(top * 1.15)], xLabel: z('纤维占比', 'fibre share'), yLabel: 'E / GPa' }), pen('a', ys(along), { tone: 'hot', thick: true }), pen('b', ys(across), { tone: 'blue', thick: true }), p('line', 'dn', { x: V, y: 0, x2: V, y2: neat(Math.max(along(V), across(V))), tone: 'muted', dash: true }), p('dot', 'A', { x: V, y: neat(along(V)), tone: 'hot' }), p('dot', 'B', { x: V, y: neat(across(V)), tone: 'blue' }), p('text', 'an', { x: 0.36, y: neat(along(0.36) + top * 0.1), side: 'left', text: z('顺着拉', 'along'), tone: 'hot' }), p('text', 'bn', { x: 0.3, y: neat(across(0.3) + top * 0.07), text: z('横着拉', 'across'), tone: 'blue' }),
                p('read', 'E1', { is: tidy(along(V)), text: z('顺着', 'along'), unit: 'GPa', ask: true }), p('read', 'E2', { is: tidy(across(V)), text: z('横着', 'across'), unit: 'GPa' }), p('read', 'k', { is: tidy(along(V) / across(V), 3), text: z('差几倍', 'ratio') }),
            ];
        },
    }),
    material({
        name: 'rust-kinds', title: ['腐蚀的几种样子', 'Kinds of corrosion'], course: 'fluids, heat and materials',
        cue: /腐蚀(?:的)?(?:种类|类型|形式|形态)|点蚀|孔蚀|(?:缝隙|应力|晶间|均匀|电偶|局部)腐蚀|(?<!金属|钢铁|电化学|吸氧|析氢|的)腐蚀(?!性|品)|pitting|(?:crevice|stress|intergranular|uniform) corrosion|types? of corrosion|corrosion types/i,
        shows: 'one way a wet metal is eaten: evenly, in a deep pit, inside a gap, where two metals touch, or as a crack while it is pulled',
        inputs: { how: { value: 'pits', pick: Object.keys(RUSTS) } },
        parts: ({ how }, z) => {
            const own = RUSTS[how], metal = (pts, id = 'm', tone = 'muted') => fillOf(id, pts, tone, { thick: true }), water = p('box', 'w', { x: 0, y: 1.1, w: 7.4, h: 1.6, square: true, fill: true, tone: 'blue' }), eaten = (id, pts) => pen(id, pts, { tone: 'hot', thick: true });
            const set = {
                even: () => [water, metal([[-3.7, 0], [3.7, 0], [3.7, -1], [-3.7, -1]]), p('line', 'old', { x: -3.7, y: 0.3, x2: 3.7, y2: 0.3, tone: 'muted', dash: true }), eaten('e', [[-3.7, 0], [3.7, 0]]), ...[-2.4, 0, 2.4].map((x, i) => p('arrow', `a${i}`, { x, y: 0.3, x2: x, y2: 0.04, tone: 'hot' }))],
                pits: () => [water, metal([[-3.7, 0.3], [-0.25, 0.3], ...smooth([[-0.25, 0.3], [-0.6, -0.15], [-0.35, -0.7], [0, -0.85], [0.35, -0.7], [0.6, -0.15], [0.25, 0.3]]), [3.7, 0.3], [3.7, -1], [-3.7, -1]]), eaten('e', smooth([[-0.25, 0.3], [-0.6, -0.15], [-0.35, -0.7], [0, -0.85], [0.35, -0.7], [0.6, -0.15], [0.25, 0.3]])), ...[[-3.7, -0.25], [0.25, 3.7]].map(([a, b], i) => p('line', `f${i}`, { x: a, y: 0.36, x2: b, y2: 0.36, tone: 'green', thick: true })), p('text', 'fn', { x: 2.3, y: 0.7, text: z('保护膜', 'film'), tone: 'green' })],
                crevice: () => [water, metal([[-3.7, 0.3], [-1.3, 0.3], ...smooth([[-1.3, 0.3], [-0.7, 0.05], [0.2, 0], [0.9, 0.08], [1.3, 0.3]]), [3.7, 0.3], [3.7, -1], [-3.7, -1]]), metal([[-1.5, 0.42], [1.5, 0.42], [1.5, 1], [-1.5, 1]], 'n', 'ink'), eaten('e', smooth([[-1.3, 0.3], [-0.7, 0.05], [0.2, 0], [0.9, 0.08], [1.3, 0.3]])), p('text', 'o', { x: -2.6, y: 1.2, text: z('氧多', 'oxygen'), tone: 'blue' }), p('text', 'n2', { x: 0, y: 0.72, text: z('垫片', 'washer'), tone: 'ink' })],
                'two metals': () => [water, metal([[-3.7, 0.3], [-1, 0.3], ...smooth([[-1, 0.3], [-0.45, 0], [0, -0.45]]), [0, -1], [-3.7, -1]]), metal([[0, 0.3], [3.7, 0.3], [3.7, -1], [0, -1]], 'n', 'green'), eaten('e', smooth([[-1, 0.3], [-0.45, 0], [0, -0.45]])), p('text', 'a', { x: -2.2, y: -0.4, text: z('活泼的', 'active'), tone: 'hot' }), p('text', 'b', { x: 1.9, y: -0.4, text: z('不活泼的', 'noble'), tone: 'green' }), p('arrow', 'el', { x: -0.9, y: -0.75, x2: 0.9, y2: -0.75, tone: 'ink' }), p('text', 'en', { x: 1.2, y: -0.75, text: 'e⁻', tone: 'ink' })],
                stress: () => [water, metal([[-3.7, 0.3], [-0.08, 0.3], [0, -0.25], [0.08, 0.3], [3.7, 0.3], [3.7, -1], [-3.7, -1]]), eaten('e', [[0, 0.3], [0.03, -0.15], [-0.12, -0.4], [0.06, -0.62], [-0.04, -0.85]]), eaten('e2', [[-0.12, -0.4], [-0.35, -0.6]]), eaten('e3', [[0.03, -0.15], [0.28, -0.35]]), p('arrow', 'l', { x: -2.6, y: -0.4, x2: -3.5, y2: -0.4, tone: 'green', thick: true }), p('arrow', 'r', { x: 2.6, y: -0.4, x2: 3.5, y2: -0.4, tone: 'green', thick: true }), p('text', 'ln', { x: 1.9, y: -0.4, text: z('拉着', 'pulled'), tone: 'green' })],
            };
            return [p('space', 'sheet', { x: [-4.2, 4.2], y: [-2.9, 2.1] }), ...set[how](), p('text', 't1', { x: 0, y: -1.6, text: z(own[0], own[1]), tone: 'ink' }), p('text', 't2', { x: 0, y: -2.35, text: z(own[2], own[3]), tone: 'hot' }), p('read', 'see', { is: how === 'even' ? 0 : 1, text: z('从外面看得出多严重吗', 'can you judge it from outside'), options: z('看得出|看不出', 'yes|no').split('|'), ask: true })];
        },
    }),
    material({
        name: 'stop-the-slip', title: ['金属怎么变强：给位错挡路', 'Four ways to strengthen a metal'], course: 'fluids, heat and materials',
        cue: /(?:细晶|固溶|弥散|沉淀|第二相|位错|形变|应变|时效)(?:强化|硬化)|强化(?:机制|机理|方式)|加工硬化|霍尔.?佩奇|hall.?petch|strengthening mechanism|(?:work|strain|solid.solution|precipitation|age) (?:hardening|strengthening)|grain refinement/i,
        shows: 'a slip line (the upside-down T) running through the metal and one thing in its way: grain borders, odd atoms, other slips, or hard specks; with grain size given, the strength follows',
        inputs: { how: { value: 'grains', pick: Object.keys(STOPS) }, d: num(20, 0.01, 1e4, ['晶粒大小', 'grain size'], { step: 5, unit: 'µm', opt: true, unsaid: 20, need: (v) => v.how === 'grains' }), s0: num(70, 0, 5000, ['单晶时的强度', 'strength with no borders'], { step: 10, unit: 'MPa', opt: true, unsaid: 70, need: (v) => v.how === 'grains' }), ky: num(23, 0.001, 500, ['霍尔－佩奇系数', 'Hall–Petch constant'], { step: 1, unit: 'MPa·mm½', opt: true, unsaid: 23, need: (v) => v.how === 'grains' }) },
        parts: ({ how, d, s0, ky }, z) => {
            const own = STOPS[how], slip = (id, x, y, tone = 'hot') => [p('line', `${id}a`, { x: neat(x - 0.2), y, x2: neat(x + 0.2), y2: y, tone, thick: true }), p('line', `${id}b`, { x, y, x2: x, y2: neat(y + 0.34), tone, thick: true })], go = (x, x2, y = 0.45) => p('arrow', 'go', { x, y, x2, y2: y, tone: 'hot' }), s = s0 + ky / Math.sqrt(d / 1000), seeds = [[-2.9, 0.4], [-1.3, 1.3], [-1.1, -0.5], [0.5, 0.5], [2, 1.4], [2.1, -0.4], [3.3, 0.6]], box = [[-3.8, -1], [3.8, -1], [3.8, 1.9], [-3.8, 1.9]];
            const set = {
                grains: () => [...shares(seeds, box).map((c, i) => fillOf(`g${i}`, c, ['blue', 'muted', 'green', 'violet'][i % 4])), ...[-0.9, -0.55, -0.2].flatMap((x, i) => slip(`s${i}`, x + 0.05, 0.45)), ...slip('s3', -1.5, 0.45)],
                solute: () => [...range(4).flatMap((j) => range(9).map((i) => { const odd = i === 5 && j === 1, big = i === 2 && j === 2; return p('circle', `c${i}_${j}`, { x: neat(-3.2 + i * 0.8), y: neat(-0.75 + j * 0.8), r: odd ? 0.44 : big ? 0.2 : 0.32, fill: true, tone: odd || big ? 'green' : 'blue', thick: odd || big }); })), ...slip('s', -1.2, 0.34), go(-0.85, 0, 0.45)],
                tangles: () => [...[[-2.6, 0.2, -2, 1.5], [-1.9, -0.6, -0.6, 1.2], [-0.9, 1.4, 0.8, -0.4], [0.3, -0.6, 1.4, 1.5], [1.2, 0.4, 2.9, 1], [-3.2, 0.9, -0.2, 0.3], [0, 1, 3.1, -0.2]].map(([x, y, x2, y2], i) => curvy(`t${i}`, [[x, y], [(x + x2) / 2 + 0.25, (y + y2) / 2 + 0.3], [x2, y2]], { tone: 'violet', thick: true })), ...slip('s', -3.3, 0.35), p('box', 'bx', { x: 0, y: 0.45, w: 7.6, h: 2.9, square: true, tone: 'muted' })],
                particles: () => [...[-0.35, 0.95, 2.25].map((y, i) => p('circle', `q${i}`, { x: 0, y: neat(y - 0.45), r: 0.3, fill: true, thick: true, tone: 'green' })), ...[-2.4, -1.2].map((x, i) => p('line', `l${i}`, { x, y: -1, x2: x, y2: 2.1, tone: 'hot', dash: i === 0 })), curvy('bow', [[0, -1], [0.75, -0.95], [0.3, -0.8], [0.25, -0.35], [1.15, -0.15], [0.3, 0.2], [0.25, 0.8], [1.15, 1.15], [0.3, 1.5], [0.25, 2.1]], { tone: 'hot', thick: true }), p('line', 'l9', { x: 2.5, y: -1, x2: 2.5, y2: 2.1, tone: 'hot' }), p('arrow', 'go', { x: -2.1, y: 0.55, x2: -1.45, y2: 0.55, tone: 'hot' }), p('text', 'n', { x: -1.8, y: -1, side: 'center', text: z('位错线', 'slip line'), tone: 'hot' })],
            };
            return [p('space', 'sheet', { x: [-4.2, 4.2], y: [-3, 2.3] }), ...set[how](), p('text', 't1', { x: 0, y: -1.75, text: z(own[0], own[1]), tone: 'ink' }), p('text', 't2', { x: 0, y: -2.45, text: z(own[2], own[3]), tone: 'hot' }), ...(how === 'grains' ? [p('read', 's', { is: tidy(s), text: z('屈服强度 σ₀+k/√d', 'yield σ₀+k/√d'), unit: 'MPa', ask: true }), p('read', 'q', { is: tidy(s0 + ky / Math.sqrt(d / 4000)), text: z('晶粒再小到四分之一', 'grains a quarter the size'), unit: 'MPa' })] : [p('read', 'why', { is: 0, text: z('都是为了', 'all of them'), options: z('让位错走不动', 'keep slips from moving').split('|'), ask: true })])];
        },
    }),
];
//# sourceMappingURL=kit-flows.js.map