import {describe,expect,it} from 'vitest'
import {bind} from '../../src/model/lecture/visual/bind-dynamicsys.js'
import {pulseAt,pulseconv} from '../../src/model/lecture/labs/dynamicsys-pulse.js'

const zh='求连续卷积。x(t) 在 [0, 3) s 为 1 V。h(t) 在 [0, 1.5) s 为 1 s⁻¹，在 [1.5, 3) s 为 −1 s⁻¹。其余为零。求 t = 3.5 s 时的输出电压。'
const en='For continuous convolution, x(t) is 1 V on [0, 2.4) s. h(t) is 1 s⁻¹ on [0, 1.2) s and −0.5 s⁻¹ on [1.2, 2.4) s. Both are zero elsewhere. Find the convolution at 2.7 s.'
const read=(s:string)=>bind('pulseconv',s)
function ready(s:string){
  const r=read(s)
  expect(r.status,s+' '+r.reason).toBe('ready')
  const p=Object.fromEntries(r.params.map(({key,value})=>[key,value]))
  const at=pulseconv.moments(p,pulseconv.spec.duration(p)).find(m=>m.key===pulseconv.spec.predictAt)
  expect(at).toMatchObject({key:'probe',t:p.probe})
  return p
}
describe('pulseconv · 原题中的分段矩形',()=>{
  it('按秒、伏和每秒读取两段，输出保留正负面积',()=>{
    const a=ready(zh),b=ready(en)
    expect(a).toEqual({width:3,span:1.5,beta:1,probe:3.5})
    expect(b).toEqual({width:2.4,span:1.2,beta:.5,probe:2.7})
    expect(pulseAt(a,a.probe!)).toMatchObject({plus:1,minus:-1.5,y:-.5})
    expect(pulseAt(b,b.probe!)).toMatchObject({plus:.9,minus:-.6,y:.3})
    expect(ready(zh+'计算结果为 −0.5 V。')).toEqual(a)
  })
  it('解释 h(t−τ) 的反折平移与修改原始信号分开处理',()=>{
    expect(ready(zh+'把 h(−τ) 右移 t，得到 h(t−τ)，求 x*h。')).toEqual(ready(zh))
    expect(ready(en+' Shift h(−τ) right by t to see h(t−τ).')).toEqual(ready(en))
    for(const s of [zh+'改求 h*h。',zh+'将 h(t) 右移 t。',en+' Shift x(t) right by t.'])
      expect(read(s).status,s).not.toBe('ready')
  })
  it('课内双语题面包含单正瓣、任意小数、精确交界和端点',()=>{
    for(const p of [
      {width:.5,span:.5,beta:0,probe:.1},
      {width:3.125,span:.725,beta:.775,probe:1.45},
      {width:4,span:2,beta:1.5,probe:8}
    ])for(const chinese of [true,false])expect(ready(pulseconv.given!(p,chinese))).toEqual(p)
    expect(ready(en.replaceAll('s⁻¹','s^{-1}'))).toEqual(ready(en))
    expect(ready(en.replace('and −0.5',', then −0.5').replace('at 2.7','at t = 2.7'))).toEqual(ready(en))
  })
  it('缺单位、缺结束条件、缺时刻或第二瓣残缺时不补默认值',()=>{
    for(const part of ['1 V','其余为零。','求 t = 3.5 s 时的输出电压。','1.5) s','−1 s⁻¹']){
      expect(read(zh.replace(part,'')).status,part).toBe('partial')
    }
    const bad=read(en.replace('−0.5 s⁻¹','−0.5'))
    expect(bad.status).toBe('partial')
    expect(bad.params.map(x=>x.key)).not.toContain('beta')
    expect(read(zh.replace('其余为零。','h 的其余时刻为零。')).status).toBe('partial')
    expect(read('离散系统的冲激响应')).toEqual({status:'none',params:[]})
    expect(read('如何画连续卷积？').status).toBe('partial')
  })
  it('漏出第三段、变参、移位、幅值不符、非连续等宽窗均不能套图',()=>{
    for(const s of [
      zh.replace('[0, 3)','[1, 3)'),en.replace('[0, 1.2)','[0.01, 1.2)'),
      zh.replace('[1.5, 3)','[1.5, 2.9999999999999996)'),en.replace('[1.2, 2.4)','[1.3, 2.4)'),
      zh.replace('1 V','2 V'),zh.replace('为 1 s⁻¹','为 −1 s⁻¹'),zh.replace('−1 s⁻¹','+1 s⁻¹'),
      zh.replace('3.5 s','8.1 s'),zh.replace('−1 s⁻¹','−1.51 s⁻¹'),zh+'再求 t=2 s 的卷积。',
      zh.replace('连续卷积','循环卷积'),en.replace('continuous','discrete'),zh+'把负瓣改为 0。'
    ])expect(read(s),s).toMatchObject({status:'conflict',params:[]})
    for(const s of [
      zh+'再将 x(t) 向右移一秒。',zh.replace('−1 s⁻¹。','−1 s⁻¹，在 [3, 4) s 为 1 s⁻¹。'),
      en.replace('2.7 s','2.7 ms'),en.replace('1 V','1 mV'),en.replace('1 V','1 V/s'),
      en.replace('2.7 s','2.7 s and 3 s'),zh.replace('3.5 s','3.5 s + 1 s'),
      en.replace('2.7 s','2.7 S'),en.replace('Find the convolution','Find 2 times the convolution'),
      zh+'改求 x(−t) 与 h(t) 的卷积。',en.replace('x(t) is','−x(t) is'),zh+'把输入幅度加倍。',
      en+' Also let h(t) = g(t).'
    ])expect(read(s).status,s).not.toBe('ready')
  })
})
