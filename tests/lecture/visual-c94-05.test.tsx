// @vitest-environment jsdom
import {renderToStaticMarkup} from 'react-dom/server'
import {expect,it} from 'vitest'
import {views} from '../../src/client/lecture/labs/distributed.js'
import {Position} from '../../src/client/lecture/labs/paper.js'

it('先猜时不泄露迁移路线和数量，揭晓后保留标记及原先绕回 0 的走法',()=>{
  const Ring=views.hashring!,axis={min:0,max:12,unit:'',start:6,step:1}
  for(const compact of [true,false])for(const phase of ['choose','place','done'] as const){
    const root=document.createElement('div')
    root.innerHTML=renderToStaticMarkup(<svg>
      <Position.Provider value={{axis,phase,timed:true,label:'keys',value:5,describe:String}}>
        <Ring name="hashring" uid="ring" p={{slot:11}} t={12} compact={compact} zh={compact}/>
      </Position.Provider>
    </svg>)
    const done=phase==='done'
    expect(root.querySelector('[data-answer]')!==null).toBe(done)
    expect(root.querySelector('[data-spot="moved"]')!==null).toBe(done)
    expect(root.querySelector('[data-spot="oldRoute"]')!==null).toBe(done)
    expect(root.querySelector('[data-spot="slot11"]')?.getAttribute('data-name')).toContain(done?'→ D':'→ A')
    if(done){
      expect(root.querySelector('[data-mark]')).toBeTruthy()
      expect(root.textContent).toContain('9 → 10 → 11 → 0')
    }
  }
})

it('容错上界的票组仍按比例显示，省去百万个逐票标记，保留精确交集',()=>{
  const Votes=views.bft!
  for(const compact of [true,false]){
    const html=renderToStaticMarkup(<svg>
      <Votes name="bft" uid="bft" p={{faults:1000000,extra:1,rule:1}} t={4} compact={compact} zh={compact}/>
    </svg>)
    expect(html.length).toBeLessThan(16000)
    expect(html).toContain('2000001 + 2000001 − 3000001 = 1000001')
    expect(html).toContain('1000001 − 1000000 = 1')
  }
})
