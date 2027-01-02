/** 基因怎么读、怎么改、怎么传：转录、翻译、PCR、限制酶和质粒、CRISPR、信号转导、染色体变异、进化树。 */
import { line, neat, num, p, range, said } from './kit-parts.js';
import { curvy, only, oval, pen, sweep, tidy } from './kit-sketch.js';
import { material } from './kit-types.js';
import { powers } from './kit-charge.js';
const TO_RNA = { A: 'U', T: 'A', G: 'C', C: 'G' }, PAIR = { A: 'T', T: 'A', G: 'C', C: 'G' }, ANTI = { A: 'U', U: 'A', G: 'C', C: 'G' }, TONE = { A: 'hot', T: 'blue', U: 'blue', G: 'green', C: 'violet' };
/** 标准密码子表：第一、二、三个碱基都按 U C A G 排。 */
const TABLE = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG', LONG = { F: 'Phe', L: 'Leu', S: 'Ser', Y: 'Tyr', C: 'Cys', W: 'Trp', P: 'Pro', H: 'His', Q: 'Gln', R: 'Arg', I: 'Ile', M: 'Met', T: 'Thr', N: 'Asn', K: 'Lys', V: 'Val', A: 'Ala', D: 'Asp', E: 'Glu', G: 'Gly', '*': 'stop' };
export const means = (codon) => LONG[TABLE['UCAG'.indexOf(codon[0]) * 16 + 'UCAG'.indexOf(codon[1]) * 4 + 'UCAG'.indexOf(codon[2])]];
const letters = (id, text, x0, y, g, more = {}, h = 0.55) => [...text].map((b, i) => p('box', `${id}${i}`, { x: neat(x0 + i * g), y, w: neat(g * 0.86), h, square: true, fill: true, text: b, tone: TONE[b] ?? 'muted', ...more }));
/** 染色体结构变异：一条写着段名的染色体改成什么样。 */
const CHANGES = { deletion: ['缺失', 'deletion', '丢了一段', 'a piece is lost'], duplication: ['重复', 'duplication', '多了一份', 'a piece is there twice'], inversion: ['倒位', 'inversion', '一段倒了过来', 'a piece is turned round'], translocation: ['易位', 'translocation', '一段搬到了另一条上', 'a piece moved to another one'] };
const readJoin = (text) => { const m = /^(.+?)\s+(\d*\.?\d+)\s*$/.exec(text.trim()); if (!m)
    return undefined; const names = m[1].split(/[,，、]/).map((s) => s.trim()).filter(Boolean); return names.length > 1 ? { names, at: Number(m[2]) } : undefined; };
export const HEREDITY = [
    material({
        name: 'read-gene', title: ['转录：照着模板链写出 mRNA', 'Transcription'], course: 'cells and genetics',
        cue: /转录(?!组)|RNA\s*聚合酶|模板链|编码链|有义链|反义链|启动子|(?:信使\s*RNA|mRNA).{0,8}(?:合成|怎么来|产生|序列)|transcri(?:ption|be)|RNA polymerase|template strand|coding strand|promoter/i,
        shows: 'the DNA opened up, the enzyme running along the template strand from its 3′ end, and the RNA growing letter by letter: same as the coding strand, with U for T',
        inputs: { template: { value: 'TACGGCATTCGA', is: 'the template strand, written from its 3′ end' } }, end: 2,
        check: ({ template }) => (/^[ATGC]{3,18}$/i.test(template) ? undefined : 'write 3 to 18 bases of A, T, G, C'),
        parts: ({ template }, z) => {
            const t = template.toUpperCase(), n = t.length, g = Math.min(0.62, 7.6 / n), x0 = neat(-(n - 1) / 2 * g), half = Math.ceil(n / 2), code = [...t].map((b) => PAIR[b]).join(''), rna = [...t].map((b) => TO_RNA[b]).join(''), end = neat(-x0 + g * 0.75), ends = (id, y, a, b, more = {}) => [p('text', `${id}a`, { x: -end, y, side: 'left', text: a, tone: 'muted', ...more }), p('text', `${id}b`, { x: end, y, side: 'right', text: b, tone: 'muted', ...more })];
            return [
                p('space', 'sheet', { x: [-4.9, 4.9], y: [-2.9, 2.7] }), ...letters('c', code, x0, 1.65, g), ...ends('c', 1.65, '5′', '3′'), p('text', 'cn', { x: 0, y: 2.35, text: z('编码链', 'coding strand'), tone: 'muted' }), ...letters('t', t, x0, -0.5, g), ...ends('t', -0.5, '3′', '5′'), p('text', 'tn', { x: 0, y: -1.3, text: z('模板链（照着它写）', 'template strand'), tone: 'ink' }),
                ...letters('r', rna.slice(0, half), x0, 0.25, g, { show: 1, hide: 2 }), oval('pol', neat(x0 + (half - 1) * g), -0.12, 0.85, 0.88, { thick: true, tone: 'muted', show: 1, hide: 2 }), p('arrow', 'go', { x: neat(x0 + half * g + 0.45), y: 0.3, x2: neat(x0 + half * g + 1.25), y2: 0.3, tone: 'hot', thick: true, show: 1, hide: 2 }), ...letters('s', rna, x0, 0.25, g, { show: 2 }), ...ends('r', 0.25, '5′', '3′', { show: 2 }), p('text', 'rn', { x: 0, y: 0.85, text: 'mRNA', tone: 'hot', show: 2 }),
                line(0, 0, -2.5, z('两条链打开，只用下面这条', 'the strands open: only the lower is used')), line(1, 0, -2.5, z('RNA 聚合酶往前走，一个个接上', 'the enzyme runs on, adding one by one')), line(2, 0, -2.5, z('和编码链一样，只是 T 换成 U', 'like the coding strand, with U for T'), true), p('read', 'rna', { is: 0, text: 'mRNA 5′→3′', options: [rna], show: 2, ask: true }), p('read', 'n', { is: n / 3, text: z('够几个密码子', 'codons in it'), show: 2 }),
            ];
        },
    }),
    material({
        name: 'ribosome-steps', title: ['翻译：核糖体一次走三个字母', 'Translation on the ribosome'], course: 'cells and genetics',
        cue: /(?:转录|基因|蛋白质?|mRNA|核糖体|密码子?|氨基酸|遗传信息|中心法则|DNA|RNA).{0,40}翻译(?!成|为|一下|器|软件)|翻译(?!成|为|一下|器|软件).{0,40}(?:转录|蛋白质?|mRNA|核糖体|密码子|氨基酸|肽)|^翻译$|反密码子|(?<![A-Za-z])tRNA|核糖体.{0,10}(?:移动|位点|合成|工作)|[APE]\s*位(?:点)?|肽链(?:的)?(?:延伸|合成)|translation (?:on|by|step|elongation)|anticodon|\btRNA\b|ribosom(?:e|al) (?:site|move)|peptide chain elongation/i,
        shows: 'the mRNA through the ribosome: a loaded tRNA sits down in the A place, the chain is handed over to it, everything moves on by three letters and the empty one leaves from E',
        inputs: { mRNA: { value: 'AUGUUUGGCAAAUAA', is: 'the mRNA, 5′ to 3′, in threes' }, k: num(2, 1, 20, ['P 位上是第几个密码子', 'the codon now in the P place'], { step: 1, opt: true, unsaid: 2 }) }, end: 2,
        check: ({ mRNA, k }) => (!/^[AUGC]{6,60}$/i.test(mRNA) || mRNA.length % 3 ? 'write the mRNA with A, U, G, C, its length a multiple of three' : Math.round(k) * 3 > mRNA.length - 3 ? 'there must be one more codon after the P place' : undefined),
        parts: ({ mRNA, k }, z) => {
            const all = mRNA.toUpperCase().match(/.{3}/g), at = Math.round(k) - 1, amino = all.map(means), stop = amino[at + 1] === 'stop', g = 0.52, W = 3 * g + 0.14, show = (moved) => range(4).map((i) => at - 1 + i + (moved ? 1 : 0)).filter((i) => i >= 0 && i < all.length), Xc = (i, moved) => neat((i - at - 0.5 - (moved ? 1 : 0)) * W), last = stop ? 1 : 2;
            const strand = (id, moved, more) => show(moved).flatMap((i) => letters(`${id}${i}_`, all[i], neat(Xc(i, moved) - g), -1.35, g, more, 0.5)), carrier = (id, i, moved, chain, more) => { const x = Xc(i, moved); return [p('box', `${id}b`, { x, y: -0.35, w: 1, h: 1.2, tone: 'green', fill: true, ...more }), p('text', `${id}t`, { x, y: -0.65, text: [...all[i]].map((b) => ANTI[b]).join(''), tone: 'green', ...more }), ...chain.map((a, j) => p('box', `${id}c${j}`, { x: x, y: neat(0.62 + (chain.length - 1 - j) * 0.6), w: 0.95, h: 0.5, fill: true, text: a, tone: 'hot', ...more }))]; };
            const chain = amino.slice(Math.max(0, at - 1), at + 1), long = amino.slice(Math.max(0, at - 1), at + 2), first = only(0, last), second = last === 1 ? { show: 1 } : only(1, last);
            return [
                p('space', 'sheet', { x: [-4.4, 4.4], y: [-3.2, 2.7] }), p('box', 'rib', { x: 0, y: -0.75, w: neat(2 * W + 0.5), h: 2.3, fill: true, tone: 'muted' }), p('text', 'P', { x: neat(-W / 2), y: -2.15, text: 'P', big: true, tone: 'ink' }), p('text', 'A', { x: neat(W / 2), y: -2.15, text: 'A', big: true, tone: 'ink' }), p('text', 'E', { x: neat(-1.5 * W - 0.1), y: -2.15, text: 'E', big: true, tone: 'muted' }), ...strand('m', false, last === 1 ? {} : { hide: 2 }), ...carrier('p0', at, false, chain, stop ? {} : first), ...(stop ? [p('text', 'stop', { x: neat(W / 2), y: 0.2, text: z('终止', 'stop'), tone: 'hot', show: 1 })] : [...carrier('a0', at + 1, false, [amino[at + 1]], first), ...carrier('p1', at, false, [], second), ...carrier('a1', at + 1, false, long, second), ...strand('n', true, { show: 2 }), ...carrier('e2', at, true, [], { show: 2 }), ...carrier('p2', at + 1, true, long, { show: 2 })]),
                line(0, 0, -2.85, stop ? z('下一个密码子没有 tRNA 来认', 'no tRNA reads the next codon') : z(`A 位进来带 ${amino[at + 1]} 的 tRNA`, `a tRNA with ${amino[at + 1]} sits down at A`)), line(1, 0, -2.85, stop ? z('终止密码子：肽链放下来', 'stop codon: the chain is set free') : z('肽链交给 A 位上那一个', 'the chain is handed over to it'), last === 1), ...(stop ? [] : [line(2, 0, -2.85, z('整个挪三个字母，空的从 E 走', 'move on three letters, the empty one leaves'), true)]),
                p('read', 'next', { is: 0, text: z(`密码子 ${all[at + 1]}`, `codon ${all[at + 1]}`), options: [amino[at + 1]], ask: true }), p('read', 'chain', { is: 0, text: z('到这里的肽链', 'the chain so far'), options: [(stop ? amino.slice(0, at + 1) : amino.slice(0, at + 2)).join('–')], show: 1 }),
            ];
        },
    }),
    material({
        name: 'pcr-rounds', title: ['PCR：一升一降一抬，翻一倍', 'PCR doubles DNA every round'], course: 'cells and genetics',
        cue: /(?<![A-Za-z])(?:q|RT[-–]?)?PCR|聚合酶链(?:式)?反应|(?:DNA|基因)(?:的)?(?:体外)?扩增|引物|退火|Taq|(?<!半)变性.{0,6}(?:退火|延伸)|polymerase chain|primer|annealing|amplif(?:y|ication) (?:of )?DNA/i,
        shows: 'the temperature of one round: hot to part the strands, cool so the primers sit down, warm so the enzyme copies; and the number of copies, doubling every round',
        inputs: { n: num(30, 1, 50, ['做几个循环', 'rounds'], { step: 1 }), start: num(1, 1, 1e9, ['开始有几份', 'copies at the start'], { step: 1, opt: true, unsaid: 1 }), eff: num(100, 50, 100, ['每轮有多少翻了倍', 'share copied each round'], { step: 5, unit: '%', opt: true, unsaid: 100 }) }, end: 3,
        parts: ({ n: many, start, eff }, z) => {
            const n = Math.round(many), T = [[0, 25], [0.6, 95], [1.9, 95], [2.5, 55], [3.8, 55], [4.3, 72], [6.2, 72], [6.8, 95], [7.6, 95]], total = start * (1 + eff / 100) ** n, Y = (t) => neat(-1.2 + (t - 25) / 70 * 3), X = (v) => neat(-3.6 + v), tags = [[1.25, 95, z('拆开', 'part')], [3.15, 55, z('引物坐下', 'primers')], [5.25, 72, z('照着接', 'copy')]];
            return [
                p('space', 'sheet', { x: [-4.9, 4.4], y: [-2.7, 2.9] }), p('arrow', 'ax', { x: -3.6, y: -1.3, x2: 4.2, y2: -1.3, tone: 'muted' }), ...[55, 72, 95].map((t) => p('text', `t${t}`, { x: -3.75, y: Y(t), side: 'left', text: `${t} ℃`, tone: 'muted' })), pen('T', T.map(([a, b]) => [X(a), Y(b)]), { tone: 'blue', thick: true }), ...tags.flatMap(([a, t, name], k) => [pen(`h${k}`, [[X(a - 0.65 - (k === 2 ? 0.3 : 0)), Y(t)], [X(a + 0.65 + (k === 2 ? 0.3 : 0)), Y(t)]], { tone: 'hot', thick: true, show: k + 1 }), p('text', `n${k}`, { x: X(a), y: neat(Y(t) + (k === 1 ? -0.4 : 0.4)), text: name, tone: 'hot', show: k + 1 })]),
                line(0, 0, -2.3, z('一个循环里温度走三站', 'one round: three temperatures')), line(1, 0, -2.3, z('95 ℃：氢键断开，两条链分开', '95 ℃: the two strands come apart')), line(2, 0, -2.3, z('55 ℃：引物贴到两头', '55 ℃: primers sit down at both ends')), line(3, 0, -2.3, z('72 ℃：酶照着模板接，多出一份', '72 ℃: the enzyme copies each strand'), true),
                p('read', 'N', { is: 0, text: z(`${n} 轮以后`, `after ${n} rounds`), options: [`${total < 1e6 ? said(Math.round(total)) : powers(Number(total.toPrecision(3)))}${z(' 份', ' copies')}`], show: 3, ask: true }), p('read', 'x', { is: tidy(1 + eff / 100, 3), text: z('每轮乘', 'each round ×'), show: 3 }),
            ];
        },
    }),
    material({
        name: 'cut-and-paste', title: ['限制酶和质粒：剪开，把基因接进去', 'Cutting and pasting DNA'], course: 'cells and genetics',
        cue: /限制(?:性)?(?:内切)?(?:核酸)?酶|质粒|(?:黏|粘)性末端|平末端|DNA\s*连接酶|重组(?:DNA|质粒|载体)|基因(?:工程|克隆|表达载体)|EcoR|restriction (?:enzyme|endonuclease|site)|plasmid|sticky end|ligase|recombinant DNA|gene cloning|vector/i,
        shows: 'one enzyme cuts the same six letters in the ring and beside the gene, leaving matching loose ends; they find each other, ligase sews them, and the ring now carries the gene',
        inputs: { site: { value: 'GAATTC', is: 'the letters the enzyme cuts at, one strand 5′ to 3′' }, cut: num(1, 0, 8, ['切在第几个字母后面', 'cut after letter'], { step: 1 }), gene: { value: 'gene', is: 'the name of the gene put in' } }, end: 2,
        check: ({ site, cut }) => (!/^[ATGC]{4,8}$/i.test(site) ? 'write 4 to 8 letters of A, T, G, C' : [...site.toUpperCase()].map((b) => PAIR[b]).reverse().join('') !== site.toUpperCase() ? 'such a site reads the same on both strands' : Math.round(cut) > site.length ? 'the cut lies outside the site' : undefined),
        parts: ({ site, cut, gene }, z) => {
            const s = site.toUpperCase(), n = s.length, c = Math.round(cut), d = n - c, under = [...s].map((b) => PAIR[b]).join(''), g = 0.55, lag = (i, k) => (i < k ? -0.45 : 0.45), x0 = -(n - 1) / 2 * g, over = Math.abs(d - c), draw = (id, apart, more) => range(n).flatMap((i) => [p('box', `${id}t${i}`, { x: neat(x0 + i * g + (apart ? lag(i, c) : 0)), y: 1.85, w: 0.5, h: 0.5, square: true, fill: true, text: s[i], tone: TONE[s[i]], ...more }), p('box', `${id}u${i}`, { x: neat(x0 + i * g + (apart ? lag(i, d) : 0)), y: 1.25, w: 0.5, h: 0.5, square: true, fill: true, text: under[i], tone: TONE[under[i]], ...more })]);
            return [
                p('space', 'sheet', { x: [-4.3, 4.3], y: [-3.2, 2.4] }), ...draw('a', false, { hide: 1 }), ...draw('b', true, { show: 1 }), p('line', 'k1', { x: neat(x0 + (c - 0.5) * g), y: 2.2, x2: neat(x0 + (c - 0.5) * g), y2: 1.55, tone: 'hot', thick: true, hide: 1 }), p('line', 'k2', { x: neat(x0 + (d - 0.5) * g), y: 1.55, x2: neat(x0 + (d - 0.5) * g), y2: 0.9, tone: 'hot', thick: true, hide: 1 }), ...(c === d ? [] : [p('line', 'k3', { x: neat(x0 + (Math.min(c, d) - 0.5) * g), y: 1.55, x2: neat(x0 + (Math.max(c, d) - 0.5) * g), y2: 1.55, tone: 'hot', thick: true, hide: 1 })]),
                pen('ring', sweep(-1.7, -0.95, 1.1, 1.1, 20, 340, 40), { tone: 'blue', thick: true }), pen('shut', sweep(-1.7, -0.95, 1.1, 1.1, -20, 20, 8), { tone: 'blue', thick: true, hide: 1 }), p('text', 'pl', { x: -1.7, y: -0.95, text: z('质粒', 'plasmid'), tone: 'blue' }), pen('gene', [[1.1, -0.95], [3.1, -0.95]], { tone: 'hot', thick: true, hide: 2 }), p('text', 'gn', { x: 2.1, y: -0.5, text: gene, tone: 'hot', hide: 2 }), p('arrow', 'in', { x: 0.9, y: -0.95, x2: -0.25, y2: -0.95, tone: 'green', show: 1, hide: 2 }), curvy('put', [[-0.67, -0.57], [-0.2, -0.3], [0.35, -0.95], [-0.2, -1.6], [-0.67, -1.33]], { tone: 'hot', thick: true, show: 2 }), p('text', 'gp', { x: 0.65, y: -0.95, side: 'right', text: gene, tone: 'hot', show: 2 }),
                line(0, 0, -2.8, z(`酶认得 ${s}，两条链各切一刀`, `the enzyme knows ${s}, cuts both strands`)), line(1, 0, -2.8, c === d ? z('切口齐齐的，什么都能接', 'flat ends: they fit anything') : z('露出来的字母正好能配对', 'the loose letters fit each other')), line(2, 0, -2.8, z('连接酶缝上，质粒带着基因了', 'ligase sews it: the ring has the gene'), true), p('read', 'end', { is: c === d ? 1 : 0, text: z('末端', 'the ends'), options: z('黏性的|平的', 'sticky|blunt').split('|'), show: 1, ask: true }), p('read', 'over', { is: over, text: z('露出几个字母', 'loose letters'), show: 1 }), ...(c === d ? [] : [p('read', 'let', { is: 0, text: z('露出的是', 'they read'), options: [s.slice(Math.min(c, d), Math.max(c, d))], show: 1 })]),
            ];
        },
    }),
    material({
        name: 'crispr-cut', title: ['CRISPR：一段 RNA 带着剪刀找到地方', 'CRISPR finds and cuts'], course: 'cells and genetics',
        cue: /CRISPR|(?<![A-Za-z])Cas\s*9|基因(?:编辑|敲除|敲入)|向导\s*RNA|(?<![A-Za-z])[sg]{1,2}RNA|PAM\s*(?:序列|位点)?|gene editing|guide RNA|knock-?out|genome editing/i,
        shows: 'the guide RNA pairs with its place in the DNA next to NGG, Cas9 cuts both strands three letters before it, and the cell mends the cut: with a slip, or from a copy you give it',
        inputs: { guide: { value: 'GACCTGATCA', is: 'the last letters of the guide, 5′ to 3′' }, then: { value: 'knock out', pick: ['knock out', 'put in'] } }, end: 3,
        check: ({ guide }) => (/^[ATGCU]{5,20}$/i.test(guide) ? undefined : 'write 5 to 20 letters for the guide'),
        parts: ({ guide, then }, z) => {
            const dna = guide.toUpperCase().replace(/U/g, 'T').slice(-10), n = dna.length, full = `${dna}TGG`, g = 0.52, x0 = neat(-(full.length - 1) / 2 * g), low = [...full].map((b) => PAIR[b]).join(''), cutAt = neat(x0 + (n - 3.5) * g), shift = (i) => (i < n - 3 ? -0.3 : 0.3), rna = dna.replace(/T/g, 'U');
            const row = (id, text, y, apart, more) => [...text].map((b, i) => p('box', `${id}${i}`, { x: neat(x0 + i * g + (apart ? shift(i) : 0)), y, w: 0.45, h: 0.48, square: true, fill: true, text: b, tone: i >= n ? 'hot' : 'blue', ...more }));
            return [
                p('space', 'sheet', { x: [-4.3, 4.3], y: [-2.8, 2.2] }), oval('cas', neat(x0 + n / 2 * g), 0.2, neat(n * g * 0.62), 1.55, { thick: true, tone: 'muted', show: 1, hide: 3 }), ...row('u', full, 1.05, false, { hide: 2 }), ...row('l', low, -0.55, false, { hide: 2 }), ...[...rna].map((b, i) => p('box', `g${i}`, { x: neat(x0 + i * g), y: 0.05, w: 0.45, h: 0.48, square: true, fill: true, text: b, tone: 'green', show: 1, hide: 3 })), ...row('v', full, 1.05, true, { show: 2, hide: 3 }), ...row('m', low, -0.55, true, { show: 2, hide: 3 }), p('line', 'cut', { x: cutAt, y: 1.5, x2: cutAt, y2: -1, tone: 'hot', thick: true, dash: true, show: 2, hide: 3 }), p('text', 'pam', { x: neat(x0 + (n + 1) * g), y: 1.6, text: 'PAM', tone: 'hot', hide: 3 }),
                pen('l1', [[-4, 0.5], [-0.75, 0.5]], { tone: 'blue', thick: true, show: 3 }), pen('l2', [[-4, 0.1], [-0.75, 0.1]], { tone: 'blue', thick: true, show: 3 }), pen('r1', [[0.75, 0.5], [4, 0.5]], { tone: 'blue', thick: true, show: 3 }), pen('r2', [[0.75, 0.1], [4, 0.1]], { tone: 'blue', thick: true, show: 3 }), p('box', 'new', { x: 0, y: 0.3, w: then === 'put in' ? 1.5 : 1.1, h: 0.75, fill: true, tone: 'hot', text: then === 'put in' ? z('新的一段', 'new') : z('少几个', 'gone'), show: 3 }),
                line(0, 0, -2.4, z('要改的地方，旁边得有 NGG', 'the place to change, next to an NGG')), line(1, 0, -2.4, z('向导 RNA（绿）找到能配对的那段', 'the guide RNA (green) finds its match')), line(2, 0, -2.4, z('PAM 前 3 个字母处，两条链都剪断', 'both strands cut 3 letters before PAM')), line(3, 0, -2.4, then === 'put in' ? z('照着给它的模板补，写进新内容', 'mended from your copy: new text goes in') : z('匆忙接上，少几个字母，基因坏了', 'mended in haste: the gene is broken'), true), p('read', 'where', { is: 3, text: z('离 PAM 几个字母', 'letters from PAM'), show: 2, ask: true }), p('read', 'mend', { is: then === 'put in' ? 1 : 0, text: z('怎么补上的', 'mended by'), options: z('直接接起来（NHEJ）|照模板补（HDR）', 'joining the ends (NHEJ)|a copy (HDR)').split('|'), show: 3 }),
            ];
        },
    }),
    material({
        name: 'signal-relay', title: ['信号转导：细胞外一声，细胞里一大片', 'Passing a signal into the cell'], course: 'cells and genetics',
        cue: /信号(?:转导|传导|分子|放大|级联)|第二信使|(?<![A-Za-z])cAMP|G\s*蛋白(?:偶联)?|受体(?:酪氨酸激酶)?.{0,8}(?:激活|结合|信号)|蛋白激酶|signal transduction|second messenger|\bcAMP\b|G[- ]protein|receptor.{0,16}(?:activat|signal)|kinase cascade|cell signal/i,
        shows: 'a messenger that stays outside, the receptor across the membrane, and the relay inside: each one switches on many of the next, so a few molecules outside do a lot inside',
        inputs: { steps: { value: ['adrenaline', 'receptor', 'G protein', 'cAMP', 'PKA', 'enzyme'], most: 7, is: 'the relay in order: the messenger, its receptor, then what is inside' }, gain: num(10, 1, 1000, ['每级放大几倍', 'each step switches on'], { step: 1, opt: true, unsaid: 10 }) }, end: ({ steps }) => steps.length - 1,
        check: ({ steps }) => (steps.length < 3 ? 'name the messenger, the receptor and at least one step inside' : undefined),
        parts: ({ steps, gain }, z) => {
            const n = steps.length, inner = n - 2, g = Math.min(1.15, 4.4 / Math.max(1, inner)), Y = (i) => (i === 0 ? 2.9 : i === 1 ? 1.75 : neat(1.75 - (i - 1) * g)), many = (i) => (i < 2 ? 1 : Math.min(7, i)), low = Y(n - 1);
            return [
                p('space', 'sheet', { x: [-4.3, 4.3], y: [neat(low - 1.5), 3.4] }), p('line', 'mb1', { x: -4.1, y: 1.95, x2: 4.1, y2: 1.95, tone: 'blue', thick: true }), p('line', 'mb2', { x: -4.1, y: 1.55, x2: 4.1, y2: 1.55, tone: 'blue', thick: true }), p('text', 'out', { x: 4.1, y: 2.35, side: 'left', text: z('细胞外', 'outside'), tone: 'muted' }), p('text', 'in', { x: 4.1, y: 1.1, side: 'left', text: z('细胞内', 'inside'), tone: 'muted' }),
                ...steps.flatMap((s, i) => [...range(many(i)).map((j) => p('circle', `d${i}_${j}`, { x: neat(-1.9 + (j - (many(i) - 1) / 2) * 0.55), y: Y(i), r: i === 1 ? 0.36 : 0.19, fill: true, tone: i === 0 ? 'hot' : i === 1 ? 'violet' : 'green', ...(i ? { show: i } : {}) })), p('text', `n${i}`, { x: neat(i < 2 ? -1.35 : -1.45 + (many(i) - 1) / 2 * 0.55), y: i === 1 ? 1.75 : Y(i), side: 'right', text: s, tone: 'ink', ...(i ? { show: i } : {}) }), ...(i ? [p('arrow', `a${i}`, { x: -1.9, y: neat(Y(i - 1) - (i === 2 ? 0.42 : 0.24)), x2: -1.9, y2: neat(Y(i) + (i === 1 ? 0.42 : 0.24)), tone: 'muted', show: i })] : [])]),
                p('text', 'say', { x: 0, y: neat(low - 1.05), text: z('它自己不进细胞，一级级往里传', 'it stays outside; the message is passed on'), tone: 'ink', show: 1 }), p('read', 'out', { is: 0, text: z('一个信号分子最后带动', 'one messenger sets off'), options: [`${gain ** inner < 1e6 ? said(Math.round(gain ** inner)) : powers(gain ** inner)}${z(' 个', '')}`], show: n - 1, ask: true }),
            ];
        },
    }),
    material({
        name: 'chromosome-change', title: ['染色体结构变异：缺失、重复、倒位、易位', 'Changes in chromosome structure'], course: 'cells and genetics',
        cue: /染色体(?:结构|数目)?(?:变异|畸变|异常)|(?<!氨基酸)缺失.{0,8}(?:重复|倒位|易位|片段)|倒位|易位|三体(?:综合征)?|非整倍体|多倍体|(?:chromosom(?:e|al)) (?:mutation|abnormalit|aberration|rearrangement)|inversion|translocation|aneuploid|trisomy|polyploid/i,
        shows: 'a chromosome as a row of named pieces above, and the same one after the change below: a piece lost, doubled, turned round, or moved to another chromosome',
        inputs: { how: { value: 'inversion', pick: Object.keys(CHANGES) }, pieces: { value: ['A', 'B', 'C', 'D', 'E', 'F'], most: 8, is: 'the pieces in order' }, from: num(2, 1, 8, ['从第几段', 'from piece'], { step: 1 }), to: num(4, 1, 8, ['到第几段', 'to piece'], { step: 1 }) }, end: 1,
        check: ({ pieces, from, to }) => (from > to || to > pieces.length ? 'the changed part must lie inside the row' : pieces.length < 3 ? 'give at least three pieces' : undefined),
        parts: ({ how, pieces, from, to }, z) => {
            const [a, b] = [Math.round(from) - 1, Math.round(to)], cut = pieces.slice(a, b), after = how === 'deletion' ? [...pieces.slice(0, a), ...pieces.slice(b)] : how === 'duplication' ? [...pieces.slice(0, b), ...cut, ...pieces.slice(b)] : how === 'inversion' ? [...pieces.slice(0, a), ...[...cut].reverse(), ...pieces.slice(b)] : [...pieces.slice(0, a), ...pieces.slice(b)], other = ['P', 'Q', 'R'], long = Math.max(pieces.length, after.length, how === 'translocation' ? cut.length + 3 : 0), g = Math.min(0.95, 8 / long), x0 = neat(-(long - 1) / 2 * g), [cn, en, wcn, wen] = CHANGES[how];
            const row = (id, list, y, hot, more, base = 'blue') => list.map((t, i) => p('box', `${id}${i}`, { x: neat(x0 + i * g), y, w: g, h: 0.62, square: true, fill: true, text: t, tone: hot(i) ? 'hot' : base, ...more })), hotAfter = (i) => (how === 'duplication' ? i >= b && i < b + cut.length : how === 'inversion' ? i >= a && i < b : false);
            return [
                p('space', 'sheet', { x: [-4.4, 4.4], y: [how === 'translocation' ? -3.1 : -2.2, 1.7] }), ...row('o', pieces, 0.9, (i) => i >= a && i < b, {}), p('arrow', 'go', { x: 0, y: 0.45, x2: 0, y2: -0.1, tone: 'muted', show: 1 }), ...row('n', after, -0.5, hotAfter, { show: 1 }), ...(how === 'deletion' ? [p('line', 'gap', { x: neat(x0 + (a - 0.5) * g), y: -0.95, x2: neat(x0 + (a - 0.5) * g), y2: -0.05, tone: 'hot', thick: true, show: 1 })] : []), ...(how === 'translocation' ? row('q', [...other, ...cut], -1.5, (i) => i >= 3, { show: 1 }, 'green') : []),
                line(0, 0, how === 'translocation' ? -2.65 : -1.75, z('橙色那几段要出事', 'the orange pieces are about to change')), line(1, 0, how === 'translocation' ? -2.65 : -1.75, z(`${cn}：${wcn}`, `${en}: ${wen}`), true), p('read', 'row', { is: 0, text: z('变成', 'it becomes'), options: [after.join('')], show: 1, ask: true }), p('read', 'dose', { is: how === 'deletion' ? 0 : how === 'duplication' ? 1 : 2, text: z('基因的量', 'amount of genes'), options: z('少了|多了|没变', 'less|more|the same').split('|'), show: 1 }),
            ];
        },
    }),
    material({
        name: 'evolution-tree', title: ['进化树：谁和谁更近', 'Reading an evolutionary tree'], course: 'cells and genetics',
        cue: /进化树|系统(?:发育|发生)(?:树)?|亲缘关系|共同祖先|分子钟|(?:物种|生物)(?:的)?(?:进化|演化).{0,6}(?:关系|树)|phylogen|evolutionary tree|cladogram|common ancestor|molecular clock/i,
        shows: 'a tree lying on its side with today at the right: two kinds are as close as the place where their lines meet is recent, and turning a fork round changes nothing',
        inputs: { joins: { value: ['human, chimp 6', 'human, gorilla 9', 'human, gibbon 18', 'human, macaque 29'], most: 9, is: 'one fork each, the latest first: "one, other time-ago"; a name stands for the whole group it is already in' }, unit: { value: 'Ma', is: 'the unit of the times', opt: true, unsaid: '' }, pair: { value: 'human, gibbon', is: 'two names to compare', opt: true, unsaid: '' } }, end: 1,
        check: ({ joins, pair }) => { const all = joins.map(readJoin); if (!all.length || all.some((j) => !j || j.names.length !== 2))
            return 'write each fork as "human, chimp 6"'; const group = new Map(), find = (x) => { let v = x; while (group.has(v))
            v = group.get(v); return v; }; let was = 0; for (const j of all) {
            if (j.at < was)
                return 'give the latest fork first';
            was = j.at;
            const [a, b] = j.names.map(find);
            if (a === b)
                return `${j.names.join(' and ')} are already together`;
            group.set(b, a);
        } const names = new Set(all.flatMap((j) => j.names)); if (new Set([...names].map(find)).size > 1)
            return 'the forks must join everything into one tree'; const two = pair.split(/[,，、]/).map((s) => s.trim()).filter(Boolean); return two.length && (two.length !== 2 || two.some((t) => !names.has(t))) ? 'pair needs two names that are on the tree' : undefined; },
        parts: ({ joins, unit, pair }, z) => {
            const all = joins.map((j) => readJoin(j)), own = new Map();
            for (const { names, at } of all) {
                const kids = names.map((s) => own.get(s) ?? { names: [s], at: 0, kids: [], y: 0 }), node = { names: kids.flatMap((k) => k.names), at, kids, y: 0 };
                node.names.forEach((s) => own.set(s, node));
            }
            const root = own.get(all[0].names[0]), n = root.names.length, g = Math.min(0.9, 4.6 / n), leafY = (s) => neat(((n - 1) / 2 - root.names.indexOf(s)) * g), k = 5.2 / root.at, X = (t) => neat(1.6 - t * k), nodes = [], walk = (v) => { v.y = v.kids.length ? neat(v.kids.reduce((s, c) => s + walk(c), 0) / v.kids.length) : leafY(v.names[0]); if (v.kids.length)
                nodes.push(v); return v.y; };
            walk(root);
            const two = pair.split(/[,，、]/).map((s) => s.trim()).filter(Boolean), meet = two.length === 2 ? nodes.filter((v) => two.every((t) => v.names.includes(t))).sort((a, b) => a.at - b.at)[0] : undefined, u = unit ? ` ${unit}` : '';
            return [
                p('space', 'sheet', { x: [-4.5, 4.4], y: [neat(-n / 2 * g - 1.6), neat(n / 2 * g + 0.2)] }), p('line', 'root', { x: -4.2, y: root.y, x2: X(root.at), y2: root.y, tone: 'ink', thick: true }), ...nodes.flatMap((v, i) => [p('line', `v${i}`, { x: X(v.at), y: v.kids[0].y, x2: X(v.at), y2: v.kids.at(-1).y, tone: 'ink', thick: true }), ...v.kids.map((c, j) => p('line', `h${i}_${j}`, { x: X(v.at), y: c.y, x2: X(c.at), y2: c.y, tone: 'ink', thick: true }))]), ...root.names.map((s, i) => p('text', `n${i}`, { x: 1.75, y: leafY(s), side: 'right', text: s, tone: two.includes(s) ? 'hot' : 'ink' })),
                p('arrow', 'ax', { x: 1.6, y: neat(-n / 2 * g - 0.15), x2: -4, y2: neat(-n / 2 * g - 0.15), tone: 'muted' }), ...[0, root.at].map((t, i) => p('text', `t${i}`, { x: X(t), y: neat(-n / 2 * g - 0.5), text: t ? `${said(t)}${u}` : z('现在', 'now'), tone: 'muted' })), ...(meet ? [p('dot', 'm', { x: X(meet.at), y: meet.y, tone: 'hot', show: 1 }), line(1, 0, neat(-n / 2 * g - 1.2), z('橙点：这两个最近的共同祖先', 'orange: their last common ancestor'), true), p('read', 'ago', { is: 0, text: `${two.join('–')}${z(' 分开', ' split')}`, options: [`${said(meet.at)}${u}${unit ? z(' 前', ' ago') : ''}`], show: 1, ask: true })] : [line(0, 0, neat(-n / 2 * g - 1.2), z('岔口越靠右，分开得越晚', 'the further right the fork, the later the split'), true)]), p('read', 'near', { is: 0, text: z('最近的一对', 'the closest pair'), options: [all[0].names.join('–')] }),
            ];
        },
    }),
];
//# sourceMappingURL=kit-heredity.js.map