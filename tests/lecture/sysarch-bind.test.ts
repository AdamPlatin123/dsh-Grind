import { describe, expect, it } from 'vitest'
import { bind } from '../../src/model/lecture/visual/bind-sysarch.js'
import { train, trainPlan } from '../../src/model/lecture/labs/sysarch-packets.js'
import { bus, writeAt } from '../../src/model/lecture/labs/sysarch-iic.js'
import { examples } from '../../tools/lessons/labs/sysarch.js'

const setup = (model:string, text:string, expected:Record<string,number>) => {
  const b = bind(model, text)
  expect(b.status,text+' / '+b.reason+' / '+JSON.stringify(b.params)).toBe('ready')
  const p = Object.fromEntries(b.params.map(k=>[k.key,k.value]))
  expect(p).toEqual(expected)
  return p
}
const packets = {count:3, size:1000, rateIn:8, rateOut:4, propIn:1, propOut:1}
const trainEx = examples.packettrain!
const zh = trainEx.setup![0]
const en = trainEx.setup![1]

describe('packettrain · two links, one full packet size and one wait policy',()=>{
  it('binds the two complete setups and the model’s own givens',()=>{
    for (const i of [0,1] as const) {
      const text = trainEx.setup![i] + '\n' + trainEx.ask![i]
      const p = setup('packettrain',text,packets)
      expect(trainPlan(p).last).toMatchObject({full:4,wait:2,send:6,done:9})
      setup('packettrain',train.given!(packets,i===0),packets)
      setup('packettrain',text+'\n'+trainEx.lecture[0]![i],packets)
    }
  })
  it('reads labelled and ordered rates, not link time or packet numbers',()=>{
    for(const text of [
      '连续发 3 个 1000 B 分组，两条链路依次为 8 和 4 Mb/s，每跳传播 1 ms，存储转发。第 3 包在路由器等多久，末比特何时抵达？',
      '路由器存储转发。连续发送3个等长分组，每包长8 kbit。第一跳速率8 Mbps，第二跳速率4 Mbit/s。传播时延分别为0.001 s和1000 μs。',
      '连续传送 3 个分组，每包为 1 kB。两条链路用存储转发，R1=1 MB/s，R2=500 kB/s，首跳传播延迟1毫秒，第二跳传播时间1 ms。',
      en.replace('8 Mb/s','0.008 Gb/s').replace('4 Mb/s','4000000 bits/s').replace('1000 bytes','8000 bits'),
      zh.replace('3 个','三个').replace('1000 B','8000 比特'),
      zh+'第 2 包正排队，已经收齐 3 个分组，到达的时间是 5、7 和 9 ms。',
      zh+'图上显示出口速率 12 Mb/s。读数为 4 ms。'
    ]) setup('packettrain',text,packets)
    setup('packettrain',zh.replace('1000 B','1 KiB').replace('每跳传播时间 1 ms','忽略传播时延'),
      {...packets,size:1024,propIn:0,propOut:0})
    setup('packettrain','发送1个分组，每包16位，存储转发。两跳速率均为1 Gbps，每跳传播0。',
      {count:1,size:2,rateIn:1000,rateOut:1000,propIn:0,propOut:0})
  })
  it('does not make up a missing count, size, hop, propagation or packet spacing',()=>{
    for(const bad of [zh.replace('连续',''),zh.replace('存储转发','转发'),zh.replace('每包 1000 B',''),
      zh.replace('1000 B','1000'),zh.replace('1000 B','1 KB'),zh.replace('入口速率 8 Mb/s','第一跳发送时间 1 ms'),
      zh.replace('每跳传播时间 1 ms','传播时间 1 ms'),zh.replace('每跳传播时间 1 ms','首跳传播时间 1 ms'),
      zh.replace('连续发送','已连续发送'),zh.replace('每跳传播时间 1 ms','忽略排队时延'),zh.replace('出口速率 4 Mb/s','出口速率 4'),
      zh.replace('连续发送 3 个分组','已经收到 3 个分组'),zh.replace('连续发送 3 个分组','第 3 个分组'),
      en.replace('back-to-back',''),en.replace('per hop',''),en.replace('1000 bytes each','1000 bytes in total')]) {
      expect(bind('packettrain',bad).status,bad).toBe('partial')
    }
    expect(bind('packettrain','存储转发为什么要排队？末比特在 9 ms 到达，第 3 包等了 2 ms。').status).toBe('none')
    expect(bind('other',zh).status).toBe('none')
  })
  it('declines competing givens, other traffic, overhead, cut-through, ranges and invalid domains',()=>{
    for(const bad of [zh+'另有一组流量。',zh+'每包另加 20 B 首部。',zh+'采用直通。',zh+'第三跳速率为 2 Mbps。',
      zh+'再把出口速率改为 8 Mb/s。',zh+'入口速率为4 Mbps。',zh+'分组间隔 1 ms。',zh+'每个分组处理时间为0.2 ms。',
      zh.replace('1000 B','1000 B + 20 B'),zh.replace('1 ms','1 ms 到 2 ms'),zh.replace('4 Mb/s','4 Mb/s-6 Mb/s'),
      zh+'每包改为 1500 B。',zh.replace('两条链路','三条链路'),zh.replace('3 个','7 个'),zh.replace('3 个','-3 个'),
      zh.replace('1000 B','7999 bit'),zh.replace('8 Mb/s','8 或 16 Mb/s'),zh.replace('8 Mb/s','默认8 Mb/s'),
      zh.replace('8 Mb/s','-8 Mb/s'),zh.replace('1 ms','-1 ms'),en.replace('8 Mb/s','1.1 Gb/s'),
      en.replace('1000 bytes each','payload of 1000 bytes each'),en+' Processing delay 1 ms.']) {
      const b=bind('packettrain',bad)
      expect(b.status,bad+' / '+JSON.stringify(b)).toBe('conflict')
      expect(b.params).toEqual([])
    }
  })
})

const busEx=examples.iicwrite!, offered={address:80,target:80,data:165,accept:1,fast:0}
const write=busEx.setup![0], english=busEx.setup![1]
describe('iicwrite · one known target, explicit seven-bit address and data response',()=>{
  it('distinguishes the 7-bit address from the encoded first byte and the data',()=>{
    for (const i of [0,1] as const) {
      const text = busEx.setup![i] + '\n' + busEx.ask![i]
      const p = setup('iicwrite',text,offered)
      expect(writeAt(p,190)).toMatchObject({wire:'0xA0',payload:'0xA5',dataAck:'ACK',samples:18})
      setup('iicwrite',text+'\n'+busEx.lecture[2]![i],offered)
      setup('iicwrite',bus.given!(offered,i===0),offered)
      const q = {...offered,target:81,data:0,fast:1,accept:0}
      setup('iicwrite',bus.given!(q,i===0),q)
    }
    setup('iicwrite',write.replace('100 kHz','0.4 MHz').replace('接收数据','拒收数据').replace('0xA5','0xff'),
      {...offered,data:255,accept:0,fast:1})
    setup('iicwrite',english.replace('100 kHz','400000 Hz').replace('at 0x50','at 0x51').replace('the address','its own address'),{...offered,target:81,fast:1})
  })
  it('refuses to reconstruct an address from a trace, a data ACK from an address ACK, or SCL from a processor clock',()=>{
    for (const bad of [write.replace('100 kHz',''),write.replace('7 位地址 0x50','设备'),write.replace('一个字节 0xA5','一个字节'),
      write.replace('并接收数据',''),write.replace('只有','有'),write.replace('0x50 的器件','未知的器件'),
      english.replace('7-bit ',''),english.replace(' and accepts data',''),
      write.replace('7 位地址 0x50','设备')+'图上显示首字节 0xA0。',write.replace('100 kHz','')+'CPU clock 100 kHz.',
      write.replace('100 kHz','')+'系统时钟频率为100 kHz。',write.replace('并接收数据。','，它会接收数据吗？'),
      write.replace('并接收数据','')+'图上显示数据 ACK。',write.replace('100 kHz','100')]) {
      const b=bind('iicwrite',bad)
      expect(b.status,bad+' / '+JSON.stringify(b)).toBe('partial')
    }
    expect(bind('iicwrite','I²C 的第九拍为何拉低？首字节 0xA0，得到 18 位。').status).toBe('none')
    expect(bind('iicwrite',zh).status).toBe('none')
    expect(bind('packettrain',write).status).toBe('none')
  })
  it('declines incompatible, conflicting or unsupported transactions',()=>{
    for (const bad of [write+'地址未应答。',english.replace('at 0x50','at 0x51'),write+'再把器件地址换成 0x51。',write+'数据改成 0x00。',
      write.replace('接收数据','接收数据或拒收数据'),write.replace('100 kHz','200 kHz'),
      write.replace('0x50','0xA0'),write.replace('0x50','0x07'),write.replace('0x50','0x78'),
      write.replace('0xA5','0xA5,0x5A'),write.replace('0x50','0x50 或 0x51'),write.replace('0xA5','0x100'),write.replace('一个字节','两个字节'),write.replace('7 位地址','10 位地址'),
      english+' Repeated START, read from the device.',write+'器件会拉伸时钟。',write+'SCL 400 kHz。']) {
      const b=bind('iicwrite',bad)
      expect(b.status,bad+' / '+JSON.stringify(b)).toBe('conflict')
      expect(b.params).toEqual([])
    }
  })
})

it('restores changed nondefault givens including the admissible boundaries',()=>{
  for (const zh of [false,true]) {
    for (const count of [1,4,6]) for (const size of [1,2345,1000000]) for (const rateIn of [.1,8.24,1000]) {
      const p={count,size,rateIn,rateOut:10.5,propIn:0,propOut:count===6?1000:1.2e-7}
      setup('packettrain',train.given!(p,zh),p)
    }
    for(let data=0;data<256;data++) {
      const p={address:8+(data%112),target:119-(data%112),data,accept:data%2,fast:(data>>1)%2}
      setup('iicwrite',bus.given!(p,zh),p)
    }
  }
})
