// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server'
import { it, expect } from 'vitest'
import { Tree } from '../../src/client/lecture/labs/structures-tree.js'
import { Position } from '../../src/client/lecture/experiment/position.js'
import { treeFilm } from '../../src/model/lecture/labs/structures-tree.js'
import { setup } from './lab-examples.js'

function frame(changes:Record<string,number>,t?:number,compact=false) {
  const p=setup('bst',changes)
  const host=document.createElement('div')
  host.innerHTML=renderToStaticMarkup(<svg>
    <Tree name="bst" uid="bst" p={p} t={t??treeFilm.clock.duration(p)} zh compact={compact}/>
  </svg>)
  const text=(key:string)=>host.querySelector('[data-spot="'+key+'"]')?.textContent
  const counts=Array.from(host.querySelectorAll('[data-checks]'),el=>Number(el.getAttribute('data-checks')))
  return {text,counts,host}
}

it('C01 同步回拨。第三次对照树停在目标，主树继续逐个点亮到第七次',()=>{
  for(const i of [7,6,3,0,1,2,3,4,5,6,7]){
    const {text,counts}=frame({},7+i)
    expect(counts).toEqual([i,Math.min(i,3)])
    if(i>0)expect(text('other-path')).toContain([4,6,7].slice(0,i).join(' → '))
    if(i<3)expect(text('outcome')).not.toContain('先找到')
    else expect(text('outcome')).toContain('右图先找到')
  }
  const {text,counts}=frame({},undefined,true)
  expect(counts).toEqual([7,3])
  expect(text('outcome')).toBe('下图先找到，少比 4 次')
  expect(text('path')).toBe('1 → 2 → 3 → 4 → 5 → 6 → 7')
})

it('C01 主树先到、同时到、走到空位和重复输入分别按实际路径显示',()=>{
  expect(frame({key:1}).text('outcome')).toContain('左图先找到')
  expect(frame({key:2}).text('outcome')).toBe('同时找到')
  expect(frame({order:0},10).counts).toEqual([3,3])
  expect(frame({order:0},10.5).counts).toEqual([3,5])
  expect(frame({order:0},10.5).text('outcome')).toBe('左图先找到，右图快放')
  expect(frame({order:0}).counts).toEqual([3,7])
  const absent=frame({key:8})
  expect(absent.text('path')).toMatch(/7 ↘ ∅$/)
  expect(absent.text('other-path')).toBe('4 → 6 → 7 ↘ ∅')
  expect(absent.text('outcome')).not.toContain('先找到')
  const same=Object.fromEntries(Array.from({length:7},(_,i)=>['v'+(i+1),-99999]))
  const duplicate=frame({...same,key:-99999})
  expect(duplicate.counts).toEqual([1,1])
  expect(duplicate.text('other-path')).toBe('-99999')
  expect(frame({...same,key:-99999,mode:2}).text('path')).toContain('∅')
})

it('C01 顺序相同时切换到另一种次序。插入、删除和后继只显示当前操作，后继不增加目标比较次数',()=>{
  const sorted=Object.fromEntries(Array.from({length:7},(_,i)=>['v'+(i+1),i+1]))
  expect(frame(sorted).counts).toEqual([7,1])
  expect(frame({mode:1,key:8}).text('path')).toContain('7  8')
  const remove={mode:2,order:0,key:4}
  expect(frame(remove,9).text('path')).toContain('4 → 6 → 5')
  expect(frame(remove,9).counts).toEqual([1])
  expect(frame(remove).text('path')).toContain('1  2  3  5  6  7')
  expect(frame(remove).host.textContent).toContain('5 接替 4')
  expect(frame({mode:2,key:1}).text('outcome')).toContain('唯一的孩子')
  expect(frame({mode:2,key:7}).text('outcome')).toContain('叶节点')
  for(const key of [1,7])for(const t of [8,9,14,15])
    expect(frame({mode:2,key},t).host.textContent).not.toContain('后继')
})

it('C01 先猜不画树、不输出次数，揭晓保留预测。外层 A/B 对比每栏只有一个输入序列',()=>{
  const p=setup('bst')
  const render=(phase:'place'|'done')=>renderToStaticMarkup(<svg>
    <Position.Provider value={{phase,value:2,axis:{min:1,max:7,start:1,step:1,unit:''},timed:false,label:'次数',describe:String}}>
      <Tree name="bst" uid="bst" p={p} t={15} zh/>
    </Position.Provider>
  </svg>)
  expect(render('place')).not.toMatch(/data-checks|data-answer|node-|先找到/)
  expect(render('done')).toMatch(/data-mark.*data-answer/)
  const single=renderToStaticMarkup(<svg>
    <Tree name="bst" uid="a" p={p} t={15} zh paired compact counterpart={{...p,order:0}}/>
  </svg>)
  expect(single.match(/data-checks=/g)).toHaveLength(1)
})

it('C01 手动对比的两棵树只有一棵含目标时，分别报告命中和空位，不判断先后',()=>{
  const display=(v7:number,other:number,t:number,zh=true)=>{
    const host=document.createElement('div')
    host.innerHTML=renderToStaticMarkup(<svg>
      <Tree name="bst" uid="a" p={setup('bst',{v7})} t={t} zh={zh} paired compact
        counterpart={setup('bst',{v7:other})}/>
    </svg>)
    return host.querySelector('[data-spot="outcome"]')?.textContent
  }
  for(const missing of [6,8]) {
    expect(display(7,missing,14)).toBe('找到了')
    expect(display(7,missing,15)).toBe('找到了')
    expect(display(missing,7,15)).toBe('走到空位，没找到')
    expect(display(7,missing,15,false)).toBe('Found')
  }
  expect(display(7,7,15)).toBe('同时找到')
})

it('C01 建树与找后继的比较数始终等于模型，按原顺序插入才标为原顺序',()=>{
  for(const p of [{order:0,key:4,mode:2},{order:2,key:0,mode:0},{order:1,key:8,mode:1}]){
    const input=setup('bst',p)
    for(const t of [0,2,7,8,9,treeFilm.clock.duration(input)]){
      const {host,counts}=frame(p,t)
      expect(counts[0]).toEqual(treeFilm.at(input,t).now.count)
      expect(host.querySelector('[role=group]')?.getAttribute('aria-label')?.startsWith('原顺序')).toBe(p.order===0)
    }
  }
})

it('C01 每个命中键的比较数等于深度加一，两树的圈选路径与各自的父子边对应',()=>{
  for(const key of [1,2,3,4,5,6,7]){
    const {host,text,counts}=frame({key})
    for(const [i,prefix] of ['', 'other-'].entries()){
      const slots=treeFilm.at(setup('bst',{key,order:i===0?1:0}),7).now.slots
      const depth=slots.find(n=>n.key===key)!.depth
      expect(counts[i]).toBe(depth+1)
      expect(host.querySelectorAll('[data-spot^="'+prefix+'trace-"]')).toHaveLength(depth)
      const path=text(prefix+'path')!.split(' → ').map(Number)
      expect(path.at(-1)).toBe(key)
      for(const [index,k] of path.entries()){
        expect(slots.find(n=>n.key===k)!.up).toBe(path[index-1]??null)
        expect(text(prefix+'node-'+k)).toEqual(String(k))
      }
    }
  }
})
