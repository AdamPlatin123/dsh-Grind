// @vitest-environment jsdom
import {renderToStaticMarkup} from 'react-dom/server'
import {expect,it} from 'vitest'
import {Orbit} from '../../src/client/lecture/labs/p18-orbit.js'
import {frames,kepler,orbital,tau} from '../../src/model/lecture/labs/rigid-frame.js'
import type {Params} from '../../src/model/lecture/physics/types.js'
import {setup} from './lab-examples.js'

const initial=setup('equalarea')
function frame(fraction:number,p=initial,compact=false,counterpart?:Params,trying=false){
  const box=document.createElement('div')
  const t=orbital(p).period*fraction
  box.innerHTML=renderToStaticMarkup(<svg>
    <Orbit name="equalarea" uid="orbit" p={p} t={t} zh={!compact} compact={compact} counterpart={counterpart} trying={trying}/>
  </svg>)
  const spot=(id:string)=>box.querySelector<SVGElement>('[data-spot="'+id+'"]')!
  return {spot,box,sectors:[...box.querySelectorAll<SVGPathElement>('path[data-spot^="sector"]')]}
}
function numbers(s:string){
  return s.match(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi)!.map(Number)
}
it('同点出发，刚加速领先，到第一份已落后，返回时保留同伴超过两圈的转角',()=>{
  const {spot,sectors}=frame(0)
  const [x,y]=numbers(spot('orbiter').getAttribute('transform')!)
  expect(x).toBeCloseTo(Number(spot('companion').getAttribute('cx')),9)
  expect(y).toBeCloseTo(Number(spot('companion').getAttribute('cy')),9)
  expect(sectors).toHaveLength(0)
  expect(spot('lead').textContent).toBe('同点出发 0°')
  const early=frame(1/48)
  expect(early.spot('lead').textContent).toBe('领先 4.2°')
  expect(early.spot('detail').localName).toBe('path')
  const [zoomA,zoomB]=early.spot('detail').parentElement!.querySelectorAll('circle:not([fill="none"])')
  const [sx,sy]=numbers(early.spot('orbiter').getAttribute('transform')!)
  for(const [key,n] of [['cx',sx],['cy',sy]] as const){
    const d=Number(zoomA!.getAttribute(key))-Number(zoomB!.getAttribute(key))
    expect(d).toBeCloseTo(4*(n!-Number(early.spot('companion').getAttribute(key))),8)
  }
  expect(frame(1/8).spot('lead').textContent).toBe('落后 23.93°')
  const end=frame(1)
  expect(end.spot('turn').textContent).toContain('360°')
  expect(end.spot('oldTurn').textContent).toContain('1018.23°')
  expect(end.spot('lead').textContent).toBe('落后 658.23°')
  const high=frame(1,{...initial,eccentricity:.8},true)
  expect(high.spot('oldTurn').textContent).toContain('4024.92°')
  expect(high.spot('lead').textContent).toBe('3664.92° behind')
})
it('圆轨极限角差为零，A/B 的焦点、半径和起点共用一把尺',()=>{
  const circle={...initial,eccentricity:0}
  const ref=frame(.5,circle,true,initial),test=frame(.5,initial,true,circle)
  expect(ref.spot('lead').textContent).toBe('Same orbit · 0°')
  expect(ref.spot('far').getAttribute('data-name')).toBe('Left edge of the circular orbit')
  expect(ref.spot('circle').getAttribute('r')).toBe(test.spot('circle').getAttribute('r'))
  expect(ref.spot('focus').getAttribute('transform')).toBe(test.spot('focus').getAttribute('transform'))
  expect(ref.spot('path').getAttribute('rx')).toBe(ref.spot('path').getAttribute('ry'))
  expect(ref.spot('circle').getAttribute('r')).toBe(ref.spot('path').getAttribute('rx'))
})
it('圆轨没有唯一拱点，回看换名时保留五个时刻和原有标识',()=>{
  const lesson=frames.equalarea!
  for(const eccentricity of [0,.01,.5,.8]){
    const p={...initial,eccentricity},T=orbital(p).period
    const marks=lesson.moments(p,T)
    expect(marks.map(m=>m.key)).toEqual(['launch','early','slice','far','return'])
    expect(marks.map(m=>m.t)).toEqual([0,T/48,T/8,T/2,T])
    expect(marks.map(m=>m.zh)).toEqual(eccentricity?
      ['近心点','刚加速','第 1 份面积','远心点','再回近心点']:['起点','1/48 圈','第 1 份面积','半圈','一圈'])
    expect(marks.map(m=>m.en)).toEqual(eccentricity?
      ['Periapsis','After burn','First sector','Apoapsis','Return']:['Start','1/48 orbit','First sector','Half orbit','One orbit'])
  }
  expect(lesson.hint.join(' ')).not.toMatch(/远心点|跑到前面|apoapsis/i)
  for(const compact of [false,true]){
    const {box,spot}=frame(.5,{...initial,eccentricity:0},compact,undefined,true)
    expect(box.innerHTML).not.toMatch(/远心点|近心点|apoapsis|periapsis/i)
    expect(spot('handle').textContent).toBe(compact?'Drag left':'向左拖')
    expect(spot('far').getAttribute('data-name')).toBe(spot('handle').getAttribute('data-name'))
    expect(spot('lead').textContent).toBe(compact?'Same orbit · 0°':'同轨同步 0°')
  }
})
it('反转附近只显示角差的上界，圈问保留两侧带符号的未舍入值',()=>{
  const T=orbital(initial).period
  for(const [seconds,sign] of [[1208.69,1],[1208.6931628,-1]] as const){
    const f=seconds/T,a=kepler(initial,T*f)
    expect(Math.sign(a.lead)).toBe(sign)
    expect(a.rr-a.rp).toBeGreaterThan(2000)
    for(const compact of [false,true]){
      const {spot,box}=frame(f,initial,compact)
      expect(spot('turn').textContent).toContain('74.66°')
      expect(spot('oldTurn').textContent).toContain('74.66°')
      expect(spot('lead').textContent).toBe(compact?'Angle gap < 0.01°':'角差 < 0.01°')
      expect(spot('lead').getAttribute('data-name')).toContain(String(a.lead)+'°')
      expect(box.querySelector('[role=group]')!.getAttribute('aria-label')).not.toMatch(/同轨|Same orbit/)
    }
  }
  expect(frame(1207.0446084/T).spot('lead').textContent).toBe('领先 0.03°')
  expect(frame(1210.3417172/T).spot('lead').textContent).toBe('落后 0.03°')
})
it('近圆轨道返程，瞬时转得更快仍可能落后',()=>{
  const {spot,box}=frame(.95,{...initial,eccentricity:.01})
  expect(spot('lead').textContent).toBe('落后 5.55°')
  expect(box.textContent).toContain('仍没追上同伴')
})
it('按实际弧段积分，完整八等份等面积，回拨后的末块只扫到卫星',()=>{
  for(const eccentricity of [0,.31,.5,.8]){
    const p={eccentricity,mu:310000,radius:12300}
    for(const f of [1,.875,.375,.3125,.125]){
      const {spot,sectors}=frame(f,p,true)
      const center=Number(spot('path').getAttribute('cx'))
      expect(sectors).toHaveLength(Math.ceil(f*8))
      const end=numbers(spot('orbiter').getAttribute('transform')!)
      sectors.forEach((path,i)=>{
        const [u,v,x0,y0,rx,ry,,,sweep,x1,y1]=numbers(path.getAttribute('d')!) as
          [number,number,number,number,number,number,number,number,number,number,number]
        expect(sweep).toBe(0)
        const E=(x:number,y:number)=>Math.atan2((v-y)/ry,(x-center)/rx)
        const dE=(E(x1,y1)-E(x0,y0)+tau)%tau
        // 椭圆中心的扇形减去焦点平移的有向三角形面积。
        const area=(rx*ry*dE-(u-center)*(y0-y1))/2
        expect(area/(Math.PI*rx*ry)).toBeCloseTo(Math.min(.125,f-i/8),10)
        if(i===sectors.length-1){
          expect(x1).toBeCloseTo(end[0]!,8)
          expect(y1).toBeCloseTo(end[1]!,8)
        }
      })
    }
  }
})

it('比较越过整圈时，累计角继续增加，扇形只画当前圈',()=>{
  const circle={...initial,eccentricity:0}
  const middle=frame(1.375,circle,true,initial,true)
  expect(middle.spot('time').textContent).toContain('Orbit 2')
  expect(middle.spot('turn').textContent).toContain('495°')
  expect(middle.sectors).toHaveLength(3)
  const end=frame(2,circle,false,initial,true)
  expect(end.spot('time').textContent).toContain('第 2 圈')
  expect(end.spot('turn').textContent).toContain('720°')
  expect(end.sectors).toHaveLength(8)
  const next=frame(2.01,circle,false,initial,true)
  expect(next.spot('time').textContent).toContain('第 3 圈')
  expect(next.sectors).toHaveLength(1)
})
