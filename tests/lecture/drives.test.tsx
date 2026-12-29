import {renderToStaticMarkup} from 'react-dom/server'
import {describe,expect,it} from 'vitest'
import {models} from '../../src/model/lecture/labs/drives.js'
import {views} from '../../src/client/lecture/labs/drives.js'
import {Position} from '../../src/client/lecture/labs/paper.js'
import {brushAt} from '../../src/model/lecture/labs/drive-brush.js'

describe('电机白板的预测与揭晓',()=>{
  for(const name of Object.keys(models) as (keyof typeof models)[]){
    it(`${name} 的初态不随答案时刻移动，窄宽、中英两种布局均支持在图上先猜`,()=>{
      const lab=models[name],Scene=views[name],forecast=lab.study.forecast!
      const p=Object.fromEntries(lab.spec.controls.map(c=>[c.key,c.initial]))
      const end=lab.spec.duration(p),target=lab.moments(p,end).find(k=>k.key===lab.spec.predictAt)!.t
      const axis={...forecast.scale(p),unit:forecast.unit}
      expect(target).toBeGreaterThan(0)
      expect(forecast.read(p,target)).toBeGreaterThanOrEqual(axis.min)
      expect(forecast.read(p,target)).toBeLessThanOrEqual(axis.max)
      for(const compact of [true,false])for(const zh of [true,false]){
        const draw=(phase:'place'|'done',t:number)=>renderToStaticMarkup(<svg>
          <Position.Provider value={{phase,axis,label:forecast.en,timed:false,describe:String,set:()=>{}}}>
            <Scene uid="drives" name={name} p={p} t={t} zh={zh} compact={compact}/>
          </Position.Provider>
        </svg>)
        const waiting=draw('place',target),answer=draw('done',target)
        expect(waiting).toContain('data-guess-axis')
        expect(waiting).toBe(draw('place',0))
        expect(waiting).not.toContain('data-answer')
        expect(answer).toContain('data-answer')
        expect(waiting+answer).not.toMatch(/NaN|Infinity|undefined/)
      }
    })
  }
})

describe('同一线圈过中性位置',()=>{
  const p={mode:0,amps:2,field:500,radius:50,turns:10}
  it('位置和力同时反号，转矩等于两边带符号力矩之和',()=>{
    expect(brushAt(p,0)).toMatchObject({current:2,x:50,force:1,torque:100})
    expect(brushAt(p,.5)).toMatchObject({current:-2,x:-50,force:-1,torque:100})
    expect(brushAt({...p,mode:1},.5)).toMatchObject({current:2,x:-50,force:1,torque:-100})
    expect(brushAt({...p,field:0},.5).torque).toBe(0)
    expect(brushAt({...p,amps:0},.5).force).toBe(0)
  })
  it('缝中断流，滑环有电流也可零力臂。两侧的符号不被取整吞掉',()=>{
    for(const t of [.25,.75]){
      const before=brushAt(p,t-1e-10),after=brushAt(p,t+1e-10)
      expect(before.current).toBe(-after.current)
      expect(before.torque).toBeGreaterThan(0)
      expect(after.torque).toBeGreaterThan(0)
      expect(brushAt(p,t)).toMatchObject({x:0,current:0,torque:0,open:true})
      expect(brushAt({...p,mode:1},t)).toMatchObject({current:2,torque:0,open:false})
    }
  })
})
