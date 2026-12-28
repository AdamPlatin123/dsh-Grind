// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { views } from '../../src/client/lecture/labs/structures.js'
import { Position } from '../../src/client/lecture/experiment/position.js'
import { setup } from './lab-examples.js'

function scene(name:string,changes:Record<string,number>,t=1000,phase?:'place'|'done') {
  const Frame=views[name]!,p=setup(name,changes),box=document.createElement('div')
  const marker=phase?{phase,value:3,axis:{min:1,max:5,start:1,step:1,unit:''},timed:false,label:'编号',describe:String}:null
  box.innerHTML=renderToStaticMarkup(<svg>
    <Position.Provider value={marker}>
      <Frame uid="case" name={name} zh p={p} t={t} compact/>
    </Position.Provider>
  </svg>)
  const text=(key:string)=>box.querySelector('[data-spot="'+key+'"]')?.textContent
  return {box,text}
}

it('只有揭晓才画出栈与队列的出口，同值仍能沿编号追踪',()=>{
  const p={v1:9,v2:9,v3:9,v4:9,v5:9,after:2}
  const hidden=scene('lifo',p,3,'place')
  expect(hidden.box.querySelector('[data-answer],[data-spot^=stack],[data-spot^=queue]')).toBeNull()
  const frame=scene('lifo',p,3,'done')
  expect(frame.box.querySelector('[data-mark]')).toBeTruthy()
  const x=frame.box.querySelector('[data-answer]')!.getAttribute('cx')
  expect(frame.box.querySelector('[data-spot=input1]')!.getAttribute('transform')).toContain('translate('+x+' ')
  expect(frame.text('stack1')).toContain('#2')
  expect(frame.text('queue0')).toContain('#1')
})

it('入队从队列上方空位进入，队头移到输出列后其余项才补位',()=>{
  function position(time:number,id:string) {
    const group=scene('lifo',{after:5},time).box.querySelector('[data-spot="'+id+'"]')!
    const [x,y]=group.getAttribute('transform')!.slice(10,-1).split(' ').map(Number)
    return {x:x!,y:y!}
  }
  const arriving=position(2.4,'queue2'),front=position(5,'queue0'),second=position(5,'queue1')
  expect(arriving.x).toBe(front.x)
  expect(arriving.y).toBeGreaterThan(position(5,'queue4').y)
  expect(position(5.4,'queue0').y).toBe(front.y)
  expect(position(5.4,'queue1')).toEqual(second)
  expect(position(5.6,'queue0').x).toBe(position(6,'queue0').x)
  expect(position(5.6,'queue1').y).toBeGreaterThan(second.y)
  expect(position(6,'queue1')).toEqual(front)
})

it('重放与未命中展示实际走过的槽，长数组和大表只创建有限图元',()=>{
  const hash=scene('probing',{limit:1,v1:7,v2:15,v3:23,v4:23,v5:23,key:-1})
  expect(hash.text('probe-path')).toBe('7 → 0 → 1 → 2')
  expect(hash.text('probes')).toBe('查 4 格未找到')
  expect(hash.text('probe-rule')).toContain('第 2 格为空')
  const found=scene('probing',{})
  expect(found.text('probes')).toBe('查 2 格才找到')
  expect(found.text('other-probes')).toBe('查 3 格才找到')
  const large=scene('probing',{slots:1000000,key:-1})
  expect(large.text('probe-path')).toBe('999999')
  const costs=scene('growing',{n:1000000,cap:1,growth:1})
  expect(costs.text('copied')).toMatch(/499999500000$/)
  for(const {box} of [costs,large]) {
    expect(box.querySelectorAll('*').length).toBeLessThan(350)
    expect(box.innerHTML).not.toMatch(/NaN|Infinity|undefined/)
  }
})

it('不改组员即可把再次找根缩成一条边，原路径仍能对照',()=>{
  const show=scene('disjoint',{})
  expect(show.text('first-route')).toBe('7 → 6 → 4 → 0')
  expect(show.text('route')).toBe('7 → 0')
  expect(show.text('groups')).toEqual(scene('disjoint',{compress:0}).text('groups'))
})
