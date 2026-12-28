// @vitest-environment jsdom
import {act} from 'react'
import {createRoot} from 'react-dom/client'
import {expect,it,vi} from 'vitest'
import {Runs} from '../../src/client/lecture/labs/p18-longrun.js'

it('长程能量图每步最多一个样本，同一张图回拨再前进时没有残留的点',()=>{
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT',true)
  const box=document.createElement('div'),root=createRoot(box)
  try{
    // 刚开始分段抽取时区间最窄。2000 步的例题还要跨越原来发生重复的第 570、1404 步。
    for(const steps of [340,2000]){
      const p={method:0,step:.8,seed:17,steps}
      const render=(f:number)=>{
        act(()=>root.render(<svg><Runs name="longrun" uid="energy" p={p} t={f*6} compact zh/></svg>))
        const dots=box.querySelectorAll('[data-spot="samples"] circle')
        const x=Array.from(dots,d=>Number(d.getAttribute('cx')))
        expect(x.length).toBeGreaterThan(0)
        expect(x.every((v,i)=>i===0||v>x[i-1]!)).toBe(true)
        return Array.from(dots,d=>[d.getAttribute('cx'),d.getAttribute('cy')])
      }
      const end=render(1),mid=render(.41)
      render(.26)
      expect(render(.41)).toEqual(mid)
      expect(render(1)).toEqual(end)
    }
  }finally{
    act(()=>root.unmount())
    vi.unstubAllGlobals()
  }
})
