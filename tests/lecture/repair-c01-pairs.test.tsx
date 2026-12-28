import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { views } from '../../src/client/lecture/labs/processor.js'
import { Speedup } from '../../src/client/lecture/labs/c01-lanes.js'
import { models } from '../../src/model/lecture/labs/processor.js'
import { cpus, parallel } from '../../src/model/lecture/labs/systems-cpu.js'
import type { Params } from '../../src/model/lecture/labs/lab-kit.js'
import { setup } from './lab-examples.js'

// 两幅图独立传入各自条件。这里只测学科输出，共用时间条由播放器负责。
function read(name:'cache'|'deadlock',p:Params,other:Params,t:number,zh:boolean){
  const Scene=views[name]!
  const sample=models[name]!.spec.sample(p,t,zh)
  const svg=renderToStaticMarkup(<svg><Scene uid="pair" name={name} p={p} t={t} paired
    counterpart={other} zh={zh} compact={!zh}/></svg>)
  return {svg,values:sample.metrics.map(m=>m.value),note:sample.note}
}

it('C23 四分之一时短组已读完，长组还有三行，地址与缺失数分别保留',()=>{
  const a=setup('cache',{side:4}),b=setup('cache',{side:2})
  expect([a,b].map(p=>models.cache!.spec.duration(p))).toEqual([16,4])
  for(const zh of [true,false]){
    const short=read('cache',b,a,4,zh),part=read('cache',a,b,4,zh),done=read('cache',a,b,16,zh)
    expect(short.svg).toContain('4 / 4')
    expect(part.svg).toContain('4 / 16')
    expect(short.values).toEqual([1,3,14,3])
    expect(done.values).toEqual([4,12,56,15])
    expect(read('cache',b,a,16,zh)).toEqual(short)
    expect(read('cache',a,b,4,zh)).toEqual(part)
  }
})

it('C26 第一步有 C 时刚释放 R，缺 C 的另一组已判定两进程死锁',()=>{
  const a=setup('deadlock',{extra:2}),b=setup('deadlock',{extra:0})
  expect([a,b].map(p=>models.deadlock!.spec.duration(p))).toEqual([4,1])
  for(const zh of [true,false]){
    const short=read('deadlock',b,a,1,zh)
    expect(short.values).toEqual([2,0,0,'—',2])
    expect(short.svg).toContain(zh?'死锁进程 2':'Deadlocked 2')
    expect(read('deadlock',a,b,1,zh).values).toEqual([2,1,0,'C','—'])
    expect(read('deadlock',a,b,4,zh).values).toEqual([0,2,1,'C → B → A',0])
    expect(read('deadlock',b,a,4,zh)).toEqual(short)
  }
})

it('C58 相同进度下两组标记各读本组工期，SIMD 利用率独立',()=>{
  const a=setup('speedup',{cores:100}),b=setup('speedup',{cores:1})
  for(const [p,other,now] of [[a,b,2.725],[b,a,25]] as const){
    const t=cpus.speedup!.spec.duration(p)/4
    expect(parallel(p,t).now).toBeCloseTo(now,8)
    expect(parallel(p,t).util).toBe(50)
    for(const zh of [true,false]){
      const label=cpus.speedup!.study.frame!(p,t,zh)
      const svg=renderToStaticMarkup(<svg><Speedup uid="pair" name="speedup" p={p} t={t} paired
        counterpart={other} zh={zh} compact={!zh}/></svg>)
      expect(label).toBe(now+' s')
      expect(svg).toContain('data-spot="now" data-name="'+label+'"')
    }
  }
})
