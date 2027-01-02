/** 有机反应一步步怎么走：电子箭头、消除、自由基取代、羰基上加、格氏试剂、缩醛、羟醛缩合、克莱森缩合、狄尔斯–阿尔德、重排。 */
import { during, line, neat, num, p } from './kit-parts.js'
import { material, type Material } from './kit-types.js'
import type { Part } from './types.js'

type Spot = readonly [number, number]
type More = Record<string, string | number | boolean>
export const only = (k: number, last: number): Record<string, number> => { const d = during(k, last); return { ...(k ? { show: k } : {}), ...(d.hide ? { hide: d.hide } : {}) } }
/** 从第 a 步到第 b 步看得见。 */
export const span = (a: number, b: number, last: number): Record<string, number> => ({ ...(a ? { show: a } : {}), ...(b < last ? { hide: b + 1 } : {}) })
const reach = (text: string, dx: number, dy: number): number => { const w = Math.max(0.17, [...text].reduce((s, c) => s + ('₀₁₂₃₄₅₆₇₈₉⁺⁻'.includes(c) ? 0.17 : 0.29), 0) / 2), c = Math.abs(dx), s = Math.abs(dy); return text ? Math.min(w / Math.max(c, 1e-9), 0.24 / Math.max(s, 1e-9)) + 0.07 : 0 }
/** 一个分子：原子写在哪儿，哪两个连着（- 单键，= 双键，# 三键，~ 虚线）。 */
export type Atoms = Readonly<Record<string, readonly [number, number, string, string?]>>
export function mol(id: string, atoms: Atoms, bonds: string, more: More = {}): Part[] {
  return [...bonds.split(' ').filter(Boolean).flatMap((one): Part[] => {
    const m = /^(\w+)([-=#~])(\w+)$/.exec(one)!, [a, b] = [atoms[m[1]!]!, atoms[m[3]!]!], L = Math.hypot(b[0] - a[0], b[1] - a[1]), [u, v] = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], [s, e] = [reach(a[2], u, v), L - reach(b[2], u, v)], lanes = m[2] === '=' ? [-0.075, 0.075] : m[2] === '#' ? [-0.12, 0, 0.12] : [0]
    return lanes.map((d, i) => p('line', `${id}${m[1]}${m[3]}${i}`, { x: neat(a[0] + u * s - v * d), y: neat(a[1] + v * s + u * d), x2: neat(a[0] + u * e - v * d), y2: neat(a[1] + v * e + u * d), tone: 'ink', ...(m[2] === '~' ? { dash: true } : {}), ...more }))
  }), ...Object.entries(atoms).filter(([, [, , text]]) => text).map(([key, [x, y, text, tone]]) => p('text', `${id}${key}`, { x, y, text, tone: tone ?? 'ink', ...more }))]
}
/** 弯箭头：一对电子从哪儿挪到哪儿。 */
export const push = (id: string, [x, y]: Spot, [x2, y2]: Spot, bend: number, more: More = {}): Part => p('arrow', id, { x, y, x2, y2, bend, tone: 'hot', thick: true, ...more })
const grade = (n: number): readonly [string, string] => ([['甲基', 'methyl'], ['一级', 'primary'], ['二级', 'secondary'], ['三级', 'tertiary']] as const)[n]!
const isC = (name: string): boolean => /^C|^R/.test(name) && !/^Cl/.test(name)
/** 键能，kJ/mol：X–X、H–X、CH₃–X。 */
const BOND: Readonly<Record<string, readonly [number, number, number]>> = { F: [159, 570, 460], Cl: [243, 432, 350], Br: [193, 366, 293], I: [151, 298, 238] }
const plain = (name: string): string => name.replace(/[⁻-]$/, '')

export const ELECTRONS: readonly Material[] = [
  material<{ how: string }>({
    name: 'push-electrons', title: ['电子箭头：从哪一对电子出发，到哪儿去', 'Curly arrows'], course: 'organic chemistry',
    cue: /(?:电子)?(?:推动|推移|弯|鱼钩)箭头|电子(?:对)?(?:的)?(?:转移|流动|推动).{0,4}(?:箭头|方向|机理)|反应机理(?:怎么画|的写法)?|(?:curly|curved|electron[- ]pushing) arrow|arrow[- ]pushing|reaction mechanism/i,
    shows: 'a pair of electrons and the arrow that carries it: it starts on the pair or on a bond and ends where the new bond forms; if the atom is already full, another pair has to move out',
    inputs: { how: { value: 'pushes a group out', pick: ['fills an empty place', 'pushes a group out', 'opens a double bond', 'takes a proton'] } }, end: 2,
    parts: ({ how }, z) => {
      const a = { ...only(0, 2), hide: 2 }, b = { show: 2 }, go = { show: 1, hide: 2 }, dots = (id: string, x: number, y: number, more: More): Part => p('text', id, { x, y, text: '··', tone: 'hot', big: true, ...more })
      const cases: Readonly<Record<string, readonly [Part[], readonly string[], number]>> = {
        'fills an empty place': [[...mol('a', { N: [-1.3, 0, 'N', 'blue'], h1: [-2.3, 0.8, 'H'], h2: [-2.5, 0, 'H'], h3: [-2.3, -0.8, 'H'], B: [1.4, 0, 'B', 'green'], f1: [2.3, 0.9, 'F'], f2: [2.6, 0, 'F'], f3: [2.3, -0.9, 'F'] }, 'N-h1 N-h2 N-h3 B-f1 B-f2 B-f3', a), dots('d', -0.85, 0.05, a), push('p', [-0.65, 0.2], [1.1, 0.2], 0.3, go), ...mol('b', { N: [-0.6, 0, 'N', 'blue'], h1: [-1.6, 0.8, 'H'], h2: [-1.8, 0, 'H'], h3: [-1.6, -0.8, 'H'], B: [0.7, 0, 'B', 'green'], f1: [1.6, 0.9, 'F'], f2: [1.9, 0, 'F'], f3: [1.6, -0.9, 'F'] }, 'N-h1 N-h2 N-h3 N-B B-f1 B-f2 B-f3', b)], [z('B 旁边只有 6 个电子，空着一个位子', 'B has only 6 electrons: a free place'), z('N 的一对电子过去', 'the pair on N moves over'), z('两个电子都是 N 出的：配位键', 'both electrons came from N')], 1],
        'pushes a group out': [[...mol('a', { O: [-2.6, 0, 'HO⁻', 'blue'], C: [0, 0, 'C'], h1: [-0.35, 1, 'H'], h2: [-0.6, -0.85, 'H'], h3: [0.3, -1.05, 'H'], X: [1.5, 0, 'Br', 'green'] }, 'C-h1 C-h2 C-h3 C-X', a), push('p', [-2.1, 0.25], [-0.25, 0.15], 0.3, go), push('q', [0.75, 0.12], [1.55, 0.35], 0.7, go), ...mol('b', { O: [-1.6, 0, 'HO', 'blue'], C: [0, 0, 'C'], h1: [0.35, 1, 'H'], h2: [0.6, -0.85, 'H'], h3: [-0.3, -1.05, 'H'], X: [2.6, 0, 'Br⁻', 'green'] }, 'O-C C-h1 C-h2 C-h3', b)], [z('C 已经满了 8 个电子', 'C already has its 8 electrons'), z('来一对，就得走一对', 'one pair comes, one pair has to go'), z('Br 带着那对电子走了', 'Br left with that pair')], 2],
        'opens a double bond': [[...mol('a', { N: [-2.7, 0, 'NC⁻', 'blue'], C: [0, 0, 'C'], r1: [0.55, 0.95, 'CH₃'], r2: [0.35, -1, 'H'], O: [1.5, 0, 'O', 'green'] }, 'C-r1 C-r2 C=O', a), push('p', [-2.2, 0.25], [-0.25, 0.15], 0.3, go), push('q', [0.75, -0.15], [1.55, -0.3], -0.6, go), ...mol('b', { N: [-1.6, 0, 'NC', 'blue'], C: [0, 0, 'C'], r1: [0.3, 1, 'CH₃'], r2: [0.3, -1, 'H'], O: [1.5, 0, 'O⁻', 'green'] }, 'N-C C-r1 C-r2 C-O', b)], [z('C=O 的碳缺电子', 'the C of C=O is short of electrons'), z('来一对，双键里那对让到 O 上', 'one comes, the double-bond pair goes to O'), z('O 多了一对，带负电', 'O has the extra pair: minus')], 2],
        'takes a proton': [[...mol('a', { O: [-1.7, 0, 'HO⁻', 'blue'], H: [0.3, 0, 'H'], X: [1.5, 0, 'Cl', 'green'] }, 'H-X', a), push('p', [-1.2, 0.25], [0.15, 0.25], 0.35, go), push('q', [0.85, 0.12], [1.55, 0.35], 0.7, go), ...mol('b', { O: [-1.5, 0, 'HO', 'blue'], H: [-0.2, 0, 'H'], X: [2, 0, 'Cl⁻', 'green'] }, 'O-H', b)], [z('H 只装得下 2 个电子', 'H holds only 2 electrons'), z('箭头从电子出发，不是从 H 出发', 'the arrow starts at the electrons, not at H'), z('H–Cl 那对留给了 Cl', 'the H–Cl pair stayed with Cl')], 2],
      }, [parts, says, moved] = cases[how]!
      return [p('space', 'sheet', { x: [-3.8, 3.8], y: [-2.3, 1.6] }), ...parts, ...says.map((text, k) => line(k, 0, -1.9, text, k === 2)), p('read', 'n', { is: moved, text: z('几对电子在挪', 'pairs on the move'), show: 1, ask: true }), p('read', 'from', { is: 0, text: z('箭头从哪儿出发', 'an arrow starts at'), options: z('电子|缺电子的地方', 'electrons|the poor atom').split('|'), show: 1 })]
    },
  }),
  material<{ how: string; base: string; X: string; left: string[]; right: string[] }>({
    name: 'lose-to-alkene', title: ['消除：E2 一步走完，E1 分两步', 'E1 and E2'], course: 'organic chemistry',
    cue: /(?<![A-Za-z])E\s*[12₁₂]\s*(?:反应|消除|机理|历程)|消除反应|(?:β|贝塔)[-–]?(?:消除|氢)|反式共平面|札依采夫|扎伊采夫|elimination(?: reaction)?|\bE[12] (?:reaction|elimination|mechanism|and E2|vs)|zaitsev|saytzeff|anti-?periplanar/i,
    shows: 'H on one carbon, a leaving group on the next. E2: base, H, double bond and leaving group all move at once, H and X on opposite sides. E1: X leaves first, then H goes',
    inputs: { how: { value: 'E2', pick: ['E2', 'E1'] }, base: { value: 'OH⁻', is: 'the base', opt: true, unsaid: (v) => (v.how === 'E1' ? 'H₂O' : 'OH⁻') }, X: { value: 'Br', is: 'the group that leaves' }, left: { value: ['CH₃', 'H'], most: 2, is: 'the two other groups on the carbon that loses H' }, right: { value: ['CH₃', 'CH₃'], most: 2, is: 'the two other groups on the carbon that loses X' } }, end: ({ how }) => (how === 'E2' ? 2 : 3),
    check: ({ left, right }) => (left.length === 2 && right.length === 2 ? undefined : 'left and right need two groups each'),
    parts: ({ how, base, X, left, right }, z) => {
      const two = how === 'E2', last = two ? 2 : 3, sub = [...left, ...right].filter(isC).length, full: Atoms = { A: [-0.75, 0, 'C'], B: [0.75, 0, 'C'], H: [-1.05, -1.25, 'H', 'blue'], X: [1.05, 1.3, X, 'green'], l1: [-1.95, 0.55, left[0]!], l2: [-0.95, 1.15, left[1]!], r1: [1.95, -0.55, right[0]!], r2: [0.95, -1.15, right[1]!] }, gone: Atoms = { A: [-0.75, 0, 'C'], B: [0.75, 0, 'C'], l1: [-1.8, 0.75, left[0]!], l2: [-1.8, -0.75, left[1]!], r1: [1.8, 0.75, right[0]!], r2: [1.8, -0.75, right[1]!] }, first = span(0, 1, last)
      const { X: _, ...open } = full, cat: Atoms = { ...open, B: [0.75, 0, 'C'], r1: [1.95, 0.55, right[0]!], r2: [1.95, -0.55, right[1]!], q: [0.9, 0.42, '+', 'hot'] }
      return [
        p('space', 'sheet', { x: [-4.1, 4.1], y: [-2.9, 2] }), ...mol('a', full, 'A-B A-H B-X A-l1 A-l2 B-r1 B-r2', first),
        ...(two ? [p('text', 'bs', { x: -2.9, y: -1.5, text: base, tone: 'hot', ...first }), push('p1', [-2.5, -1.45], [-1.3, -1.35], -0.3, { show: 1, hide: 2 }), push('p2', [-0.98, -0.65], [-0.1, -0.08], -0.5, { show: 1, hide: 2 }), push('p3', [0.9, 0.62], [1.4, 1.25], -0.7, { show: 1, hide: 2 })] : [push('p3', [0.9, 0.62], [1.4, 1.25], -0.7, { show: 1, hide: 2 }), ...mol('c', cat, 'A-B A-H A-l1 A-l2 B-r1 B-r2', { show: 2, hide: 3 }), p('text', 'xg', { x: 2.9, y: 1.5, text: `${plain(X)}⁻`, tone: 'green', show: 2 }), p('text', 'bs', { x: -2.9, y: -1.5, text: base, tone: 'hot', show: 2, hide: 3 }), push('p1', [-2.5, -1.45], [-1.3, -1.35], -0.3, { show: 2, hide: 3 }), push('p2', [-0.98, -0.65], [0, -0.08], -0.5, { show: 2, hide: 3 })]),
        ...mol('d', gone, 'A=B A-l1 A-l2 B-r1 B-r2', { show: last }), ...(two ? [p('text', 'xg', { x: 3.3, y: 1.4, text: `${plain(X)}⁻`, tone: 'green', show: last })] : []), p('text', 'bh', { x: -3.1, y: -1.5, text: `H–${plain(base)}`, tone: 'blue', show: last }),
        ...(two ? [line(0, 0, -2.5, z('H 和 X 在两边，正好相对', 'H and X on opposite sides')), line(1, 0, -2.5, z('三对电子同时挪', 'three pairs move at once')), line(2, 0, -2.5, z('一步就成了双键', 'the double bond, in one step'), true)] : [line(0, 0, -2.5, z('碱很弱，先不动手', 'the base is weak and waits')), line(1, 0, -2.5, z('X 自己先走（慢的一步）', 'X leaves by itself: the slow step')), line(2, 0, -2.5, z('碳正离子旁边的 H 再被拿走', 'then an H next to the + is taken')), line(3, 0, -2.5, z('也得到双键', 'the double bond again'), true)]),
        p('read', 'rate', { is: two ? 1 : 0, text: z('快慢看', 'the rate depends on'), options: z('只看卤代烃|卤代烃和碱', 'the halide only|halide and base').split('|'), show: 1, ask: true }), p('read', 'sub', { is: sub, text: z('双键上的碳基团', 'carbon groups on it'), show: last }), p('read', 'rule', { is: 0, text: z('越多越', 'the more, the'), options: z('稳，主要产物', 'steadier: main product').split('|'), show: last }),
      ]
    },
  }),
  material<{ X: string }>({
    name: 'radical-chain', title: ['自由基取代：一个接一个往下传', 'A radical chain'], course: 'organic chemistry',
    cue: /自由基(?:取代|反应|链|机理)?|链(?:引发|增长|传递|终止)|(?:甲烷|烷烃).{0,6}(?:氯代|溴代|卤代|取代)|均裂|free[- ]radical|radical (?:substitution|halogenation|chain)|chain (?:initiation|propagation|termination)|homolytic/i,
    shows: 'light splits a few halogen molecules; each loose atom takes an H from methane, the methyl left over takes a halogen atom from the next molecule, and a new loose atom is there to go on',
    inputs: { X: { value: 'Cl', pick: Object.keys(BOND) } }, end: 3,
    parts: ({ X }, z) => {
      const [xx, hx, cx] = BOND[X]!, d1 = 439 - hx, d2 = xx - cx, row = (k: number, y: number, name: string, left: string, right: string, tone: string): Part[] => [p('text', `n${k}`, { x: -4.3, y, side: 'right', text: name, tone, ...(k ? { show: k } : {}) }), p('text', `l${k}`, { x: -0.9, y, text: left, tone: 'ink', ...(k ? { show: k } : {}) }), p('arrow', `a${k}`, { x: 0.65, y, x2: 1.35, y2: y, tone, ...(k ? { show: k } : {}) }), p('text', `r${k}`, { x: 2.95, y, text: right, tone: 'ink', ...(k ? { show: k } : {}) })]
      return [
        p('space', 'sheet', { x: [-4.6, 4.6], y: [-3.2, 2.3] }), ...row(0, 1.8, z('开头', 'start'), `${X}–${X}`, `${X}• + ${X}•`, 'violet'), ...row(1, 0.6, z('传 1', 'pass 1'), `${X}• + H–CH₃`, `H–${X} + •CH₃`, 'hot'), ...row(2, -0.6, z('传 2', 'pass 2'), `•CH₃ + ${X}–${X}`, `CH₃–${X} + ${X}•`, 'hot'), p('arrow', 'back', { x: 3.7, y: -0.28, x2: -1.9, y2: 0.24, tone: 'green', dash: true, show: 2 }), ...row(3, -2, z('停下', 'stop'), `•CH₃ + ${X}•`, `CH₃–${X}`, 'muted'),
        line(0, 0, -2.85, z('光把少数分子劈成两半', 'light splits a few molecules')), line(1, 0, -2.85, z(`${X}• 抢走甲烷的一个 H`, `${X}• takes an H from methane`)), line(2, 0, -2.85, z(`又多出一个 ${X}•，回去接着抢`, `a new ${X}• is made and goes back`)), line(3, 0, -2.85, z('两个碰在一起，这条链就断了', 'when two meet, that chain ends'), true),
        p('read', 'd1', { is: d1, text: z('传 1 的 ΔH', 'pass 1, ΔH'), unit: 'kJ/mol', show: 1 }), p('read', 'd2', { is: d2, text: z('传 2', 'pass 2'), unit: 'kJ/mol', show: 2 }), p('read', 'all', { is: d1 + d2, text: z('一圈', 'one round'), unit: 'kJ/mol', show: 2, ask: true }),
      ]
    },
  }),
  material<{ R1: string; R2: string; comes: string }>({
    name: 'add-to-carbonyl', title: ['羰基上的亲核加成：先接上，再补一个 H', 'Adding to a carbonyl'], course: 'organic chemistry',
    cue: /亲核加成|羰基.{0,8}(?:加成|亲核|活性)|(?:醛|酮).{0,6}(?:还原|加成|加氢氰酸)|氰醇|nucleophilic addition|cyanohydrin|(?:attack|addition) (?:on|at|to) (?:the |a )?carbonyl|hydride reduction/i,
    shows: 'the carbon of C=O, short of electrons, is attacked from above its plane; the pair of the double bond goes up to oxygen, which then picks up an H',
    inputs: { R1: { value: 'CH₃', is: 'one group on the carbonyl carbon' }, R2: { value: 'H', is: 'the other group' }, comes: { value: 'CN⁻', pick: ['CN⁻', 'H⁻', 'OH⁻', 'CH₃O⁻'] } }, end: 3,
    parts: ({ R1, R2, comes }, z) => {
      const first = span(0, 1, 3), nu = plain(comes), flat: Atoms = { C: [0, 0, 'C'], O: [0, 1.25, 'O', 'green'], a: [-1.15, -0.7, R1], b: [1.15, -0.7, R2] }, full = (o: string): Atoms => ({ C: [0, 0, 'C'], O: [0, 1.25, o, 'green'], a: [-1.25, 0, R1], b: [0.9, -0.95, R2], n: [1.45, 0.35, nu, 'hot'] }), many = [R1, R2].filter(isC).length, kind = comes === 'CN⁻' ? z('氰醇', 'a cyanohydrin') : comes === 'H⁻' ? z(`${grade(many)[0]}醇`, many ? `a ${grade(many)[1]} alcohol` : 'methanol') : comes === 'OH⁻' ? z('偕二醇', 'a gem-diol') : z('半缩醛', 'a hemiacetal')
      return [
        p('space', 'sheet', { x: [-3.6, 4], y: [-2.2, 1.9] }), ...mol('a', flat, 'C=O C-a C-b', first), p('text', 'dp', { x: 0.4, y: 0.25, text: 'δ+', tone: 'hot', hide: 1 }), p('text', 'dm', { x: 0.55, y: 1.3, text: 'δ−', tone: 'green', hide: 1 }), p('text', 'nu', { x: 2.7, y: 0.5, text: comes, tone: 'hot', ...first }), push('p1', [2.35, 0.35], [0.25, 0.05], 0.3, { show: 1, hide: 2 }), push('p2', [-0.12, 0.6], [-0.25, 1.35], 0.7, { show: 1, hide: 2 }),
        ...mol('b', full('O⁻'), 'C-O C-a C-b C-n', { show: 2, hide: 3 }), ...mol('c', full('OH'), 'C-O C-a C-b C-n', { show: 3 }), line(0, 0, -1.8, z('O 把电子拉过去，C 有点带正', 'O pulls the electrons: C is a little plus')), line(1, 0, -1.8, z(`${comes} 带着一对电子过来`, `${comes} comes with a pair`)), line(2, 0, -1.8, z('双键打开，负电落到 O 上', 'the double bond opens: minus on O')), line(3, 0, -1.8, z('O 从水或酸里拿一个 H⁺', 'O takes an H⁺ from water or acid'), true),
        p('read', 'where', { is: 0, text: z('先进攻的是', 'attacked first'), options: ['C', 'O'], show: 1, ask: true }), p('read', 'kind', { is: 0, text: z('得到', 'it gives'), options: [kind], show: 3 }),
      ]
    },
  }),
  material<{ R: string; n: number; partner: string; other: string }>({
    name: 'grignard-build', title: ['格氏试剂：把两截碳链接起来', 'Joining carbons with a Grignard reagent'], course: 'organic chemistry',
    cue: /格氏(?:试剂|反应)|格林尼亚|有机(?:镁|锂)|(?<![A-Za-z])RMgX|MgBr|(?:增长|加长)碳链|grignard|organo(?:magnesium|lithium)|carbon[–-]carbon bond form/i,
    shows: 'a halide turned into R–MgBr, whose carbon is now rich in electrons: it joins the carbon of a C=O, and after water you get an alcohol, or an acid from CO₂',
    inputs: { R: { value: 'C₂H₅', is: 'the group carried by magnesium' }, n: num(2, 1, 20, ['R 里有几个碳', 'carbons in R'], { step: 1 }), partner: { value: 'an aldehyde', pick: ['methanal', 'an aldehyde', 'a ketone', 'carbon dioxide'] }, other: { value: 'CH₃', is: 'the group on the aldehyde or ketone', opt: true, unsaid: 'CH₃' } }, end: 2,
    parts: ({ R, n, partner, other }, z) => {
      const co2 = partner === 'carbon dioxide', k = partner === 'methanal' ? 0 : partner === 'an aldehyde' ? 1 : 2, r1 = k > 0 ? other : 'H', r2 = k > 1 ? other : 'H', kind = co2 ? z('羧酸', 'an acid') : z(`${grade(k + 1)[0]}醇`, `a ${grade(k + 1)[1]} alcohol`), more: Atoms = co2 ? { C: [1.3, 0, 'C'], O: [1.3, 1.25, 'O', 'green'], O2: [1.3, -1.25, 'O', 'green'] } : { C: [1.3, 0, 'C'], O: [1.3, 1.25, 'O', 'green'], a: [2.4, -0.3, r1], b: [0.9, -1.15, r2] }
      return [
        p('space', 'sheet', { x: [-4, 4], y: [-2.3, 1.9] }), ...mol('m', { R: [-3, 0, R, 'hot'], M: [-1.55, 0, 'MgBr', 'muted'] }, 'R-M', { hide: 2 }), p('text', 'dm', { x: -3, y: 0.5, text: 'δ−', tone: 'hot', hide: 2 }), ...mol('c', more, co2 ? 'C=O C=O2' : 'C=O C-a C-b', { hide: 2 }), p('text', 'dp', { x: 1.75, y: 0.3, text: 'δ+', tone: 'blue', hide: 2 }), push('p1', [-2.35, 0.14], [1.05, 0.12], 0.28, { show: 1, hide: 2 }), push('p2', [1.42, 0.6], [1.6, 1.35], -0.7, { show: 1, hide: 2 }),
        ...mol('d', co2 ? { R: [-1.4, 0, R, 'hot'], C: [0.2, 0, 'C'], O: [0.2, 1.25, 'O', 'green'], h: [1.5, 0, 'OH', 'green'] } : { R: [-1.4, 0, R, 'hot'], C: [0.2, 0, 'C'], O: [0.2, 1.25, 'OH', 'green'], a: [1.6, 0, r1], b: [0.2, -1.15, r2] }, co2 ? 'R-C C=O C-h' : 'R-C C-O C-a C-b', { show: 2 }),
        line(0, 0, -1.95, z('接了 Mg 的碳带一点负电', 'the carbon on Mg is a little minus')), line(1, 0, -1.95, z('它带着一对电子接到 C=O 的碳上', 'it joins the C of C=O with its pair')), line(2, 0, -1.95, z(`加水以后得到${kind}`, `after water: ${kind}`), true), p('read', 'kind', { is: 0, text: z('得到', 'it gives'), options: [kind], show: 2, ask: true }), p('read', 'n', { is: Math.round(n) + 1, text: z('R 加上 C=O 的碳', 'carbons, R and the C=O one'), show: 2 }), p('read', 'dry', { is: 0, text: z('最怕', 'kept away from'), options: z('水', 'water').split('|'), hide: 2 }),
      ]
    },
  }),
  material<{ R1: string; R2: string; R: string }>({
    name: 'acetal-form', title: ['缩醛：接上两个醇，丢掉一分子水', 'Making an acetal'], course: 'organic chemistry',
    cue: /(?:半)?缩(?:醛|酮)|(?:醛|酮|羰基)(?:的)?保护|乙二醇.{0,6}(?:保护|醛|酮)|(?:hemi)?acetal|ketal|protect(?:ing|ion) .{0,12}(?:aldehyde|ketone|carbonyl)/i,
    shows: 'an aldehyde takes one alcohol and becomes a hemiacetal, loses water, takes a second alcohol and ends with two O–R on one carbon; acid and water run it backwards',
    inputs: { R1: { value: 'CH₃', is: 'one group on the C=O' }, R2: { value: 'H', is: 'the other' }, R: { value: 'CH₃', is: 'the group of the alcohol ROH' } }, end: 3,
    parts: ({ R1, R2, R }, z) => {
      const four = (up: string, side: string): Atoms => ({ C: [0, 0, 'C'], O: [0, 1.2, up, 'green'], a: [-1.35, 0, R1], b: [0, -1.15, R2], n: [1.6, 0, side, 'hot'] }), plus = (text: string, k: number): Part => p('text', `w${k}`, { x: 3.4, y: 0.95, text, tone: k === 2 ? 'blue' : 'hot', ...only(k, 3) })
      return [
        p('space', 'sheet', { x: [-3.2, 4.4], y: [-2.3, 1.8] }), ...mol('a', { C: [0, 0, 'C'], O: [0, 1.2, 'O', 'green'], a: [-1.1, -0.75, R1], b: [1.1, -0.75, R2] }, 'C=O C-a C-b', only(0, 3)), plus(`+ ${R}OH`, 0), ...mol('b', four('OH', `O${R}`), 'C-O C-a C-b C-n', only(1, 3)), plus(`+ ${R}OH`, 1), ...mol('c', { C: [0, 0, 'C'], a: [-1.1, -0.75, R1], b: [1.1, -0.75, R2], n: [0, 1.2, `O${R}`, 'hot'], q: [0.62, 1.62, '+', 'hot'] }, 'C=n C-a C-b', only(2, 3)), plus('− H₂O', 2), ...mol('d', four(`O${R}`, `O${R}`), 'C-O C-a C-b C-n', { show: 3 }),
        line(0, 0, -1.95, z('醛，加酸催化', 'the aldehyde, with some acid')), line(1, 0, -1.95, z('加上一个醇：半缩醛', 'one alcohol added: the hemiacetal')), line(2, 0, -1.95, z('OH 连着 H⁺ 变成水走掉', 'the OH goes off as water')), line(3, 0, -1.95, z('再来一个醇：缩醛', 'a second alcohol: the acetal'), true), p('read', 'n', { is: 2, text: z('用掉几个醇', 'alcohols used'), show: 3, ask: true }), p('read', 'w', { is: 1, text: z('出来几分子水', 'waters made'), show: 3 }), p('read', 'back', { is: 0, text: z('变回去要', 'to go back'), options: z('酸和大量水|碱', 'acid and plenty of water|base').split('|'), show: 3 }),
      ]
    },
  }),
  material<{ R: string }>({
    name: 'aldol-join', title: ['羟醛缩合：两个醛头尾接起来', 'The aldol reaction'], course: 'organic chemistry',
    cue: /羟醛(?:缩合|加成|反应)?|烯醇(?:负离子|盐|式)?|α[-–\s]?(?:氢|H)|aldol|enol(?:ate)?|alpha[- ]hydrogen|α-hydrogen/i,
    shows: 'base takes an H from the carbon next to C=O; that carbon, now rich in electrons, joins the C=O of a second molecule; warmed, the product drops water and has a C=C',
    inputs: { R: { value: 'H', is: 'the group on the carbon next to C=O, besides two H (H for ethanal, CH₃ for propanal)' } }, end: 4,
    parts: ({ R }, z) => {
      const h = R === 'H' ? 'CH₃' : `CH₂${R}`, h2 = R === 'H' ? 'CH₂' : `CH${R}`, h1 = R === 'H' ? 'CH' : `C${R}`, whole = (id: string, x: number, name: string, more: More): Part[] => mol(id, { a: [x, 0, name, 'hot'], C: [x + 1.35, 0, 'C'], O: [x + 1.35, 1.2, 'O', 'green'], H: [x + 2.35, 0, 'H'] }, 'a-C C=O C-H', more)
      return [
        p('space', 'sheet', { x: [-4.7, 4.7], y: [-1.7, 1.9] }), ...whole('a', -1.2, h, only(0, 4)), p('text', 'B', { x: -3, y: 0.9, text: 'OH⁻', tone: 'blue', ...only(0, 4) }), ...whole('b', -3.7, `⁻${h2}`, span(1, 2, 4)), ...mol('c', { C: [1.3, 0, 'C'], O: [1.3, 1.2, 'O', 'green'], H: [1.3, -0.95, 'H'], r: [2.8, 0, h] }, 'C=O C-H C-r', span(1, 2, 4)), push('p1', [-3.75, -0.28], [1.05, -0.2], -0.16, { show: 2, hide: 3 }), push('p2', [1.42, 0.55], [1.6, 1.3], -0.7, { show: 2, hide: 3 }),
        ...mol('d', { r: [-3, 0, h], C: [-1.5, 0, 'CH'], O: [-1.5, 1.2, 'OH', 'green'], a: [0, 0, h1 === 'CH' ? 'CH₂' : h2, 'hot'], k: [1.45, 0, 'C'], o: [1.45, 1.2, 'O', 'green'], H: [2.5, 0, 'H'] }, 'r-C C-O C-a a-k k=o k-H', only(3, 4)), ...mol('e', { r: [-3, 0, h], C: [-1.5, 0, 'CH'], a: [0, 0, h1, 'hot'], k: [1.45, 0, 'C'], o: [1.45, 1.2, 'O', 'green'], H: [2.5, 0, 'H'] }, 'r-C C=a a-k k=o k-H', { show: 4 }), p('text', 'w', { x: 3.9, y: 1, text: '− H₂O', tone: 'blue', show: 4 }),
        line(0, 0, -1.4, z('C=O 旁边那个碳上的 H 比较活', 'the H next to C=O is easy to take')), line(1, 0, -1.4, z('碱拿走一个 H，那个碳带负电', 'base takes one: that carbon is minus')), line(2, 0, -1.4, z('它去接另一个醛的 C=O', 'it joins the C=O of another one')), line(3, 0, -1.4, z('β-羟基醛', 'a β-hydroxy aldehyde')), line(4, 0, -1.4, z('加热丢水，成了共轭的烯醛', 'heated, it loses water: an enal'), true),
        p('read', 'bond', { is: 0, text: z('新接上的是', 'the new bond'), options: z('C–C|C–O', 'C–C|C–O').split('|'), show: 3, ask: true }), p('read', 'n', { is: 2 * (R === 'H' ? 2 : 3), text: z(R === 'H' || R === 'CH₃' ? '一共几个碳' : '至少几个碳', R === 'H' || R === 'CH₃' ? 'carbons in all' : 'carbons, at least'), show: 3 }),
      ]
    },
  }),
  material<{ OR: string }>({
    name: 'claisen-join', title: ['克莱森缩合：两个酯接起来，挤走一个醇', 'The Claisen condensation'], course: 'organic chemistry',
    cue: /克莱森|(?:酯|Claisen)\s*缩合|β[-–]?酮酸?酯|乙酰乙酸乙酯|claisen|(?:β|beta)[- ]?keto ?ester|acetoacet/i,
    shows: 'the same start as the aldol, but with esters: the carbon next to C=O joins another ester, and this time a group is there to be pushed out, so C=O comes back',
    inputs: { OR: { value: 'OC₂H₅', is: 'the O–R part of the ester' } }, end: 3,
    parts: ({ OR }, z) => [
      p('space', 'sheet', { x: [-4.9, 4.9], y: [-1.8, 1.9] }), ...mol('a', { a: [-3.9, 0, '⁻CH₂', 'hot'], C: [-2.5, 0, 'C'], O: [-2.5, 1.2, 'O', 'green'], r: [-1.2, 0, OR] }, 'a-C C=O C-r', only(0, 3)), ...mol('b', { C: [1.6, 0, 'C'], O: [1.6, 1.2, 'O', 'green'], m: [1.6, -1, 'CH₃'], r: [3.1, 0, OR, 'blue'] }, 'C=O C-m C-r', only(0, 3)),
      ...mol('c', { m: [-3.3, 0, 'CH₃'], C: [-1.9, 0, 'C'], O: [-1.9, 1.2, 'O⁻', 'green'], r: [-1.9, -1, OR, 'blue'], a: [-0.4, 0, 'CH₂', 'hot'], k: [1.1, 0, 'C'], o: [1.1, 1.2, 'O', 'green'], e: [2.5, 0, OR] }, 'm-C C-O C-r C-a a-k k=o k-e', only(1, 3)), ...mol('d', { m: [-3.3, 0, 'CH₃'], C: [-1.9, 0, 'C'], O: [-1.9, 1.2, 'O', 'green'], a: [-0.4, 0, 'CH₂', 'hot'], k: [1.1, 0, 'C'], o: [1.1, 1.2, 'O', 'green'], e: [2.5, 0, OR] }, 'm-C C=O C-a a-k k=o k-e', { show: 2 }), p('text', 'w', { x: 4, y: 1.3, text: `+ ${OR}⁻`, tone: 'blue', show: 2 }), p('circle', 'h', { x: -0.4, y: 0, r: 0.52, tone: 'hot', dash: true, show: 3 }),
      push('p0', [-3.95, -0.28], [1.35, -0.18], -0.14, { ...only(0, 3) }), push('p1', [-2.25, 1.3], [-2, 0.55], -0.7, only(1, 3)), push('p2', [-2, -0.5], [-2.65, -1], -0.6, only(1, 3)),
      line(0, 0, -1.45, z('少了 H 的酯去接另一个酯', 'an ester short of one H joins another')), line(1, 0, -1.45, z('O 上的电子回来，挤走 OR', 'the pair on O comes back, OR goes')), line(2, 0, -1.45, z('β-酮酯：两个 C=O 隔一个碳', 'a β-keto ester: two C=O, one carbon apart')), line(3, 0, -1.45, z('中间那个碳上的 H 特别活', 'the H in between is very easy to take'), true), p('read', 'diff', { is: 0, text: z('和羟醛不同', 'unlike the aldol'), options: z('有东西可以挤走|不用碱', 'a group can be pushed out|no base').split('|'), show: 2, ask: true }), p('read', 'gone', { is: 0, text: z('走掉的', 'what leaves'), options: [`${OR}⁻`], show: 2 }),
    ],
  }),
  material<{ diene: string; dienophile: string[] }>({
    name: 'ring-closer', title: ['狄尔斯–阿尔德：四个碳加两个碳，合成一个环', 'The Diels–Alder reaction'], course: 'organic chemistry',
    cue: /狄尔斯|第尔斯|双烯(?:合成|加成|体)|亲双烯体|\[?4\s*\+\s*2\]?\s*环加成|周环反应|环加成|diels[-–\s]?alder|dienophile|cycloaddition|pericyclic/i,
    shows: 'a diene of four carbons and an alkene of two meet: three pairs of electrons go round at the same time, two new bonds close a six-ring, and one double bond is left in a new place',
    inputs: { diene: { value: 'H', is: 'a group on the second carbon of the diene, H for none' }, dienophile: { value: ['CHO', 'H'], most: 2, is: 'one group on each carbon of the alkene, H for none' } }, end: 2,
    check: ({ dienophile }) => (dienophile.length === 2 ? undefined : 'give two groups for the alkene, H for none'),
    parts: ({ diene, dienophile: [up, down] }, z) => {
      const s = (i: number, r = 1.25): Spot => [neat(r * Math.cos((60 * i + 30) * Math.PI / 180)), neat(r * Math.sin((60 * i + 30) * Math.PI / 180))], gap = 0.9, c = (i: number, dx: number): readonly [number, number, string] => [neat(s(i)[0] + dx), s(i)[1], ''], ring = (d: number): Atoms => ({ a: c(1, -d), b: c(2, -d), c: c(3, -d), d: c(4, -d), e: c(5, d), f: c(0, d), ...(diene === 'H' ? {} : { x: [-1.95 - d, 1.15, diene, 'blue'] as const }), ...(up === 'H' ? {} : { u: [1.95 + d, 1.15, up!, 'hot'] as const }), ...(down === 'H' ? {} : { v: [1.95 + d, -1.15, down!, 'hot'] as const }) }), extra = `${diene === 'H' ? '' : ' b-x'}${up === 'H' ? '' : ' f-u'}${down === 'H' ? '' : ' e-v'}`
      return [
        p('space', 'sheet', { x: [-4, 4], y: [-2.6, 1.9] }), ...mol('a', ring(gap), `a=b b-c c=d e=f${extra}`, span(0, 1, 2)), push('p1', [-1.5, 1.0], [-2.05, 0.1], 0.55, { show: 1, hide: 2 }), push('p2', [-1.45, -1.05], [0.75, -1], -0.3, { show: 1, hide: 2 }), push('p3', [2.05, 0.05], [0.1, 1.15], 0.5, { show: 1, hide: 2 }), ...mol('b', ring(0), `a-b b=c c-d e-f${extra}`, { show: 2 }), p('line', 'n1', { x: s(1)[0], y: s(1)[1], x2: s(0)[0], y2: s(0)[1], tone: 'hot', thick: true, show: 2 }), p('line', 'n2', { x: s(4)[0], y: s(4)[1], x2: s(5)[0], y2: s(5)[1], tone: 'hot', thick: true, show: 2 }),
        line(0, 0, -2.2, z('左边两个双键，右边一个双键', 'two double bonds left, one right')), line(1, 0, -2.2, z('三对电子绕着圈同时挪', 'three pairs go round at once')), line(2, 0, -2.2, z('两根新键（橙），双键换了地方', 'two new bonds (orange), C=C has moved'), true), p('read', 'new', { is: 2, text: z('新的单键', 'new single bonds'), show: 2, ask: true }), p('read', 'left', { is: 1, text: z('还剩双键', 'double bonds left'), show: 2 }), p('read', 'steps', { is: 1, text: z('分几步', 'steps'), show: 2 }),
      ]
    },
  }),
  material<{ left: string[]; right: string[] }>({
    name: 'cation-shift', title: ['重排：旁边的 H 或 CH₃ 搬过来，正离子更稳', 'A carbocation rearranges'], course: 'organic chemistry',
    cue: /(?:碳正离子|分子|骨架)?重排|(?:氢|甲基|负氢)(?:的)?(?:1,2[-–]?)?迁移|瓦格纳|频哪醇|rearrange(?:ment|s)|(?:hydride|methyl|1,2)[- ]shift|wagner|pinacol/i,
    shows: 'a plus on one carbon, and a group with its pair of electrons on the next: if moving it over leaves the plus on a carbon with more carbon groups, it moves',
    inputs: { left: { value: ['CH₃', 'CH₃', 'H'], most: 3, is: 'the three groups on the carbon next to the plus; the last one is the one that could move' }, right: { value: ['CH₃', 'H'], most: 2, is: 'the two groups on the carbon with the plus' } }, end: 2,
    check: ({ left, right }) => (left.length === 3 && right.length === 2 ? undefined : 'left needs three groups and right two'),
    parts: ({ left, right }, z) => {
      const before = right.filter(isC).length + 1, after = left.slice(0, 2).filter(isC).length + 1, go = after > before, m = left[2]!, same = { A: [-0.8, 0, 'C'], B: [0.8, 0, 'C'], l1: [-1.95, 0.6, left[0]!], l2: [-1.95, -0.6, left[1]!], r1: [1.95, 0.6, right[0]!], r2: [1.95, -0.6, right[1]!] } as const, bonds = 'A-B A-l1 A-l2 B-r1 B-r2', word = (n: number): string => z(`${grade(n)[0]}正离子`, grade(n)[1])
      return [
        p('space', 'sheet', { x: [-3.6, 3.6], y: [-2.1, 1.9] }), ...mol('a', { ...same, m: [-0.8, 1.2, m, 'hot'], q: [0.95, 0.45, '+', 'hot'] }, `${bonds} A-m`, go ? { hide: 2 } : {}), push('p', [-0.72, 0.65], [0.65, 0.35], 0.6, { show: 1, hide: 2 }), ...(go ? mol('b', { ...same, m: [0.8, 1.2, m, 'hot'], q: [-0.95, 0.45, '+', 'hot'] }, `${bonds} B-m`, { show: 2 }) : []),
        line(0, 0, -1.7, z(`+ 在右边的碳上：${word(before)}`, `+ on the right: ${word(before)}`)), line(1, 0, -1.7, z(`${m} 带着一对电子能搬过去吗`, `can ${m} move over with its pair?`)), line(2, 0, -1.7, go ? z(`+ 换到左边：${word(after)}，更稳`, `+ on the left: ${word(after)}, steadier`) : z('搬了也不会更稳，不动', 'that would not be steadier: it stays'), true), p('read', 'from', { is: 0, text: z('原来', 'before'), options: [word(before)] }), p('read', 'to', { is: 0, text: z('搬过去会是', 'after moving'), options: [word(after)], show: 1 }), p('read', 'go', { is: go ? 0 : 1, text: z('会重排吗', 'does it move'), options: z('会|不会', 'yes|no').split('|'), show: 2, ask: true }),
      ]
    },
  }),
]
