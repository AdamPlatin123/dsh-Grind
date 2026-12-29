// @vitest-environment jsdom
import {renderToStaticMarkup} from 'react-dom/server'
import {expect,it} from 'vitest'
import {Position} from '../../src/client/lecture/experiment/position.js'
import {views} from '../../src/client/lecture/labs/devices.js'
import {models} from '../../src/model/lecture/labs/devices.js'
import {checkSteps} from '../../src/model/lecture/check.js'
import {checkPrediction,comparePosition} from '../../src/model/lecture/physics/prediction.js'
import {checkModel,settings,stopTime,tuned} from '../../src/model/lecture/physics/registry.js'
import type {PhysicsAction} from '../../src/model/lecture/types.js'
import {lesson} from '../../tools/lessons/labs/cases.js'

for(const [name,m] of Object.entries(models)){
  const {spec,study}=m,Scene=views[name]!
  it(`${name} 中英文题设先于预测，讲解焦点有值且不超过九步`,()=>{
    expect(m.cue.test(spec.title)&&m.cue.test(spec.en)).toBe(true)
    for(const zh of [true,false]){
      const {steps}=lesson(name,zh)
      expect(steps.length).toBeLessThanOrEqual(9)
      expect(checkSteps({steps,kind:'lesson',checkTex:()=>null,onBoard:new Map()})).toEqual([])
      const [given,...labs]=steps
      expect(given!.do?.type).toBe('write')
      let act=labs[0]!.do as PhysicsAction
      expect(act.guess).toBeTruthy()
      expect(checkPrediction(act)).toBeNull()
      for(const {do:move} of labs){
        if(move?.type==='tune')act=tuned(act,move)
        expect(checkModel(act)).toEqual([])
        const p=settings(spec,act),t=stopTime(act,p,spec)
        const facts=spec.sample(p,t,zh)
        expect(facts.metrics[spec.focuses!.indexOf(act.focus!)]!.value).not.toBe('—')
        expect(JSON.stringify(facts)).not.toMatch(/NaN|Infinity|undefined|null/)
        if(act.guess){
          const v=study.forecast!.read(p,t)
          expect(comparePosition(act,[v],zh?'zh':'en').close).toBe(true)
        }
      }
    }
  })

  it(`${name} 先猜仅给电路条件，揭晓保留预测。极端参数对比只改一项`,()=>{
    for(const which of ['min','initial','max'] as const){
      const p=Object.fromEntries(spec.controls.map(c=>[c.key,c[which]]))
      const pair=study.compare!(p)
      expect(Object.keys(p).filter(k=>p[k]!==pair[k])).toHaveLength(1)
      const end=spec.duration(p),marks=m.moments(p,end)
      expect(marks.every(({t},i)=>t>=0&&t<=end&&(!i||t>marks[i-1]!.t))).toBe(true)
      for(const zh of [true,false]){
        const f=study.forecast!,axis={...f.scale(p),unit:f.unit}
        const frame=(phase:'place'|'done')=>{
          const root=document.createElement('div')
          root.innerHTML=renderToStaticMarkup(<Position.Provider value={{phase,axis,timed:false,label:f.label,describe:String,value:axis.start}}>
            <svg><Scene name={name} p={p} t={end} compact={zh} zh={zh} uid={name}/></svg>
          </Position.Provider>)
          expect(root.innerHTML).not.toMatch(/NaN|Infinity|undefined/)
          return root
        }
        const before=frame('place'),after=frame('done')
        expect(before.querySelector('[data-answer],[data-spot="operating"],[data-spot="current"],[data-spot="error"]')).toBeNull()
        expect(before.querySelector('[data-spot="output"]')!.textContent).toContain('?')
        expect(after.querySelector('[data-answer]')).toBeTruthy()
        expect(after.querySelector('[data-spot="operating"]')).toBeTruthy()
        expect(before.querySelector('[data-mark]')!.getAttribute('cy')).toEqual(after.querySelector('[data-mark]')!.getAttribute('cy'))
      }
    }
  })
}
