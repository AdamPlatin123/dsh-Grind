import {renderToStaticMarkup} from 'react-dom/server'
import {describe,expect,it} from 'vitest'
import {models} from '../../src/model/lecture/labs/structureslab.js'
import {views} from '../../src/client/lecture/labs/structureslab.js'
import {examples} from '../../tools/lessons/labs/structureslab.js'
import {Position} from '../../src/client/lecture/labs/paper.js'
import {sameSet,undoSteps} from '../../src/model/lecture/labs/structureslab-undo.js'

describe('算法白板',()=>{
  for(const name of Object.keys(models) as (keyof typeof models)[]){
    it(`${name} · 只在揭晓后显示这一行的动作，讲解与回看共用状态`,()=>{
      const {spec,study,moments,cue}=models[name],Scene=views[name],forecast=study.forecast!
      const p=Object.fromEntries(spec.controls.map(c=>[c.key,c.initial]))
      expect(cue.test(spec.title)&&cue.test(spec.en)).toBe(true)
      const end=spec.duration(p),stops=moments(p,end),t=stops.find(s=>s.key===spec.predictAt)!.t
      const axis={...forecast.scale(p),unit:forecast.unit}
      expect(t).toBeGreaterThan(0)
      expect(new Set(stops.map(s=>s.key)).size).toBe(stops.length)
      expect(forecast.read(p,t)).toBeGreaterThanOrEqual(axis.min)
      expect(forecast.read(p,t)).toBeLessThanOrEqual(axis.max)
      for(const [compact,zh] of [[true,true],[false,false]] as const){
        const draw=(phase:'place'|'done',time:number)=>renderToStaticMarkup(<svg>
          <Position.Provider value={{phase,axis,label:forecast.en,timed:false,describe:String,set:()=>{}}}>
            <Scene name={name} uid="trace" compact={compact} p={p} t={time} zh={zh}/>
          </Position.Provider>
        </svg>)
        const before=draw('place',t),after=draw('done',t)
        expect(before).toBe(draw('place',0))
        expect(before).toContain('data-guess-axis')
        expect(before).not.toMatch(/data-answer|data-step=|data-instruction=/)
        expect(after).toContain('data-answer')
        expect(after.match(/data-active=/g)).toHaveLength(1)
        expect(before+after).not.toMatch(/NaN|Infinity|undefined/)
      }
      let q={...p}
      for(const [cn,en,where,key,update] of examples[name]!.lecture){
        q={...q,...update}
        const at=typeof where==='string'?moments(q,spec.duration(q)).find(m=>m.key===where)!.t:where!
        expect(at,cn).toBeLessThanOrEqual(spec.duration(q))
        const i=spec.focuses!.indexOf(key!)
        expect(i,en).toBeGreaterThanOrEqual(0)
        expect(spec.sample(q,at,true).metrics[i]!.value,cn).not.toBe('—')
      }
    })
  }

  it('并查集同根不入栈，按快照分别恢复父指针和大小',()=>{
    for(const keep of [0,1])for(const target of [0,1,2,3,4,5]){
      const frames=undoSteps({target,keep})
      const before=frames.find(f=>f.mark?.[0]==='push')!,after=frames.find(f=>f.mark?.[0]==='second')!
      const saved=frames.find(f=>f.mark?.[0]==='save')!,last=frames.at(-1)!
      expect(before.stack).toEqual([{child:2,root:0,size:2}])
      expect(before.parent).toEqual([0,0,2,2,4,4])
      expect(after.stack.length).toBe(target>=4?2:1)
      expect(after.sizes[0]).toBe(target>=4?6:4)
      expect(last.restored).toBe(after.stack.length-keep)
      expect(sameSet(last.parent)).toBe(Boolean(keep))
      expect(last).toMatchObject({parent:saved.parent,sizes:saved.sizes,stack:saved.stack})
    }
  })
})
