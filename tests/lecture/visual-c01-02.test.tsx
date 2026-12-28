// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { views } from '../../src/client/lecture/labs/algorithms.js'
import { Position } from '../../src/client/lecture/experiment/position.js'
import { setup } from './lab-examples.js'

function scene(name:string,changes:Record<string,number>={},t=100000,phase?:'place'|'done') {
  const Frame=views[name]!,p=setup(name,changes),box=document.createElement('div')
  const marker=phase?{phase,value:2,axis:{min:0,max:7,start:3,step:1,unit:''},timed:false,label:'下标',describe:String}:null
  box.innerHTML=renderToStaticMarkup(<svg>
    <Position.Provider value={marker}><Frame uid="case" name={name} zh p={p} t={t} compact/></Position.Provider>
  </svg>)
  const node=(key:string)=>box.querySelector('[data-spot="'+key+'"]')
  const text=(key:string)=>node(key)?.textContent
  return {box,text,node}
}


it('预测二分时不画路径和终点，遇到非单调条件可与逐个检查作对照',()=>{
  const hidden=scene('bisect',{},5,'place')
  expect(hidden.box.querySelector('[data-answer],[data-spot=bounds],[data-spot=check0]')).toBeNull()
  const done=scene('bisect',{},5,'done')
  expect(done.box.querySelector('[data-answer]')).toBeTruthy()
  expect(done.box.querySelector('[data-mark]')).toBeTruthy()
  expect(done.text('bounds')).toContain('两种都返回下标 1')
  expect(scene('bisect',{right:1}).text('bounds')).toContain('两种都返回下标 4')
  expect(scene('bisect',{v1:5,v2:1}).text('bounds')).toMatch(/二分下标 2.*逐查下标 0/)
})

it('每格只计一次键比较，同一输入分别从 28 格和 12 格读出层数分布',()=>{
  const frame=scene('partition')
  expect(frame.node('cost1')?.querySelectorAll('rect')).toHaveLength(28)
  expect(frame.node('cost0')?.querySelectorAll('rect')).toHaveLength(12)
  expect(frame.text('first-split')).toMatch(/左 7 项.*右 0 项/)
  expect(scene('partition',{method:2}).text('first-split')).toMatch(/左 3 项.*右 4 项/)
})

it('压缩长输入后保留精确结果，回溯只标刚撤的一枚',()=>{
  expect(scene('stairs',{n:72}).text('calls')).toContain('73 格')
  const many=scene('greedy',{amount:100000,a:1,b:1,c:1})
  expect(many.text('greedy')).toContain('100000 枚')
  expect(many.box.querySelectorAll('*').length).toBeLessThan(150)
  const before=scene('queens',{},3),after=scene('queens',{},4)
  expect(before.node('removed')).toBeNull()
  expect(after.node('removed')).toBeTruthy()
  expect(after.text('placed')).toBe('保留 1 枚')
})
