// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { views } from '../../src/client/lecture/labs/compiler.js'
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


it('同名的外来变量与绑定位置各自保留身份，只有冲突的照抄会出错',()=>{
  const sub=scene('capture',{},2)
  expect(sub.text('arg0')).toBe('y')
  expect(sub.text('bound1')).toBe('z')
  expect(sub.text('hole2')).toBe('y')
  expect(sub.node('term2')?.getAttribute('data-name')).toBe('λz. y z')
  expect(scene('capture',{safe:0}).text('hole4')).toBe('w')
  expect(scene('capture',{safe:0,inner:1}).text('hole4')).toBe('y')
  expect(scene('capture',{safe:0,arg:2}).text('hole4')).toBe('x')
})
it('接口与实际数组分别检查写入，一次成功不能改变静态结论',()=>{
  const a=scene('variance',{dog:0})
  expect(a.text('view1')).toContain('放行')
  expect(a.text('write1')).toContain('拒绝')
  expect(a.text('write0')).toContain('写入')
  expect(a.text('answer')).toContain('不安全')
  expect(scene('variance',{mode:0}).node('try1')).toBeNull()
  expect(scene('variance',{actual:1,view:0}).text('view1')).toContain('拦下')
})
it('括号改变根和第一条指令，暂存槽只在活跃变量争用寄存器时接住值',()=>{
  expect(scene('parsing').text('root')).toContain('+')
  expect(scene('parsing').text('result0')).toContain('12')
  expect(scene('parsing',{a:1234},1).text('token2')).toBe('1234')
  expect(scene('parsing',{x:-10,a:9999,b:9999,leftop:2,parens:1}).text('result1')).toContain('-999800010')
  expect(scene('optimize',{a:-10,b:30,factor:-10,times:30,observe:1}).text('result')).toContain('2790')
  expect(scene('parsing',{parens:1}).text('root')).toContain('×')
  expect(scene('parsing',{parens:1}).text('result1')).toContain('20')
  expect(scene('optimize',{},5).text('now1')).toBe('u = 8')
  expect(scene('optimize',{observe:1},5).text('now1')).toBe('d = 3')
  expect(scene('optimize',{slots:2},5).text('now2')).toBe('—')
  expect(scene('optimize').text('traffic')).toContain('读回 1')
})
it('入边和根可达性分开核对，断环和加根产生不同结果',()=>{
  const a=scene('garbage')
  expect(a.text('count3')).toBe('1')
  expect(a.text('reach3')).toBe('否')
  expect(a.text('why')).toContain('B C D')
  expect(scene('garbage',{edges:11}).text('remaining')).toContain('0')
  expect(scene('garbage',{rc:0,roots:2}).text('why')).toContain('B → C → D')
})
