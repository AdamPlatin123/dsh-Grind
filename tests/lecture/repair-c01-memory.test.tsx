import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { views } from '../../src/client/lecture/labs/memory.js'
import { atAddress, models } from '../../src/model/lecture/labs/memory.js'
import { tcpEvent } from '../../src/model/lecture/labs/memory-net.js'
import type { Params } from '../../src/model/lecture/labs/lab-kit.js'
import { setup } from './lab-examples.js'

function snapshot(name:'addressmap'|'tcpwindow',p:Params,t:number,zh:boolean){
  const lab=models[name]!,Scene=views[name]!
  return {
    feedback:lab.feedback!(p,t,zh),
    frame:lab.study.frame!(p,t,zh),
    sample:lab.spec.sample(p,t,zh),
    scene:renderToStaticMarkup(<svg><Scene uid="pair" name={name} p={p} zh={zh} t={t} compact={zh}/></svg>),
  }
}

it('C27 对比回拨后，继续读取短路径的反馈和图仍停在读数据',()=>{
  for(const [mode,end] of [[1,3],[0,5],[2,6]] as const){
    const p=setup('addressmap',{mode})
    expect(models.addressmap!.spec.duration(p)).toBe(end)
    for(const zh of [true,false]){
      const done=snapshot('addressmap',p,end,zh)
      expect(done.sample.metrics[0]!.value).toBe(20771)
      expect(done.feedback).toContain(zh?'读数据':'Read the data')
      for(const t of [6,0,-1,5,6.5]){
        const at=Math.min(end,Math.max(0,t))
        expect(snapshot('addressmap',p,t,zh)).toEqual(snapshot('addressmap',p,at,zh))
        expect(atAddress(p,t)).toEqual(atAddress(p,at))
      }
    }
  }
})

it('C31 丢包与不丢包对比，在第 16、17、18 步及倒拖时不越过最后一个 ACK',()=>{
  const fast=setup('tcpwindow',{loss:0}),slow=setup('tcpwindow',{loss:2})
  expect([fast,slow].map(p=>models.tcpwindow!.spec.duration(p))).toEqual([16,18])
  for(const zh of [true,false]){
    const done=snapshot('tcpwindow',fast,16,zh)
    expect(done.sample.metrics[0]!.value).toBe(801)
    expect(done.scene).toContain('ACK 701 → 801')
    for(const t of [16,17,18,16.5,17]){
      expect(snapshot('tcpwindow',fast,t,zh)).toEqual(done)
      expect(tcpEvent(fast,t,zh).v.base).toBe(8)
    }
    expect(snapshot('tcpwindow',fast,-1,zh)).toEqual(snapshot('tcpwindow',fast,0,zh))
    expect([16,17,18].map(t=>tcpEvent(slow,t,zh).ack)).toEqual([601,701,801])
    expect(snapshot('tcpwindow',slow,19,zh)).toEqual(snapshot('tcpwindow',slow,18,zh))
  }
})
