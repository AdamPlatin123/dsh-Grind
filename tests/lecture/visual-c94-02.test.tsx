// @vitest-environment jsdom
import {renderToStaticMarkup} from 'react-dom/server'
import {expect,it} from 'vitest'
import {views as digital} from '../../src/client/lecture/labs/digital.js'
import {views as database} from '../../src/client/lecture/labs/database.js'
import {Position} from '../../src/client/lecture/labs/paper.js'
import {adder,modulus} from '../../src/model/lecture/labs/digital.js'
import {setup} from './lab-examples.js'

it('补码和连接预测时不提前给结果、输出配对或圈问答案',()=>{
  for(const name of ['complement','rowjoin'])for(const compact of [true,false]){
    const complement=name==='complement',Scene=(complement?digital:database)[name]!
    const axis={min:complement?-16:0,max:complement?16:7,unit:'',step:1,start:0}
    function render(phase:'place'|'done'){
      const value={axis,phase,timed:true,label:name,value:1,describe:String}
      const root=document.createElement('div')
      root.innerHTML=renderToStaticMarkup(<svg><Position.Provider value={value}>
        <Scene p={setup(name)} t={complement?3:12} name={name} uid={name} compact={compact} zh={compact}/>
      </Position.Provider></svg>)
      return root
    }
    const placing=render('place'),done=render('done')
    const answer=complement?'[data-spot="signed"]':'[data-spot="pair0"]'
    expect(placing.querySelector(answer)).toBeNull()
    expect(placing.querySelector('[data-answer]')).toBeNull()
    expect(done.querySelector(answer)).toBeTruthy()
    expect(done.querySelector('[data-answer]')).toBeTruthy()
    expect(done.querySelector('[data-mark]')!.getAttribute('cx')).toBe(placing.querySelector('[data-mark]')!.getAttribute('cx'))
  }
})

it('行波加法器保留负输入的低位模式，所有中间信号都是单比特',()=>{
  for(const width of [1,4,16])for(const cin of [0,1])for(const [a,b] of [[-1,1],[1,-1],[-3,-9],[-65536,17]] as const){
    for(const r of adder({a,b,width,cin})){
      for(const bit of [r.a,r.b,r.half,r.gen,r.prop,r.cin,r.value,r.carry])expect([0,1]).toContain(bit)
      const n=r.i+1
      expect(r.value+2*r.carry).toBe(r.a+r.b+r.cin)
      expect(r.sum+2**n*r.carry).toBe(modulus(a,n)+modulus(b,n)+cin)
    }
  }
  expect(adder({a:-1,b:1,width:4,cin:0}).at(-1)).toMatchObject({sum:0,carry:1})
})

it('位权与三行二进制按画面顺序读取，进位仍从第 0 位开始',()=>{
  for(const name of ['complement','ripple'])for(const width of name==='complement'?[4,8,17,32]:[4,8,16]){
    const Scene=digital[name]!,root=document.createElement('div')
    root.innerHTML=renderToStaticMarkup(<svg>
      <Scene p={{...setup(name),width}} t={width} name={name} uid={name} compact zh/>
    </svg>)
    const highFirst=Array.from({length:width},(_,i)=>width-1-i)
    const spots=Array.from(root.querySelectorAll('[data-spot]'),e=>e.getAttribute('data-spot')!)
    for(const k of ['a','b','和']){
      expect(spots.filter(id=>new RegExp('^'+k+'[0-9]+$').test(id))).toEqual(highFirst.map(i=>k+i))
    }
    if(name==='complement'&&width<=8){
      const weights=Array.from(root.querySelectorAll('text'),e=>Number(e.textContent)).slice(1,width+1)
      expect(weights).toEqual(highFirst.map((i,j)=>j?2**i:-(2**i)))
    }
    if(name==='ripple')expect(spots.filter(id=>id.startsWith('carry'))).toEqual(highFirst.map((_,i)=>'carry'+i))
  }
})

it('时钟周期相差 2000 倍时保留共同范围，并分开显示短组的五个真实采样沿',()=>{
  const Scene=digital.latchclock!,root=document.createElement('div')
  for(const zh of [true,false]){
    root.innerHTML=renderToStaticMarkup(<svg>
      <Scene name="latchclock" p={setup('latchclock',{period:.001})} t={.005} compact zh={zh}
        uid="clock" paired counterpart={setup('latchclock')}/>
    </svg>)
    const times=['0.0005','0.0015','0.0025','0.0035','0.0045']
    const ticks=[...root.querySelectorAll('text')].filter(e=>times.includes(e.textContent!))
    expect(ticks.map(e=>e.textContent)).toEqual(times)
    const xs=ticks.map(e=>Number(e.getAttribute('x')))
    for(let i=1;i<5;i++)expect(xs[i]!-xs[i-1]!).toBeGreaterThan(50)
    expect(root.textContent).toContain('2000')
    expect(root.textContent).toContain('0.005')
    expect(root.textContent).toContain('10 ns')
    expect(root.querySelectorAll('[data-spot^=sample] circle')).toHaveLength(5)
  }
})
