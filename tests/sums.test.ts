/** 导师现成的回应、板书、推导和小测解析里的算式：算错的要抓到，对的、说不准的一条也不能冤枉。 */
import { describe, expect, it } from 'vitest'

import { wrongIn, wrongLines, wrongReply, wrongSums } from '../src/model/sums/check.js'
import { wrongQuiz, wrongWork } from '../src/model/lecture/worked.js'
import type { Step } from '../src/model/lecture/types.js'
import { planned, quiz } from './course-flow.js'

const WRONG = [
  '3+4=8', '0.1+0.2=0.4', '\\frac{1}{2}+\\frac{1}{3}=\\frac{2}{5}', '12 \\times 1200 = 14000', '2^3=6', '(1-p)+p=2-p', 'x+x-x-x=1', '\\sqrt{16}=8',
  '200 \\times 0.5\\% = 10', '30\\% \\times 200 = 6', '1200-1000=300', '3x+2x-5x = 1', '\\frac12 = 0.6', '5 - 8 = 3', '2.5 \\times 4 = 11', 'S=\\pi \\times 2^2=4', '1 = (a+b)^2=a^2+b^2',
]
const FINE = [
  '3+4=7', '1/3=0.33', '2/3=0.67', '2/3=0.66', '\\frac{1}{3} \\approx 0.333', '2x+1=7', 'x^2=2x', '14{,}400=12\\times 1200', '14,400=12 \\times 1200', '\\sqrt{2}=1.414', 'f(x)=x^2=4',
  'P(A)=0.3', 'a=b+c', 'v = 10 \\times 3 = 30', 'E = mc^2', 'y = 2x+1 = 2 \\times 3 + 1 = 7', '\\bar X = T/3', '5! = 120', '7 \\equiv 1', '-3^2=-9', '(-3)^2=9', '1 \\div 3 \\times 3 = 1',
  '(1-p)^2p = p(1-p)^2', 'S = \\frac{1}{2}ah = \\frac{1}{2} \\times 4 \\times 3 = 6', '9.8 \\times 2 = 20', '1.96 \\times 0.5 = 1', '\\frac{dy}{dx}=2x', 'e^{-1} = 0.37', 'p = 1/3 = 0.333', 'x_1 + x_2 = 5',
  'k = \\frac{8.31}{2} = 4.16', 'i^2=-1', '\\sigma^2 = \\frac{(1-2)^2+(3-2)^2}{2} = 1', '100 \\times 1.05^3 = 115.76',
  // 真课里冤枉过一次：期望的方括号被当成了乘
  '\\left(\\frac{n+1}{n}\\right)^2\\left(E[X_{(n)}^2]-E[X_{(n)}]^2\\right) = \\frac{\\theta^2}{n(n+2)}', 'E[X^2]-E[X]^2 = 1', '2H_2+O_2 = 2H_2O', 'A_5^2 = 5 \\times 4 = 20', 'EX^2-(EX)^2 = \\sigma^2',
]

describe('一条算式', () => {
  it.each(WRONG)('%s：算错了', (tex) => { expect(wrongSums(tex)).not.toEqual([]) })
  it.each(FINE)('%s：不冤枉', (tex) => { expect(wrongSums(tex)).toEqual([]) })
})

describe('一段话', () => {
  it('换单位、模运算、不同进制里的等号，都不当算错', () => {
    expect(wrongIn('$3$ km 就是 $3=3000$ m')).toEqual([])
    expect(wrongIn('在模 5 里 $3+4=2$')).toEqual([])
  })
  it('普通的话里算错了，抓得到', () => { expect(wrongIn('付了 12 个月，$12 \\times 1200 = 14000$ 元。')).toHaveLength(1) })
  it('推导一行接一行地核对；解方程的每一行本来就不相等，不管', () => {
    expect(wrongLines([{ tex: 'E = 3+4' }, { tex: '= 8' }])).not.toEqual([])
    expect(wrongLines([{ tex: '2x+4=10' }, { tex: '2x=6' }, { tex: 'x=3' }])).toEqual([])
  })
  it('回应说选项「相加得到……」，得和选项自己对得上', () => {
    expect(wrongReply('$(1-p)+p$', '相加得到 $2-p$，这是把三个结果看成了一个二选一的事件。')).not.toEqual([])
    expect(wrongReply('$(1-p)+p$', '相加得到 $1$，它没用到第三次。')).toEqual([])
    expect(wrongReply('$3 \\times 4$', 'Multiplying gives $11$.')).not.toEqual([])
    expect(wrongReply('$3+4$', '如果相乘，会得到 $12$。')).toEqual([])
  })
})

describe('导师交上来的一段', () => {
  const ask = (replies: string[], answer = '201 元'): Step => ({ say: '欠款会少多少？', do: { type: 'ask', question: '欠款会少多少？', options: ['200 元', '201 元'], answer, replies } })
  it('现成的回应算错了，说清是第几条', () => {
    const [issue] = wrongWork([ask(['不是，$1200-999=200$。', '对，$1200-999=201$。', '是 201 元。'])])
    expect(issue?.message).toMatch(/^reply 1: /)
    expect(wrongWork([ask(['不是，利息少了 1 元。', '对，$1200-999=201$。', '是 201 元。'])])).toEqual([])
  })
  it('故意摆出来的错算不管：话里说了是错的，或者后来划掉了', () => {
    expect(wrongWork([{ say: '很多人会写 $\\frac12+\\frac13=\\frac25$，这是错的。' }])).toEqual([])
    expect(wrongWork([{ say: '先照直觉写。', do: { type: 'write', id: 'w', text: '$2^3=6$' } }, { say: '划掉。', do: { type: 'cross', target: 'w' } } as Step])).toEqual([])
    expect(wrongWork([{ say: '看板书。', do: { type: 'write', id: 'w', text: '$2^3=6$' } }])).toHaveLength(1)
  })
  it('小测的解析也核对：原样重交仍退，确认改对才入库', async () => {
    const it = await planned()
    const bad = { ...quiz('l3'), questions: [{ question: '半径 $3$ 的圆，直径是多少？', options: ['6', '9'], answer: '6', why: '$2 \\times 3 = 5$，9 是平方了。' }, quiz('l3').questions[0]!] }
    expect(wrongQuiz(bad.questions)).toHaveLength(1)
    await expect(it.use(it.a, 'course_quiz', bad)).rejects.toThrow(/question 1, "why"/)
    await expect(it.use(it.a, 'course_quiz', bad)).rejects.toThrow(/question 1, "why"/)
    const fixed = { ...bad, questions: [{ ...bad.questions[0], why: '$2 \\times 3 = 6$，9 是平方了。' }, bad.questions[1]] }
    await expect(it.use(it.a, 'course_quiz', fixed)).resolves.toMatchObject({ ok: true })
  })
})
