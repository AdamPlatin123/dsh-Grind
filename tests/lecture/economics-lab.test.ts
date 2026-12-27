import { matches } from "../../src/model/lecture/physics/choose.js"
import { expect,it } from 'vitest'
import { allocation,demand,shortage,elasticity,balance,loan } from '../../src/model/lecture/labs/economics.js'
it('每个点用足同样的工时，1 台的机会成本为 5 斤，端点只生产 1 种',()=>{
  const f=(t:number)=>allocation({grain:10,machine:2,hours:10},t)
  expect(f(.5)).toMatchObject({wheat:10,machines:18,cost:5})
  expect(f(.25)).toMatchObject({wheat:5,machines:19})
  expect(f(5).machines+f(0).wheat).toBe(0)
  for(const t of [0,.25,1.234,5])expect(f(t).wheat/10+f(t).machines/2).toBeCloseTo(10)
})
it('价格先动，截距后动，同价横移量相同',()=>{
  const f=(t:number,after=6,shift=20)=>demand({before:4,after,shift},t)
  expect([0,2,4].map(t=>f(t).amount)).toEqual([60,40,60])
  expect(f(4,8,-20).amount).toBe(0)
  for(const v of [1,3.14,8])expect(f(4,v).amount-f(2,v).amount).toBeCloseTo(20)
})
it('限价高于均衡价时不约束，低于均衡价时短边决定最大交易量',()=>{
  const f=(cap:number)=>shortage({peak:10,units:100,cap},4)
  expect(f(3)).toMatchObject({traded:30,wanted:70,lack:40})
  expect(f(0).traded).toBe(0)
  expect(f(8).price).toBe(5)
  for(const c of [0,2.75,5,12])expect(f(c).traded+f(c).lack).toBeCloseTo(f(c).wanted)
})

it('中点弹性 · 两点相同不算，调换端点绝对值相同',()=>{
  const f=(a:number,b:number)=>elasticity({a,b},4).ratio
  expect(f(2,4)).toBeCloseTo(3/7)
  expect(f(6,8)).toBeCloseTo(7/3)
  expect(f(4,4)).toBeUndefined()
  expect(f(2,4)).toBeCloseTo(f(4,2)!)
})
it('复利与购买力 · 同涨幅保持实际值，物价不动则相等',()=>{
  const f=(inflation:number,t=5)=>balance({cash:1000,interest:5,inflation,years:5},t)
  expect(f(8).real).toBeCloseTo(868.62,2)
  expect(f(8,1).nominal).toBeCloseTo(1050)
  expect(f(0).real).toBe(f(0).nominal)
  expect(f(5).real).toBeCloseTo(1000)
})
it('等额本息 · 零息等分，分项之和等于每期还款，本金合计守恒',()=>{
  const f=(rate:number,periods=3)=>loan({principal:1000,rate,periods},5)
  expect(f(10).payment).toBeCloseTo(402.11,2)
  expect(f(10).part?.principal).toBeCloseTo(365.56,2)
  expect(f(0,4).payment).toBe(250)
  for(const r of [0,1e-10,6.5,12]){
    const a=f(r,18)
    expect(a.debt).toBe(0)
    expect(a.rows.reduce((x,y)=>x+y.principal,0)).toBeCloseTo(1000)
    for(const row of a.rows)expect(row.interest+row.principal).toBeCloseTo(a.payment)
  }
})
it('机会成本能演示工时取舍，个人选择和价格弹性分开',()=>{
  expect(matches('什么是机会成本')).toEqual(['frontier'])
  expect(matches('上大学的机会成本')).toEqual([])
  expect(matches('10 个工时种小麦或造机器的机会成本')).toEqual(['frontier'])
  expect(matches('需求价格弹性')).toEqual(['elasticity'])
})
