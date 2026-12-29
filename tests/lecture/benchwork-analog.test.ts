import {expect,it} from 'vitest'
import {scope,scopeMoments} from '../../src/model/lecture/labs/benchwork-cescope.js'

it('cescope 静态点和示波器共用负载线，饱和及截止的边界可以精确停靠',()=>{
  const p={bias:24,amp:32,rc:1,vcc:5,beta:100}
  const at=(t:number,amp=p.amp,bias=p.bias)=>scope({...p,amp,bias},t)
  expect(at(0)).toMatchObject({ib:24,ic:2.4,vce:2.6,region:'active'})
  expect(at(1.5)).toMatchObject({ib:56,ic:4.8,vce:.2,region:'sat'})
  expect(at(4.5)).toMatchObject({request:-8,ib:0,vce:5,region:'off'})
  expect(at(1.5,12).vce).toBeCloseTo(1.4,11)
  expect(at(4.5,12).vce).toBeCloseTo(3.8,11)
  expect(at(1.5,24).region).toBe('edge')
  expect(at(1.5,24-1e-9).region).toBe('active')
  expect(at(1.5,24+1e-9).region).toBe('sat')
  const stops=scopeMoments(p),knee=stops.find(m=>m.key==='knee')!.t,zero=stops.find(m=>m.key==='cut')!.t
  expect(at(knee)).toMatchObject({ib:48,region:'edge'})
  expect(at(zero)).toMatchObject({request:0,region:'off'})
  expect(at(zero-1e-6).ib).toBeGreaterThan(0)
  expect(at(zero+1e-6).ib).toBe(0)
  for(const {t} of stops){
    const a=at(t)
    expect(a.ic*a.rc+a.vce).toBeCloseTo(a.vcc,11)
    expect(at(t,0).vce).toBe(at(0).vce)
  }
  expect(scopeMoments({...p,amp:24})).toHaveLength(5)
  expect(at(1.5,12,42).region).toBe('sat')
  expect(at(4.5,12,42).region).toBe('active')
})
