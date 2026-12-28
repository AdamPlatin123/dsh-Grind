// @vitest-environment jsdom
import {renderToStaticMarkup} from 'react-dom/server'
import {expect,it} from 'vitest'
import {views} from '../../src/client/lecture/labs/learning.js'
import {Hand} from '../../src/client/lecture/physics/drag.js'
import {Position,type Comparison} from '../../src/client/lecture/experiment/position.js'
import {models,irqLimit} from '../../src/model/lecture/labs/learning.js'
import {rulerFor} from '../../src/model/lecture/physics/controls.js'
import {setup} from './lab-examples.js'

it('聚类图的起点能到 12。两个起点重合后，下方仍有两个可独立操作的把手',()=>{
  const View=views.kmeans!
  for(const left of [0,2]){
    const p=setup('kmeans',{left})
    const controls=models.kmeans!.spec.controls.map(c=>rulerFor(c,p[c.key]!,p))
    const hand={controls,p,zh:true,t:0,duration:models.kmeans!.spec.duration(p),tick:'',change(){}}
    const box=document.createElement('div')
    box.innerHTML=renderToStaticMarkup(<Hand.Provider value={hand}>
      <svg><View name="kmeans" uid="start" p={p} t={0} zh compact/></svg>
    </Hand.Provider>)
    for(const key of ['left','right']){
      const handles=box.querySelectorAll('[data-grab="'+key+'"]')
      expect(handles).toHaveLength(left===2?1:2)
      for(const handle of Array.from(handles)){
        expect(handle.getAttribute('aria-valuemin')).toBe('-1')
        expect(handle.getAttribute('aria-valuemax')).toBe('12')
        expect(handle.getAttribute('aria-valuenow')).toBe(String(p[key]))
      }
    }
  }
})

it('中断先猜只展示已知条件，揭晓后预测圈与原来在同一个位置',()=>{
  const View=views.realtime!,p=setup('realtime')
  const axis={unit:'ms',min:0,max:irqLimit(p),step:1,start:p.arrival!}
  function draw(phase:Comparison['marker']['phase'],compact:boolean){
    const box=document.createElement('div')
    const mark={axis,value:1,label:'完成时刻',phase,timed:false,describe:String}
    box.innerHTML=renderToStaticMarkup(<Position.Provider value={mark}>
      <svg><View name="realtime" uid="irq" p={p} t={4} zh compact={compact}/></svg>
    </Position.Provider>)
    return box
  }
  for(const compact of [false,true]){
    const guess=draw('place',compact),reveal=draw('done',compact)
    expect(guess.querySelector('[data-answer],[data-spot^="segment"],[data-spot="finish"]')).toBeNull()
    expect(guess.innerHTML).not.toContain('9 ms')
    expect(reveal.querySelector('[data-answer]')?.getAttribute('data-name')).toBe('9 ms')
    expect(reveal.querySelectorAll('[data-spot^="segment"]')).toHaveLength(3)
    for(const name of ['cx','cy']){
      const at=(box:HTMLDivElement)=>box.querySelector('[data-mark]')!.getAttribute(name)
      expect(at(guess)).toBe(at(reveal))
    }
  }
})

it('聚类对比时，较短的组继续使用稳定时的反馈，回拨仍能回到原先的步骤',()=>{
  const lesson=models.kmeans!,feedback=lesson.feedback!
  const pairs=[setup('kmeans',{right:12}),setup('kmeans'),setup('kmeans',{left:-1,right:0})]
  expect(pairs.map(p=>lesson.spec.duration(p))).toEqual([2,4,6])
  for(const zh of [true,false])for(const p of pairs){
    const end=lesson.spec.duration(p)
    expect(feedback(p,end,zh)).toContain(zh?'都还归原组':'Assignments did not change')
    for(const t of [0,1,1.64,2,2.996,3,4,5,6,3,1,0]){
      const row=lesson.spec.sample(p,Math.min(t,end),zh)
      expect(feedback(p,t,zh)).toBe(row.note)
    }
  }
})
