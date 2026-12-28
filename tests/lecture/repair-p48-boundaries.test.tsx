import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { views as crystal } from '../../src/client/lecture/labs/lattice.js'
import { views as matter } from '../../src/client/lecture/labs/detectors.js'
import { diffraction, models } from '../../src/model/lecture/labs/lattice.js'
import { cooling, domainState, materials } from '../../src/model/lecture/labs/detectors-materials.js'
import { experimentFacts } from '../../src/model/lecture/physics/registry.js'
import type { Params } from '../../src/model/lecture/labs/lab-kit.js'
import { setup } from './lab-examples.js'

function read(name:'bragg'|'domains'|'meissner',p:Params,t:number,zh:boolean){
  const Frame=(name==='bragg'?crystal:matter)[name]!
  const lab=(name==='bragg'?models:materials)[name]!
  const params=Object.entries(p).map(([key,value])=>({key,value}))
  const facts=experimentFacts({type:'physics',id:'test',model:name,params},t)
  const svg=renderToStaticMarkup(<svg><Frame name={name} uid="threshold" p={p} t={t} compact={zh} zh={zh}/></svg>)
  return {facts,svg,...lab.spec.sample(p,t,zh)}
}

it('P55 nλ = 2d 时能在 90° 达到，左邻仍无实角',()=>{
  const p=setup('bragg',{order:3,lambda:.2,spacing:.3,angle:90})
  expect(diffraction({...p,spacing:.29},6).bragg).toBeNull()
  expect(diffraction({...p,spacing:.3-1e-13},6).bragg).toBeNull()
  expect(diffraction({...p,spacing:.3+1e-13},6).bragg).toBeLessThan(90)
  expect(diffraction(p,6)).toMatchObject({bragg:90,I:1})
  expect(diffraction({...p,spacing:.31},6).bragg).toBeCloseTo(75.407,3)
  for(const zh of [true,false]){
    const a=read('bragg',p,6,zh)
    expect(a.svg).toContain('θB = 90°')
    expect(a.facts).toContain('Bragg angle=90°')
    expect(a.note).not.toContain(zh?'到不了':'No scan angle')
  }
})

it('P69 3H₀/8 到达即翻转，正向、撤场和反向均保留相同三对',()=>{
  const p=setup('domains',{peak:.3,coercive:.8})
  expect([0,1,2,3,4,5].map(t=>domainState(p,t).positive)).toEqual([12,15,15,9,9,15])
  expect([.3-1e-13,.3,.3+1e-13].map(peak=>domainState({...p,peak},2).positive)).toEqual([14,15,15])
  expect(domainState({peak:1,coercive:1},.375-1e-13).positive).toBe(14)
  expect(domainState({peak:1,coercive:1},.375).positive).toBe(15)
  for(const zh of [true,false]){
    const a=read('domains',p,2,zh)
    expect(a.metrics.map(m=>m.value)).toEqual([.25,0,15,9])
    expect(a.facts).toContain('Positive domains=15')
    expect(a.svg).toContain('↑ 15　·　↓ 9')
  }
})

it('P70 临界按钮和终温恰好落在边界时都取正常态，继续降温才进入超导',()=>{
  const p=setup('meissner',{ideal:0,tc:7.2,temp:3.6,applied:.36})
  const t=materials.meissner!.moments(p,6).find(m=>m.key==='critical')!.t
  expect([t-1e-10,t,t+1e-10].map(u=>cooling(p,u).superconducting)).toEqual([false,false,true])
  for(const zh of [true,false]){
    const a=read('meissner',p,t,zh)
    expect(a.metrics[0]!.value).toBe(.36)
    expect(a.metrics[2]!.value).toBe(.36)
    expect(a.metrics[1]!.value).toBeCloseTo(5.76,12)
    expect(a.svg).toContain(zh?'正常态':'Normal')
    expect(a.facts).toContain('State=Normal')
  }
  const atEnd={...p,tc:10,temp:2,applied:.96}
  expect([.95,.96,.97,.96,.96-1e-13,.96+1e-13].map(applied=>cooling({...atEnd,applied},6).superconducting))
    .toEqual([true,false,false,false,true,false])
  expect(cooling({...atEnd,temp:0,applied:1-Number.EPSILON},6).superconducting).toBe(true)
  expect(materials.meissner!.moments(atEnd,6).some(m=>m.key==='critical')).toBe(false)
  expect(cooling({...atEnd,ideal:1},6)).toMatchObject({perfect:true,superconducting:false,center:.96})
})
it('P55 用整数百分位独立确定每个级次能否达到，含等号两侧',()=>{
  let ties=0,missed=0,wrong=0
  for(let d=10;d<=80;d++)for(let w=5;w<=50;w++)for(let n=1;n<=5;n++){
    const p={spacing:d/100,lambda:w/100,order:n,angle:90,layers:6}
    const a=diffraction(p,6)
    if(2*d===n*w){
      ties++
      if(a.bragg!==90||a.I!==1)missed++
    }else if((a.bragg===null)!==(n*w>2*d))wrong++
  }
  expect({ties,missed,wrong}).toEqual({ties:129,missed:0,wrong:0})
})

it('P69 十分位与八分之一两套刻度下，回线在已到达的门槛上跳变',()=>{
  let wrong=0
  for(const [unit,first,last] of [[10,1,20],[8,2,16]] as const){
    for(let h=first;h<=last;h++)for(let k=0;k<=last;k++){
      const p={coercive:h/unit,peak:k/unit},pairs=Math.min(12,Math.floor(8*k/h))
      const off=domainState(p,2),back=domainState(p,4)
      if(off.positive!==12+pairs||back.positive!==12-pairs)wrong++
      if(back.history.some((v,i)=>i>0&&v.t<back.history[i-1]!.t))throw Error('non-monotone history')
    }
  }
  expect(wrong).toBe(0)
})

it('P70 用整数温度和场比交叉相乘检查终点及相邻场强，另查全部临界按钮',()=>{
  const base=setup('meissner',{ideal:0})
  let ties=0,wrong=0,neighbors=0,marks=0,early=0
  for(let c=10;c<=200;c++)for(let k=1;k<c&&k<=150;k++){
    const b=100*(c*c-k*k)/(c*c)
    if(!Number.isInteger(b))continue
    const p={...base,tc:c/10,temp:k/10,applied:b/100}
    ties++
    if(cooling(p,6).superconducting)wrong++
    if(!cooling({...p,applied:(b-1)/100},6).superconducting)neighbors++
    if(cooling({...p,applied:(b+1)/100},6).superconducting)neighbors++
  }
  for(let b=0;b<75;b++){
    const p={...base,applied:b/100}
    const m=materials.meissner!.moments(p,6).find(m=>m.key==='critical')!
    marks++
    if(cooling(p,m.t).superconducting)early++
  }
  expect({ties,wrong,neighbors,marks,early}).toEqual({ties:325,wrong:0,neighbors:0,marks:75,early:0})
})
