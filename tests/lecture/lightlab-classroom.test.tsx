// @vitest-environment jsdom
import {renderToStaticMarkup} from 'react-dom/server'
import {renderToString} from 'katex'
import {it,expect} from 'vitest'
import {Position} from '../../src/client/lecture/experiment/position.js'
import {Hand} from '../../src/client/lecture/physics/drag.js'
import {views} from '../../src/client/lecture/labs/lightlab.js'
import {models} from '../../src/model/lecture/labs/lightlab.js'
import {checkSteps} from '../../src/model/lecture/check.js'
import {TeachArgsSchema} from '../../src/model/lecture/schema.js'
import {checkPrediction,comparePosition} from '../../src/model/lecture/physics/prediction.js'
import {checkModel,experimentFacts,settings,stopTime,tuned} from '../../src/model/lecture/physics/registry.js'
import type {PhysicsAction} from '../../src/model/lecture/types.js'
import {lesson} from '../../tools/lessons/labs/cases.js'
import {examples} from '../../tools/lessons/labs/lightlab.js'

it('量子实验的模型、画面和原题一一对应',()=>{
  expect(Object.keys(views).sort()).toEqual(Object.keys(models).sort())
  expect(Object.keys(examples).sort()).toEqual(Object.keys(models).sort())
})
for(const [name,m] of Object.entries(models)){
  const {spec,study}=m,Scene=views[name as keyof typeof views]
  it(`${name} 双语原题的讲解、读数、先猜位置走同一套课件条件`,()=>{
    expect(m.cue.test(spec.title)&&m.cue.test(spec.en)).toBe(true)
    for(const formula of study.tex)expect(renderToString(formula,{throwOnError:true})).toContain('katex')
    for(const zh of [true,false]){
      const s=lesson(name,zh)
      const {steps}=TeachArgsSchema.parse({kind:s.kind,title:s.title,steps:s.steps})
      expect(steps.length).toBeLessThanOrEqual(9)
      expect(checkSteps({steps,kind:'lesson',checkTex:()=>null,onBoard:new Map()})).toEqual([])
      const [given,...moves]=steps.map(step=>step.do)
      expect(given!.type).toBe('write')
      let act=moves[0]! as PhysicsAction
      expect(act.guess).toBeTruthy()
      expect(checkPrediction(act)).toBeNull()
      for(const move of moves){
        if(move?.type==='tune')act=tuned(act,move)
        expect(checkModel(act)).toEqual([])
        const p=settings(spec,act),t=stopTime(act,p,spec),sample=spec.sample(p,t,zh)
        const v=sample.metrics[spec.focuses!.indexOf(act.focus!)]!.value
        expect(v).not.toBe('—')
        expect(JSON.stringify(sample)+experimentFacts(act)).not.toMatch(/NaN|Infinity|undefined|null/)
        if(act.guess){
          const f=study.forecast!,result=f.read(p,t),{min,max}=f.scale(p)
          expect(result).toBeCloseTo(Number(v),10)
          expect(comparePosition(act,[result],zh?'zh':'en').close).toBe(true)
          expect(comparePosition(act,[result>(min+max)/2?min:max],zh?'zh':'en').close).toBe(false)
        }
      }
    }
  })
  it(`${name} 图中先标再揭晓、边界重算和单变量对比`,()=>{
    for(const which of ['min','initial','max'] as const){
      const p=Object.fromEntries(spec.controls.map(c=>[c.key,c[which]])),end=spec.duration(p)
      const pair=study.compare!(p)
      expect(Object.keys(p).filter(k=>p[k]!==pair[k])).toHaveLength(1)
      const marks=m.moments(p,end),target=marks.find(m=>m.key===spec.predictAt)!.t
      expect(marks.every(({t},i)=>t>=0&&t<=end&&(!i||t>marks[i-1]!.t))).toBe(true)
      for(const t of [0,...marks.map(v=>v.t),end]){
        const values=spec.sample(p,t,true).metrics.map(m=>m.value)
        expect(values.every(v=>typeof v==='number'?Number.isFinite(v):v?.trim().length)).toBe(true)
      }
      const f=study.forecast!,axis={...f.scale(p),unit:f.unit},answer=f.read(p,target)
      expect(answer).toBeGreaterThanOrEqual(axis.min)
      expect(answer).toBeLessThanOrEqual(axis.max)
      for(const zh of [true,false]){
        const scene=(phase:'place'|'done'|'try')=>{
          const marker=phase==='try'?null:{phase,axis,timed:false,label:f.label,describe:String,value:axis.start,set:()=>{}}
          const hand=phase==='try'?{zh,p,t:end,duration:end,tick:'',controls:spec.controls,change:()=>{}}:null
          const root=document.createElement('div')
          root.innerHTML=renderToStaticMarkup(<Position.Provider value={marker}><Hand.Provider value={hand}>
            <svg><Scene name={name} p={p} t={phase==='try'?end:target} compact={zh} zh={zh} uid={name}/></svg>
          </Hand.Provider></Position.Provider>)
          expect(root.innerHTML).not.toMatch(/NaN|Infinity|undefined/)
          return root
        }
        const before=scene('place'),after=scene('done'),trial=scene('try')
        expect(before.querySelector('[data-answer],[data-spot="curve"],[data-spot="bin-0"]')).toBeNull()
        expect(before.querySelector('[data-spot="output"]')?.textContent).toContain('?')
        expect(before.querySelector('[role="slider"]')).toBeTruthy()
        expect(after.querySelector('[data-answer]')).toBeTruthy()
        expect(after.querySelector('[data-spot="output"]')?.textContent).not.toContain('?')
        expect(before.querySelector('[data-mark]')!.getAttribute('transform')).toBe(after.querySelector('[data-mark]')!.getAttribute('transform'))
        expect(trial.querySelector('[data-grab],[data-choose]')).toBeTruthy()
      }
    }
  })
}
