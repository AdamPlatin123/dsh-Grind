// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { views } from '../../src/client/lecture/labs/processor.js'
import { Position } from '../../src/client/lecture/experiment/position.js'
import { setup } from './lab-examples.js'

function scene(name:string,changes:Record<string,number>={},t=100000,phase?:'place'|'done') {
  const Frame=views[name]!,p=setup(name,changes),box=document.createElement('div')
  const marker=phase?{phase,value:2,axis:{min:0,max:3,start:0,step:1,unit:''},timed:false,label:'最终共享值',describe:String}:null
  box.innerHTML=renderToStaticMarkup(<svg>
    <Position.Provider value={marker}><Frame uid="case" name={name} zh p={p} t={t} compact/></Position.Provider>
  </svg>)
  const node=(key:string)=>box.querySelector('[data-spot="'+key+'"]')
  const text=(key:string)=>node(key)?.textContent
  return {box,text,node}
}


it('加法后内存保留初值，写回后跟随寄存器，即使是字节回绕',()=>{
  const add=scene('fetchcycle',{x:255},6)
  expect([add.text('mem'),add.text('reg')]).toEqual(['255','0'])
  expect(scene('fetchcycle',{x:255},9).text('mem')).toBe('0')
  const stalled=scene('pipeline',{},4)
  expect(stalled.text('stalls')).toContain('1 拍')
  expect(stalled.text('timing')).toMatch(/4 拍末.*5 拍执行/)
  expect(scene('pipeline',{dependency:0},7).node('forward1')).toBeNull()
})

it('槽中驻留的块按访问顺序更新，不把地址和块当成同一个编号',()=>{
  const q=scene('cache',{order:1},5)
  expect(q.text('addr')).toContain('地址 1 ')
  expect([0,1,2].map(j=>q.text('visit'+j))).toEqual(['0','2','0'])
  expect(q.text('victim')).toContain('块 2')
  expect(scene('cache',{},2).text('victim')).toContain('命中')
})

it('先猜时不泄漏副本、写回或答案。揭晓后标出实际写回和学生原猜测',()=>{
  const before=scene('interleave',{},6,'place')
  expect(before.box.querySelector('[data-answer]')).toBeNull()
  expect(before.text('memory5')).toBe('·')
  expect(before.node('action5')?.getAttribute('data-name')).not.toContain('1')
  const q=scene('interleave',{},6,'done')
  expect(q.box.querySelector('[data-mark]')).not.toBeNull()
  expect(q.text('memory5')).toBe('1')
  expect(scene('interleave',{lock:1},6).text('memory5')).toBe('2')
})

it('加一份 R 可以先还给 B，额外 S 也能先满足 A',()=>{
  expect(scene('deadlock',{},1).text('r')).toMatch(/1 \/\s*2/)
  expect(scene('deadlock',{},4).node('order')?.getAttribute('data-name')).toBe('C → B → A')
  expect(scene('deadlock',{extra:0},1).text('blocked')).toContain('2')
  expect(scene('deadlock',{extra:0,second:1},3).text('blocked')).toContain('0')
})
