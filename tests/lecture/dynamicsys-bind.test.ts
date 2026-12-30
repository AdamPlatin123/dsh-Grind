import {describe,expect,it} from 'vitest'
import {bind} from '../../src/model/lecture/visual/bind-dynamicsys.js'
import {foldsum} from '../../src/model/lecture/labs/dynamicsys-fold.js'

const both='x[n] = [1, 2, 3]，h[n] = {2, −1, 1}'
const known=both+'，两列都从下标 0 开始。'
const read=(text:string)=>bind('foldsum',text)
const params={x0:1,x1:2,x2:3,h0:2,h1:-1,h2:1,n:2}
describe('dynamicsys · foldsum 原题补图',()=>{
  it('中文、英文题面回填的样本和下标与课堂一致',()=>{
    for(const s of [known+'求离散卷积 y[2]。',both+'，从 n=0 起，求线性卷积，取 n=2。',foldsum.given!(params,true),foldsum.given!(params,false),
      'Both start at index zero. x = [1 2 3], h = [2 -1 1]. For the convolution sum, find y[2].']){
      const r=read(s)
      expect(r.status,s).toBe('ready')
      expect(Object.fromEntries(r.params.map(({key,value})=>[key,value]))).toEqual(params)
    }
    expect(read(known+'求完整线性卷积').params).toContainEqual({key:'n',value:4})
  })
  it('给定输入与讲解中的对齐动作分开核对',()=>{
    expect(read(known+'求 y[2]。把 h[−k] 右移 2 格。').status).toBe('ready')
    expect(read(known+'求 y[2]。将 h[k] 反折后右移两格。').status).toBe('ready')
    expect(read(both+', both indexed from n=0. Find y[2] by shifting h[-k] right by 2.').status).toBe('ready')
    expect(read(known+'求 y[2]。把 x 换成 [4,4,4]。').status).toBe('conflict')
    expect(read(known+'求 y[2]。把 h[−k] 右移 3 格。').status).toBe('conflict')
    expect(read(known+'求 y[2]。但 h starts at one.').status).toBe('conflict')
    expect(read(known+'求 y[2]。把 x 右移 2 格。').status).toBe('conflict')
  })
  it('没有首下标、序列缺一行或未说求哪一项，保留缺项，不填默认值',()=>{
    for(const s of [both+'，求 y[2]。',known+'求 y[n]。','x=[1,2,3]，从0起，求离散卷积 y[1]。','离散卷积和怎么做？'])
      expect(read(s).status,s).toBe('partial')
    expect(bind('pidclamp',known+'求 y[2]。')).toEqual({status:'none',params:[]})
    expect(read('讲一下正弦采样')).toEqual({status:'none',params:[]})
  })
  it('第二组数、移位、非整数、额外量纲或不同运算不得自动套用',()=>{
    for(const extra of ['算 y[1] 和 y[3]','求 y[5]','求 y[1.5]','x=[1,2,-3]，求 y[2]','x[0]=2 求 y[2]',
      '求循环卷积 y[2]','求互相关 y[2]','h 从 −1 开始，求 y[2]','求 y[2]，改为 [1,2,1]']){
      const a=read(known+extra)
      expect(a.status,extra).toBe('conflict')
      expect(a.params).toEqual([])
    }
    for(const x of ['[1,2]','[1,2,3,4]','[1,2,-2.5]','[1,2,5]','[1,2,3] V'])
      expect(read(known.replace('[1, 2, 3]',x)+'求 y[2]。').status,x).toBe('conflict')
  })
})
