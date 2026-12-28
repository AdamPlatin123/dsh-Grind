// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { views } from '../../src/client/lecture/labs/algorithms.js'
import { Probes } from '../../src/client/lecture/labs/structures-linear.js'
import { sortSteps } from '../../src/model/lecture/labs/algorithms-order.js'
import type { Params } from '../../src/model/lecture/labs/lab-kit.js'
import { setup } from './lab-examples.js'

function scene(name:'probing'|'partition'|'greedy',p:Params,zh:boolean,compact=true,t=10000){
  const Scene=name==='probing'?Probes:views[name]!,box=document.createElement('div')
  box.innerHTML=renderToStaticMarkup(<svg><Scene uid="case" name={name} p={p} t={t} zh={zh} compact={compact}/></svg>)
  const spot=(key:string)=>box.querySelector('[data-spot="'+key+'"]')!
  return {box,spot}
}

it('C03 绕回时保留六个下标，扩容门槛与占用格数分开读',()=>{
  for(const v3 of [-10,30])for(const zh of [true,false]){
    const {spot}=scene('probing',setup('probing',{v3}),zh)
    const path=spot('other-probe-path')
    expect(path.textContent).toBe('3 → 4 → 5 → 6 → 7 → 0')
    expect(Number(path.getAttribute('font-size'))).toBeGreaterThanOrEqual(15)
    expect(spot('other-wrap').textContent).toContain(zh?'绕回':'Wrap')
    expect(spot('limit').textContent).toContain('50%')
    expect(spot('other-limit').textContent).toContain('75%')
    expect(spot('used').textContent).toContain('5/16')
    expect(spot('other-used').textContent).toContain('5/8')
    expect(spot('other-probes').textContent).toContain(zh?'查 6 格未找到':'6 probes · miss')
  }
})

it('C08 快排 41% 的换位和归并写回中途，每张原牌都有独立空间',()=>{
  for(const changes of [{v7:-10},{v8:-10},{method:2,v3:20},{method:0,v1:20,v7:-10}]){
    const p=setup('partition',changes),pages=sortSteps(p)
    const times=pages.flatMap((a,i)=>i&&a.ids.some((id,j)=>pages[i-1]!.ids[j]!==id)?[i-.5]:[])
    times.push((pages.length-1)*.41)
    for(const compact of [true,false])for(const t of times){
      const {spot}=scene('partition',p,compact,compact,t)
      const cards=Array.from({length:8},(_,id)=>{
        const el=spot('v'+(id+1)),rect=el.querySelector('rect')!
        const [x,y]=el.getAttribute('transform')!.slice(10,-1).split(' ').map(Number)
        return {x:x!,y:y!,w:Number(rect.getAttribute('width')),h:Number(rect.getAttribute('height'))}
      })
      const overlaps=cards.some((a,i)=>cards.slice(i+1).some(b=>
        Math.abs(a.x-b.x)<(a.w+b.w)/2&&Math.abs(a.y-b.y)<(a.h+b.h)/2))
      expect(overlaps,'t = '+t).toBe(false)
    }
  }
})

it('C10 同额的两排分别画九枚和八枚，最右端两个 1 各有一条边界',()=>{
  for(const zh of [true,false]){
    const {spot}=scene('greedy',setup('greedy',{amount:30}),zh)
    const coins=(key:string)=>Array.from(spot(key).querySelectorAll('g[data-spot]')).map(g=>g.textContent)
    expect(coins('greedy')).toEqual(['4','4','4','4','4','4','4','1','1'])
    expect(coins('best')).toEqual(['4','4','4','4','4','4','3','3'])
    expect(spot('verdict').textContent).toContain(zh?'多用 1 枚':'1 more')
  }
})
