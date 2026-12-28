// @vitest-environment jsdom
import {renderToStaticMarkup} from 'react-dom/server'
import {expect,it} from 'vitest'
import {views as assessments} from '../../src/client/lecture/labs/assessments.js'
import {views as bridges} from '../../src/client/lecture/labs/bridges.js'
import {Position} from '../../src/client/lecture/labs/paper.js'
import {setup} from './lab-examples.js'

it('两种概率实验揭晓前隐藏答案与圈问数值，揭晓后保留预测并共用同一刻度',()=>{
  const questions=[['challenge',6,12.5],['grover',4,100*121/128]] as const
  for(const [name,t,answer] of questions)for(const compact of [true,false]){
    const Scene=(name==='challenge'?assessments:bridges)[name]!
    function render(phase:'place'|'done'){
      const root=document.createElement('div')
      const guess={phase,axis:{unit:'%',min:0,max:100,step:.1,start:50},timed:true,
        label:name,value:30,describe:(n:number)=>n+'%'}
      root.innerHTML=renderToStaticMarkup(<svg>
        <Position.Provider value={guess}>
          <Scene p={setup(name)} name={name} uid={name} compact={compact} t={t} zh={!compact}/>
        </Position.Provider>
      </svg>)
      return root
    }
    const marked=render('place'),done=render('done')
    expect(marked.querySelector('[data-answer]')).toBeNull()
    expect(marked.innerHTML).not.toContain(name==='challenge'?'12.5%':'94.53')
    const x=(n:number)=>32+((compact?400:640)-64)*n/100
    for(const dom of [marked,done]){
      expect(Number(dom.querySelector('[data-mark] circle')!.getAttribute('cx'))).toBeCloseTo(x(30))
    }
    expect(Number(done.querySelector('[data-answer]')!.getAttribute('cx'))).toBeCloseTo(x(answer))
  }
})
