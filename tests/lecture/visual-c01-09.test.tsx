// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { views } from '../../src/client/lecture/labs/transactions.js'
import { setup } from './lab-examples.js'

function scene(name:string,changes:Record<string,number>={},t=100000) {
  const Frame=views[name]!,p=setup(name,changes),box=document.createElement('div')
  box.innerHTML=renderToStaticMarkup(<svg>
    <Frame uid="case" name={name} zh p={p} t={t} compact/>
  </svg>)
  const node=(key:string)=>box.querySelector('[data-spot="'+key+'"]')
  const text=(key:string)=>node(key)?.textContent
  return {box,text,node}
}


it('签名私钥留在服务端。握手流量密钥出现后仍须核验身份',()=>{
  const proof=scene('handshake',{},3)
  expect(proof.text('sign0')).toBe('信任锚')
  expect(proof.text('sign1')).toBe('证书私钥')
  expect(proof.text('message')).toContain('签名')
  expect(proof.text('status')).toBe('身份待核验')
  for(const name of [0,1])for(const chain of [0,1]){
    const f=scene('handshake',{name,chain})
    expect(f.text('k00')).toContain('✓')
    expect(f.text('k01')).toContain('✓')
    expect(f.text('k10')).toBe(name&&chain?'可发请求':'不发请求')
  }
})
it('两种调度使用共同时间尺。304 和本地复用都不传正文，时间不同',()=>{
  const f=scene('httpcache',{},3)
  expect(f.text('small')).toContain('26 ms')
  expect(f.text('smallOther')).toContain('105 ms')
  expect(f.text('body0')).toContain('1.25%')
  expect(scene('httpcache',{cached:1,age:60}).text('elapsed')).toBe('20 ms')
  expect(scene('httpcache',{cached:1,age:59}).text('elapsed')).toBe('0 ms')
  expect(scene('httpcache',{cached:1,same:0}).text('net')).toContain('2')
})
it('甲的第一门课拼上第 2 间教室。只有按人、两门、不同教室才会多行',()=>{
  const one=scene('normalform',{},3)
  expect(one.text('pair')).toBe('A → 1 室，拼出 2 室')
  expect(one.text('row21')).toContain('甲A2×')
  for(const same of [0,1])for(const both of [0,1])for(const byStudent of [0,1]){
    expect(scene('normalform',{same,both,byStudent}).text('extra')).toBe('多出 '+(byStudent&&both&&!same?2:0))
  }
})
it('交换选择度使两棵计划树的比较次数互换。大乘积保留整数',()=>{
  const a=scene('joincost'),b=scene('joincost',{a:1,c:8})
  expect(a.text('checks')).toBe('比较 720 次')
  expect(a.text('checksOther')).toBe('比较 160 次')
  expect(a.text('checks')).toBe(b.text('checksOther'))
  expect(a.text('result')).toBe(a.text('resultOther'))
  const n=100000,large=scene('joincost',{a:n,c:n,groups:n,fanout:n})
  expect(large.text('checks')).toBe('比较 2000000000000000 次')
  expect(large.text('result')).toContain('10000000000')
})
it('提交先于回复落盘。只有页上还没这次更新时才重做',()=>{
  expect(scene('writelog',{base:-50,change:-30}).text('page1')).toBe('-50 → -80')
  for(let cut=0;cut<=5;cut++){
    const at=scene('writelog',{cut},cut+1),end=scene('writelog',{cut})
    expect(at.text('page0')).toBe('×')
    expect(at.text('page1')).toBe(cut<5?'100':'130')
    expect(end.text('ack')).toContain(cut<4?'未收到':'已收到')
    expect(end.text('page1')).toBe(cut<3?'100':cut<5?'100 → 130':'130')
  }
})
