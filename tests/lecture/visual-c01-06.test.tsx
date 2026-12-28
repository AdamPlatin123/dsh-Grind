// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { views } from '../../src/client/lecture/labs/automata.js'
import { Position } from '../../src/client/lecture/experiment/position.js'
import { models } from '../../src/model/lecture/labs/automata.js'
import { setup } from './lab-examples.js'

function scene(name:string,changes:Record<string,number>={},t=100000,phase?:'place'|'done') {
  const Frame=views[name]!,p=setup(name,changes),box=document.createElement('div')
  const marker=phase?{phase,value:2,axis:{min:0,max:4,start:1,step:1,unit:''},timed:false,label:'状态数',describe:String}:null
  box.innerHTML=renderToStaticMarkup(<svg>
    <Position.Provider value={marker}><Frame uid="case" name={name} zh p={p} t={t} compact/></Position.Provider>
  </svg>)
  const node=(key:string)=>box.querySelector('[data-spot="'+key+'"]')
  const text=(key:string)=>node(key)?.textContent
  return {box,text,node}
}


it('旋转保持中序，失配后仍能指认被复用的三个字符',()=>{
  const tree=scene('rotations',{take:3},5)
  expect(tree.text('motion')).toContain('20 上移')
  expect(tree.text('was-root')).toContain('30')
  expect(tree.text('inorder')).toBe(scene('rotations',{take:3}).text('inorder'))
  expect(scene('rotations',{take:3}).text('root')).toContain('20')
  const s=scene('kmp',{},7)
  expect(s.text('effect')).toContain('ABA')
  expect(s.text('cursor')).toContain('5')
  expect(s.text('pi4')).toBe('3')
  expect(s.text('old5')).toBe('C')
  expect(s.text('pattern3')).toBe('B')
  expect(scene('kmp',{naive:1},7).text('cursor')).toContain('5 → 1')
})
it('一次追加的写入、累计预算、势能和覆盖下界各自计量',()=>{
  const nine=scene('amortized')
  expect(nine.text('total')).toContain('24')
  expect(nine.text('limit')).toContain('27')
  expect(nine.text('witness')).toContain('8 → 2')
  expect(nine.text('unused')).toContain('3')
  const star=scene('amortized',{method:1})
  expect(star.text('total')).toContain('2 点')
  expect(star.text('min-total')).toContain('1 点')
  expect(star.text('matching')).toContain('至少要 1 个点')
})
it('先猜不标终局，揭晓后保留预测和每条 NFA 分支的来源',()=>{
  for(const distance of [1,2,3]) {
    const p=setup('subsets',{distance})
    expect(models.subsets!.given!(p,false)).toBe('Count from the right, starting at 1. Is bit '+distance+' a 1?')
    expect(models.subsets!.given!(p,true)).toBe('找倒数第 '+distance+' 位是 1 的串。')
  }
  const q=scene('subsets',{},5,'place'),a=scene('subsets',{},5,'done')
  expect(q.node('subset')).toBeNull()
  expect(q.box.querySelector('[data-answer]')).toBeNull()
  expect(a.box.querySelectorAll('[data-answer],[data-mark]')).toHaveLength(2)
  expect(a.text('origin2')).toBe('第 3 位')
  expect(a.text('subset')).toContain('{0,1,2}')
  expect(scene('subsets',{bits:9}).text('verdict')).toContain('拒绝')
})
it('括号按栈顶配对，删除和加倍均能定位问题，空串接收',()=>{
  const a=scene('nesting',{},3)
  expect(a.text('event')).toContain('第 3 位配上第 2 位')
  expect(a.text('s0')).toBe('1')
  expect(scene('nesting',{length:0}).text('result')).toBe('接收')
  expect(scene('nesting',{word:2,length:2}).text('event')).toContain('第 1 位')
  expect(scene('nesting',{proof:1}).text('event')).toContain('第 5 位')
  expect(scene('nesting',{proof:1,repeat:2}).text('event')).toContain('还剩 1 个')
})
