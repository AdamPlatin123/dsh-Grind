import { describe, expect, it } from 'vitest'
import type { TableAction } from '../../src/model/lecture/types.js'
import { wrongWork } from '../../src/model/lecture/worked.js'
import { checkNumbers } from '../../src/model/lecture/check-numbers.js'

const water = [
  ['量', '原条件', '新条件'],
  ['流量', '9.20 L/s', '7.60 L/s'],
  ['出口压力', '190 kPa', '172 kPa'],
  ['泵功率', '200 W', '240 W'],
  ['频率', '40 Hz', '52 Hz'],
]
const table = (rows = water): TableAction => ({ type: 'table', id: 'pump', rows })
const compare = (say: string, rows = water) => wrongWork([{ say, do: table(rows) }])
const claim = '只有流量变小，其余全变大。'

describe('说两行的前几项相同时，只看学生此刻看得见的数', () => {
  const base = table([['', 'a', 'b', 'c'], ['s⁴', '1', '2', '1'], ['s³', '6', '6', '0'], ['s²', '?', '?', '']])
  const fill = (b: string) => ({ type: 'fill' as const, target: 'pump', row: 3, col: 2, values: ['1', b, '0'] })
  const say = '两格都算出 1，s² 行和 s⁴ 行的头两个数一模一样。'
  it('一次填表，一次改值。以后才改对不能掩盖本步矛盾', () => {
    const issues = checkNumbers([], [{ say: '先排系数', do: base }, { say, do: fill('1') }, { say: '换个数', do: fill('2') }])
    expect(issues).toEqual([{ step: 2, factual: true, message: expect.stringContaining('[1, 1] vs s4 [1, 2]') }])
    expect(checkNumbers([base], [{ say, do: fill('2.00') }])).toEqual([])
    expect(checkNumbers([base], [{ say, do: fill('?') }])).toEqual([])
    expect(checkNumbers([base, fill('1')], [{ say: '$s^2$ 行和 $s^4$ 行前 2 项相同。', do: { type: 'light', target: 'pump', row: 3 } }])).toHaveLength(1)
  })
  it('其他带名字的数表也能核对，反问、错例和重复行名不拦', () => {
    const rows = [['人', '甲项', '乙项', '丙项'], ['A','−3','2','5'], ['B','-3','2','9']]
    const check = (say: string) => checkNumbers([], [{ say, do: table(rows) }])
    expect(check('A 行与 B 行前三格完全相同。')).toHaveLength(1)
    expect(check('A 行与 B 行前 2 格相同。')).toEqual([])
    expect(check('A 行与 B 行前三格一样？')).toEqual([])
    expect(check('常见错例，A 行与 B 行前三格相同。')).toEqual([])
    rows.push(['A','-3','2','9'])
    expect(check('A 行与 B 行前三格相同。')).toEqual([])
  })
})

describe('核对当步的前后对照表', () => {
  it('并排看全表，点名那一行，又明确说了另外几行。换列序也无法自洽', () => {
    const rows = [['', '双泵运行', '单泵运行'], ...water.slice(1)]
    const text = '四个量放到一起看：只有流量那一行变小，另外三行都变大了。泵功率就是 $240$ 瓦。'
    expect(compare(text,rows)).toHaveLength(1)
    expect(compare('判断对错：'+text,rows)).toEqual([])
    expect(compare('假如把'+text,rows)).toEqual([])
  })
  it('排他断言漏掉第二个变小的量，指明具体反例，保留原表和步号', () => {
    const steps = [{ say: '读数。' }, { say: claim, do: table() }]
    const saved = JSON.stringify(steps)
    const issues = wrongWork(steps)
    expect(issues).toHaveLength(1)
    expect(issues[0]?.step).toBe(2)
    for (const cell of water[2]!) expect(issues[0]?.message).toContain(cell)
    expect(JSON.stringify(steps)).toBe(saved)
  })
  it.each([
    '看表，只有出口压力下降了，其他三项都上升了。', '只有流量减小、其余都增大。', '只有频率增加了，而其余三项均减小。',
    '只有一个量减小，其余三个量都增大。', '仅有一项增加。', '除了流量，其余各项都变大了。',
    '这四个量全都变小了。', '所有量均上升。', '表中各项都下降了。', '表中每个量都增大了。',
    '减小的只有流量，其余全增大。', '上升的只有一项。',
  ])('只报能由各行方向证伪的断言 · %s', say => {
    expect(compare(say)).toHaveLength(1)
  })
  it('点名行本身就反向时优先给这一行，数量偏大用反向行佐证', () => {
    const [named] = compare('只有泵功率下降。')
    for (const cell of water[3]!) expect(named?.message).toContain(cell)
    const [many] = compare('恰好有三个量下降。')
    for (const cell of water.slice(3).flat()) expect(many?.message).toContain(cell)
  })
  it('只有一行下降要给出两行证据，保留小数位与原单位', () => {
    const [issue] = compare('只有一项下降。')
    for (const cell of water.slice(1, 3).flat()) expect(issue?.message).toContain(cell)
  })
  it('公式行名及单位、行名注明单位的纯数字', () => {
    const rows = [['物理量', '调整前', '调整后'], ['$I_1$', '$0.21\\,\\mathrm{mA}$', '$0.12\\,\\mathrm{mA}$'],
      ['电压（V）', '2.50', '1.80'], ['耗时', '25 ms', '30 ms']]
    const [issue] = compare('只有 $I_1$ 减小，其他两个量都增加了。', rows)
    for (const cell of rows[2]!) expect(issue?.message).toContain(cell)
  })
  it('同一行的方向和另一行单位无关，英文也要核对', () => {
    const rows = [['Quantity', 'Before', 'After'], ['Flow', '3 L/s', '2 L/s'], ['Power', '9 W', '6 W'], ['Speed', '1 m/s', '2 m/s']]
    for (const say of ['Only Flow decreased, all other quantities increased.', 'Only one row decreased.', 'All three quantities increased.']) {
      expect(compare(say, rows), say).toHaveLength(1)
    }
    expect(compare('Only Speed increased, all other quantities decreased.', rows)).toEqual([])
  })
  it('变化方向相符、算式或计数正确不报错', () => {
    for (const say of ['只有两个量变小，其他两个量都变大。', '只有两项增加。', '恰好有两个量减少。']) expect(compare(say)).toEqual([])
    const one = water.filter((_, i) => i !== 2)
    expect(compare(claim, one)).toEqual([])
    expect(compare('所有量都变大了。', [water[0]!, ...water.slice(3)])).toEqual([])
  })
  it('不跨步追认旧表，不把矩阵、并排的两张表或错例当结论', () => {
    expect(wrongWork([{ say: '记录一下。', do: table() }, { say: claim }])).toEqual([])
    expect(wrongWork([{ say: claim, do: table(), beside: { ...table(), id: 'other' } }])).toEqual([])
    expect(wrongWork([{ say: claim, do: { ...table(), style: 'matrix' } }])).toEqual([])
    for (const label of ['找错', '请判断这句话是否成立', '假设的结果', '辨错练习', '是否成立', '从新条件到原条件', '原条件相比新条件', 'True or false']) {
      expect(wrongWork([{ say: claim, do: { ...table(), label } }])).toEqual([])
    }
  })
  it('不猜省略的范围、反问、倒序、条件、刻意辨错、额外叙述或没点名的子集', () => {
    for (const say of [
      '只有流量变小，其余全变大吗？', '只有流量变小，其余全变大，对不对？', '辨错：只有流量变小，其余全变大。',
      '如果只有流量变小，其余全变大，结论才成立。', '从新条件看回原条件，只有流量变小。', '新条件不变时，各项都下降。',
      '恰好有流量减小。', '只有四个量减小，剩下的都增大。', '只有流量变小，其他量也都变小。',
      claim + '接着再看另一种情况。', '这两个量都变大了。', '流量和压力都变小了。', '只有它变小了，其余都变大。',
      '只有压力变小，其他都变大。', '只有流量变小，其他两项都变大。', '只有一到两项变小。', '只有流量变化不大，其他都变大了。',
      '减小的只有流量吗？', '变小的只有某一项。', '并不是只有流量变小。', '所有量都变大了吗', 'All quantities increased?', 'If all quantities increased, what would happen?',
    ]) expect(compare(say), say).toEqual([])
  })
  it('同值可能是舍入，不把相同读数当作反向证据', () => {
    const tied = [water[0]!, water[1]!, ['压力', '2.0 kPa', '2.00 kPa'], water[3]!]
    expect(compare(claim, tied)).toEqual([])
    expect(compare('两个量都增加了。', [water[0]!, tied[2]!, water[3]!])).toEqual([])
  })
  it('只要有一行不能可靠比较就跳过，不删除它再对剩下的行计数', () => {
    for (const row of [
      ['流量', '9 L/s', '10 L/s'], ['总计', '9 W', '10 W'], ['距离', '2 km', '950 m'], ['功率', '1 MW', '200 mW'],
      ['力', '1 N', '3'], ['距离', '约 3 m', '5 m'], ['速度', '2–4 m/s', '6 m/s'], ['风速', '>3 m/s', '2 m/s'],
      ['时长', '2 s', '1 s 左右'], ['个数', '2 + 3', '5'], ['电流', '1 A', ''], ['电流', '2 mA', '3 A', '增加'],
    ]) expect(compare(claim, [...water, row]), row.join(' ')).toEqual([])
    for (const header of [['量', '新条件', '原条件'], ['量', '甲组', '甲组'], ['量', '原条件（m）', '新条件（cm）']]) {
      expect(compare(claim, [header, ...water.slice(1)])).toEqual([])
    }
  })
})

describe('列名没有先后顺序，两种读法都错才报', () => {
  const modes = [['', '高位供水', '低位供水'], ...water.slice(1)]
  const flip = (grid: string[][]) => grid.map(([name, a, b]) => [name!, b!, a!])
  const statement = '只有流量变小，另外三行都变大了。'
  const say = '把两种供水方式放在一起看。' + statement + '后面再看管路。'
  it('整句在中间，交换表头与数据后仍然可以用两条同向行证伪', () => {
    for (const rows of [modes, flip(modes), [['指标', '方案甲', '方案乙'], ...water.slice(1)]]) {
      const issues = compare(say, rows)
      expect(issues).toHaveLength(1)
      for (const cell of [...rows[0]!.slice(1), ...water[1]!, ...water[2]!]) expect(issues[0]?.message).toContain(cell)
      expect(compare('只有一行减少。', rows)).toHaveLength(1)
      expect(compare('四个量都增加。', rows)).toHaveLength(1)
    }
  })
  it('一个方向说得通时两种排列均不报，明确的原→新仍依表头', () => {
    const one = modes.map((row, i) => i === 2 ? ['出口压力', '172 kPa', '190 kPa'] : row)
    for (const rows of [one, flip(one)]) {
      expect(compare(say, rows)).toEqual([])
      expect(compare('只有一项降低。', rows)).toEqual([])
    }
    expect(compare(statement, [water[0]!, ...flip(one).slice(1)])).toHaveLength(1)
    expect(compare('四个量都变大了。', [one[0]!, ['流量', '7 L/s', '9 L/s'], ...one.slice(2)])).toEqual([])
  })
  it('穷举四行增减的 16 种组合，任一方向成立就放过', () => {
    for (let mask = 0; mask < 16; mask++) {
      const data = ['流量', '速度', '压力', '频率'].map((name, i) => [name, '2 %', mask & (1 << i) ? '1 %' : '3 %'])
      const rows = [modes[0]!, ...data]
      const smaller = data.filter(row => row[2] === '1 %').length
      expect(compare(statement, rows), String(mask)).toHaveLength(mask === 1 || mask === 14 ? 0 : 1)
      expect(compare('只有一项变小。', rows), String(mask)).toHaveLength(smaller === 1 || smaller === 3 ? 0 : 1)
      expect(compare('四个量都变小。', rows), String(mask)).toHaveLength(smaller === 0 || smaller === 4 ? 0 : 1)
    }
  })
  it('带辨错、条件、倒序、反问、单位转换或其他断言的上下文仍跳过', () => {
    for (const surround of ['下面的话有问题。', '假设阀门不动。', '假如水泵一直运行。', '先猜结果。', '这只是一个反例。', '从新条件倒着看。', '这句话成立吗？', '单位先换成升。', '所有量都下降了。']) {
      expect(compare(surround + statement + '看看管路。', modes), surround).toEqual([])
      expect(compare('看这两列。' + statement + surround, modes), surround).toEqual([])
    }
    expect(compare(say, [['', '工况一（m）', '工况二（cm）'], ...water.slice(1)])).toEqual([])
    expect(compare(say, [['', '新条件', '原条件'], ...water.slice(1)])).toEqual([])
    expect(compare(say, [['', '下限', '上限'], ...water.slice(1)])).toEqual([])
  })
})
