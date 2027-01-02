import { describe, expect, it } from 'vitest'
import { meanDirection } from '../../src/model/lecture/mean-direction.js'
import type { Step } from '../../src/model/lecture/types.js'

describe('带符号的单样本差', () => {
  const topic = '单样本 t 检验。厂家标称平均 7.5 kg，这批平均 7.1 kg。做双侧检验。'
  const work: Step = { say: '先算出分子的差。', do: { type: 'derive', id: 'm', lines: [{ tex: 't = \\frac{7.1−7.5}{0.1}=-4' }] } }
  const review = (say: string, question = topic) => meanDirection([work, { say }], question)
  it('检验给出的显著差异不能擅自变成批次验收，按学生明说的规则例外', () => {
    expect(review('差异显著，按 1% 判不合格。')[0]?.step).toBe(2)
    const step: Step = {say:'只汇报结果。',do:{type:'write',id:'r',text:'不显著，因此判定为合格。'}}
    expect(meanDirection([step],topic)).toHaveLength(1)
    expect(meanDirection([step],topic,'本题验收约定，不拒绝时就判为合格。')).toEqual([])
    expect(review('差异显著也不能判不合格。')).toEqual([])
    expect(review('差异显著，就能判不合格吗？')).toEqual([])
  })
  it('分清样本标准差的中心、偏差和平均绝对距离', () => {
    expect(meanDirection([{say:'样本标准差量的是一件离 7.5 多远。'}],topic)).toHaveLength(1)
    expect(review('每件离平均值多远，平均下来就是标准差。')).toHaveLength(1)
    for (const say of ['样本标准差量的是一件离 7.1 多远。','平均距离不是样本标准差。','样本标准差量的是一件离 7.5 多远吗？','离平均数多远先各自平方，平均下来再开方，这叫总体标准差。'])
      expect(review(say)).toEqual([])
  })
  it('按抽样均值减给定均值，退回说反的一步，显著性仍由导师核对', () => {
    expect(review('可以判为偏重。')).toEqual([{ step: 2, message: expect.stringContaining('< 0') }])
    expect(review('可以判为偏轻。')).toEqual([])
    expect(meanDirection([
      { say: '两次算出的值相同。', do: { type: 'derive', id: 'v', lines: [{ tex: 'z=\\frac{36-32}{2}=2' }] } },
      { say: '界线低了。结论就翻成偏低。' },
    ], '做单样本 z 检验，测得均值 36 秒，规定均值 32 秒。双尾。')[0]?.message).toContain('> 0')
  })
  it('不拿假设、辨错、歧义或上一组的数当成新结论', () => {
    for (const say of ['不能判为偏重。','能判为偏重吗？','把它判成偏重是错误的。','另一组的结论是偏重。','判为偏轻或偏重。'])
      expect(review(say)).toEqual([])
    for (const q of [topic.replace('标称',''), topic.replace('7.1','6'), topic.replace('t','配对'), topic.replace('双侧','单侧'), topic.replace('kg','克'), topic+'另一批平均 8 kg。'])
      expect(review('判为偏重。',q)).toEqual([])
    expect(meanDirection([{say:'判为偏重。'}],topic)).toEqual([])
  })
})
