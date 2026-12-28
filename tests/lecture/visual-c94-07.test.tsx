// @vitest-environment jsdom
import {renderToStaticMarkup} from 'react-dom/server'
import {expect,it} from 'vitest'
import {Encoding} from '../../src/client/lecture/labs/engineering-design.js'
import {views} from '../../src/client/lecture/labs/engineering.js'
import {Arm} from '../../src/client/lecture/labs/bridges-machines.js'
import {Position,teal,warm} from '../../src/client/lecture/labs/paper.js'
import {setup} from './lab-examples.js'

it('字段在揭晓前只标来源，揭晓后保留预测并区分透传和转换',()=>{
  const Modules=views.modules!,axis={min:1,max:6,step:1,start:3,unit:''}
  for(const phase of ['choose','place','done'] as const)for(const wrap of [0,1]){
    const root=document.createElement('div')
    root.innerHTML=renderToStaticMarkup(<svg>
      <Position.Provider value={{axis,phase,value:3,label:'inspect',timed:true,describe:String}}>
        <Modules name="modules" compact zh uid="modules" t={6} p={setup('modules',{wrap})}/>
      </Position.Provider>
    </svg>)
    const done=phase==='done'
    expect(!!root.querySelector('[data-answer]')).toBe(done)
    expect(!!root.querySelector('[data-spot=count]')).toBe(done)
    const cards=Array.from(root.querySelectorAll('[data-spot^=part]'),e=>e.getAttribute('data-name')!)
    expect(cards.filter(s=>s.includes('需要核对'))).toHaveLength(done?wrap?1:5:0)
    if(done){
      expect(root.querySelector('[data-mark]')).toBeTruthy()
      expect(root.querySelector('[data-spot=count]')?.textContent).toContain(wrap?'1 + 1 = 2':'1 + 1 + 2 + 2 = 6')
    }
  }
})

it('机械臂在两张图上共用同一段断点，切圆弧或等长折叠时不显示不可达段',()=>{
  for(const compact of [false,true])for(const [arc,lower] of [[0,2],[1,2],[0,3]] as const){
    const root=document.createElement('div')
    root.innerHTML=renderToStaticMarkup(<svg>
      <Arm name="robotarm" uid="arm" compact={compact} zh p={setup('robotarm',{arc,lower})} t={3}/>
    </svg>)
    const invalid=arc===0&&lower===2
    expect(root.querySelector('[data-spot=count]')?.textContent).toContain(invalid?'0':arc?'2':'∞')
    const lines=Array.from(root.querySelectorAll('polyline'),e=>e.getAttribute('stroke'))
    expect(lines.filter(c=>c===warm)).toHaveLength(invalid?2:0)
    expect(lines.filter(c=>c===teal)).toHaveLength(invalid?4:2)
    expect(!!root.querySelector('[data-spot=bend1]')).toBe(!invalid)
    if(!invalid)expect(root.querySelector('clipPath')?.getAttribute('id')).toBe('arm-elbow')
  }
})

it('全零时没有可见长度，柱形和面积的比值都保持未定义',()=>{
  for(const form of [0,1,2,3]){
    const root=document.createElement('div')
    root.innerHTML=renderToStaticMarkup(<svg>
      <Encoding name="encoding" uid="cut" p={setup('encoding',{a:0,b:0,form})} t={4} compact zh/>
    </svg>)
    expect(root.innerHTML).not.toMatch(/NaN|Infinity/)
    for(const id of ['marks','values'])expect(root.querySelector('[data-spot='+id+']')?.textContent).toContain('—')
  }
})

it('接近截完时，画面起点能与两个剩余量直接相减核对',()=>{
  const root=document.createElement('div')
  const p=setup('encoding',{a:159,b:160,form:1,cut:99.9999})
  root.innerHTML=renderToStaticMarkup(<svg>
    <Encoding name="encoding" uid="tiny" p={p} t={4} compact zh/>
  </svg>)
  expect(root.querySelector('[data-spot=base]')?.textContent).toBe('从 158.999841 量')
  expect(root.querySelector('[data-spot=part0]')?.getAttribute('data-name')).toBe('159 − 158.999841 = 1.59e-4')
  expect(root.querySelector('[data-spot=part1]')?.getAttribute('data-name')).toBe('160 − 158.999841 = 1.000159')
})
