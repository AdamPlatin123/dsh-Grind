import { expect, it } from 'vitest'
import { allowance } from '../../src/model/lecture/labs/flowcontrol.js'
import { checkModel, experimentFacts } from '../../src/model/lecture/physics/registry.js'
import { selectModels } from '../../src/model/lecture/physics/choose.js'

it('NET-3 · 已经发出的要占窗口，剩余字节最后才取整',()=>{
  const p={rwnd:4,cwnd:8,flight:3,bytes:0,mss:1000}
  expect(allowance(p)).toMatchObject({full:1,limiting:'rwnd',cap:4})
  expect(allowance({...p,rwnd:10})).toMatchObject({full:5,limiting:'cwnd'})
  expect(allowance({...p,rwnd:8})).toMatchObject({full:5,limiting:'both'})
  expect(allowance({...p,rwnd:0,flight:0})).toMatchObject({full:0,limiting:'rwnd'})
  expect(allowance({...p,rwnd:2})).toMatchObject({full:0,free:0})
  const data={...p,bytes:1,rwnd:4500,cwnd:6400,flight:1000}
  expect(allowance(data)).toMatchObject({full:3,remainder:500,unit:'B',free:3500})
  expect(allowance({...data,flight:1300})).toMatchObject({full:3,remainder:200})
  const q={type:'physics' as const,id:'t',model:'flightcap',at:'end',params:Object.entries(data).map(([key,value])=>({key,value}))}
  expect(checkModel(q)).toEqual([])
  expect(experimentFacts(q)).toMatch(/More full segments=3.*Remainder=500 B/i)
  for(const value of [-1,10.5]) expect(checkModel({...q,params:[{key:'flight',value}]})).not.toEqual([])
})

it('双窗和拍末的短课题不混进单个窗口或实时调度',()=>{
  for (const title of ['TCP 流量控制与拥塞控制','TCP flow and congestion control','TCP 滑动窗口为零时还能发送新数据吗？'])
    expect(selectModels([title])).toEqual(['flightcap'])
  for(const title of ['中断响应时序','Interrupt timing']) expect(selectModels([title])).toEqual(['irq'])
  expect(selectModels(['Hardware interrupt latency with a 3 ms ISR'])).toEqual(['realtime'])
  expect(selectModels(['TCP Reno 拥塞控制'])).not.toContain('flightcap')
})
