/** 常见的病是怎么来的：斑块、心梗、脑卒中、肿瘤、血栓、肺、肝、肾、胃、贫血、血细胞、骨折、炎症、伤口。 */
import { line, neat, num, p, range, said } from './kit-parts.js'
import { blob, only, oval, pen, ringOf, smooth, tidy, type More, type Spot } from './kit-sketch.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

const PLACES: Readonly<Record<string, readonly [string, string, string, string]>> = { heart: ['冠状动脉', 'heart artery', '心肌梗死', 'heart attack'], brain: ['脑动脉', 'brain artery', '脑梗死', 'stroke'], leg: ['腿上的动脉', 'leg artery', '走路腿疼，重了会坏死', 'pain on walking, then tissue dies'] }
const WALLS: Readonly<Record<string, readonly [string, string, string]>> = { LAD: ['前壁', 'front wall', 'V₁–V₄'], RCA: ['下壁', 'lower wall', 'II, III, aVF'], LCX: ['侧壁', 'side wall', 'I, aVL, V₅, V₆'] }
/** 心梗以后 h 小时，三种标志物大约是峰值的几成。 */
const rise = (h: number, up: number, top: number, off: number): number => (h <= up ? 0 : h < top ? Math.sin(Math.PI / 2 * (h - up) / (top - up)) ** 1.6 : Math.exp(-(((h - top) / off) ** 1.4)))
const MARK: readonly (readonly [string, string, string, number, number, number])[] = [['肌红蛋白', 'myoglobin', 'green', 1, 8, 9], ['CK-MB', 'CK-MB', 'blue', 4, 20, 24], ['肌钙蛋白', 'troponin', 'hot', 3, 24, 120]]
export const markerAt = (i: number, h: number): number => rise(h, MARK[i]![3], MARK[i]![4], MARK[i]![5])
const LUNGS: Readonly<Record<string, readonly [string, string, string, string, string, string]>> = { healthy: ['健康', 'healthy', '气道敞开，肺泡一个个分开', 'open tube, many small sacs', '没有堵', 'nothing'], asthma: ['哮喘', 'asthma', '肌肉一收、黏液一多，气道变窄', 'muscle tightens, mucus fills the tube', '气道，能恢复', 'the tube, and it can open again'], COPD: ['慢阻肺', 'COPD', '肺泡壁坏了并成大泡，气出不来', 'walls break down, air is trapped', '气道和肺泡，恢复不了', 'tube and sacs, for good'], pneumonia: ['肺炎', 'pneumonia', '肺泡里灌满了脓水，氧进不去', 'sacs full of fluid: no oxygen gets in', '肺泡，治好能恢复', 'the sacs, until treated'], tuberculosis: ['肺结核', 'tuberculosis', '免疫细胞围成一圈，把菌关在里面', 'immune cells wall the germs in', '一小块，中间会坏成空洞', 'one patch that can turn hollow'] }
const LEAKS: Readonly<Record<string, readonly [string, string, boolean, boolean, string, string]>> = { healthy: ['健康', 'healthy', false, false, '水和小分子过去，大的留下', 'water and small things pass, big ones stay'], nephritic: ['肾炎综合征', 'nephritic', true, true, '发炎把网弄破，红细胞漏出来', 'inflamed and torn: red cells leak'], nephrotic: ['肾病综合征', 'nephrotic', true, false, '挡蛋白的那层坏了，蛋白漏光', 'the protein barrier fails: protein pours out'] }
const DEPTH: Readonly<Record<string, readonly [number, string, string, string, string]>> = { healthy: [0, '黏液和酸碱正好打平', 'mucus holds the acid off', '没有', 'none'], erosion: [1, '只破了表面一层', 'only the top layer is broken', '黏膜层', 'mucosa'], ulcer: [2, '穿过黏膜肌层，成了坑', 'a pit through the muscle of the lining', '黏膜下层或肌层', 'below the lining'], perforation: [4, '整面墙穿了，要马上开刀', 'right through the wall: surgery now', '全层', 'the whole wall'] }

export const ILLNESS: readonly Material[] = [
  material<{ where: string }>({
    name: 'plaque-grow', title: ['动脉粥样硬化：斑块怎么长、怎么突然堵死', 'How a plaque grows and breaks'], course: 'medicine',
    cue: /(?:动脉)?粥样(?:硬化|斑块)|斑块(?:破裂|形成|脱落|稳定)|(?:动脉|血管|管壁|脂质).{0,12}斑块|泡沫细胞|冠心病|动脉硬化|atheroscleros|atheroma|plaque (?:rupture|formation)|foam cell|coronary (?:artery|heart) disease/i,
    shows: 'an artery cut lengthways: fat seeps into the wall, eater cells swell with it, a lump with a cap grows, and when the cap tears a clot shuts the vessel in minutes',
    inputs: { where: { value: 'heart', pick: Object.keys(PLACES) } }, end: 3,
    parts: ({ where }, z) => {
      const [cn, en, ecn, een] = PLACES[where]!, last = 3, lump = (id: string, h: number, more: More, tone = 'green'): Part => blob(id, [[-1.7, -1.02], [-1, -1 + h * 0.55], [0, -1 + h], [1, -1 + h * 0.55], [1.7, -1.02], [0, -1.12]], { fill: true, tone, ...more }), cells = [[-2.6, 0.5], [-1.6, -0.2], [-0.5, 0.55], [0.7, 0.35], [1.8, 0.6], [2.7, -0.1], [-3.2, -0.4], [3.3, 0.5]] as const
      return [
        p('space', 'sheet', { x: [-4.2, 4.2], y: [-2.9, 2] }), ...[1, -1].map((s) => p('box', `w${s}`, { x: 0, y: s * 1.25, w: 7.6, h: 0.5, square: true, fill: true, tone: 'hot' })), ...cells.map(([x, y], i) => oval(`r${i}`, x, y, 0.2, 0.13, { fill: true, tone: 'hot', ...(i > 0 && i < 5 ? { hide: 2 } : {}) })), p('arrow', 'fl', { x: -3.9, y: 0.1, x2: -3.3, y2: 0.1, tone: 'muted' }),
        ...[-0.9, -0.3, 0.3, 0.9].map((x, i) => p('circle', `f${i}`, { x, y: -1.15, r: 0.17, fill: true, tone: 'green', ...only(1, last) })), lump('p2', 1.2, only(2, last)), pen('cap', smooth([[-1.7, -0.98], [-1, -0.33], [0, 0.22], [1, -0.33], [1.7, -0.98]]), { tone: 'violet', thick: true, ...only(2, last) }), lump('p3', 1.2, { show: 3 }), pen('ca', smooth([[-1.7, -0.98], [-1, -0.33], [-0.25, 0.17]]), { tone: 'violet', thick: true, show: 3 }), pen('cb', smooth([[0.25, 0.17], [1, -0.33], [1.7, -0.98]]), { tone: 'violet', thick: true, show: 3 }), blob('cl', [[-0.9, 0.95], [-0.2, 0.15], [0.25, 0.1], [0.95, 0.95]], { fill: true, tone: 'hot', show: 3 }), p('text', 'cn', { x: 0, y: 0.62, text: z('血栓', 'clot'), tone: 'ink', show: 3 }), p('text', 'vn', { x: 0, y: 1.78, text: z(cn, en), tone: 'ink' }),
        line(0, 0, -2.4, z('血顺顺地过', 'blood runs through')), line(1, 0, -2.4, z('脂肪渗进壁里，细胞吃成泡沫', 'fat seeps in, cells swell with it')), line(2, 0, -2.4, z('长成斑块，外面一层帽（紫）', 'a plaque, with a cap (violet)')), line(3, 0, -2.4, z('帽破了，血栓几分钟堵死', 'the cap tears, a clot shuts it'), true), p('read', 'end', { is: 0, text: z('堵在这里就是', 'blocked here:'), options: [z(ecn, een)], show: 3, ask: true }), p('read', 'risk', { is: 1, text: z('最怕哪种斑块', 'the risky kind'), options: z('帽厚的|帽薄、脂肪多的', 'thick cap|thin cap, much fat').split('|'), show: 2 }),
      ]
    },
  }),
  material<{ artery: string; h: number }>({
    name: 'marker-hours', title: ['心肌梗死：哪根堵了，抽血看什么', 'Heart attack: markers over time'], course: 'medicine',
    cue: /心(?:肌)?梗(?:死|塞)?|急性冠(?:脉|状动脉)(?:综合征)?|肌钙蛋白|心肌(?:酶|标志物|坏死)|CK[-–]?MB|ST\s*段.{0,4}抬高|myocardial infarct|heart attack|troponin|acute coronary|cardiac (?:marker|enzyme)|ST[- ]elevation/i,
    shows: 'what leaks from dying heart muscle into the blood, hour by hour: one marker is early and brief, one late but stays for days; and which wall and leads belong to the artery',
    inputs: { artery: { value: 'LAD', pick: Object.keys(WALLS) }, h: num(6, 0, 168, ['发病几小时', 'hours since it began'], { step: 1, unit: 'h' }) },
    parts: ({ artery, h }, z) => {
      const wall = WALLS[artery]!, top = h > 72 ? 168 : 72
      return [
        p('axes', 'plane', { x: [0, neat(top * 1.04)], y: [0, 125], xLabel: 'h', yLabel: z('是峰值的 / %', 'of its peak / %') }), ...MARK.map(([, , tone], i) => pen(`m${i}`, range(91).map((k): Spot => [top * k / 90, 100 * markerAt(i, top * k / 90)]), { tone, thick: true })), ...MARK.map(([cn, en, tone], i) => p('text', `n${i}`, { x: neat([top * (top > 100 ? 0.13 : 0.2), top * (top > 100 ? 0.33 : 0.72), top * 0.78][i]!), y: [112, top > 100 ? 52 : 42, top > 100 ? 78 : 103][i]!, text: z(cn, en), tone })), p('line', 'now', { x: h, y: 0, x2: h, y2: 104, tone: 'muted', dash: true }), ...MARK.map(([, , tone], i) => p('dot', `d${i}`, { x: h, y: tidy(100 * markerAt(i, h)), tone })),
        p('read', 'wall', { is: 0, text: z(`${artery} 堵了，坏的是`, `${artery} blocked:`), options: [z(wall[0], wall[1])], ask: true }), p('read', 'lead', { is: 0, text: z('心电图看', 'ECG leads'), options: [wall[2]] }), p('read', 'tn', { is: tidy(100 * markerAt(2, h), 2), text: z('肌钙蛋白到峰值的', 'troponin, of its peak'), unit: '%' }),
      ]
    },
  }),
  material<{ side: string; cause: string }>({
    name: 'stroke-sides', title: ['脑卒中：左脑坏了，右边没劲', 'Stroke: the other side goes weak'], course: 'medicine',
    cue: /(?:脑)?卒中|脑(?:梗(?:死|塞)?|出血|溢血|血栓)|中风|偏瘫|溶栓|stroke(?! volume)|cerebral (?:infarct|h(?:a)?emorrhage)|hemipleg|thrombolysis/i,
    shows: 'the brain from above with the damaged patch, the nerve path crossing to the other side lower down, and the arm and leg it leaves without orders; blocked or bleeding changes what may be done',
    inputs: { side: { value: 'left', pick: ['left', 'right'] }, cause: { value: 'blocked', pick: ['blocked', 'bleeding'] } }, end: 2,
    parts: ({ side, cause }, z) => {
      const s = side === 'left' ? -1 : 1, clot = cause === 'blocked'
      return [
        p('space', 'sheet', { x: [-4.2, 4.2], y: [-3.6, 2.7] }), ...[-1, 1].map((k) => blob(`h${k}`, [[k * 0.06, 2.1], [k * 0.9, 2], [k * 1.45, 1.3], [k * 1.4, 0.4], [k * 0.8, -0.05], [k * 0.06, 0]], { tone: 'ink', thick: true })), ...(clot ? [blob('dm', [[s * 0.5, 1.6], [s * 1.1, 1.5], [s * 1.25, 0.9], [s * 0.7, 0.6], [s * 0.4, 1]], { fill: true, tone: 'muted' })] : [blob('dm', [[s * 0.5, 1.5], [s * 1, 1.55], [s * 1.15, 1], [s * 0.7, 0.7], [s * 0.45, 1]], { fill: true, tone: 'hot' })]), p('text', 'dn', { x: neat(s * 1.75), y: 1.5, side: side === 'left' ? 'left' : 'right', text: clot ? z('堵住，缺血', 'blocked') : z('破了，出血', 'bleeding'), tone: clot ? 'ink' : 'hot' }), p('text', 'L', { x: -1.75, y: 0.4, side: 'left', text: z('左脑', 'left brain'), tone: 'muted' }), p('text', 'R', { x: 1.75, y: 0.4, side: 'right', text: z('右脑', 'right brain'), tone: 'muted' }),
        pen('pa', smooth([[s * 0.8, 0.9], [s * 0.45, 0], [s * 0.2, -0.5], [-s * 0.3, -0.95], [-s * 0.45, -1.5]]), { tone: 'hot', thick: true, dash: true, show: 1 }), pen('pb', smooth([[-s * 0.8, 0.9], [-s * 0.45, 0], [-s * 0.2, -0.5], [s * 0.3, -0.95], [s * 0.45, -1.5]]), { tone: 'green', thick: true, show: 1 }), p('text', 'cr', { x: 0.75, y: -0.6, side: 'right', text: z('在这里交叉', 'they cross here'), tone: 'muted', show: 1 }), ...[-1, 1].flatMap((k) => { const weak = k === -s; return [p('circle', `hand${k}`, { x: k * 0.75, y: -1.95, r: 0.38, fill: true, tone: weak ? 'hot' : 'green', show: 2 }), p('text', `ht${k}`, { x: k * 1.3, y: -1.95, side: k < 0 ? 'left' : 'right', text: weak ? z(`${k < 0 ? '左' : '右'}边没劲`, `${k < 0 ? 'left' : 'right'} side weak`) : z(`${k < 0 ? '左' : '右'}边还好`, `${k < 0 ? 'left' : 'right'} side fine`), tone: weak ? 'hot' : 'green', show: 2 })] }),
        line(0, 0, -3.1, clot ? z('这一块没了血，几分钟就开始坏', 'no blood: cells start dying in minutes') : z('血压着脑子，位置越来越挤', 'the blood presses on the brain')), line(1, 0, -3.1, z('管动作的线往下走，到一半换边', 'the lines for moving change sides')), line(2, 0, -3.1, z('所以坏的一边和没劲的一边相反', 'so the weak side is the other one'), true), p('read', 'weak', { is: side === 'left' ? 1 : 0, text: z('哪边没劲', 'weak side'), options: z('左边|右边', 'left|right').split('|'), show: 2, ask: true }), p('read', 'talk', { is: side === 'left' ? 0 : 1, text: z('说话受影响吗', 'is speech hit'), options: z('多半会（语言区在左）|多半不会', 'likely, speech sits left|likely not').split('|'), show: 2 }), p('read', 'lys', { is: clot ? 0 : 1, text: z('能不能用溶栓药', 'clot-dissolving drug'), options: z('几小时内医生可能会用|绝不能，会出更多血', 'possible in the first hours|never: more bleeding').split('|'), show: 2 }),
      ]
    },
  }),
  material<{ hits: string[] }>({
    name: 'tumour-steps', title: ['肿瘤发生：坏一个基因还不够', 'How a tumour arises, step by step'], course: 'medicine',
    cue: /肿瘤(?:的)?(?:发生|形成|发展|转移)|癌(?:变|症的(?:发生|形成)|基因)|(?:抑|致)癌(?:基因|物)|(?:多阶段|多步)致癌|腺瘤.{0,4}癌|原位癌|浸润|(?:tumou?r|cancer) (?:formation|development|progression)|carcinogenesis|oncogene|tumou?r suppressor|adenoma|metastasis/i,
    shows: 'a row of cells on its base: one gene breaks and it divides a little too much, another and it piles up, a third and it turns wild, and with one more it breaks through the base',
    inputs: { hits: { value: ['APC', 'KRAS', 'SMAD4', 'TP53'], most: 4, is: 'the genes that break, in order; four give the whole way to invasion' } }, end: ({ hits }) => hits.length,
    parts: ({ hits }, z) => {
      const n = hits.length, heights: readonly (readonly number[])[] = [[1, 1, 1, 1, 1, 1, 1, 1, 1], [1, 1, 1, 2, 2, 2, 1, 1, 1], [1, 1, 2, 3, 3, 3, 2, 1, 1], [1, 2, 3, 4, 4, 4, 3, 2, 1], [1, 2, 3, 4, 4, 4, 3, 2, 1]], wild = (k: number): boolean => k >= 3, says: readonly (readonly [string, string])[] = [['规规矩矩一层', 'one tidy layer'], ['分裂得勤了一点', 'dividing a little too often'], ['堆成一个小息肉，还是良性', 'a small polyp, still harmless'], ['形状乱了，还没出墙：原位癌', 'wild cells, still inside: in situ'], ['穿过底膜，能跑到别处', 'through the base: it can spread']]
      const stage = (k: number): Part[] => { const more = k === n ? (k ? { show: k } : {}) : { ...(k ? { show: k } : {}), hide: k + 1 }; return [...heights[k]!.flatMap((h, i) => range(h).map((j) => { const x = (i - 4) * 0.62 + (wild(k) ? 0.09 * Math.sin(i * 5 + j * 3) : 0), y = -0.35 + j * 0.55 + (wild(k) ? 0.07 * Math.cos(i * 3 + j * 7) : 0), odd = i >= 4 - k && i <= 4 + k && k > 0; return p('circle', `c${k}_${i}_${j}`, { x: neat(x), y: neat(y), r: neat(odd && wild(k) ? 0.24 + 0.05 * Math.sin(i + j * 2) : 0.25), fill: true, tone: odd ? (wild(k) ? 'hot' : 'green') : 'blue', ...more }) })), ...(k === 4 ? ([[0, -1], [-0.45, -1.15], [0.4, -1.25], [0.05, -1.55], [1.2, -1.45]] as const).map(([x, y], i) => p('circle', `v${i}`, { x, y, r: 0.24, fill: true, tone: 'hot', ...more })) : [])] }
      return [
        p('space', 'sheet', { x: [-4.1, 4.1], y: [-3.4, 2.3] }), ...(n >= 4 ? [p('line', 'base', { x: -3.1, y: -0.68, x2: 3.1, y2: -0.68, tone: 'violet', thick: true, hide: 4 }), p('line', 'b1', { x: -3.1, y: -0.68, x2: -0.7, y2: -0.68, tone: 'violet', thick: true, show: 4 }), p('line', 'b2', { x: 0.7, y: -0.68, x2: 3.1, y2: -0.68, tone: 'violet', thick: true, show: 4 })] : [p('line', 'base', { x: -3.1, y: -0.68, x2: 3.1, y2: -0.68, tone: 'violet', thick: true })]), p('text', 'bn', { x: 2.2, y: -1.05, text: z('底膜', 'the base'), tone: 'violet' }), pen('ves', [[-3.1, -1.8], [3.1, -1.8]], { tone: 'hot', thick: true }), pen('ves2', [[-3.1, -2.15], [3.1, -2.15]], { tone: 'hot', thick: true }), p('text', 'vn', { x: -2.2, y: -1.45, text: z('血管', 'vessel'), tone: 'hot' }), ...range(n + 1).flatMap(stage), ...hits.map((g, k) => p('text', `g${k}`, { x: neat(-3.3 + k * 2.2), y: 1.95, text: `${g} ✕`, tone: 'hot', show: k + 1 })),
        ...range(n + 1).map((k) => line(k, 0, -2.95, z(...(says[k] as [string, string])), k === n)), p('read', 'n', { is: n, text: z('坏了几个基因', 'genes broken'), show: n }), p('read', 'out', { is: n >= 4 ? 0 : 1, text: z('会不会转移', 'can it spread'), options: z('会了|还不会', 'now it can|not yet').split('|'), show: n, ask: true }),
      ]
    },
  }),
  material<{ T: number; N: number; M: number }>({
    name: 'tnm-stage', title: ['肿瘤分期：多深、到没到淋巴结、跑没跑远', 'Staging a tumour: T, N, M'], course: 'medicine',
    cue: /(?:肿瘤|癌)(?:的)?(?:临床)?分期|(?<![A-Za-z])TNM|淋巴结转移|远处转移|(?:早|晚|中)期癌|(?:tumou?r|cancer) stag(?:e|ing)|\bTNM\b|lymph node (?:metastasis|involvement)|distant metastas/i,
    shows: 'the wall of the large bowel in layers with the tumour reaching down to one of them, the nodes beside it and a far organ; three letters together give the stage',
    inputs: { T: num(3, 1, 4, ['T：长多深', 'T: how deep'], { step: 1 }), N: num(1, 0, 2, ['N：淋巴结', 'N: nodes'], { step: 1 }), M: num(0, 0, 1, ['M：远处', 'M: far away'], { step: 1 }) }, end: 2,
    parts: ({ T: a, N: b, M: c }, z) => {
      const [T, N, M] = [a, b, c].map(Math.round) as [number, number, number], stage = M ? 3 : N ? 2 : T > 2 ? 1 : 0, layers = [['黏膜', 'lining'], ['黏膜下层', 'submucosa'], ['肌层', 'muscle'], ['外面的脂肪', 'fat outside']] as const, Y = (i: number): number => neat(1.35 - i * 0.7), deep = [0, 0.95, 1.6, 2.3, 2.95][T]!, hit = N === 0 ? 0 : N === 1 ? 2 : 5
      return [
        p('space', 'sheet', { x: [-4.4, 4.5], y: [-3.6, 2.5] }), ...layers.map((_, i) => p('box', `l${i}`, { x: -1.1, y: Y(i), w: 3.8, h: 0.7, square: true, fill: true, tone: ['violet', 'muted', 'blue', 'green'][i]! })), ...layers.map(([cn, en], i) => p('text', `n${i}`, { x: 0.95, y: Y(i), side: 'right', text: z(cn, en), tone: 'ink' })), blob('tu', [[-2.2, 1.95], [-1.1, 2.15], [0, 1.95], [-0.3, neat(1.75 - deep * 0.6)], [-1.1, neat(1.75 - deep)], [-1.9, neat(1.75 - deep * 0.6)]], { fill: true, tone: 'hot', thick: true }),
        ...range(6).map((i) => p('circle', `no${i}`, { x: neat(-2.9 + i * 0.75), y: -1.75, r: 0.22, fill: true, tone: i < hit ? 'hot' : 'muted', show: 1 })), p('text', 'nn', { x: 1.5, y: -1.75, side: 'right', text: z('旁边的淋巴结', 'nodes nearby'), tone: hit ? 'hot' : 'muted', show: 1 }), blob('lv', [[2.9, 2], [3.9, 2.1], [4.2, 1.6], [3.5, 1.25], [2.8, 1.5]], { fill: true, tone: 'muted', show: 2 }), p('text', 'ln', { x: 3.5, y: 0.85, text: z('肝', 'liver'), tone: 'muted', show: 2 }), ...(M ? [p('circle', 'm1', { x: 3.25, y: 1.7, r: 0.16, fill: true, tone: 'hot', show: 2 }), p('circle', 'm2', { x: 3.75, y: 1.75, r: 0.13, fill: true, tone: 'hot', show: 2 })] : []),
        line(0, 0, -2.5, z(`T${T}：长到${layers[T - 1]![0]}`, `T${T}: down to the ${layers[T - 1]![1]}`)), line(1, 0, -2.5, N ? z(`N${N}：${N === 1 ? '1～3 个' : '4 个以上'}淋巴结里有`, `N${N}: ${N === 1 ? '1 to 3' : '4 or more'} nodes hit`) : z('N0：淋巴结里没有', 'N0: nodes are clean')), line(2, 0, -2.5, M ? z('M1：跑到了远处', 'M1: it has spread far away') : z('M0：远处没有', 'M0: nothing far away'), true), p('text', 'ex', { x: 0, y: -3.15, text: z('以结直肠癌为例', 'for cancer of the large bowel'), tone: 'muted' }), p('read', 'stage', { is: stage, text: z(`T${T}N${N}M${M} 是`, `T${T}N${N}M${M} is`), options: z('I 期|II 期|III 期|IV 期', 'stage I|stage II|stage III|stage IV').split('|'), show: 2, ask: true }),
      ]
    },
  }),
  material<{ cause: string }>({
    name: 'clot-triad', title: ['血栓：三个原因，和它会跑到哪儿', 'Why clots form and where they go'], course: 'medicine',
    cue: /血栓(?:的)?(?:形成|栓塞|三要素)?(?!素)|(?:肺)?栓塞|深静脉|(?:血液)?高凝|魏尔(?:啸|肖)|thrombos|thromb(?:us|oembol)|(?:pulmonary )?embol(?:ism|us)|deep vein|virchow|hypercoagulab/i,
    shows: 'three corners that make a clot likely: a hurt wall, slow blood, blood too ready to clot; then a clot in the leg breaks off, goes through the heart and sticks in the lung',
    inputs: { cause: { value: 'slow flow', pick: ['hurt wall', 'slow flow', 'sticky blood'] } }, end: 2,
    parts: ({ cause }, z) => {
      const list = [['hurt wall', 0, 1.9, z('血管壁伤了', 'hurt wall'), z('手术、斑块破裂、抽烟', 'surgery, torn plaque, smoking')], ['slow flow', -2.7, -0.7, z('血流慢了', 'slow flow'), z('久坐长途车、长期卧床', 'long journeys, lying in bed')], ['sticky blood', 2.7, -0.7, z('血太容易凝', 'sticky blood'), z('怀孕、肿瘤、遗传', 'pregnancy, cancer, genes')]] as const, own = list.find(([k]) => k === cause)!, route = [z('腿', 'leg'), z('右心', 'R heart'), z('肺', 'lung')]
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-4, 2.6] }), ...([[0, 1], [1, 2], [2, 0]] as const).map(([a, b], i) => (([x, y, x2, y2]) => p('line', `e${i}`, { x: x!, y: y!, x2: x2!, y2: y2!, tone: 'muted', thick: true }))(i === 1 ? [-1.35, -0.7, 1.35, -0.7] : i === 0 ? [-0.5, 1.45, -2.3, -0.25] : [2.3, -0.25, 0.5, 1.45])), ...list.map(([k, x, y, name], i) => p('box', `b${i}`, { x, y, w: 2.6, h: 0.8, fill: true, tone: k === cause ? 'hot' : 'blue', text: name })), blob('cl', [[-0.5, 0.4], [0, 0.65], [0.55, 0.35], [0.45, -0.15], [-0.1, -0.25], [-0.55, 0]], { fill: true, tone: 'hot' }), p('text', 'cn', { x: 0, y: 0.2, text: z('血栓', 'clot'), tone: 'ink' }), ...route.map((t, i) => p('box', `r${i}`, { x: neat(-2.7 + i * 2.7), y: -2.3, w: 1.5, h: 0.75, fill: true, tone: i === 2 ? 'hot' : 'muted', text: t, show: 2 })), p('arrow', 'a1', { from: 'r0', to: 'r1', tone: 'hot', thick: true, show: 2 }), p('arrow', 'a2', { from: 'r1', to: 'r2', tone: 'hot', thick: true, show: 2 }),
        line(0, 0, -3.5, z('三样占上一样，就容易凝', 'any one of the three is enough')), line(1, 0, -3.5, own[4]), line(2, 0, -3.5, z('腿里的掉下来，卡在肺里', 'one from the leg sticks in the lung'), true), p('read', 'go', { is: 0, text: z('腿上静脉的血栓先到', 'a clot from a leg vein ends in'), options: z('肺|脑', 'the lung|the brain').split('|'), show: 2, ask: true }),
      ]
    },
  }),
  material<{ which: string }>({
    name: 'lung-trouble', title: ['肺病：气道坏了还是肺泡坏了', 'What goes wrong in the lungs'], course: 'medicine',
    cue: /哮喘|慢(?:性)?阻(?:塞性)?肺|肺(?:气肿|炎|结核|部感染)|(?<![A-Za-z])COPD|结核(?:病|菌|结节)?|支气管(?:炎|痉挛|哮喘)|asthma|\bCOPD\b|emphysema|pneumonia|tuberculosis|bronchitis|bronchospasm/i,
    shows: 'an airway cut across beside a bunch of air sacs, healthy first and then ill: a tight tube full of mucus, sacs fused into bags, sacs full of fluid, or a walled-off knot',
    inputs: { which: { value: 'asthma', pick: Object.keys(LUNGS) } }, end: 1,
    parts: ({ which }, z) => {
      const [cn, en, wcn, wen, pcn, pen2] = LUNGS[which]!, ill = which !== 'healthy', spots: readonly Spot[] = [[2, 1.05], [1.15, 0.65], [2.85, 0.65], [1.05, -0.3], [2.95, -0.3], [1.6, -0.95], [2.45, -0.95], [2, 0.1]], tube = (id: string, tight: boolean, more: More): Part[] => [p('circle', `${id}m`, { x: -2, y: 0, r: 1.25, fill: true, tone: tight ? 'hot' : 'muted', ...(tight ? { thick: true } : {}), ...more }), p('circle', `${id}l`, { x: -2, y: 0, r: tight ? 0.52 : 0.98, fill: true, tone: 'blue', ...more }), ...(tight ? [blob(`${id}s`, [[-2.4, -0.1], [-2, -0.05], [-1.6, -0.12], [-1.75, -0.42], [-2.25, -0.42]], { fill: true, tone: 'green', ...more })] : [])], sacs = (id: string, full: boolean, more: More): Part[] => spots.map(([x, y], i) => p('circle', `${id}${i}`, { x, y, r: 0.45, fill: true, tone: full && i !== 1 && i !== 2 ? 'green' : 'blue', ...more }))
      const first = ill ? { hide: 1 } : {}, then = { show: 1 }
      return [
        p('space', 'sheet', { x: [-4.1, 4.1], y: [-3.1, 2.5] }), p('text', 't1', { x: -2, y: 1.95, text: z('气道（横切）', 'airway, cut across'), tone: 'ink' }), p('text', 't2', { x: 2, y: 1.95, text: z('肺泡', 'air sacs'), tone: 'ink' }), ...tube('a', false, first), ...sacs('b', false, first), ...(ill ? [...tube('c', which === 'asthma' || which === 'COPD', then), ...(which === 'COPD' ? [blob('big', [[1.1, 1], [2.1, 1.3], [3.1, 0.8], [3.1, -0.4], [2.2, -1.25], [1.1, -0.8], [0.8, 0.1]], { fill: true, tone: 'blue', show: 1 }), pen('w1', [[1.9, 1.25], [2, 0.7]], { tone: 'blue', show: 1 }), pen('w2', [[1, -0.7], [1.45, -0.4]], { tone: 'blue', show: 1 })] : which === 'tuberculosis' ? [...[0, 1, 2, 4].map((i) => p('circle', `d${i}`, { x: spots[i]![0], y: spots[i]![1], r: 0.45, fill: true, tone: 'blue', show: 1 })), p('circle', 'kn', { x: 1.75, y: -0.45, r: 0.38, fill: true, tone: 'hot', show: 1 }), ...ringOf(1.75, -0.45, 0.68, 0.68, 0, 11).map(([x, y], i) => p('circle', `k${i}`, { x: neat(x), y: neat(y), r: 0.17, fill: true, tone: 'violet', show: 1 }))] : sacs('e', which === 'pneumonia', then))] : []),
        line(0, 0, -2.65, ill ? z('先看健康的样子', 'first, how it should look') : z(wcn, wen), !ill), ...(ill ? [line(1, 0, -2.65, z(wcn, wen), true)] : []), p('read', 'where', { is: 0, text: z(`${cn}坏在`, `${en}: the trouble is`), options: [z(pcn, pen2)], show: ill ? 1 : 0, ask: true }),
      ]
    },
  }),
  material<{ FEV1: number; FVC: number; norm: number; after: number }>({
    name: 'breath-test', title: ['肺功能：一口气吹出去，第一秒有多少', 'Spirometry'], course: 'medicine',
    cue: /肺功能(?:检查|测定|图)?|(?:第一秒|一秒)(?:用力)?呼气|(?<![A-Za-z])FEV|(?<![A-Za-z])FVC|(?:阻塞|限制)性(?:通气|肺)|支气管(?:舒张|激发)试验|spirometr|\bFEV|\bFVC\b|(?:obstructive|restrictive) (?:lung|pattern|disease)|bronchodilator (?:test|response)/i,
    shows: 'how much air has come out against time in one hard breath: the first second against the whole breath tells a narrow airway from a small lung, and a puff of medicine shows if it opens',
    inputs: { FEV1: num(1.8, 0.2, 8, ['第一秒吹出', 'in the first second'], { step: 0.1, unit: 'L' }), FVC: num(3.6, 0.3, 9, ['一共吹出', 'the whole breath'], { step: 0.1, unit: 'L' }), norm: num(4, 0.5, 9, ['该有的总量', 'the whole breath expected'], { step: 0.1, unit: 'L' }), after: num(2.2, 0, 8, ['用药后第一秒', 'first second after medicine'], { step: 0.1, unit: 'L', opt: true, unsaid: 0 }) },
    check: ({ FEV1, FVC, after }) => (FEV1 >= FVC ? 'the first second must be less than the whole breath' : after >= FVC * 1.5 ? 'after the medicine the first second cannot be larger than the whole breath' : undefined),
    parts: ({ FEV1, FVC, norm, after }, z) => {
      const tau = (a: number, b: number): number => -1 / Math.log(1 - Math.min(0.99, a / b)), draw = (id: string, a: number, b: number, more: More): Part => pen(id, range(61).map((i): Spot => [i / 10, b * (1 - Math.exp(-i / 10 / tau(a, b)))]), more), ratio = 100 * FEV1 / FVC, part = 100 * FVC / norm, kind = ratio < 70 ? (part < 80 ? 2 : 0) : part < 80 ? 1 : 3, top = Math.max(norm, FVC, after) * 1.18, whole = Math.max(FVC, after * 1.1), gain = after - FEV1, opens = gain >= 0.2 && gain / FEV1 >= 0.12
      return [
        p('axes', 'plane', { x: [0, 6.4], y: [0, neat(top)], xLabel: 's', yLabel: 'L' }), draw('n', norm * 0.82, norm, { tone: 'green', dash: true }), draw('me', FEV1, FVC, { tone: 'hot', thick: true }), ...(after > 0 ? [draw('af', after, whole, { tone: 'blue', thick: true })] : []), p('line', 'one', { x: 1, y: 0, x2: 1, y2: neat(top * 0.92), tone: 'muted', dash: true }), p('dot', 'd', { x: 1, y: FEV1, tone: 'hot' }), p('text', 'nn', { x: 4.8, y: neat(norm + top * 0.05), text: z('该有的样子', 'expected'), tone: 'green' }), ...(after > 0 ? [p('text', 'an', { x: 2.5, y: neat(Math.max(top * 0.12, FEV1 * 0.55)), side: 'right', text: z('蓝：用药以后', 'blue: after medicine'), tone: 'blue' })] : []),
        p('read', 'r', { is: tidy(ratio, 3), text: 'FEV₁/FVC', unit: '%', ask: true }), p('read', 'kind', { is: kind, text: z('是哪种', 'pattern'), options: z('阻塞性：气道窄|限制性：肺小了|两种都有|正常', 'obstructive: narrow airway|restrictive: small lung|both|normal').split('|') }), ...(after > 0 ? [p('read', 'open', { is: opens ? 0 : 1, text: z(`用药后多 ${said(Math.round(gain * 1000))} mL`, `medicine adds ${said(Math.round(gain * 1000))} mL`), options: z('能松开|松不开', 'it opens|it does not').split('|') })] : []),
      ]
    },
  }),
  material<{ look: string }>({
    name: 'liver-scar', title: ['肝硬化：肝里结了疤，血过不去', 'Cirrhosis'], course: 'medicine',
    cue: /肝(?:硬化|纤维化|腹水)|门(?:静)?脉高压|腹水|食管(?:胃底)?静脉曲张|cirrhosis|liver (?:fibrosis|scar)|portal (?:hypertension|pressure)|ascites|varices/i,
    shows: 'the liver in the path of the blood from the gut: once scars stand in the way, pressure builds up behind and shows in three places, while the liver itself does less and less',
    inputs: { look: { value: 'veins', pick: ['veins', 'belly water', 'spleen'] } }, end: 2,
    parts: ({ look }, z) => {
      const spots = [['veins', -2.9, 0.9, z('食管静脉鼓起来', 'swollen veins'), z('一破就大出血', 'they burst and bleed')], ['belly water', 0, -1.75, z('肚子里积水', 'belly water'), z('压力高，白蛋白又少', 'high pressure, little albumin')], ['spleen', -2.9, -0.5, z('脾变大', 'big spleen'), z('血小板被它拆得更多', 'it breaks down more platelets')]] as const, own = spots.find(([k]) => k === look)!
      return [
        p('space', 'sheet', { x: [-4.4, 4.4], y: [-3.3, 2.3] }), blob('li', [[0.3, 1.5], [2.2, 1.8], [3.6, 1.2], [3.7, 0.1], [2.5, -0.6], [1.2, -0.3], [0.2, 0.4]], { fill: true, tone: 'hot', thick: true }), ...([[1, 0.9], [1.7, 1.2], [2.5, 1.1], [3.1, 0.7], [1.5, 0.35], [2.3, 0.35], [2.9, -0.05], [2.2, -0.3]] as const).map(([x, y], i) => p('circle', `n${i}`, { x, y, r: 0.3, fill: true, thick: true, tone: 'muted', show: 1 })), p('text', 'ln', { x: 2.9, y: -0.95, text: z('肝', 'liver'), tone: 'hot' }), p('arrow', 'pv', { x: -1.1, y: -0.75, x2: 0.3, y2: 0.35, tone: 'blue', thick: true }), p('text', 'pn', { x: -0.1, y: -0.75, side: 'right', text: z('门静脉', 'portal vein'), tone: 'blue' }),
        ...spots.flatMap(([k, x, y, name], i) => [p('box', `b${i}`, { x, y, w: 2.7, h: 0.72, fill: true, tone: k === look ? 'hot' : 'muted', text: name, show: 2 }), p('arrow', `a${i}`, i === 1 ? { x: -0.85, y: -0.75, x2: -0.4, y2: -1.35, tone: 'hot', show: 2 } : { x: -1.05, y: neat(-0.55 + (i === 0 ? 0.1 : 0)), x2: -1.5, y2: neat(i === 0 ? 0.6 : -0.5), tone: 'hot', show: 2 })]),
        line(0, 0, -2.85, z('肠子来的血都先过肝', 'blood from the gut passes the liver first')), line(1, 0, -2.85, z('反复受伤，结成一个个疤结', 'hurt again and again: knots of scar')), line(2, 0, -2.85, own[4], true), p('read', 'p', { is: 0, text: z('门静脉的压力', 'pressure in that vein'), options: z('升高|降低', 'up|down').split('|'), show: 1, ask: true }), p('read', 'less', { is: 0, text: z('肝少做了', 'the liver makes less'), options: z('白蛋白、凝血因子', 'albumin and clotting factors').split('|'), show: 2 }),
      ]
    },
  }),
  material<{ state: string }>({
    name: 'kidney-leak', title: ['肾小球的滤网：漏蛋白还是漏血', 'When the kidney filter leaks'], course: 'medicine',
    cue: /(?:肾小球)?肾(?:炎|病综合征)|(?:蛋白|血)尿|滤过(?:膜|屏障)|足细胞|(?:nephri|nephro)tic|glomerulonephritis|proteinuria|h(?:a)?ematuria|filtration barrier|podocyte/i,
    shows: 'the three layers of the filter with what is in the blood above: water and small things always pass, protein only when the fine layer fails, red cells only when it is torn',
    inputs: { state: { value: 'nephrotic', pick: Object.keys(LEAKS) } }, end: 1,
    parts: ({ state }, z) => {
      const [cn, en, prot, red, scn, sen] = LEAKS[state]!, gapAt = [-2.25, -0.75, 0.75, 2.25], layer = (id: string, y: number, tone: string, torn: boolean): Part[] => range(5).map((i) => { const a = -3.3 + i * 1.5 + (i ? 0.16 : -0.1), b = i === 4 ? 3.4 : -3.3 + (i + 1) * 1.5 - 0.16 - 0.3, gone = torn && i === 2; return p('line', `${id}${i}`, { x: neat(a - (i ? 0.3 : 0)), y, x2: neat(b), y2: y, tone, thick: true, ...(gone ? { dash: true } : {}) }) })
      return [
        p('space', 'sheet', { x: [-4, 4.3], y: [-3.4, 2.5] }), p('text', 'bl', { x: -3.4, y: 2.1, side: 'right', text: z('血里', 'blood'), tone: 'hot' }), p('text', 'ur', { x: -3.4, y: -1.9, side: 'right', text: z('尿里', 'urine'), tone: 'green' }), ...layer('a', 0.55, 'violet', red), ...layer('b', 0.15, 'blue', red), ...layer('c', -0.25, 'green', prot), ...gapAt.map((x, i) => p('dot', `w${i}`, { x, y: 1.05, tone: 'blue' })), ...[-1.5, 1.5].map((x, i) => p('circle', `p${i}`, { x, y: 1.3, r: 0.22, fill: true, tone: 'violet' })), ...[0, 2.9].map((x, i) => oval(`r${i}`, x, 1.55, 0.42, 0.28, { fill: true, tone: 'hot' })), p('text', 'k1', { x: 3.3, y: 2.1, text: z('红细胞', 'red cell'), tone: 'hot' }), p('text', 'k2', { x: 1.5, y: 1.85, text: z('蛋白', 'protein'), tone: 'violet' }),
        ...gapAt.map((x, i) => p('arrow', `ga${i}`, { x, y: 0.85, x2: x, y2: -0.75, tone: 'blue', show: 1 })), ...gapAt.map((x, i) => p('dot', `gw${i}`, { x, y: -0.95, tone: 'blue', show: 1 })), ...(prot ? [-1.5, 1.5].slice(0, red ? 1 : 2).map((x, i) => p('circle', `gp${i}`, { x: neat(x * 0.9), y: -1.3, r: 0.22, fill: true, tone: 'violet', show: 1 })) : []), ...(red ? [oval('gr', 0.15, -1.35, 0.42, 0.28, { fill: true, tone: 'hot', show: 1 })] : []),
        line(0, 0, -2.9, z('三层滤网，一层比一层细', 'three layers, each finer')), line(1, 0, -2.9, z(scn, sen), true), p('read', 'prot', { is: prot ? (red ? 1 : 0) : 2, text: z('尿里蛋白', 'protein in urine'), options: z('很多，人会肿|有一些|没有', 'a lot: swelling|some|none').split('|'), show: 1, ask: true }), p('read', 'rbc', { is: red ? 0 : 1, text: z('尿里红细胞', 'red cells in urine'), options: z('有|没有', 'yes|none').split('|'), show: 1 }), p('read', 'nm', { is: 0, text: z('叫', 'called'), options: [z(cn, en)], show: 1 }),
      ]
    },
  }),
  material<{ depth: string }>({
    name: 'ulcer-balance', title: ['溃疡：酸在攻，黏膜在守', 'Ulcers: attack and defence'], course: 'medicine',
    cue: /(?:胃|十二指肠|消化性)?溃疡(?!性结肠)|幽门螺(?:杆|旋)菌|胃(?:黏膜|酸)(?:屏障|损伤|过多)|胃穿孔|(?:peptic|gastric|duodenal|stomach) ulcer|helicobacter|H\.? ?pylori|gastric (?:acid|mucosa)/i,
    shows: 'the wall of the stomach in layers with a pit of chosen depth, what attacks it on one side and what protects it on the other',
    inputs: { depth: { value: 'ulcer', pick: Object.keys(DEPTH) } }, end: 1,
    parts: ({ depth }, z) => {
      const [d, scn, sen, lcn, len] = DEPTH[depth]!, names = [['黏液', 'mucus', 'green'], ['黏膜', 'mucosa', 'violet'], ['黏膜下层', 'submucosa', 'muted'], ['肌层', 'muscle', 'hot'], ['外膜', 'outside', 'blue']] as const, Y = (i: number): number => neat(0.95 - i * 0.72), low = [0, 0.05, -0.95, 0, -2.25][d]!, attack = [z('胃酸', 'acid'), z('幽门螺杆菌', 'H. pylori'), z('止痛药', 'painkillers')], guard = [z('黏液', 'mucus'), z('碳酸氢盐', 'bicarbonate'), z('血流', 'blood flow')]
      return [
        p('space', 'sheet', { x: [-4.4, 4.5], y: [-3.9, 3.1] }), ...names.map(([, , tone], i) => p('box', `l${i}`, { x: -0.3, y: Y(i), w: 5.4, h: 0.72, square: true, fill: true, tone })), ...names.map(([cn, en], i) => p('text', `n${i}`, { x: 2.55, y: Y(i), side: 'right', text: z(cn, en), tone: 'ink' })), ...(d ? [blob('pit', [[-1.5, 1.3], [-0.3, 1.32], [0.9, 1.3], [0.45, neat((1.3 + low) / 2)], [-0.3, low], [-1.05, neat((1.3 + low) / 2)]], { fill: true, tone: 'ink', thick: true, show: 1 })] : []), ...attack.map((t, i) => p('text', `a${i}`, { x: neat(-3.3 + i * 1.5), y: i % 2 ? 2.7 : 2.15, text: t, tone: 'hot' })), p('arrow', 'at', { x: -1.8, y: 1.85, x2: -1.8, y2: 1.4, tone: 'hot', thick: true }), ...guard.map((t, i) => p('text', `g${i}`, { x: neat(1 + i * 1.35), y: i % 2 ? 2.7 : 2.15, text: t, tone: 'green' })),
        line(0, 0, -2.85, z('橙的在攻，绿的在守', 'orange attacks, green defends')), line(1, 0, -2.85, z(scn, sen), true), p('read', 'dp', { is: 0, text: z('伤到', 'it reaches'), options: [z(lcn, len)], show: 1, ask: true }), p('read', 'two', { is: 0, text: z('最常见的两个原因', 'two commonest causes'), options: z('幽门螺杆菌和止痛药', 'H. pylori and painkillers').split('|'), show: 1 }),
      ]
    },
  }),
  material<{ Hb: number; MCV: number; who: string }>({
    name: 'anaemia-sort', title: ['贫血：先看红细胞大还是小', 'Sorting out anaemia'], course: 'medicine',
    cue: /贫血|(?:平均)?红细胞(?:平均)?体积|(?<![A-Za-z])MCV|缺铁(?:性)?|地中海|巨幼|(?:小|大)细胞(?:低色素)?性?|an(?:a)?emi[ac]|\bMCV\b|iron deficiency|microcytic|macrocytic|megaloblastic|thalass/i,
    shows: 'red cells drawn to size beside a normal one, paler when they carry less, and the three ways on: small, normal or large cells, each with its usual causes',
    inputs: { Hb: num(85, 20, 220, ['血红蛋白', 'hemoglobin'], { step: 1, unit: 'g/L' }), MCV: num(70, 40, 160, ['红细胞平均体积', 'mean cell volume'], { step: 1, unit: 'fL' }), who: { value: 'woman', pick: ['woman', 'man'], opt: true, unsaid: 'woman' } },
    parts: ({ Hb, MCV, who }, z) => {
      const low = Hb < (who === 'man' ? 130 : 120), k = MCV < 80 ? 0 : MCV > 100 ? 2 : 1, r = (v: number): number => 0.62 * Math.cbrt(v / 90) ** 2, hollow = 0.4 + 0.28 * Math.max(0, Math.min(1, (130 - Hb) / 90)), ways = [[z('小', 'small'), z('缺铁、地中海贫血', 'iron, thalassaemia')], [z('正常', 'normal'), z('失血、慢性病、肾病', 'bleeding, illness, kidneys')], [z('大', 'large'), z('缺 B₁₂ 或叶酸', 'B₁₂ or folate')]] as const
      return [
        p('space', 'sheet', { x: [-4.5, 4.5], y: [-2.9, 2.3] }), p('circle', 'n', { x: -3, y: 1, r: 0.62, fill: true, tone: 'muted' }), p('circle', 'nh', { x: -3, y: 1, r: 0.25, tone: 'muted' }), p('text', 'nn', { x: -3, y: -0.05, text: z('正常 90 fL', 'normal 90 fL'), tone: 'muted' }), ...[-0.9, 0.9, 2.7].flatMap((x, i) => [p('circle', `c${i}`, { x, y: 1, r: neat(r(MCV)), fill: true, thick: true, tone: 'hot' }), p('circle', `h${i}`, { x, y: 1, r: neat(r(MCV) * hollow), tone: 'hot' })]), p('text', 'cn', { x: 0.9, y: -0.05, text: z(`这位 ${said(MCV)} fL`, `this one ${said(MCV)} fL`), tone: 'hot' }), ...ways.flatMap(([t, w], i) => [p('box', `b${i}`, { x: neat(-3 + i * 3), y: -1, w: 1.7, h: 0.72, fill: true, tone: i === k ? 'hot' : 'muted', text: t }), p('text', `w${i}`, { x: neat(-3 + i * 3), y: i % 2 ? -2.3 : -1.75, text: w, tone: i === k ? 'hot' : 'muted' })]),
        p('read', 'an', { is: low ? 0 : 1, text: z('算贫血吗', 'anaemia'), options: z('算|不算', 'yes|no').split('|') }), p('read', 'k', { is: k, text: z('红细胞', 'the cells are'), options: ways.map(([t]) => t), ask: true }),
      ]
    },
  }),
  material<{ WBC: number; Hb: number; PLT: number; blasts: number }>({
    name: 'blood-count', title: ['血常规：三样各多各少，像什么病', 'Reading a blood count'], course: 'medicine',
    cue: /血常规|白血病|(?:白细胞|血小板)(?:计数|减少|增多|升高|降低)|(?:原始|幼稚)细胞|全血细胞(?:计数|减少)|骨髓(?:象|穿刺|抑制)|blood count|leuk(?:a)?emia|(?:white (?:blood )?cell|platelet) count|blasts?\b.{0,10}(?:cell|%|marrow)|pancytopenia|\bCBC\b/i,
    shows: 'three bars against their normal bands, white cells, hemoglobin and platelets, and the marrow beside them: when wild young cells crowd it, the other kinds run short',
    inputs: { WBC: num(45, 0.1, 500, ['白细胞', 'white cells'], { step: 1, unit: '×10⁹/L' }), Hb: num(75, 20, 220, ['血红蛋白', 'hemoglobin'], { step: 1, unit: 'g/L' }), PLT: num(30, 1, 2000, ['血小板', 'platelets'], { step: 1, unit: '×10⁹/L' }), blasts: num(60, 0, 100, ['骨髓里的原始细胞', 'young wild cells in the marrow'], { step: 1, unit: '%', opt: true, unsaid: 0 }) },
    parts: ({ WBC, Hb, PLT, blasts }, z) => {
      const rows = [[z('白细胞', 'white cells'), WBC, 4, 10], [z('血红蛋白', 'hemoglobin'), Hb, 120, 160], [z('血小板', 'platelets'), PLT, 100, 300]] as const, L = 6.6, U = (v: number, a: number, b: number): number => { const t = Math.log(v / a) / Math.log(b / a); return neat(-2.2 + L * Math.min(1, Math.max(0, 0.34 + 0.3 * t * (Math.abs(t) > 1 ? 1 / Math.abs(t) * (1 + 0.45 * Math.log(Math.abs(t)) * 1.3) : 1)))) }, word = (v: number, a: number, b: number): number => (v < a ? 0 : v > b ? 2 : 1), low = rows.filter(([, v, a]) => v < a).length, n = 40, wild = Math.round(blasts / 100 * n)
      return [
        p('space', 'sheet', { x: [-4.5, 4.6], y: [blasts > 0 ? -4 : -1.9, 2.1] }), ...rows.flatMap(([name, v, a, b], i) => { const y = neat(1.5 - i * 1.15), k = word(v, a, b); return [p('text', `n${i}`, { x: -2.4, y, side: 'left', text: name, tone: 'ink' }), p('line', `x${i}`, { x: -2.2, y, x2: 4.4, y2: y, tone: 'muted' }), p('box', `o${i}`, { x: neat((U(a, a, b) + U(b, a, b)) / 2), y, w: neat(U(b, a, b) - U(a, a, b)), h: 0.5, square: true, fill: true, tone: 'green' }), p('dot', `d${i}`, { x: U(v, a, b), y, tone: k === 1 ? 'ink' : 'hot' }), p('text', `v${i}`, { x: U(v, a, b), y: neat(y + 0.45), text: said(v), tone: k === 1 ? 'ink' : 'hot' })] }), p('text', 'gn', { x: neat((U(4, 4, 10) + U(10, 4, 10)) / 2), y: -1.45, text: z('绿：正常范围', 'green: normal'), tone: 'green' }),
        ...(blasts > 0 ? [p('box', 'ma', { x: 0.9, y: -2.85, w: 6.8, h: 1.9, fill: false, tone: 'muted' }), p('text', 'mn', { x: -2.7, y: -2.85, side: 'left', text: z('骨髓', 'marrow'), tone: 'ink' }), ...range(n).map((i) => p('circle', `m${i}`, { x: neat(-2.1 + (i % 10) * 0.66), y: neat(-2.2 - Math.floor(i / 10) * 0.43), r: (i * 17) % n < wild ? 0.19 : 0.13, fill: true, tone: (i * 17) % n < wild ? 'hot' : 'blue' }))] : []),
        ...rows.map(([name, v, a, b], i) => p('read', `r${i}`, { is: word(v, a, b), text: name, options: z('低|正常|高', 'low|normal|high').split('|') })), ...(blasts > 0 ? [p('read', 'al', { is: blasts >= 20 ? 0 : 1, text: z('原始细胞到 20% 了吗', 'young cells 20 % or more'), options: z('到了：够急性白血病的标准|没到', 'yes: enough for acute leukaemia|no').split('|'), ask: true })] : [p('read', 'sum', { is: low, text: z('低了几样', 'how many are low'), ask: true })]),
      ]
    },
  }),
]
