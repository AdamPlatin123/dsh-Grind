/** 化学、有机、细胞遗传、生化、生理和医学补的素材拿课本题对答案：数是课本上的，或者另外算好的，不是从图上抄的。 */
import { expect, it } from 'vitest'

import { Kit } from '../../src/model/lecture/chalk/kit-build.js'
import { acidKind, BALANCE, bloodPH } from '../../src/model/lecture/chalk/kit-balance.js'
import { BONDS } from '../../src/model/lecture/chalk/kit-bonds.js'
import { CLINIC, resistAfter } from '../../src/model/lecture/chalk/kit-clinic.js'
import { ELECTRONS } from '../../src/model/lecture/chalk/kit-electrons.js'
import { FUEL } from '../../src/model/lecture/chalk/kit-fuel.js'
import { HEREDITY } from '../../src/model/lecture/chalk/kit-heredity.js'
import { ILLNESS, markerAt } from '../../src/model/lecture/chalk/kit-illness.js'
import { LABS } from '../../src/model/lecture/chalk/kit-lab.js'
import { ORGANELLES } from '../../src/model/lecture/chalk/kit-organelles.js'
import { ORGANS } from '../../src/model/lecture/chalk/kit-organs.js'
import { PROTEIN } from '../../src/model/lecture/chalk/kit-protein.js'
import { SPECTRA } from '../../src/model/lecture/chalk/kit-spectra.js'
import { engine } from '../../src/model/lecture/chalk/kit.js'
import type { Chalk, Field } from '../../src/model/lecture/chalk/types.js'

/** 数：读数该是多少；文字：读数显示的那句话里该有什么。 */
type Case = [string, Record<string, Field>, Record<string, number | string>]
/** 指着图认位置的，没有答案可对 */
const LOOKS = ['cell-parts', 'membrane-mosaic', 'mito-parts', 'chloro-parts', 'heart-rooms', 'vessel-wall', 'brain-map', 'ear-path', 'skin-layers', 'joint-parts']

const CASES: readonly Case[] = [
  // 化学：弱酸电离按二次方程解，不用近似
  ['polar-sum', { molecule: 'H₂O' }, { D: 1.85, so: '有极性' }],
  ['polar-sum', { molecule: 'CO₂' }, { D: 0, so: '没有' }],
  ['weak-acid', { Ka: 1.8e-05, c: 0.1 }, { a: 1.332671, pH: 2.875277, a2: 4.153595, pH2: 3.381576 }],
  ['drop-or-dissolve', { Ksp: 1.8e-10, M: 1e-05, X: 1e-05 }, { so: '不沉淀' }],
  ['drop-or-dissolve', { salt: 'CaF₂', Ksp: 5.3e-09, M: 0.001, X: 0.005, m: 1, n: 2 }, { Q: '2.5×10⁻⁸', so: '要沉淀' }],
  ['packed-balls', { how: 'ABAB' }, { n: 12, full: 74.048, like: 'Mg' }],
  ['packed-balls', { how: 'ABCABC' }, { n: 12, full: 74.048, like: 'Cu' }],
  ['complex-shape', { metal: 'Co', charge: 3, ligands: ['Cl -1', 'Cl -1', 'NH₃ 0', 'NH₃ 0', 'NH₃ 0', 'NH₃ 0'] }, { n: 6, form: '八面体', q: 1, iso: '反式' }],
  ['rust-cell', { how: 'scratched zinc coat' }, { who: 'Zn' }],
  ['rust-cell', { how: 'scratched tin coat' }, { who: 'Fe', eq: 'O₂ + 2H₂O + 4e⁻' }],
  ['boil-jump', { group: 'group 16' }, { real: 100 }],
  ['slip-layer', { how: 'metal' }, { so: '变形' }],
  ['enough-energy', { Ea: 50, T1: 300, T2: 310 }, { k: 1.90897 }],
  ['light-path', { d: 0.5 }, { kind: '溶液' }],
  ['light-path', { d: 20 }, { kind: '胶体', paper: '过得去', skin: '过不去' }],
  ['light-path', { d: 1000 }, { kind: '浊液', paper: '过不去' }],
  ['electron-count', { loses: 'Mn 2 7', gains: 'Bi 5 3' }, { ratio: '2 : 5', all: 10 }],
  ['electron-count', { loses: 'Al 0 3', gains: 'O 0 -2' }, { ratio: '2 : 3', all: 6, who: 'Al' }],
  ['proton-pass', { acid: 'HF F⁻ 3.17', base: 'CN⁻ HCN 9.21' }, { K: 6.04, so: '右' }],
  // 化学分析
  ['metal-titration', { lgK: 10.24, c: 0.02, V0: 25, cY: 0.01 }, { V: 50, jump: '5.17 → 7.24', ok: '能' }],
  ['metal-titration', { lgK: 6, c: 0.01, V0: 20, cY: 0.01 }, { V: 20, ok: '不能' }],
  ['silver-titration', { salts: ['Cl⁻ 1.8e-10', 'I⁻ 8.3e-17'], c: 0.1, V0: 25, cAg: 0.05 }, { V: 50, j0: 0.91, best: 'I⁻' }],
  ['flame-light', { metal: 'Cu', c: 2, k: 0.1 }, { A: 0.2, T: 63.09573, c: 2 }],
  ['glass-setup', { setup: 'reflux' }, { ask: '敞开' }],
  // 100 g 硝酸钾和 10 g 食盐溶在 80 g 热水里，冷到 20 ℃：水里还留得住 25.6 g
  ['cool-out', { solid: 'KNO₃', m: 100, md: 10, water: 80, hot: 70, cold: 20 }, { had: 125, out: 74.4, bad: 0, rate: 74.4 }],
  ['low-boil', { Tb: 100, dH: 40.7, P: 50 }, { T: 80.94 }],
  ['make-solution', { how: 'from a solid', c: 0.1, V: 250, M: 58.44 }, { m: 1.461, n: 25 }],
  ['make-solution', { how: 'by diluting', c: 0.1, V: 500, c1: 12 }, { V1: 4.166667, n: 50 }],
  ['weigh-twice', { weights: ['20.4312', '20.1187', '19.8043'] }, { p0: 0.3125, p1: 0.3144 }],
  ['ion-electrode', { charge: 1, E0: 400, x: -3, T: 25 }, { S: 59.16, E: 222.52, c: 0.001 }],
  ['ion-electrode', { charge: 2, E0: 200, x: -2, T: 25 }, { S: 29.58, E: 140.84 }],
  ['charge-drift', { pieces: ['A 4.7', 'B 6.9', 'C 9.6'], pH: 6.9 }, { plus: 'A', minus: 'C', stay: 'B' }],
  ['spin-down', { r: 10, rpm: 3000 }, { g: 1006.2, twice: 4024.8 }],
  // 有机
  ['push-electrons', { how: 'pushes a group out' }, { n: 2, from: '电子' }],
  ['push-electrons', { how: 'fills an empty place' }, { n: 1 }],
  ['lose-to-alkene', { how: 'E2', base: 'OH⁻', X: 'Br', left: ['CH₃', 'CH₃'], right: ['CH₃', 'H'] }, { rate: '卤代烃和碱', sub: 3 }],
  ['lose-to-alkene', { how: 'E1', X: 'Br', left: ['H', 'H'], right: ['CH₃', 'CH₃'] }, { rate: '只看卤代烃', sub: 2 }],
  ['radical-chain', { X: 'F' }, { all: -432 }],
  ['radical-chain', { X: 'Br' }, { d1: 73, all: -27 }],
  ['add-to-carbonyl', { R1: 'CH₃', R2: 'CH₃', comes: 'H⁻' }, { kind: '二级醇', where: 'C' }],
  ['add-to-carbonyl', { R1: 'CH₃', R2: 'H', comes: 'CN⁻' }, { kind: '氰醇' }],
  ['grignard-build', { R: 'CH₃', n: 1, partner: 'methanal' }, { kind: '一级醇', n: 2 }],
  ['grignard-build', { R: 'CH₃', n: 1, partner: 'a ketone', other: 'CH₃' }, { kind: '三级醇' }],
  ['grignard-build', { R: 'C₂H₅', n: 2, partner: 'carbon dioxide' }, { kind: '羧酸', n: 3 }],
  ['acetal-form', { R1: 'CH₃', R2: 'H', R: 'CH₃' }, { n: 2, w: 1 }],
  ['aldol-join', { R: 'H' }, { bond: 'C–C', n: 4 }],
  ['aldol-join', { R: 'CH₃' }, { n: 6 }],
  ['claisen-join', { OR: 'OC₂H₅' }, { gone: 'OC₂H₅⁻' }],
  ['ring-closer', { diene: 'H', dienophile: ['H', 'H'] }, { new: 2, left: 1, steps: 1 }],
  ['cation-shift', { left: ['CH₃', 'CH₃', 'H'], right: ['H', 'H'] }, { from: '一级', to: '三级', go: '会' }],
  ['cation-shift', { left: ['H', 'H', 'H'], right: ['CH₃', 'CH₃'] }, { from: '三级', go: '不会' }],
  ['ir-bands', { peaks: ['1715 80 30', '2950 60 50'] }, { p1: 'C=O', CO: '有' }],
  ['ir-bands', { peaks: ['3350 75 180', '2950 60 50'] }, { p0: 'O–H', CO: '没有' }],
  ['nmr-split', { sets: ['CH₃ 1.2 3 2', 'CH₂ 3.7 2 3', 'OH 2.6 1 0'] }, { n: 3, m0: '四重峰', m1: '单峰', m2: '三重峰' }],
  ['mass-pieces', { M: 46, peaks: ['46 20', '45 50', '31 100', '29 30'] }, { base: 31, p1: 'CH₃' }],
  ['carbon-skeletons', { n: 5 }, { count: 3 }],
  ['carbon-skeletons', { n: 6 }, { count: 5 }],
  ['carbon-skeletons', { n: 7 }, { count: 9 }],
  ['fischer-read', { chain: ['CHO', 'H OH', 'HO H', 'H OH', 'H OH', 'CH₂OH'] }, { n: 4, all: 16, D: 'D 型' }],
  ['fischer-read', { chain: ['CHO', 'HO H', 'CH₂OH'] }, { n: 1, all: 2, D: 'L 型' }],
  ['sugar-ring', { sugar: 'glucose', form: 'α' }, { form: '朝下', share: 36 }],
  ['resonance-forms', { what: 'benzene' }, { order: '1.5' }],
  ['pull-along', { look: 'how many' }, { best: 'Cl₃CCOOH' }],
  // 休克尔：苯 2β，环戊二烯负离子 2.47β，环庚三烯正离子 2.99β，环丁二烯 0
  ['ring-levels', { n: 6, filled: 6 }, { rule: '合', single: 0, gain: 2 }],
  ['ring-levels', { n: 5, filled: 6 }, { rule: '合', gain: 2.47 }],
  ['ring-levels', { n: 7, filled: 6 }, { rule: '合', gain: 2.99 }],
  ['ring-levels', { n: 4, filled: 4 }, { rule: '不合', single: 2, gain: 0 }],
  ['grow-chain', { how: 'addition', X: 'Cl', n: 1000, m0: 62.5 }, { M: 62500, lost: 0 }],
  ['back-to-pieces', { cuts: ['CH₃COOC₂H₅ <= CH₃COOH + C₂H₅OH : esterify', 'CH₃COOH <= CH₃CHO : oxidise'] }, { n: 2, start: 'CH₃CHO、C₂H₅OH' }],
  ['oxidise-ladder', { start: 'alcohol', with: 'PCC' }, { to: '醛', e: 2 }],
  ['oxidise-ladder', { start: 'alcohol', with: 'KMnO₄' }, { to: '羧酸', e: 4 }],
  // 细胞和遗传：人的 32 亿对碱基拉直约 1.09 m；大肠杆菌 460 万对约 1.56 mm
  ['packed-dna', { bp: 3200000000.0 }, { L: 109, nuc: 16000000 }],
  ['double-helix', { strand: ['A', 'T', 'G', 'C', 'A', 'G'], n: 4600000 }, { H: 15, GC: 50, L: 1564000, turns: 460000 }],
  ['cell-cycle-ring', { hours: [11, 8, 4, 1] }, { inter: 95.8, M: 4.17 }],
  ['early-embryo', { stage: 3 }, { n: 8 }],
  ['cell-end', { how: 'apoptosis' }, { who: '自己的基因', inf: '不会' }],
  ['cell-end', { how: 'necrosis' }, { inf: '会' }],
  ['stem-tree', {}, { dna: '都一样' }],
  ['read-gene', { template: 'TACGGCATTCGA' }, { rna: 'AUGCCGUAAGCU', n: 4 }],
  ['ribosome-steps', { mRNA: 'AUGUUUGGCAAAUAA', k: 4 }, { next: 'stop', chain: 'Met–Phe–Gly–Lys' }],
  ['pcr-rounds', { n: 30 }, { N: '1.07×10⁹', x: 2 }],
  ['pcr-rounds', { n: 20, start: 100, eff: 90 }, { N: '3.76×10⁷' }],
  ['cut-and-paste', { site: 'GAATTC', cut: 1 }, { end: '黏', over: 4, let: 'AATT' }],
  ['cut-and-paste', { site: 'CCCGGG', cut: 3 }, { end: '平', over: 0 }],
  ['crispr-cut', { then: 'knock out' }, { where: 3, mend: 'NHEJ' }],
  ['signal-relay', { steps: ['adrenaline', 'receptor', 'G protein', 'cAMP'], gain: 10 }, { out: '100' }],
  ['chromosome-change', { how: 'inversion', pieces: ['A', 'B', 'C', 'D', 'E'], from: 2, to: 4 }, { row: 'ADCBE', dose: '没变' }],
  ['chromosome-change', { how: 'duplication', pieces: ['A', 'B', 'C', 'D', 'E'], from: 2, to: 3 }, { row: 'ABCBCDE', dose: '多了' }],
  ['evolution-tree', { joins: ['human, chimp 6', 'human, gorilla 9', 'human, gibbon 18'], pair: 'chimp, gibbon' }, { ago: '18', near: 'human–chimp' }],
  // 生化：软脂酸 7 轮、7 ATP、14 NADPH；希尔系数 1 时 10% 到 90% 要浓 81 倍
  ['peptide-fold', { fold: 'helix', n: 36 }, { L: 5.4, turn: 10, H: 32, pep: 35 }],
  ['protein-levels', { look: 'disulfide' }, { bond: '是' }],
  ['protein-levels', { look: 'hydrophobic' }, { bond: '不是' }],
  ['protein-melt', { Tm: 55, dH: 400, T: 55 }, { f: 50 }],
  ['protein-melt', { Tm: 50, dH: 300, T: 60 }, { f: 3.38 }],
  ['active-site', { who: 'competitive inhibitor' }, { Km: '变大', V: '不变' }],
  ['active-site', { who: 'noncompetitive inhibitor' }, { Km: '不变', V: '变小' }],
  ['allosteric-curve', { K: 5, h: 1, helper: 'brake', factor: 2, S: 5 }, { a: 50, b: 33.3, x: 81 }],
  ['allosteric-curve', { K: 5, h: 4, helper: 'helper', factor: 2, S: 5 }, { b: 94.1, x: 3 }],
  ['pump-cycle', { turns: 100 }, { na: 300, k: 200, q: -100, atp: 100 }],
  ['purify-table', { steps: ['crude 1000 5000', 'salt 250 4000', 'affinity 2 2000'] }, { fold: 200, yield: 40, sp: 1000 }],
  ['protein-gel', { ladder: [100, 70, 55, 40, 25], lanes: ['mix: 70 40', 'pure: 40'], look: 'mix' }, { band: '70、40' }],
  ['western-steps', { lanes: ['normal 100 100', 'ill 60 120'], look: 'ill' }, { rel: 50 }],
  ['coenzyme-jobs', { vitamin: 'B1' }, { co: 'TPP' }],
  ['coenzyme-jobs', { vitamin: 'B3' }, { co: 'NAD⁺' }],
  ['glycogen-ends', { state: 'glucagon', n: 4 }, { ends: 8, glc: 195, P: '带' }],
  ['fat-build', { n: 16 }, { ac: 8, atp: 7, nadph: 14 }],
  ['ketone-days', { days: 21 }, { fa: '不能' }],
  ['drop-nitrogen', {}, { n: 2, who: 'Glu' }],
  ['base-atoms', { base: 'purine' }, { n: 5, end: '尿酸' }],
  ['base-atoms', { base: 'pyrimidine' }, { n: 3 }],
  ['lipoprotein-route', { look: 'LDL' }, { most: '胆固醇', d: '1.019–1.063' }],
  ['lipoprotein-route', { look: 'HDL' }, { most: '蛋白' }],
  ['glucose-day', { who: 'type 2', t: 120 }, { two: '够' }],
  ['glucose-day', { who: 'healthy', t: 0 }, { v: 5, two: '不够' }],
  ['fuel-map', { day: 'starving' }, { b: '酮体', h: '胰高血糖素' }],
  ['fuel-map', { day: 'overnight' }, { b: '葡萄糖' }],
  // 人体：同样每分钟 6 L，呼吸又浅又快时真正换到的少得多
  ['breathing-box', { tidal: 500, rate: 12, dead: 150 }, { V: 6, A: 4.2 }],
  ['breathing-box', { tidal: 250, rate: 24, dead: 150 }, { V: 6, A: 2.4 }],
  ['villus-parts', {}, { area: 600 }],
  ['eye-focus', { eye: 'near-sighted', D: 4 }, { glass: '−4 D', far: 25 }],
  ['placenta-swap', { what: 'carbon dioxide' }, { way: '回妈妈' }],
  ['gut-tour', { food: 'protein' }, { end: '氨基酸', start: '胃' }],
  ['gut-tour', { food: 'fat' }, { start: '小肠' }],
  ['kidney-salt', { ADH: 'high' }, { U: 1200, x: 4 }],
  ['fight-or-rest', { look: 'heart' }, { s: '快', p: '慢' }],
  ['heart-cycle', { full: 120, left: 50, rate: 70 }, { SV: 70, EF: 58.3, CO: 4.9 }],
  ['pressure-around', { high: 120, low: 75, flow: 5 }, { MAP: 90, pp: 45, R: 18, hi: '没有' }],
  ['pressure-around', { high: 150, low: 85 }, { hi: '到了' }],
  ['month-cycle', { long: 30, day: 16 }, { ov: 16, ph: '排卵' }],
  ['month-cycle', { long: 28, day: 22 }, { ph: '黄体期' }],
  ['growth-curve', { child: 'boy', age: 4, cm: 94.9 }, { mid: 103.3, z: -2, pct: 2.3 }],
  ['growth-curve', { child: 'girl', age: 10, cm: 138.6 }, { z: 0, pct: 50 }],
  ['capillary-forces', { start: 35, end: 15, pull: 25 }, { a: 10, v: 10, sw: '不会' }],
  ['capillary-forces', { start: 35, end: 15, pull: 15 }, { a: 20, v: 0, sw: '会：出去' }],
  ['clot-cascade', { missing: 'VIII' }, { pt: '正常', aptt: '变长', bleed: '容易' }],
  ['clot-cascade', { missing: 'VII' }, { pt: '变长', aptt: '正常' }],
  ['clot-cascade', { missing: 'X' }, { pt: '变长', aptt: '变长' }],
  ['clot-cascade', { missing: 'XII' }, { aptt: '变长', bleed: '不会' }],
  ['immune-teams', { enemy: 'in the blood' }, { who: '体液免疫' }],
  ['immune-teams', { enemy: 'inside cells' }, { who: '细胞免疫' }],
  ['antibody-grip', { type: 'IgM' }, { n: 10, when: '最先来' }],
  ['antibody-grip', { type: 'IgG' }, { n: 2, when: '胎盘' }],
  ['hold-steady', { what: 'calcium', goes: 'down' }, { dir: '上' }],
  ['acid-base-map', { co2: 40, hco3: 24 }, { pH: 7.4, kind: '正常' }],
  ['acid-base-map', { co2: 28, hco3: 14 }, { pH: 7.32, kind: '代谢性酸中毒', help: '在' }],
  ['acid-base-map', { co2: 60, hco3: 25 }, { pH: 7.24, kind: '呼吸性酸中毒', help: '还没有' }],
  ['acid-base-map', { co2: 25, hco3: 23 }, { pH: 7.59, kind: '呼吸性碱中毒' }],
  ['acid-base-map', { co2: 47, hco3: 36 }, { pH: 7.51, kind: '代谢性碱中毒', help: '在' }],
  ['acid-base-map', { co2: 60, hco3: 18 }, { pH: 7.1, kind: '两种' }],
  // 医学
  ['plaque-grow', { where: 'heart' }, { end: '心肌梗死', risk: '帽薄' }],
  ['marker-hours', { artery: 'RCA', h: 24 }, { wall: '下壁', lead: 'II, III, aVF', tn: 100 }],
  ['stroke-sides', { side: 'left', cause: 'blocked' }, { weak: '右边', talk: '多半会' }],
  ['stroke-sides', { side: 'right', cause: 'bleeding' }, { weak: '左边', lys: '绝不能' }],
  ['tumour-steps', {}, { n: 4, out: '会了' }],
  ['tumour-steps', { hits: ['APC', 'KRAS'] }, { out: '还不会' }],
  ['tnm-stage', { T: 2, N: 0, M: 0 }, { stage: 'I 期' }],
  ['tnm-stage', { T: 3, N: 0, M: 0 }, { stage: 'II 期' }],
  ['tnm-stage', { T: 1, N: 1, M: 0 }, { stage: 'III 期' }],
  ['tnm-stage', { T: 1, N: 0, M: 1 }, { stage: 'IV 期' }],
  ['clot-triad', {}, { go: '肺' }],
  ['lung-trouble', { which: 'COPD' }, { where: '恢复不了' }],
  ['breath-test', { FEV1: 1.5, FVC: 3, norm: 4, after: 1.9 }, { r: 50, kind: '两种', open: '能松开' }],
  ['breath-test', { FEV1: 2.1, FVC: 2.5, norm: 4 }, { r: 84, kind: '限制性' }],
  ['breath-test', { FEV1: 2, FVC: 3.6, norm: 4, after: 2.1 }, { r: 55.6, kind: '阻塞性', open: '松不开' }],
  ['liver-scar', {}, { p: '升高' }],
  ['kidney-leak', { state: 'nephrotic' }, { prot: '很多', rbc: '没有' }],
  ['kidney-leak', { state: 'nephritic' }, { prot: '有一些', rbc: '有' }],
  ['ulcer-balance', { depth: 'ulcer' }, { dp: '黏膜下层' }],
  ['anaemia-sort', { Hb: 80, MCV: 68 }, { an: '算', k: '小' }],
  ['anaemia-sort', { Hb: 90, MCV: 115 }, { k: '大' }],
  ['anaemia-sort', { Hb: 125, MCV: 90, who: 'man' }, { an: '算', k: '正常' }],
  ['anaemia-sort', { Hb: 125, MCV: 90, who: 'woman' }, { an: '不算' }],
  ['blood-count', { WBC: 45, Hb: 75, PLT: 30, blasts: 60 }, { r0: '高', r1: '低', r2: '低', al: '到了' }],
  ['blood-count', { WBC: 7, Hb: 140, PLT: 200 }, { sum: 0 }],
  ['ct-slice', { view: 'lung' }, { see: '肺' }],
  ['drug-targets', { target: 'enzyme' }, { k: '酶' }],
  ['antibiotic-spots', { drug: 'penicillin' }, { why: '没有壁' }],
  ['resist-rise', { share: 1, kill: 90, rounds: 2 }, { end: 50.3, how: '挑出' }],
  ['inflame-steps', {}, { red: '血管张开', swell: '水渗出' }],
  ['shock-kinds', { cause: 'open vessels' }, { bad: '血管全张开', skin: '暖' }],
  ['shock-kinds', { cause: 'weak heart' }, { bad: '心脏', skin: '冷' }],
  ['virus-cycle', { virus: 'HIV' }, { n: '抄写' }],
  ['virus-cycle', { virus: 'flu' }, { n: '放出' }],
  ['wound-phases', { day: 2 }, { ph: '发炎' }],
  ['wound-phases', { day: 120 }, { ph: '改造' }],
  ['bone-heal', { held: 'no' }, { ok: '不能' }],
  ['bp-drugs', { drug: 'diuretic' }, { where: '肾', low: '心输出量' }],
  ['bp-drugs', { drug: 'ACE inhibitor' }, { where: '小动脉', low: '血管阻力' }],
  ['yes-no-ladder', {}, { now: 'small attack' }],
]

it.each(CASES)('%s 算得对', (of, fields, want) => {
  const made: Chalk = { type: 'chalk', id: 'k', domain: 'kit', example: true, parts: [{ id: 'm', kind: 'use', of, ...fields }] }
  expect(engine.check(made)).toEqual([])
  const got = new Map(new Kit(made, true, false).board().reads.map((read) => [read.id.replace('m/', ''), read]))
  for (const [id, value] of Object.entries(want)) {
    const read = got.get(id)
    if (typeof value === 'string') expect(read?.options?.[read.value] ?? '', `${of} ${id}`).toContain(value)
    else expect(Math.abs((read?.value ?? NaN) - value), `${of} ${id}: ${read?.value}`).toBeLessThanOrEqual(Math.max(1e-6, Math.abs(value) * 6e-4))
  }
})

it('算法拿课本上的数单独对一遍', () => {
  // 血气：40 和 24 是 7.40；HCO₃⁻ 减一半，pH 掉 0.30
  expect(bloodPH(40, 24)).toBeCloseTo(7.401, 3); expect(bloodPH(40, 12)).toBeCloseTo(7.1, 3); expect([acidKind(40, 24), acidKind(30, 15), acidKind(70, 33), acidKind(48, 38), acidKind(20, 15)]).toEqual([4, 0, 1, 2, 3])
  // 肌红蛋白来得早走得快，肌钙蛋白到第三天还很高
  expect(markerAt(0, 4)).toBeGreaterThan(markerAt(2, 4)); expect(markerAt(0, 48)).toBeLessThan(0.02); expect(markerAt(2, 72)).toBeGreaterThan(0.7)
  expect(resistAfter(0.5, 0, 3)).toBeCloseTo(0.5, 9); expect(resistAfter(0.001, 0.99, 1)).toBeCloseTo(0.001 / (0.001 + 0.00999), 9)
})

it('没有答案可对的只有指着图认位置的那几样', () => {
  const have = new Set([...CASES.map(([of]) => of), ...LOOKS])
  expect([BONDS, LABS, ELECTRONS, SPECTRA, ORGANELLES, HEREDITY, PROTEIN, FUEL, ORGANS, BALANCE, ILLNESS, CLINIC].flat().map(({ name }) => name).filter((name) => !have.has(name))).toEqual([])
})
