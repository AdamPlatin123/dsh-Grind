import {describe,expect,it} from 'vitest'
import {bind} from '../../src/model/lecture/visual/bind-dynamicsys.js'
import {iqAt,iqdecision,symbolTime} from '../../src/model/lecture/labs/dynamicsys-iq.js'
import {examples} from '../../tools/lessons/labs/dynamicsys.js'

const zh='相干 QPSK，先 I 后 Q，0 对应 +1 V，1 对应 −1 V。符号周期 1 ms，载波 2 kHz。发送 00，ΔI = −1.4 V，ΔQ = −0.2 V。符号末按最近点判决，会错几位？'
const en='Coherent QPSK, I bit first. Map 0 to +1 V and 1 to −1 V. Transmit 10 for 1 ms at 2 kHz. The offsets are (ΔI, ΔQ) = (+1.375, −0.25) V. Which constellation point is nearest at the end of the symbol?'
const read=(s:string)=>bind('iqdecision',s)
function ready(s:string){
  const r=read(s)
  expect(r.status,s+' '+r.reason).toBe('ready')
  const p=Object.fromEntries(r.params.map(({key,value})=>[key,value]))
  const at=iqdecision.moments(p,iqdecision.spec.duration(p)).find(m=>m.key===iqdecision.spec.predictAt)
  expect(at).toMatchObject({key:'sample',t:symbolTime})
  return p
}

describe('iqdecision · 题设中的相干判决',()=>{
  it('保留前导零、I/Q 方向和非整格偏移，只在符号末作判决',()=>{
    const a=ready(zh),b=ready(en)
    expect(a).toEqual({symbol:0,di:-1.4,dq:-.2})
    expect(b).toEqual({symbol:2,di:1.375,dq:-.25})
    expect(iqAt(a,symbolTime)).toMatchObject({received:{i:-.4,q:.8},decision:{chosen:{bits:'10'},errors:1}})
    expect(iqAt(b,symbolTime)).toMatchObject({received:{i:.375,q:.75},decision:{chosen:{bits:'00'},errors:1}})
    expect(iqAt(b,symbolTime/2).decision).toBeUndefined()
  })
  it('正式课的题设和四个发送点的双语原题能往返，判决答案不当作发射点',()=>{
    const lesson=examples.iqdecision!
    for(const s of lesson.setup!)expect(ready(s)).toEqual(lesson.p)
    for(const symbol of [0,1,2,3])for(const chinese of [true,false]){
      const p={symbol,di:-1,dq:1}
      expect(ready(iqdecision.given!(p,chinese))).toEqual(p)
    }
    expect(ready(zh+'结果为 10。')).toEqual(lesson.p)
  })
  it('按标签读两轴，换单位不丢精度，贴近判决线仍区分两侧',()=>{
    expect(ready(zh.replace('ΔI = −1.4 V，ΔQ = −0.2 V','ΔQ = −200 mV，ΔI = 1375 mV')
      .replace('2 kHz','2000 Hz'))).toEqual({symbol:0,di:1.375,dq:-.2})
    expect(ready(en.replace('(ΔI, ΔQ) = (+1.375, −0.25) V','(ΔQ, ΔI) = (−250, +1375) mV'))).toEqual(ready(en))
    const tie=zh.replace('−1.4','−1')
    expect(read(tie).status).toBe('partial')
    expect(iqAt(ready(tie+'平局位取 0。'),symbolTime).decision?.chosen.bits).toBe('00')
    expect(read(tie+'平局位取 1。').status).toBe('conflict')
    expect(ready(zh.replace('−1.4','−1.0000000000000002')).di).toBeLessThan(-1)
  })
  it('缺少必要条件或只有接收点时不借用默认偏移',()=>{
    for(const part of ['相干','先 I 后 Q','0 对应 +1 V','1 对应 −1 V','符号周期 1 ms','载波 2 kHz',
      '发送 00','ΔI = −1.4 V','ΔQ = −0.2 V']){
      expect(read(zh.replace(part,'')).status,part).toBe('partial')
    }
    const measured=read(zh.replace('ΔI = −1.4 V，ΔQ = −0.2 V','接收点 (I, Q) = (−0.4, 0.8) V'))
    expect(measured.status).toBe('partial')
    expect(measured.params).toEqual([{key:'symbol',value:0}])
    expect(read('画一条正弦曲线')).toEqual({status:'none',params:[]})
    expect(read(zh.replace('−1.4 V','−1.4')).status).toBe('partial')
  })
  it('在采样前判决、同时发送多组比特、载波周数和频率打架时不取第一项',()=>{
    for(const s of [
      zh.replace('符号末','在 t=0.5 ms '),en.replace('the end of the symbol','t = 0.0005 s'),
      zh.replace('发送 00','发送 00 或 11'),en.replace('Transmit 10','Transmit 10 and 01'),
      zh+'每个符号内三周。',en+' Three cycles in 1 ms.',zh+'再用 OQPSK。',en+' Change only the I offset.'
    ])expect(read(s),s).toMatchObject({status:'conflict',params:[]})
    expect(ready(zh.replace('符号周期 1 ms，载波 2 kHz','T = 0.001 s, f_c = 2000 Hz'))).toEqual(ready(zh))
    expect(ready(zh.replace('符号末','在 t = 1 ms '))).toEqual(ready(zh))
    expect(read(zh.replace('符号周期 1 ms','t = 1 ms')).status).toBe('partial')
    for(const extra of ['载波频率为 3。','T = 0.5。','判决时刻 t = 200 μs。','不按最近点判决。'])
      expect(read(zh+extra).status,extra).not.toBe('ready')
  })
  it('等式左边出现的 ΔI 未必是所给电压，时变偏移也不是本模型的固定值',()=>{
    for(const s of [zh.replace('ΔI = −1.4','I + ΔI = −0.4'),zh.replace('ΔI = −1.4','−ΔI = 1.4'),
      zh.replace('ΔQ = −0.2','2ΔQ = −0.4'),zh+'两个偏移都随时间变化。',en+' These offsets vary with time.',
      zh+'下一步将 I 路偏移加倍。',en.replace('Coherent QPSK','Coherent offset QPSK')
    ])expect(read(s).status,s).not.toBe('ready')
  })
  it('位序、映射、载波、单位、区间、换题和第二组条件冲突时不补图',()=>{
    for(const s of [zh.replace('相干','非相干'),en.replace('Coherent','Differential'),
      zh.replace('先 I 后 Q','先 Q 后 I'),en.replace('I bit first','Q bit first'),
      zh.replace('+1 V','−1 V'),zh.replace('−1 V','+1 V'),en.replace('1 ms','2 ms'),
      en.replace('2 kHz','2 MHz'),zh.replace('−1.4 V','−1.4 A'),zh.replace('−1.4','±1.4'),
      zh.replace('−1.4','−2.01'),zh+'再发 11。',zh+'把 ΔQ 改为 −0.8 V。',zh+'ΔI = +0.9 V。',
      en+' The carrier is 3 kHz.',en+' Estimate the bit error rate.',zh+'基函数用 cos 和 +sin。']){
      expect(read(s),s).toMatchObject({status:'conflict',params:[]})
    }
  })
})
