// @vitest-environment jsdom
import {renderToStaticMarkup} from 'react-dom/server'
import {renderToString} from 'katex'
import {it,expect} from 'vitest'
import {Position} from '../../src/client/lecture/experiment/position.js'
import {views} from '../../src/client/lecture/labs/silicon.js'
import {models} from '../../src/model/lecture/labs/silicon.js'
import {checkSteps} from '../../src/model/lecture/check.js'
import {TeachArgsSchema} from '../../src/model/lecture/schema.js'
import {checkPrediction,comparePosition} from '../../src/model/lecture/physics/prediction.js'
import {checkModel,experimentFacts,settings,stopTime,tuned} from '../../src/model/lecture/physics/registry.js'
import type {PhysicsAction} from '../../src/model/lecture/types.js'
import {lesson} from '../../tools/lessons/labs/cases.js'

for(const [name,m] of Object.entries(models)){
  const {spec,study}=m,Scene=views[name]!
  it(`${name} 中英文可直接试讲，题设先于先猜，讲解的焦点有值`,()=>{
    expect(m.cue.test(spec.title)&&m.cue.test(spec.en)).toBe(true)
    for(const formula of study.tex)expect(renderToString(formula,{throwOnError:true})).toContain('katex')
    for(const zh of [true,false]){
      const s=lesson(name,zh),locale=zh?'zh':'en'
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
        const p=settings(spec,act),t=stopTime(act,p,spec)
        const facts=spec.sample(p,t,zh)
        expect(facts.metrics[spec.focuses!.indexOf(act.focus!)]!.value).not.toBe('—')
        expect(JSON.stringify(facts)+experimentFacts(act)).not.toMatch(/NaN|Infinity|undefined|null/)
        if(act.guess){
          const f=study.forecast!,v=f.read(p,t),{min,max}=f.scale(p)
          expect(comparePosition(act,[v],locale).close).toBe(true)
          expect(comparePosition(act,[v>(min+max)/2?min:max],locale).close).toBe(false)
        }
      }
    }
  })
  it(`${name} 猜前遮住答案，揭晓保留原标记，对比只改一项，极端条件有界`,()=>{
    for(const which of ['min','initial','max'] as const){
      const p=Object.fromEntries(spec.controls.map(c=>[c.key,c[which]])),end=spec.duration(p)
      const pair=study.compare!(p)
      expect(Object.keys(p).filter(k=>p[k]!==pair[k])).toHaveLength(1)
      const marks=m.moments(p,end)
      expect(marks.every(({t},i)=>t>=0&&t<=end&&(!i||t>marks[i-1]!.t))).toBe(true)
      for(const zh of [true,false]){
        const f=study.forecast!,axis={...f.scale(p),unit:f.unit}
        const frame=(phase:'place'|'done')=>{
          const root=document.createElement('div')
          root.innerHTML=renderToStaticMarkup(<Position.Provider value={{phase,axis,timed:false,label:f.label,describe:String,value:axis.start}}>
            <svg><Scene name={name} p={p} t={phase==='place'?0:end} compact={zh} zh={zh} uid={name}/></svg>
          </Position.Provider>)
          expect(root.innerHTML).not.toMatch(/NaN|Infinity|undefined/)
          return root
        }
        const before=frame('place'),after=frame('done')
        expect(before.querySelector('[data-answer],[data-spot="operating"],[data-spot="curve"],[data-spot="current"]')).toBeNull()
        expect(before.querySelector('[data-spot="output"]')!.textContent).toContain('?')
        if(name==='mostube'){
          expect(before.querySelector('[data-spot="gate"]')!.textContent).toBe('G · VGS '+p.gate+' V')
          expect(before.querySelector('[data-spot="drain"]')!.textContent).toBe('D · '+p.drain+' V')
        }
        if(name==='bjtload'){
          expect(before.querySelector('[data-spot="ib"]')!.textContent).toBe('IB '+p.ib+' μA')
          expect(before.querySelector('[data-spot="demand"],[data-spot="vce"]')).toBeNull()
        }
        if(name==='logiccmos'){
          expect(before.querySelector('[data-spot="pAInput"]')!.textContent).toBe('A='+p.a)
          expect(before.querySelector('[data-spot="nBInput"]')!.textContent).toBe('B='+p.b)
          expect(before.querySelector('[data-on],[data-path]')).toBeNull()
          expect(before.querySelectorAll('[data-spot^="row"] text:last-of-type')).toHaveLength(4)
          for(const y of before.querySelectorAll('[data-spot^="row"] text:last-of-type'))expect(y.textContent).toBe('?')
        }
        expect(after.querySelector('[data-answer]')).toBeTruthy()
        expect(after.querySelector('[data-spot="operating"]')).toBeTruthy()
        for(const k of ['cx','cy','x','y']){
          expect(before.querySelector('[data-mark]')!.getAttribute(k)).toEqual(after.querySelector('[data-mark]')!.getAttribute(k))
        }
      }
    }
  })
}
