// @vitest-environment jsdom
import {renderToStaticMarkup} from 'react-dom/server'
import {expect,it} from 'vitest'
import {opticsViews} from '../../src/client/lecture/labs/photonics-optics.js'
import {frameViews} from '../../src/client/lecture/labs/ensemble-frames.js'
import {coherence,laser,solveLight} from '../../src/model/lecture/labs/photonics-laser.js'
import {frames,horizon} from '../../src/model/lecture/labs/ensemble-frames.js'
import type {Params} from '../../src/model/lecture/labs/lab-kit.js'
import {setup} from './lab-examples.js'

function draw(name:'inversionlight'|'blackhole',p:Params,other:Params,t:number,zh=true){
  const Scene=(name==='inversionlight'?opticsViews:frameViews)[name]!
  const div=document.createElement('div')
  div.innerHTML=renderToStaticMarkup(<svg><Scene name={name} compact uid="pair" p={p} t={t} zh={zh} counterpart={other}/></svg>)
  return div
}

it('P39 只改观察长度，12τ 的反转量仍由同一速率方程决定，回拨不改变本组标记',()=>{
  const lab=coherence.inversionlight!,p=setup('inversionlight'),q={...p,lifetime:20}
  const value=(p:Params,t:number)=>lab.spec.sample(p,t,false).metrics.map(m=>m.value)
  const marks=lab.moments(p,10)
  const longer=solveLight(q,2)
  expect(value(p,10)[1]).toBeLessThan(1)
  expect(value(p,12)[1]).toBeGreaterThan(1)
  expect(lab.spec.sharedEnd).toBe(true)
  expect(laser(p).at(12)).toEqual(laser(q).at(12))
  const threshold=marks.find(m=>m.key==='threshold')!.t
  expect(value(p,threshold)[1]).toBe(1)
  for(const t of [12,20,5,threshold,9.9999,10,10.0001,12]){
    expect(value(p,t)).toEqual(value(q,t))
    expect(value(p,t)[1]).toBeCloseTo(longer.at(t).d,8)
    expect(value(p,t)[0]).toBeCloseTo(longer.at(t).s,8)
  }
  expect(lab.spec.duration(p)).toBe(10)
  expect(lab.moments(p,10)).toEqual(marks)
  expect(laser(p).T).toBe(10)
})

it('P39 两张图的游标、阴影和曲线均延伸到共同观察终点，改短和回看也同步',()=>{
  const a=setup('inversionlight')
  for(const zh of [true,false])for(const lifetime of [20,13.5,10,20]){
    const b={...a,lifetime},t=Math.min(12,lifetime)
    const left=draw('inversionlight',a,b,t,zh),right=draw('inversionlight',b,a,t,zh)
    expect(left.textContent).toContain(lifetime>10?zh?'增益超过损耗':'gain exceeds loss':zh?'损耗占上风':'loss dominates')
    expect(left.textContent).toEqual(right.textContent)
    for(const selector of ['polyline','[data-spot^="gain"] rect','[data-spot^="time"] circle']){
      const only=(el:Element)=>[...el.querySelectorAll(selector)].map(q=>q.outerHTML)
      expect(only(left)).toEqual(only(right))
    }
  }
})

it('P39 延长后超出积分上限时给出提示，缩短后恢复',()=>{
  const a=setup('inversionlight'),b={...a,lifetime:1000}
  const sample=(t:number)=>coherence.inversionlight!.spec.sample(a,t,false)
  expect(sample(1000).metrics[0]!.value).toContain('finer grid')
  expect(draw('inversionlight',a,b,1000).textContent).toContain('更小的步长')
  expect(sample(2).metrics[0]!.value).toBeCloseTo(solveLight(a).at(2).s,8)
})

it('P46 同质量黑洞的内圈越过第一圈后继续绕行，半径 5 的标记落到 292.04°',()=>{
  const a=setup('blackhole'),b={...a,radius:5}
  const t=.75*2*Math.PI*9**1.5,angle=t/5**1.5
  expect(horizon(b,t).angle).toBeCloseTo(angle,12)
  const svg=draw('blackhole',b,a,t)
  const pos=(sel:string,k:string)=>Number(svg.querySelector(sel)!.getAttribute(k))
  const dx=pos('[data-spot="body"] circle','cx')-pos('[data-spot="horizon"]','cx')
  const dy=pos('[data-spot="horizon"]','cy')-pos('[data-spot="body"] circle','cy')
  expect(360+Math.atan2(dy,dx)*180/Math.PI).toBeCloseTo(292.04,2)
  expect(frames.blackhole!.spec.sharedEnd).toBe(true)
  const path=svg.querySelector('polyline')!.getAttribute('points')!.split(' ')
  const [x,y]=path[0]!.split(',').map(Number),[u,v]=path.at(-1)!.split(',').map(Number)
  expect(x).toBeCloseTo(u!,10)
  expect(y).toBeCloseTo(v!,10)
  expect(draw('blackhole',{...b,radius:2},a,t).querySelector('[data-spot="body"]')).toBeNull()
})
