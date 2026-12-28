// @vitest-environment jsdom
import {expect,it} from 'vitest'
import {renderToStaticMarkup} from 'react-dom/server'
import {setup} from './lab-examples.js'
import {lloyd} from '../../src/model/lecture/labs/learning-fit.js'
import {Centers} from '../../src/client/lecture/labs/m17-centers.js'
import {analysis,limitTest} from '../../src/model/lecture/labs/algebra-limits.js'
import {Uniform} from '../../src/client/lecture/labs/algebra-limits.js'
import {discrete,orbitMap} from '../../src/model/lecture/labs/dynamics-map.js'
import {reading} from '../../src/model/lecture/physics/registry.js'
import {views} from '../../src/client/lecture/labs/dynamics.js'

function chart(content:React.ReactElement){
  const box=document.createElement('div')
  box.innerHTML=renderToStaticMarkup(<svg>{content}</svg>)
  return box
}

it('C38 等距归 A，第一次连线、提示和最后均值遵守同一规则',()=>{
  const p=setup('kmeans',{left:.3,right:9.7}),rows=lloyd(p)
  expect(rows[1]!.owner).toEqual([0,0,0,0,1,1])
  expect(rows.at(-1)).toMatchObject({centers:[[2,1.75],[8.5,2.5]],score:29.75,stable:true})
  expect(lloyd({left:.1,right:1.9})[1]!.owner[1]).toBe(0)
  expect(lloyd({left:.31,right:9.69})[1]!.ties).toEqual([5])
  expect(lloyd({left:.3,right:9.699999999999998})[1]!.owner[3]).toBe(1)
  for(const right of [9.6,9.7,9.8]){
    const box=chart(<Centers name="kmeans" p={{...p,right}} t={1} zh compact uid="ties"/>)
    expect(box.querySelector('[data-spot=point3]')?.getAttribute('data-name')).toBe('(5, 1) → '+(right<9.7?'B':'A'))
    expect(box.querySelector('[data-spot=step]')!.textContent?.includes('等距')).toBe(right===9.7)
  }
})

it('M35 闭区间的右端达到容差时不通过，回拨和两种语言的读数一致',()=>{
  for(const eps of [.48,.49,.50,.49]){
    const p=setup('uniform',{n:2,x:.7,upper:.7,eps}),pass=eps>.49
    expect(limitTest(p,6).pass).toBe(pass)
    if(eps===.49)expect(limitTest(p,6)).toMatchObject({bound:.49,error:.49,value:.49})
    for(const zh of [true,false]){
      const metric=analysis.uniform!.spec.sample(p,6,zh).metrics.at(-1)!
      expect(metric.value).toBe(zh?(pass?'是':'否'):(pass?'Yes':'No'))
      const box=chart(<Uniform name="uniform" p={p} t={6} zh={zh} compact uid="limit"/>)
      const verdict=box.querySelector('[data-spot=uniform]')!.textContent
      expect(verdict).toContain(pass?(zh?'整段低于':'All below'):eps===.49?'= ε':'> ε')
    }
  }
  const p=setup('uniform',{n:2,upper:.7})
  expect(limitTest({...p,eps:.48999999999999994},6).pass).toBe(false)
  expect(limitTest({...p,eps:.49000000000000005},6).pass).toBe(true)
})

it('M30 相邻的起点差在第 0 轮的虚线数值中可分辨，恢复起点可重走 48 轮',()=>{
  const MapView=views.logistic!
  for(const delta of [.000001,.00000101,.000001]){
    const p=setup('logistic',{delta}),end=orbitMap(p,8)
    const expected=delta===.000001?'0.200001':'0.20000101'
    const box=chart(<MapView name="logistic" p={p} t={0} zh compact uid="near"/>)
    const dashed=box.querySelector('[data-spot=path1]')!
    expect(dashed.textContent).toBe(expected)
    expect(dashed.getAttribute('data-name')).toContain(expected)
    expect(box.querySelector('[data-spot=diff]')!.textContent).toBe('起点差 '+delta)
    expect(reading(discrete.logistic!.spec.sample(p,0,true).metrics[1]!)).toBe(expected)
    expect(end.diff).toBeCloseTo(delta===.000001 ? .097518531 : .061107626,9)
  }
})

it('M27 英文窄屏的初始热量说明保持可读，探针值与注入量分开',()=>{
  const Heat=views.heatkernel!,p=setup('heatkernel')
  const box=chart(<Heat name="heatkernel" p={p} t={0} zh={false} compact uid="pulse"/>)
  expect(box.querySelector('[data-spot=density]')!.textContent).toBe('0 J/m')
  const origin=Array.from(box.querySelectorAll('text')).find(el=>el.textContent?.includes('origin'))!
  expect(origin.textContent).toContain('1 J')
  expect(Number(origin.getAttribute('font-size'))).toBeGreaterThanOrEqual(15)
})
