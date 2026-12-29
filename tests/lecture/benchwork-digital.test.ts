import {hazard,hazardMoments} from '../../src/model/lecture/labs/benchwork-gatehazard.js'
import {expect,it} from 'vitest'
import {minimalSop} from '../../src/model/lecture/labs/benchwork-kmap.js'

it('kmap 的 256 张真值表都按积项数、变量出现次数依次取最小',()=>{
  // 独立枚举所有非空格子集合。若恰含变化位的所有组合，就是合法矩形（含跨边矩形）。
  const regions=Array.from({length:255},(_,i)=>i+1).flatMap(mask=>{
    const cells=Array.from({length:8},(_,i)=>i).filter(i=>mask&(1<<i))
    const varies=[4,2,1].filter(k=>new Set(cells.map(v=>v&k)).size===2).length
    return cells.length===2**varies?[{mask,price:32+3-varies}]:[]
  })
  for(let mask=0;mask<=255;mask++){
    const zones=regions.filter(g=>(g.mask&mask)===g.mask)
    const score=new Map<number,number>([[0,0]])
    const best=(left:number):number=>{
      if(score.has(left))return score.get(left)!
      const cost=Math.min(...zones.filter(z=>z.mask&left).map(z=>z.price+best(left&~z.mask)))
      score.set(left,cost)
      return cost
    }
    const {groups,literals,terms}=minimalSop(mask)
    expect(groups.reduce((n,g)=>n|g.mask,0)).toBe(mask)
    expect(32*terms+literals).toBe(best(mask))
    expect(terms).toBeLessThanOrEqual(4)
  }
  expect(minimalSop(85)).toMatchObject({expr:'C′',terms:1,groups:[{wrap:true,cells:[0,2,4,6]}]})
  expect(minimalSop(84).expr).toBe('BC′ + AC′')
  expect(minimalSop(202).expr).toBe('A′C + AB')
  expect(minimalSop(0)).toMatchObject({expr:'0',terms:0})
  expect(minimalSop(255)).toMatchObject({expr:'1',terms:1,literals:0})
})

it('gatehazard 两路同时交接、方向翻转和共识项均不会产生伪毛刺',()=>{
  const p={dp:1,dn:3,load:1,guard:0,rise:0}
  const sample=(t:number)=>hazard(p,t)
  expect(sample(0)).toMatchObject({width:2,a:1,ab:1,nc:0,out:1,lo:3,hi:5})
  expect(sample(2)).toMatchObject({a:0,ab:0,nc:0,out:1})
  expect(sample(3-1e-8).out).toBe(1)
  expect(sample(3).out).toBe(0)
  expect(sample(4)).toMatchObject({nc:1,out:0})
  expect(sample(5-1e-8).out).toBe(0)
  expect(sample(5).out).toBe(1)
  expect(hazard({...p,rise:1},3)).toMatchObject({ab:1,nc:1,width:0,out:1})
  expect(hazard({...p,guard:1},3)).toMatchObject({ab:0,nc:0,width:0,out:1})
  expect(hazard({...p,dn:1},2)).toMatchObject({ab:0,nc:1,width:0,out:1})
  expect(hazard({...p,dn:1.25,load:2},4)).toMatchObject({width:.25,out:0})
  for(const dp of [.5,1,4])for(const dn of [.5,2,4])for(const rise of [0,1])for(const guard of [0,1]){
    const q={...p,dp,dn,rise,guard},m=hazardMoments(q)
    expect(m.every(({t},j)=>j===0||m[j-1]!.t<t)).toBe(true)
    for(const {t} of m){
      const h=hazard(q,t)
      expect(h.out).toBe(hazard(q,t-p.load).any)
    }
  }
})
