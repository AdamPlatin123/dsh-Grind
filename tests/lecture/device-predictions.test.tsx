import {expect,it} from 'vitest'
import {renderToStaticMarkup} from 'react-dom/server'
import {views as foundry} from '../../src/client/lecture/labs/foundry.js'
import {views as digital} from '../../src/client/lecture/labs/digital.js'
import {Position} from '../../src/client/lecture/labs/paper.js'
import {scaleOf} from '../../src/model/lecture/physics/prediction.js'
import {setup} from './lab-examples.js'

it('预测前的图和圈问文字只含题设。揭晓后读到同一连接或同一输入脉冲的结果',()=>{
  for(const name of ['chipvia','latchclock'])for(const small of [false,true]){
    const via=name==='chipvia',Scene=via?foundry.chipvia:digital.latchclock!
    const p=setup(name),axis=scaleOf(name,p)!
    const draw=(phase:'place'|'done')=>renderToStaticMarkup(<svg><Position.Provider
      value={{phase,axis,label:name,timed:true,value:1,describe:String,set:()=>{}}}>
      <Scene name={name} p={p} t={via?1.7:9} compact={small} uid="test" zh={small}/>
    </Position.Provider></svg>)
    const waiting=draw('place'),done=draw('done')
    if(via){
      expect(waiting).not.toMatch(/Z · |Y · |无直流通路|No DC path|逻辑 1|Logic 1/)
      expect(waiting).toContain('50 Ω')
      expect(done).toContain('Z · 1 V')
      expect(done).toContain(small?'无直流通路':'No DC path')
    }else{
      expect(waiting).toContain('data-guess-axis')
      expect(waiting).not.toMatch(/Q = |data-answer/)
      expect(done).toContain('Q = 0')
      expect(done).toContain('data-mark')
      expect(done).toContain('data-answer')
    }
  }
})
