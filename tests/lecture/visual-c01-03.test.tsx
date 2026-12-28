// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { views } from '../../src/client/lecture/labs/program.js'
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


it('定点算法和枚举各自保留到 T 的那条路，负边也可以碰巧同价',()=>{
  const q=scene('dijkstra')
  expect(q.text('route')).toContain('S → A → T')
  expect(q.text('exact')).toContain('S → B → A → T')
  expect(q.text('order')).toContain('S   →   A   →   T   →   B')
  expect(q.text('conclusion')).toMatch(/A 已定为 2.*只需 1/)
  expect(scene('dijkstra',{ba:-3}).text('conclusion')).toContain('这次相同')
  const tree=scene('spanning')
  expect(tree.text('conclusion')).toMatch(/总价 9.*多走 1/)
  expect(tree.text('route')).toContain('S → A → B → T')
  const cycle=scene('spanning',{method:1,sa:6},3)
  expect(cycle.box.textContent).toMatch(/成环.*S  \|  A B T/)
})

it('改变线性系数后正数交点可出界，两条当前值的条长使用同一比例',()=>{
  const small=scene('growthrate',{},.3)
  expect(small.text('n')).toBe('n = 10')
  expect(small.text('gap')).toContain('少做 900')
  const bars=Array.from(small.box.querySelectorAll('rect[rx="2"]'),x=>Number(x.getAttribute('width')))
  expect(bars[0]!/bars[1]!).toBeCloseTo(10)
  expect(scene('growthrate',{factor:300}).node('tie')).toBeNull()
})

it('相等的数也能位于不同对象，三个返回值沿实际局部绑定依次读取',()=>{
  const copy=scene('binding',{mode:1,after:3})
  expect(copy.text('id0')).toContain('3')
  expect(copy.text('id1')).toContain('3')
  expect(scene('binding',{mode:3}).node('id1')).toBeNull()
  const returns=(share:number)=>{
    const f=scene('closure',{share})
    return [0,1,2].map(j=>f.text('result'+j))
  }
  expect(returns(0)).toEqual(['1','1','2'])
  expect(returns(1)).toEqual(['1','2','3'])
})
