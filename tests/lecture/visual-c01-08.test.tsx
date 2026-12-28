// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { views } from '../../src/client/lecture/labs/systems.js'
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


it('先算好的加法等到第 8 周期。分支判错暂停第 4 项的完成计数，不会提前交出值',()=>{
  const before=scene('reorder',{},6.99),branch=scene('reorder',{},7),end=scene('reorder')
  expect(before.text('done')).toContain('3')
  expect(before.text('finish3')).toBe('4')
  expect(before.text('queue1')).toBe('—')
  expect(branch.text('finish3')).toBe('—')
  expect(branch.node('discard')).toBeTruthy()
  expect(branch.text('path')).toContain('A = 7')
  expect(branch.text('value')).toContain('—')
  expect([0,1,2,3].map(k=>end.text('finish'+k))).toEqual(['6','2','7','9'])
  expect([0,1,2,3].map(k=>end.text('queue'+k))).toEqual(['7','8','9','10'])
  expect(end.text('value')).toContain('3')
  expect(scene('reorder',{ordered:1},22).node('discard')).toBeNull()
})
it('同一操作写 x，y 所在的 CPU 1 副本只在同一行时失效',()=>{
  const shared=scene('mesi',{},3),split=scene('mesi',{split:1},3)
  expect(shared.text('state00')).toBe('S → M')
  expect(shared.text('state10')).toBe('S → I')
  expect(split.text('state11')).toBe('E')
  expect(shared.text('lost')).toBe(split.text('lostOther'))
  expect(shared.text('values')).toBe(split.text('values'))
})
it('8 道路径全相同时合到一轮，发射次数不改变理想时间',()=>{
  const base=scene('speedup')
  expect(base.text('duration1')).toContain('10.9 s')
  expect(base.text('util')).toContain('8 / 16')
  for(const mask of [0,255]){
    const same=scene('speedup',{mask})
    expect(same.node('issue1')).toBeNull()
    expect(same.text('util')).toContain('8 / 8')
    expect(same.text('duration1')).toBe(base.text('duration1'))
  }
})
it('目录先于计数写回，重放前后都能复核断电时的日志',()=>{
  const p={crash:1,cut:3}
  expect(scene('inode',p,4).text('inode')).toBe('n = 2')
  expect(scene('inode',p).text('inode')).toBe('n = 1')
  expect(scene('inode',p).text('journal')).toContain('断电时日志')
  expect(scene('inode',{...p,cut:1}).text('directory')).toBe('A, B')
})
it('区分强制关机与仅停止内核，故障前两边同时活着',()=>{
  const pre=scene('container',{},1.99),post=scene('container')
  expect(pre.text('app1')).toBe('B PID 1')
  expect(post.text('app1')).toBe('B 停')
  expect(post.text('host')).toBe('主机通电')
  expect(post.text('app1Other')).toBe('B PID 1')
  expect(scene('container',{event:2}).text('app1Other')).toBe('B 停')
})
