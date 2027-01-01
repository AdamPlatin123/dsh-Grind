/** 题目没提的条件不许拿举例的数去算；别的课里长得像的词不许把素材叫出来；门电路搭出来和式子是一回事。 */
import { describe, expect, it } from 'vitest'

import { Kit } from '../../src/model/lecture/chalk/kit-build.js'
import { netOf, planOf, sameAs } from '../../src/model/lecture/chalk/kit-gates.js'
import { partOver, toldStep } from '../../src/model/lecture/chalk/kit-said.js'
import { materials, materialsIn } from '../../src/model/lecture/chalk/kit-shelf.js'
import { engine } from '../../src/model/lecture/chalk/kit.js'
import type { Chalk, Field } from '../../src/model/lecture/chalk/types.js'
import type { Beat } from '../../src/model/lecture/order.js'

const use = (of: string, fields: Record<string, unknown>, more: Partial<Chalk> = {}): Chalk => ({ type: 'chalk', id: 'k', domain: 'kit', parts: [{ id: 'm', kind: 'use', of, ...fields as Record<string, Field> }], ...more }) as Chalk
const reads = (made: Chalk): Record<string, number> => Object.fromEntries(new Kit(made, true, false).board().reads.map(({ id, value }) => [id.replace('m/', ''), value]))

describe('题目没提的条件', () => {
  it('跟着别的条件走，不停在举例的数上', () => {
    // 8 m 的简支梁，3 m 处压 16 kN：右支座在 8 m，不是举例的 6 m
    expect(reads(use('beam-forces', { L: 8, support: 'simple', P: [16], spots: [3] }))).toMatchObject({ A: 10, B: 6, M: 30, x: 3 })
    expect(reads(use('beam-forces', { L: 8, support: 'simple', P: [0], spots: [0], q: 3 }))).toMatchObject({ A: 12, B: 12, M: 24 })
    expect(reads(use('thread-lines', { how: 'external', d: 10 })).pitch).toBe(1.5)
  })

  it('没给就当没有，也不编一个得数出来', () => {
    expect(reads(use('rod-on-rails', { B: 0.5, L: 0.4, v: 5, R: 0.5 })).I).toBeCloseTo(2, 6)
    expect(reads(use('two-maps', { first: [2, 0, 0, 3] })).det).toBe(6)
    expect(reads(use('opamp-kinds', { how: 'inverting', a: 2, r: 10, f: 100 })).out).toBe(-20)
    expect(reads(use('heat-machine', { how: 'fridge', Qc: 300, W: 20 }))).not.toHaveProperty('best')
    expect(reads(use('magnetic-circuit', { N: 500, I: 2, l: 40, gap: 1, mu: 2000 }))).not.toHaveProperty('phi')
    expect(new Kit(use('pathway', { items: ['甲', '乙', '丙'] }), true, false).board().marks.flatMap((mark) => ('text' in mark ? [mark.text] : [])).join(' ')).not.toMatch(/激酶|ATP/)
  })

  it('少不了的那个就说清楚要给', () => {
    expect(engine.check(use('density-cdf', { law: 'uniform', x: 4 })).join()).toContain('needs a')
    expect(engine.check(use('density-cdf', { law: 'exponential', x: 4 })).join()).toContain('needs rate')
    expect(engine.check(use('opamp-kinds', { how: 'summing', a: 1, r: 10, f: 50 })).join()).toContain('needs b')
    expect(engine.check(use('titration-curve', { flask: 'weak acid', c: 0.1, V: 20, ct: 0.1 })).join()).toContain('needs pK')
  })

  // 只给必填的那几个，每一样都得画得出来：要么画对，要么说少了什么
  it.each(materials().filter(({ inputs }) => Object.values(inputs).some(({ opt }) => opt)).map((one) => [one.name, one] as const))('%s 只给必填的也行', (name, { inputs }) => {
    const made = use(name, Object.fromEntries(Object.entries(inputs).filter(([, { opt }]) => !opt).map(([key, { value, en }]) => [key, en ?? value]))), problems = engine.check(made)
    if (problems.some((text) => /needs \w+/.test(text))) return
    expect(problems).toEqual([])
    expect(engine.study(made, false).facts.join(' ')).not.toMatch(/NaN|undefined|Infinity|[\u4e00-\u9fff]/)
  })
})

it('正好是 0 的就写 0，不写 6e-17', () => {
  expect(reads(use('turning-coil', { N: 100, B: 0.5, S: 0.02, n: 50, angle: 90 })).flux).toBe(0)
  expect(reads(use('turning-coil', { N: 100, B: 0.5, S: 0.02, n: 50, angle: 180 })).e).toBe(0)
  expect(reads(use('river-boat', { boat: 4, flow: 0, width: 100, angle: 90 })).drift).toBe(0)
  expect(reads(use('noon-sun', { lat: 23.4, sun: 23.4 }))).toMatchObject({ H: 90, shade: 0 })
})

describe('长得像的词', () => {
  it.each([
    ['20 毫摩尔氢氧化钠能中和多少醋酸', 'sequence-states'], ['摩尔质量怎么算', 'sequence-states'], ['If you ask the teacher', 'keying'], ['two blocks m1 and m2', 'thread-lines'], ['合力 F1 和 F2', 'confusion-grid'], ['think about it', 'blood-match'],
    ['the box starts to slip', 'torque-speed'], ['latent heat of fusion of ice', 'mass-defect'], ['沿斜面向斜上方拉', 'folds-and-faults'], ['AVL 树的 LR 型旋转', 'mirror-pair'], ['浮点数尾数右规和移码', 'gene-to-protein'], ['箱线图里的异常值', 'throw-up'],
    ['定积分就是累加', 'loop-trace'], ['子网掩码和网络前缀', 'prefix-sum'], ['the quadratic formula', 'quadratic-axes'], ['向量 v 乘矩阵', 'attention-shapes'], ['双指针从两头往中间走', 'pointer-boxes'], ['施密特触发器', 'drop-shadow'], ['施密特正交化', 'schmitt'],
    ['地层剖面', 'stepped-shaft'], ['分类器的 ROC 曲线', 'z-region'], ['卷积神经网络', 'convolution-sum'], ['药物的半衰期是 4 小时', 'half-life'], ['Transformer 的整体结构', 'transformer-turns'], ['用高锰酸钾做氧化还原滴定', 'titration-curve'],
  ])('「%s」不叫出 %s', (text, name) => { expect(materialsIn([text], 30).map((one) => one.name)).not.toContain(name) })

  it.each([
    ['用米利型状态机检测 1011', 'sequence-states'], ['2FSK 信号', 'keying'], ['M10 的螺栓', 'thread-lines'], ['算 F1 值', 'confusion-grid'], ['ABO 血型', 'blood-match'], ['电动机的转差率', 'torque-speed'], ['nuclear fusion of deuterium', 'mass-defect'], ['背斜和向斜', 'folds-and-faults'],
    ['R 构型还是 S 构型', 'mirror-pair'], ['移码突变', 'gene-to-protein'], ['捕获异常', 'throw-up'], ['while 循环', 'loop-trace'], ['前缀和数组', 'prefix-sum'], ['二次型的主轴定理', 'quadratic-axes'], ['C 语言的指针', 'pointer-boxes'], ['碘 131 的半衰期', 'half-life'], ['理想变压器', 'transformer-turns'],
    ['往 20 毫升 0.1 mol/L 的醋酸里一点点加同样浓度的氢氧化钠，加到 10 毫升的时候 pH 是多少', 'titration-curve'], ['为什么等当量点在 7 以上，缓冲溶液怎么算', 'titration-curve'], ['三个人投票，少数服从多数，怎么用最少的逻辑门做出来', 'gate-circuit'], ['一位全加器', 'gate-circuit'],
    ['矩阵的特征值和特征向量怎么求', 'eigen-arrows'], ['how to find eigenvalues', 'eigen-arrows'], ['40 克 0℃ 的冰放进 200 克 30℃ 的水里，最后是多少度', 'mix-heat'],
  ])('「%s」叫得出 %s', (text, name) => { expect(materialsIn([text], 30).map((one) => one.name)).toContain(name) })
})

describe('门电路', () => {
  const RULES = [['F = AB + AC + BC'], ['F = A\'B + AB\''], ['F = (A + B)(C + D)\''], ['D = A xor B', 'S = D xor C', 'P = AB + CD'], ['F = (p -> q) and not r'], ['F = A(B + C(D + E\'))'], ['F = (AB)\' xor C'], ['F = (a and not b) or (b and not c) or (c and not a)']]
  it.each(RULES.map((one) => [one.join('；'), one] as const))('%s 搭出来和式子一样，与非、或非也一样', (_, lines) => {
    for (const only of ['any', 'nand', 'nor']) for (const most of [2, 4]) {
      const net = netOf(lines, only, most)
      if (typeof net === 'string') throw new Error(net)
      expect(sameAs(net, lines), only).toBe(true)
      expect(net.gates.every(({ op, from }) => op === 'in' || only === 'any' || (op === only && from.length === 2))).toBe(true)
      // 两根不同的线不能叠在一起走
      const runs = planOf(net).wires.flatMap(({ of, points }) => points.slice(1).map((to, i) => ({ of, a: points[i]!, b: to })))
      for (const one of runs) for (const two of runs) {
        if (one.of >= two.of) continue
        for (const [u, v] of [[0, 1], [1, 0]] as const) {
          if (Math.abs(one.a[u] - one.b[u]) > 1e-6 || Math.abs(two.a[u] - two.b[u]) > 1e-6 || Math.abs(one.a[u] - two.a[u]) > 0.02) continue
          const [lo, hi] = [Math.max(Math.min(one.a[v], one.b[v]), Math.min(two.a[v], two.b[v])), Math.min(Math.max(one.a[v], one.b[v]), Math.max(two.a[v], two.b[v]))]
          expect(hi - lo, `${only} ${lines.join()} 线 ${one.of} 和 ${two.of}`).toBeLessThan(0.02)
        }
      }
    }
  })
})

it('摆图那一段讲完，没说到的数就不再挂着问号', () => {
  const beats = ['s1', 's1', 's2'].map((id, index) => ({ key: `${id}:${index}`, segment: { id }, index })) as unknown as Beat[]
  expect([0, 1, 2].map((active) => partOver(beats, 0, active))).toEqual([false, false, true])
})

describe('得数说出口，图就跟着走到那一步', () => {
  const beats = (...say: string[]): Beat[] => say.map((text, index) => ({ key: `s1:${index}`, segment: { id: 's1', steps: [] }, index, step: { say: text } })) as unknown as Beat[]
  const beam = use('beam-forces', { L: 10, support: 'simple', P: [18], spots: [4] }, { at: 0 })

  it('两个反力都说过了才到第 1 步，只说一个不走', () => {
    const told = beats('看这根梁', '右端托力是 7.2 kN', '所以左端托力是 10.8 kN', '最大弯矩是 43.2 kN·m，离左端 4 m')
    // 第 2 步只有剪力图、没有得数可对，所以不跳过去，等导师来翻
    expect([0, 1, 2, 3].map((active) => toldStep(told, 0, active, beam, true))).toEqual([0, 0, 1, 1])
  })

  it('导师翻过图以后，以前说的不算；小整数碰巧撞上也不算', () => {
    expect(toldStep(beats('左 10.8，右 7.2', '回头再看一遍'), 1, 1, beam, true)).toBe(0)
    expect(toldStep(beats('10 个人，6 张桌子'), 0, 0, use('beam-forces', { L: 8, support: 'simple', P: [16], spots: [3] }, { at: 0 }), true)).toBe(0)
  })

  it('浮点数的尾数还没讲，指数说完也不抢着亮出来', () => {
    expect(toldStep(beats('真实指数 2 加上 127 得 129'), 0, 0, use('float-bits', { x: -6.75 }, { at: 1 }), true)).toBe(1)
  })
})

it('考题上的门电路只给输入，线上的 0、1 和得数都不露', () => {
  const made = use('gate-circuit', { rules: ['D = A and B', 'E = A or B', 'F = C and E', 'Y = D or F'], bits: 'A=0 B=1 C=1' })
  const words = (hidden: boolean): string[] => new Kit(made, true, hidden).board().marks.flatMap((mark) => ('text' in mark ? [mark.text] : []))
  expect(words(false)).toContain('Y = 1')
  expect(words(true)).toEqual(expect.arrayContaining(['A = 0', 'B = 1', 'C = 1', 'Y = ?']))
  expect(words(true).filter((text) => /^[01]$|Y = 1/.test(text))).toEqual([])
  const hot = (hidden: boolean): number => new Kit(made, true, hidden).board().marks.filter((mark) => mark.k === 'path' && mark.tone === 'hot').length
  expect(hot(true)).toBeLessThan(hot(false))
})

it('横梁一摆上来就看得见各段多长、哪头是 A', () => {
  const words = new Kit(use('beam-forces', { L: 8, support: 'simple', P: [16], spots: [3] }, { at: 0 }), true, false).board().marks.flatMap((mark) => (!mark.off && 'text' in mark ? [mark.text] : []))
  expect(words).toEqual(expect.arrayContaining(['3 m', '5 m', 'A', 'B']))
  expect(words.join()).not.toMatch(/\b(?:10 kN|6 kN|30)\b/)
})
