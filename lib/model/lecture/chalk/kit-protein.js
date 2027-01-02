/** 蛋白质：怎么卷、怎么叠、怎么散开、怎么干活、怎么分出来：二级结构、三四级、变性、活性中心、别构、离子泵、纯化表、蛋白胶、免疫印迹。 */
import { line, neat, num, p, range, said, through } from './kit-parts.js';
import { curvy, only, oval, pen, sweep, tidy } from './kit-sketch.js';
import { material } from './kit-types.js';
const nums = (text) => text.trim().split(/[\s,，]+/).map(Number);
/** 希尔方程：占满了多少。 */
export const hill = (S, K, h) => (S <= 0 ? 0 : 1 / (1 + (K / S) ** h));
/** 两态解折叠：温度 T 时还有多少是折好的，dH 以 kJ/mol 计。 */
export const folded = (T, Tm, dH) => 1 / (1 + Math.exp(-dH * 1000 / 8.314 * (1 / (T + 273.15) - 1 / (Tm + 273.15))));
const readStep = (text) => { const m = /^\s*(.+?)\s+(\d*\.?\d+)\s+(\d*\.?\d+)\s*$/.exec(text); return m && Number(m[2]) > 0 ? { name: m[1], mg: Number(m[2]), U: Number(m[3]) } : undefined; };
const readLane = (text) => { const [a, b] = text.split(/[:：]/); if (b === undefined)
    return undefined; const kDa = b.trim() ? nums(b) : []; return kDa.every((v) => v > 0) ? { name: a.trim(), kDa } : undefined; };
/** 维持三级结构的几样力。 */
const HOLDS = { disulfide: ['二硫键', 'disulfide', '两个 Cys 的 S 连成共价键，最牢', 'two Cys joined by S–S: the strongest'], hydrophobic: ['疏水作用', 'hydrophobic', '怕水的侧链挤到里面：主要的劲', 'oily side chains hide inside: the main drive'], ionic: ['盐键', 'salt bridge', '一正一负的侧链互相吸', 'a plus and a minus attract'], hydrogen: ['氢键', 'hydrogen bond', '一个个弱，多了就稳', 'each one weak, together steady'] };
export const PROTEIN = [
    material({
        name: 'peptide-fold', title: ['二级结构：α 螺旋和 β 折叠', 'Alpha helix and beta sheet'], course: 'biochemistry',
        cue: /二级结构|(?:α|阿尔法|a)[-–]?\s*螺旋|(?:β|贝塔)[-–]?\s*(?:折叠|片层|转角)|肽键(?:平面|的)?|(?:alpha|α)[- ]?heli(?:x|ces)|(?:beta|β)[- ]?(?:sheet|strand|turn|pleated)|secondary structure|peptide (?:bond|plane)/i,
        shows: 'the backbone of a chain coiled up, each C=O tied to the N–H four places further on, or stretched out in strands tied to their neighbours; with its length',
        inputs: { fold: { value: 'helix', pick: ['helix', 'sheet'] }, n: num(18, 4, 200, ['这段有几个氨基酸', 'amino acids in it'], { step: 1 }) }, end: 1,
        parts: ({ fold, n: many }, z) => {
            const n = Math.round(many), coil = fold === 'helix', turns = 4.5, wave = range(91).map((i) => { const t = i / 90 * turns * 2 * Math.PI; return [-3.1 + 6.2 * i / 90 + 0.48 * Math.sin(t), 0.2 + 0.85 * Math.cos(t)]; }), rows = [1.1, 0.1, -0.9], zig = (y, s) => range(13).map((i) => [-3.3 + i * 0.55, y + (i % 2 ? 0.17 : -0.17) * s]), back = (i) => { const k = Math.min(90, Math.round(i * 90 / 16.2)); return wave[k]; };
            return [
                p('space', 'sheet', { x: [-4, 4], y: [-2.4, 1.8] }), ...(coil ? [...range(18).map((i) => pen(`h${i}`, wave.slice(i * 5, i * 5 + 6), { tone: 'blue', ...(i % 4 < 2 ? { thick: true } : { thin: true }) })), ...range(13).map((i) => p('dot', `r${i}`, { x: neat(back(i)[0]), y: neat(back(i)[1]), tone: 'ink' })), ...[1, 3, 5, 7, 9].map((i) => p('line', `hb${i}`, { x: neat(back(i)[0]), y: neat(back(i)[1]), x2: neat(back(i + 4)[0]), y2: neat(back(i + 4)[1]), tone: 'hot', dash: true, show: 1 }))]
                    : [...rows.flatMap((y, k) => [pen(`s${k}`, zig(y, 1), { tone: k % 2 ? 'violet' : 'blue', thick: true }), p('arrow', `e${k}`, k % 2 ? { x: -3.3, y: neat(y - 0.17), x2: -3.75, y2: neat(y), tone: 'violet', thick: true } : { x: 3.3, y: neat(y - 0.17), x2: 3.75, y2: neat(y), tone: 'blue', thick: true })]), ...[0, 1].flatMap((k) => range(6).map((i) => p('line', `hb${k}_${i}`, { x: neat(-2.75 + i * 1.1), y: neat(rows[k] + 0.17), x2: neat(-2.75 + i * 1.1), y2: neat(rows[k + 1] + 0.17), tone: 'hot', dash: true, show: 1 })))]),
                line(0, 0, -2, coil ? z('主链绕成弹簧，侧链全朝外', 'the backbone coils, side chains point out') : z('几段拉直，一正一反并排', 'stretched strands side by side')), line(1, 0, -2, coil ? z('橙：第 i 个的 C=O 拉着第 i+4 个的 N–H', 'orange: C=O of i to N–H of i+4') : z('橙：氢键在相邻的两段之间', 'orange: hydrogen bonds between strands'), true), p('read', 'L', { is: tidy(n * (coil ? 0.15 : 0.34), 3), text: z(`${n} 个排起来长`, `${n} of them, length`), unit: 'nm', show: 1, ask: true }), ...(coil ? [p('read', 'turn', { is: tidy(n / 3.6, 3), text: z('转几圈', 'turns'), show: 1 }), p('read', 'H', { is: Math.max(0, n - 4), text: z('螺旋里几个氢键', 'hydrogen bonds in it'), show: 1 })] : []), p('read', 'pep', { is: n - 1, text: z('几个肽键', 'peptide bonds') }),
            ];
        },
    }),
    material({
        name: 'protein-levels', title: ['三级和四级结构：靠什么叠成一团', 'Tertiary and quaternary structure'], course: 'biochemistry',
        cue: /(?:三|四|高)级结构|亚基|二硫键|(?:蛋白质|多肽).{0,8}(?:折叠|空间(?:结构|构象))|疏水(?:作用|核心)|血红蛋白.{0,8}(?:结构|亚基|四聚)|tertiary|quaternary|subunit|disulfide|protein folding|hydrophobic core/i,
        shows: 'one chain folded into a ball, held in four ways: a sulfur bridge, oily groups hidden inside, a plus beside a minus, hydrogen bonds; then several balls joined into one protein',
        inputs: { look: { value: 'hydrophobic', pick: Object.keys(HOLDS) }, units: num(4, 1, 6, ['几个亚基', 'subunits'], { step: 1, opt: true, unsaid: 1 }) }, end: ({ units }) => (Math.round(units) > 1 ? 2 : 1),
        parts: ({ look, units }, z) => {
            const n = Math.round(units), last = n > 1 ? 2 : 1, keep = n > 1 ? { hide: 2 } : {}, [cn, en, wcn, wen] = HOLDS[look], chain = [[-2.1, 1.2], [-1.2, 1.35], [-0.4, 0.9], [0.5, 1.4], [1.5, 1.05], [1.75, 0.2], [0.9, 0.15], [0.2, 0.35], [-0.7, 0.2], [-1.5, 0.35], [-1.85, -0.5], [-1.1, -1], [-0.2, -0.6], [0.6, -1.15], [1.5, -0.85], [2.2, -1.2]];
            const tags = [['disulfide', [1.9, 0.05], [2.35, 0.3], 'right'], ['hydrophobic', [-0.15, -0.1], [2.35, -0.55], 'right'], ['ionic', [-1.45, 0.85], [-2.35, 0.5], 'left'], ['hydrogen', [0.45, 0.8], [2.35, 1.2], 'right']];
            return [
                p('space', 'sheet', { x: [-4.4, 4.5], y: [-2.5, 1.8] }), curvy('c', chain, { tone: 'blue', thick: true, ...keep }), p('text', 'N', { x: -2.35, y: 1.3, text: 'N', tone: 'muted', ...keep }), p('text', 'C', { x: 2.45, y: -1.3, text: 'C', tone: 'muted', ...keep }), ...tags.flatMap(([key, a, t, side]) => { const hot = key === look ? 'hot' : 'muted', w = HOLDS[key]; return [...(key === 'hydrophobic' ? [oval('hp', -0.15, -0.12, 0.62, 0.42, { fill: true, tone: key === look ? 'hot' : 'muted', ...keep })] : key === 'disulfide' ? [p('line', 'ss', { x: 1.72, y: 0.15, x2: 1.5, y2: -0.82, tone: hot, thick: true, ...keep })] : key === 'ionic' ? [p('text', 'pl', { x: -1.5, y: 0.62, text: '+', big: true, tone: hot, ...keep }), p('text', 'mi', { x: -1.2, y: 1.08, text: '−', big: true, tone: hot, ...keep })] : [p('line', 'hy', { x: 0.5, y: 1.35, x2: 0.45, y2: 0.35, tone: hot, dash: true, thick: true, ...keep })]), p('line', `l${key}`, { x: t[0], y: t[1], x2: a[0], y2: a[1], tone: hot, thin: true, ...keep }), p('text', `t${key}`, { x: neat(t[0] + (side === 'left' ? -0.08 : 0.08)), y: t[1], side, text: z(w[0], w[1]), tone: hot === 'hot' ? 'hot' : 'ink', ...keep })]; }),
                ...(n > 1 ? range(n).map((i) => { const a = (n === 4 ? 45 : 90) + 360 * i / n, r = n === 2 ? 0.85 : 1.02, x = neat(r * Math.cos(a * Math.PI / 180)), y = neat(r * Math.sin(a * Math.PI / 180) - 0.05), R = n === 2 ? 0.82 : Math.min(0.82, 1.02 * Math.sin(Math.PI / n) + 0.1); return p('circle', `u${i}`, { x: n === 2 ? y : x, y: n === 2 ? 0 : y, r: neat(R), fill: true, tone: i % 2 ? 'blue' : 'hot', show: 2 }); }) : []),
                line(0, 0, -2.1, z('一条链自己叠成一团：三级结构', 'one chain folds into a ball: tertiary')), line(1, 0, -2.1, z(`${cn}：${wcn}`, `${en}: ${wen}`), last === 1), ...(n > 1 ? [line(2, 0, -2.1, z(`${n} 个亚基拼起来：四级结构`, `${n} subunits together: quaternary`), true)] : []), p('read', 'bond', { is: look === 'disulfide' ? 0 : 1, text: z('它是共价键吗', 'is it covalent'), options: z('是|不是', 'yes|no').split('|'), show: 1, ask: true }),
            ];
        },
    }),
    material({
        name: 'protein-melt', title: ['蛋白质变性：一过某个温度就散了', 'A protein unfolds'], course: 'biochemistry',
        cue: /(?:蛋白(?:质)?|酶|空间结构).{0,8}(?:变性|失活|解折叠)|(?<!DNA)(?<!核酸)变性(?:温度|作用|剂|因素)|复性|熔解温度|尿素.{0,6}(?:变性|蛋白)|denatur(?:e|ation)|unfold(?:ing|ed)|melting temperature.{0,16}protein|renatur/i,
        shows: 'the share still folded against temperature: nearly flat, then a steep drop within a few degrees; the chain is still whole, only its shape is gone',
        inputs: { Tm: num(55, 20, 110, ['一半散开的温度', 'half unfolded at'], { step: 1, unit: '℃' }), dH: num(400, 50, 1500, ['散开要的热', 'heat to unfold'], { step: 10, unit: 'kJ/mol', opt: true, unsaid: 400 }), T: num(60, 0, 120, ['现在的温度', 'temperature now'], { step: 1, unit: '℃' }) },
        parts: ({ Tm, dH, T }, z) => {
            const lo = Math.max(0, Math.min(T, Tm) - 25), hi = Math.max(T, Tm) + 20, f = folded(T, Tm, dH), fx = neat(lo + (hi - lo) * 0.1), ux = neat(lo + (hi - lo) * 0.8), w = (hi - lo) / 9;
            return [
                p('axes', 'plane', { x: [neat(lo), neat(hi)], y: [0, 125], xLabel: '℃', yLabel: z('还折着的 / %', 'still folded / %') }), pen('c', range(81).map((i) => { const t = lo + (hi - lo) * i / 80; return [t, 100 * folded(t, Tm, dH)]; }), { tone: 'blue', thick: true }), p('line', 'm', { x: Tm, y: 0, x2: Tm, y2: 50, tone: 'muted', dash: true }), p('text', 'mn', { x: neat(Tm - 0.15 * w), y: 9, side: 'left', text: `Tm ${said(Tm)}`, tone: 'muted' }), p('dot', 'now', { x: T, y: tidy(100 * f), tone: 'hot' }),
                p('poly', 'ball', { points: blobPts(fx + w * 0.5, 62, w * 0.72, 13), tone: 'green', fill: true }), p('text', 'bn', { x: neat(fx + w * 0.5), y: 40, text: z('折着', 'folded'), tone: 'green' }), curvy('open', [[ux - w, 70], [ux - 0.5 * w, 88], [ux, 66], [ux + 0.5 * w, 84], [ux + w, 72]], { tone: 'green', thick: true }), p('text', 'on', { x: ux, y: 51, text: z('散开', 'unfolded'), tone: 'green' }),
                p('read', 'f', { is: tidy(100 * f, 3), text: z(`${said(T)} ℃ 还折着的`, `folded at ${said(T)} ℃`), unit: '%', ask: true }), p('read', 'chain', { is: 1, text: z('肽键断了吗', 'is the chain cut'), options: z('断了|没断', 'yes|no').split('|') }),
            ];
        },
    }),
    material({
        name: 'active-site', title: ['酶的活性中心：对得上才干活', 'The active site of an enzyme'], course: 'biochemistry',
        cue: /活性(?:中心|部位|位点)|诱导契合|锁(?:和|与)钥匙|酶(?:的)?(?:专一性|特异性|底物复合物)|酶.{0,8}(?:怎么|如何)(?:催化|起作用)|active site|induced fit|lock and key|enzyme[–-]substrate|enzyme specificity/i,
        shows: 'an enzyme with a hollow: the right substrate settles in, the hollow closes on it, and two products leave; a look-alike only blocks the hollow, another sits elsewhere and bends it',
        inputs: { who: { value: 'substrate', pick: ['substrate', 'competitive inhibitor', 'noncompetitive inhibitor'] } }, end: 2,
        parts: ({ who }, z) => {
            const good = who === 'substrate', comp = who.startsWith('comp'), body = (id, tight, bent, more) => p('poly', id, { points: bodyPts(tight, bent), fill: true, tone: 'blue', ...more }), sub = (id, x, y, more, tone = 'hot', fake = false) => [p('box', `${id}a`, { x: neat(x - 0.3), y, w: 0.6, h: 0.55, square: true, fill: true, tone, ...more }), ...(fake ? [p('circle', `${id}c`, { x: neat(x + 0.3), y, r: 0.28, fill: true, tone, ...more })] : [p('box', `${id}b`, { x: neat(x + 0.3), y, w: 0.6, h: 0.55, square: true, fill: true, tone: 'green', ...more })])], first = only(0, 2), mid = only(1, 2);
            return [
                p('space', 'sheet', { x: [-3.6, 3.6], y: [-3, 2.6] }), body('e0', false, false, first), ...(good ? [...sub('s0', 0, 1.9, first), body('e1', true, false, mid), ...sub('s1', 0, 0.35, mid), body('e2', false, false, { show: 2 }), p('box', 'pa', { x: -1.35, y: 1.9, w: 0.6, h: 0.55, square: true, fill: true, tone: 'hot', show: 2 }), p('box', 'pb', { x: 1.35, y: 1.9, w: 0.6, h: 0.55, square: true, fill: true, tone: 'green', show: 2 }), p('arrow', 'ga', { x: -0.3, y: 0.7, x2: -1.1, y2: 1.5, tone: 'hot', show: 2 }), p('arrow', 'gb', { x: 0.3, y: 0.7, x2: 1.1, y2: 1.5, tone: 'green', show: 2 })] : comp ? [...sub('i0', 0, 1.9, first, 'violet', true), body('e1', false, false, { show: 1 }), ...sub('i1', 0, 0.35, { show: 1 }, 'violet', true), ...sub('s2', 0, 1.9, { show: 2 })] : [p('circle', 'i0', { x: 2.9, y: -0.9, r: 0.35, fill: true, tone: 'violet', ...first }), body('e1', false, true, { show: 1 }), p('circle', 'i1', { x: 1.75, y: -0.9, r: 0.35, fill: true, tone: 'violet', show: 1 }), ...sub('s2', 0, 1.9, { show: 2 })]), p('text', 'en', { x: -0.3, y: -1.1, text: z('酶', 'enzyme'), tone: 'blue' }),
                line(0, 0, -2.65, good ? z('凹进去的那块就是活性中心', 'the hollow is the active site') : comp ? z('它长得像底物', 'it looks like the substrate') : z('它不去凹槽，去别处', 'it goes somewhere else on the enzyme')), line(1, 0, -2.65, good ? z('一进来，酶就收紧抱住它', 'the enzyme closes round it') : comp ? z('占住了凹槽', 'it sits in the hollow') : z('坐下以后，凹槽变形了', 'once there, the hollow is bent')), line(2, 0, -2.65, good ? z('变成产物走掉，酶还是原样', 'products leave, the enzyme is unchanged') : comp ? z('多加底物能把它挤走', 'more substrate can push it out') : z('底物再多也没用', 'more substrate does not help'), true), ...(good ? [p('read', 'used', { is: 1, text: z('酶用掉了吗', 'is it used up'), options: z('用掉了|没有', 'yes|no').split('|'), show: 2, ask: true })] : [p('read', 'Km', { is: comp ? 0 : 1, text: 'Km', options: z('变大|不变', 'larger|unchanged').split('|'), show: 2, ask: true }), p('read', 'V', { is: comp ? 1 : 0, text: 'Vmax', options: z('变小|不变', 'smaller|unchanged').split('|'), show: 2 })]),
            ];
        },
    }),
    material({
        name: 'allosteric-curve', title: ['别构调节：S 形曲线往左往右挪', 'Allosteric control'], course: 'biochemistry',
        cue: /别构|变构|协同(?:效应|结合)|希尔(?:系数|方程)|S\s*形(?:动力学|曲线)|氧(?:解离|合)曲线|波尔效应|(?:2,3-)?BPG|磷酸果糖激酶.{0,8}(?:调节|ATP|AMP)|alloster|cooperativ|hill (?:coefficient|equation)|sigmoid(?:al)? (?:kinetics|binding)|oxygen dissociation|bohr effect/i,
        shows: 'the share at work against concentration: an S, because one filled place makes the next easier; a helper slides it left, a brake slides it right, and a small change does a lot',
        inputs: { K: num(5, 0.001, 1e6, ['一半时的浓度', 'half full at'], { step: 0.5 }), h: num(2.8, 1, 8, ['希尔系数', 'Hill coefficient'], { step: 0.1 }), helper: { value: 'brake', pick: ['none', 'helper', 'brake'] }, factor: num(2, 1.1, 100, ['K 变成几倍', 'K changes by'], { step: 0.1, opt: true, unsaid: 2 }), S: num(5, 0, 1e6, ['现在的浓度', 'concentration now'], { step: 0.5 }) },
        parts: ({ K, h, helper, factor, S }, z) => {
            const K2 = helper === 'brake' ? K * factor : helper === 'helper' ? K / factor : K, top = Math.max(K, K2, S / 1.5) * 2.6, curve = (id, k, more) => pen(id, range(81).map((i) => [top * i / 80, 100 * hill(top * i / 80, k, h)]), { thick: true, ...more }), a = hill(S, K, h), b = hill(S, K2, h);
            return [
                p('axes', 'plane', { x: [0, neat(top * 1.08)], y: [0, 120], xLabel: z('浓度', 'concentration'), yLabel: z('在工作的 / %', 'at work / %') }), curve('c', K, { tone: 'blue' }), ...(helper === 'none' ? [pen('mm', range(61).map((i) => [top * i / 60, 100 * hill(top * i / 60, K, 1)]), { tone: 'muted', dash: true }), p('text', 'mn', { x: neat(top * 0.9), y: neat(100 * hill(top * 0.9, K, 1) - 9), text: z('不协同', 'h = 1'), tone: 'muted' })] : [curve('d', K2, { tone: 'hot' }), p('text', 'dn', { x: neat(top * (helper === 'brake' ? 0.72 : 0.2)), y: neat(100 * hill(top * (helper === 'brake' ? 0.72 : 0.2), K2, h) + (helper === 'brake' ? -14 : 12)), text: helper === 'brake' ? z('有抑制剂', 'with a brake') : z('有激活剂', 'with a helper'), tone: 'hot' })]), p('line', 'sl', { x: S, y: 0, x2: S, y2: tidy(100 * Math.max(a, b)), tone: 'muted', dash: true }), p('dot', 'p1', { x: S, y: tidy(100 * a), tone: 'blue' }), ...(helper === 'none' ? [] : [p('dot', 'p2', { x: S, y: tidy(100 * b), tone: 'hot' })]),
                p('read', 'a', { is: tidy(100 * a, 3), text: z(`浓度 ${said(S)} 时`, `at ${said(S)}`), unit: '%', ...(helper === 'none' ? { ask: true } : {}) }), ...(helper === 'none' ? [] : [p('read', 'b', { is: tidy(100 * b, 3), text: helper === 'brake' ? z('加了抑制剂', 'with the brake') : z('加了激活剂', 'with the helper'), unit: '%', ask: true })]), p('read', 'x', { is: tidy(81 ** (1 / h), 3), text: z('10% 到 90% 要浓几倍', '10 % to 90 % takes ×') }),
            ];
        },
    }),
    material({
        name: 'pump-cycle', title: ['钠钾泵：一个 ATP，搬出 3 个、搬进 2 个', 'The sodium–potassium pump'], course: 'biochemistry',
        cue: /钠钾(?:泵|ATP\s*酶)|Na[⁺+]?\s*[,，/–-]?\s*K[⁺+]?\s*[-–]?\s*(?:泵|ATP)|膜?转运蛋白|离子泵|载体.{0,6}(?:变构|翻转)|sodium[–-]potassium pump|Na\+?\/K\+?[- ]ATPase|ion pump|transport protein|carrier protein cycle/i,
        shows: 'the pump across the membrane: three Na⁺ sit down inside, ATP turns it over, they leave outside, two K⁺ take their place and it turns back',
        inputs: { turns: num(100, 1, 1e6, ['转了多少圈', 'turns'], { step: 1, opt: true, unsaid: 1 }) }, end: 3,
        parts: ({ turns }, z) => {
            const last = 3, open = (id, up, more) => [pen(`${id}l`, [[-0.95, -1.1], [-0.95, 1.1], [up ? -0.55 : -0.15, 1.1], [up ? -0.15 : -0.55, -1.1], [-0.95, -1.1]], { tone: 'violet', thick: true, ...more }), pen(`${id}r`, [[0.95, -1.1], [0.95, 1.1], [up ? 0.55 : 0.15, 1.1], [up ? 0.15 : 0.55, -1.1], [0.95, -1.1]], { tone: 'violet', thick: true, ...more })], ions = (id, spots, tone, more) => spots.map(([x, y], i) => p('circle', `${id}${i}`, { x, y, r: 0.2, fill: true, tone, ...more })), at = (k) => only(k, last);
            return [
                p('space', 'sheet', { x: [-4.2, 4.2], y: [-3, 2.3] }), ...[0.7, -0.7].flatMap((y, i) => [p('line', `m${i}a`, { x: -4, y, x2: -1, y2: y, tone: 'blue', thick: true }), p('line', `m${i}b`, { x: 1, y, x2: 4, y2: y, tone: 'blue', thick: true })]), p('text', 'o', { x: -2.9, y: 1.2, text: z('细胞外', 'outside'), tone: 'muted' }), p('text', 'i', { x: -2.9, y: -1.2, text: z('细胞内', 'inside'), tone: 'muted' }),
                ...open('a', false, at(0)), ...ions('na', [[-0.18, -0.25], [0.18, -0.6], [-0.18, -0.95]], 'hot', at(0)), ...open('b', true, at(1)), ...ions('nb', [[-0.4, 1.55], [0.1, 1.85], [0.55, 1.5]], 'hot', at(1)), p('text', 'atp', { x: 1.25, y: -1.3, side: 'right', text: 'ATP → ADP + Pi', tone: 'green', ...at(1) }), ...open('c', true, at(2)), ...ions('ka', [[-0.2, 0.75], [0.2, 0.4]], 'green', at(2)), ...open('d', false, { show: 3 }), ...ions('kb', [[-0.35, -1.55], [0.35, -1.6]], 'green', { show: 3 }), p('text', 'n1', { x: 1.3, y: 1.6, side: 'right', text: z('橙 Na⁺，绿 K⁺', 'orange Na⁺, green K⁺'), tone: 'ink' }),
                line(0, 0, -2.6, z('口朝里：3 个 Na⁺ 坐上来', 'open inwards: three Na⁺ sit down')), line(1, 0, -2.6, z('用掉一个 ATP，翻过去放掉它们', 'one ATP turns it over: they leave')), line(2, 0, -2.6, z('口朝外：2 个 K⁺ 坐上来', 'open outwards: two K⁺ sit down')), line(3, 0, -2.6, z('翻回来，K⁺ 进了细胞', 'it turns back: K⁺ is inside'), true), p('read', 'na', { is: 3 * turns, text: z('搬出 Na⁺', 'Na⁺ out'), show: 3 }), p('read', 'k', { is: 2 * turns, text: z('搬进 K⁺', 'K⁺ in'), show: 3 }), p('read', 'q', { is: -turns, text: z('里面多了几个正电', 'charge gained inside'), show: 3, ask: true }), p('read', 'atp', { is: turns, text: z('用掉 ATP', 'ATP used'), show: 3 }),
            ];
        },
    }),
    material({
        name: 'purify-table', title: ['蛋白质纯化表：越洗越纯，也越来越少', 'A protein purification table'], course: 'biochemistry',
        cue: /(?:蛋白(?:质)?|酶)(?:的)?(?:分离)?(?:纯化|提纯)|比活(?:力|性)|纯化倍数|(?:盐析|硫酸铵|层析|亲和|离子交换|凝胶过滤).{0,8}(?:纯化|蛋白|柱)|protein purification|specific activity|(?:fold|degree of) purif|affinity chromatograph|salting out/i,
        shows: 'one row per step: how much protein is left and how much of the enzyme is still there. Activity per mg goes up, the share kept goes down',
        inputs: { steps: { value: ['crude 1000 5000', 'salt 250 4000', 'ion 40 3000', 'affinity 2 2000'], most: 6, is: 'one step each: "name mg-of-protein units-of-activity"' } }, end: ({ steps }) => steps.length - 1,
        check: ({ steps }) => { const all = steps.map(readStep); return all.length < 2 || all.some((s) => !s) ? 'write each step as "crude 1000 5000": name, mg, units' : all[0].U <= 0 ? 'the first step needs some activity' : undefined; },
        parts: ({ steps }, z) => {
            const all = steps.map((s) => readStep(s)), sp = all.map((s) => s.U / s.mg), top = Math.max(...sp), Y = (i) => neat(-i * 1.05), last = all.length - 1, more = (i) => (i ? { show: i } : {}), W = 1.95;
            return [
                p('space', 'sheet', { x: [-4.4, 4.6], y: [neat(Y(last) - 1.5), 1.4] }), p('text', 'h1', { x: -0.9, y: 0.85, text: z('还剩的活性', 'activity kept'), tone: 'blue' }), p('text', 'h2', { x: 2.7, y: 0.85, text: z('每毫克的活性', 'activity per mg'), tone: 'hot' }), ...all.flatMap((s, i) => [p('text', `n${i}`, { x: -2.35, y: Y(i), side: 'left', text: s.name, tone: 'ink', ...more(i) }), p('box', `y${i}`, { x: neat(-2.15 + W * s.U / all[0].U / 2), y: Y(i), w: neat(Math.max(0.05, W * s.U / all[0].U)), h: 0.5, square: true, fill: true, tone: 'blue', ...more(i) }), p('text', `p${i}`, { x: neat(-2.05 + W * s.U / all[0].U), y: Y(i), side: 'right', text: `${tidy(100 * s.U / all[0].U, 3)}%`, tone: 'blue', ...more(i) }), p('box', `s${i}`, { x: neat(1.55 + 1.6 * sp[i] / top / 2), y: Y(i), w: neat(Math.max(0.05, 1.6 * sp[i] / top)), h: 0.5, square: true, fill: true, tone: 'hot', ...more(i) }), p('text', `q${i}`, { x: neat(1.65 + 1.6 * sp[i] / top), y: Y(i), side: 'right', text: String(tidy(sp[i], 3)), tone: 'hot', ...more(i) })]),
                p('text', 'say', { x: 0, y: neat(Y(last) - 1.05), text: z('活性丢一点，杂蛋白丢得多得多', 'a little activity lost, far more junk'), tone: 'ink', show: last }), p('read', 'fold', { is: tidy(sp[last] / sp[0], 3), text: z('纯化倍数', 'purified'), unit: z('倍', '×'), show: last, ask: true }), p('read', 'yield', { is: tidy(100 * all[last].U / all[0].U, 3), text: z('回收率', 'yield'), unit: '%', show: last }), p('read', 'sp', { is: tidy(sp[last], 4), text: z('最后比活力', 'specific activity'), unit: 'U/mg', show: last }),
            ];
        },
    }),
    material({
        name: 'protein-gel', title: ['SDS-PAGE：蛋白质按大小排开', 'SDS-PAGE'], course: 'biochemistry',
        cue: /SDS|SDS-?PAGE|(?:非?变性|native|还原|凝胶|蛋白).{0,6}PAGE(?![a-z])|聚丙烯酰胺|(?:蛋白(?:质)?).{0,8}(?:电泳|条带|分子量.{0,4}(?:测|估))|(?:还原|非还原)(?:胶|条件)|polyacrylamide|protein (?:gel|band|ladder)|\bkDa\b.{0,16}(?:band|gel)/i,
        shows: 'a gel with a ladder of known sizes and the samples beside it: SDS gives every chain the same charge per length, so small ones run further, by the logarithm of their mass',
        inputs: { ladder: { value: [170, 100, 70, 55, 40, 25, 15], most: 9, is: 'the sizes of the ladder in kDa' }, lanes: { value: ['IgG: 150', 'IgG+DTT: 50 25'], most: 5, is: 'one lane each: "name: kDa kDa"' }, look: { value: '', is: 'the lane to read', opt: true, unsaid: '' } }, end: 1,
        check: ({ ladder, lanes }) => (ladder.length < 2 || ladder.some((v) => !(v > 0)) ? 'the ladder needs at least two sizes' : !lanes.length || lanes.some((l) => !readLane(l)) ? 'write each lane as "IgG: 50 25"' : undefined),
        parts: ({ ladder, lanes, look }, z) => {
            const all = lanes.map((l) => readLane(l)), every = [...ladder, ...all.flatMap((l) => l.kDa)], hi = Math.log(Math.max(...every) * 1.15), lo = Math.log(Math.min(...every) * 0.85), Y = (k) => neat(1.7 - 4 * (hi - Math.log(k)) / (hi - lo)), n = all.length, g = Math.min(1.5, 5 / n), X = (i) => neat(-1.6 + (i + 0.5) * g + 0.2), own = Math.max(0, all.findIndex((l) => l.name === look)), right = neat(-1.6 + n * g + 0.35), last = ladder.slice().sort((a, b) => b - a);
            return [
                p('space', 'sheet', { x: [-4, neat(Math.max(4, right + 0.3))], y: [-3.6, 3.1] }), p('box', 'gel', { x: neat((right - 2.9) / 2), y: -0.25, w: neat(right + 2.9), h: 4.5, square: true, tone: 'muted' }), ...last.flatMap((k, i) => [p('line', `m${i}`, { x: -2.55, y: Y(k), x2: -1.85, y2: Y(k), tone: 'blue', thick: true }), ...(i && Y(last[i - 1]) - Y(k) < 0.42 ? [] : [p('text', `k${i}`, { x: -3, y: Y(k), side: 'left', text: said(k), tone: 'blue' })])]), p('text', 'u', { x: -3.3, y: 2.5, text: 'kDa', tone: 'muted' }),
                ...all.flatMap((l, i) => [p('box', `w${i}`, { x: X(i), y: 1.95, w: neat(g * 0.55), h: 0.16, square: true, tone: 'muted' }), p('text', `n${i}`, { x: X(i), y: n > 3 && i % 2 ? 2.95 : 2.4, text: l.name, tone: i === own ? 'hot' : 'ink' }), ...l.kDa.map((k, j) => p('line', `b${i}_${j}`, { x: neat(X(i) - g * 0.28), y: Y(k), x2: neat(X(i) + g * 0.28), y2: Y(k), tone: i === own ? 'hot' : 'ink', thick: true, show: 1 }))]), line(0, 0, -3.1, z('从上面的孔开始，往正极跑', 'from the wells down to the + end')), line(1, 0, -3.1, z('小的跑得远；距离看 lg 分子量', 'small ones run further: log of the mass'), true),
                ...(all[own].kDa.length ? [p('read', 'band', { is: 0, text: z(`${all[own].name} 的条带`, `bands of ${all[own].name}`), options: [`${all[own].kDa.map(said).join(z('、', ', '))} kDa`], show: 1, ask: true })] : [p('read', 'none', { is: 0, text: all[own].name, options: [z('没有条带', 'no band')], show: 1 })]),
            ];
        },
    }),
    material({
        name: 'western-steps', title: ['Western blot：从一胶蛋白里只认出一个', 'Western blot'], course: 'biochemistry',
        cue: /Western|免疫印迹|蛋白(?:质)?印迹|(?:一|二)抗(?!体浓度)|转膜|内参|(?:β|beta)[-–]?actin|immunoblot|(?:primary|secondary) antibody|loading control/i,
        shows: 'the sorted proteins moved from gel to a sheet, the free places covered, one antibody that finds its protein, a second that carries the light; only that band shows',
        inputs: { lanes: { value: ['ctrl 100 100', 'drug 30 100'], most: 5, is: 'one lane each: "name signal-of-target signal-of-control"' }, look: { value: '', is: 'the lane to read', opt: true, unsaid: '' } }, end: 4,
        check: ({ lanes }) => (!lanes.length || lanes.some((l) => { const s = readStep(l); return !s || s.U <= 0; }) ? 'write each lane as "drug 30 100": name, target, control' : undefined),
        parts: ({ lanes, look }, z) => {
            const all = lanes.map((l) => readStep(l)), n = all.length, own = look ? Math.max(0, all.findIndex((l) => l.name === look)) : n - 1, rel = (i) => (all[i].mg / all[i].U) / (all[0].mg / all[0].U), top = Math.max(...all.map((l) => l.mg)), side = Math.max(...all.map((l) => l.U)), g = Math.min(1.6, 6 / n), X = (i) => neat((i - (n - 1) / 2) * g + 0.5);
            const flip = (x, y, id, tone, more) => [pen(`${id}s`, [[x, y], [x, y - 0.4]], { tone, thick: true, ...more }), pen(`${id}v`, [[x - 0.25, y - 0.68], [x, y - 0.4], [x + 0.25, y - 0.68]], { tone, thick: true, ...more })];
            const sheetY = -1.1, before = { hide: 4 }, spots = [-2.2, 0, 2.2];
            return [
                p('space', 'sheet', { x: [-4, 4], y: [-2.9, 2.2] }), p('box', 'mem', { x: 0, y: sheetY, w: 6.6, h: 0.22, square: true, fill: true, tone: 'muted', ...before }), p('text', 'mn', { x: 0, y: -1.6, text: z('膜', 'the sheet'), tone: 'muted', ...before }), ...spots.map((x, i) => (i === 1 ? p('box', 'pr1', { x, y: -0.72, w: 0.75, h: 0.5, fill: true, tone: 'hot', ...before }) : p('box', `pr${i}`, { x, y: -0.72, w: 0.75, h: 0.5, fill: true, tone: 'blue', ...before }))), ...[-1.1, 1.1, -3, 3].map((x, i) => oval(`bl${i}`, x, -0.85, 0.38, 0.14, { fill: true, tone: 'muted', show: 1, hide: 4 })), ...flip(0, 0.3, 'a1', 'green', { show: 2, hide: 4 }), ...flip(0.0, 1.1, 'a2', 'violet', { show: 3, hide: 4 }), p('circle', 'lt', { x: 0, y: 1.3, r: 0.2, fill: true, tone: 'hot', show: 3, hide: 4 }), ...range(5).map((i) => { const t = (30 + 30 * i) * Math.PI / 180; return p('line', `ry${i}`, { x: neat(0.3 * Math.cos(t)), y: neat(1.3 + 0.3 * Math.sin(t)), x2: neat(0.55 * Math.cos(t)), y2: neat(1.3 + 0.55 * Math.sin(t)), tone: 'hot', show: 3, hide: 4 }); }),
                ...[[2, 0, z('一抗：只认目标', 'first: knows the target'), 'green'], [3, 0.95, z('二抗：带着发光的', 'second: carries light'), 'violet']].map(([k, y, t, tone]) => p('text', `w${k}`, { x: 0.5, y: y, side: 'right', text: t, tone: tone, show: k, hide: 4 })),
                ...all.flatMap((l, i) => [p('text', `ln${i}`, { x: X(i), y: 1.5, text: l.name, tone: i === own ? 'hot' : 'ink', show: 4 }), p('box', `t${i}`, { x: X(i), y: 0.5, w: neat(g * 0.66), h: neat(Math.max(0.03, 0.55 * l.mg / top)), fill: true, tone: 'hot', show: 4 }), p('box', `c${i}`, { x: X(i), y: -0.7, w: neat(g * 0.66), h: neat(Math.max(0.03, 0.55 * l.U / side)), fill: true, tone: 'blue', show: 4 })]), p('text', 'tl', { x: neat(X(0) - g * 0.45), y: 0.5, side: 'left', text: z('目标', 'target'), tone: 'hot', show: 4 }), p('text', 'cl', { x: neat(X(0) - g * 0.45), y: -0.7, side: 'left', text: z('内参', 'control'), tone: 'blue', show: 4 }),
                ...[z('胶上的蛋白转到膜上', 'proteins moved onto a sheet'), z('空地方先盖住，免得乱粘', 'free places covered first'), z('一抗只粘到目标上', 'the first antibody finds the target'), z('二抗粘一抗，带着发光的', 'the second finds the first and glows'), z('先除以内参，再互相比', 'divide by the control, then compare')].map((t, k) => line(k, 0, -2.45, t, k === 4)), p('read', 'rel', { is: tidy(100 * rel(own), 3), text: z(`${all[own].name} 是 ${all[0].name} 的`, `${all[own].name} against ${all[0].name}`), unit: '%', show: 4, ask: true }),
            ];
        },
    }),
];
function blobPts(x, y, rx, ry) { return through(sweep(x, y, rx, ry, 0, 345, 23).map(([a, b], i) => ({ x: neat(x + (a - x) * (1 + 0.08 * Math.sin(i * 0.8))), y: neat(y + (b - y) * (1 + 0.08 * Math.sin(i * 0.8))) })).map((q) => [q.x, q.y])); }
function bodyPts(tight, bent) { const w = tight ? 0.62 : 0.72, list = [...sweep(0, -0.6, 1.9, 1.45, 128, 412, 30).map(([x, y]) => [x, y]), ...(bent ? [[w + 0.25, 0.55], [0.35, 0.2], [0.5, -0.1], [-0.3, 0.15], [-w, 0.5]] : [[w, 0.6], [w, 0.05], [-w, 0.05], [-w, 0.6]])]; return through(list); }
//# sourceMappingURL=kit-protein.js.map