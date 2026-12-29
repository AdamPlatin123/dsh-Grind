import {renderToStaticMarkup} from 'react-dom/server'
import {describe,expect,it} from 'vitest'
import {Position} from '../../src/client/lecture/labs/paper.js'
import {views} from '../../src/client/lecture/labs/signalguide.js'
import {models} from '../../src/model/lecture/labs/signalguide.js'
import {qualitative} from '../../src/model/lecture/labs/signalguide-guide.js'
import {examples} from '../../tools/lessons/labs/signalguide.js'

const name='signalguide'
function guide(mode:number,t:number,zh=true,compact=false){
  const Scene=views.signalguide
  return renderToStaticMarkup(<svg><Scene uid="s" name={name} p={{mode}} t={t} zh={zh} compact={compact}/></svg>)
}
describe('六种定性图只给接法与机理',()=>{
  it('只接受模式，单独首屏有图，不填元件参数或预测数值',()=>{
    const g=models.signalguide
    expect(g.spec.controls.map(c=>c.key)).toEqual(['mode'])
    expect(g.spec.controls[0]!.choices).toHaveLength(6)
    expect(g.study.forecast).toBeUndefined()
    for(let mode=0;mode<=5;mode++)for(const zh of [true,false])for(const compact of [true,false]){
      for(const t of [1,3,5]){
        const frame=guide(mode,t,zh,compact)
        expect(frame).toContain(zh?'示意':'Schematic')
        expect(frame).toContain('data-wiring')
        expect(frame).not.toMatch(/NaN|Infinity|undefined|\d\s*(kΩ|V\b|mA|Hz)/)
        const read=g.spec.sample({mode},t,zh)
        expect(read.metrics.every(m=>typeof m.value==='string')).toBe(true)
      }
    }
  })
  it('检查两种接法的正负端，反馈总回到相减端，扰动方向可反转',()=>{
    expect(guide(2,1)).toContain('data-source="via-rin-to-minus"')
    expect(guide(2,1)).toContain('data-plus="ground"')
    expect(guide(2,1)).toContain('data-current="to-output"')
    expect(guide(4,1)).toContain('data-plus="source"')
    expect(guide(4,1)).toContain('data-current="from-output"')
    for(const mode of [2,3,4])expect(guide(mode,5)).toContain('data-feedback="minus"')
    expect(guide(3,1)).toContain('data-sum="minus"')
    expect(qualitative(3,1,true).route).toContain('e ↓')
    expect(qualitative(3,5,false).route).toContain('e ↑')
  })
  it('反向漏电、理想半波截止、桥式换对和负载方向分开',()=>{
    expect(guide(0,5)).toContain('data-current="leakage"')
    expect(guide(1,5)).toContain('data-current="none"')
    expect(guide(1,1)).toContain('data-path="anode-to-cathode"')
    for(const [time,legs] of [[1,['1','2']],[3,[]],[5,['3','4']]] as const){
      const svg=guide(5,time)
      expect([...svg.matchAll(/data-leg="(\d)" data-live="true"/g)].map(m=>m[1])).toEqual(legs)
      expect(svg.includes('data-load="down"')).toBe(legs.length>0)
    }
  })
})

describe('定量课堂的题设和预测',()=>{
  for(const key of ['halfrect','invamp'] as const)it(key+' 预测前保留题设，游标、箭头和答案不提前透露结果',()=>{
    const g=models[key],Scene=views[key],q=g.study.forecast!,p=examples[key]!.p!
    const axis={...q.scale(p),unit:q.unit},end=g.spec.duration(p)
    const at=g.moments(p,end).find(m=>m.key===g.spec.predictAt)!.t
    for(const zh of [true,false])for(const compact of [true,false]){
      const draw=(phase:'place'|'done',t:number)=>renderToStaticMarkup(<svg>
        <Position.Provider value={{phase,axis,label:q.en,timed:false,describe:String,set:()=>{}}}>
          <Scene uid="s" name={key} t={t} compact={compact} zh={zh} p={p}/>
        </Position.Provider></svg>)
      const before=draw('place',0),after=draw('done',at)
      expect(before).toBe(draw('place',end))
      expect(before).toContain('data-guess-axis')
      expect(before).not.toMatch(/data-answer|data-path="anode-to-cathode"|data-current="to-output"|data-current="from-output"/)
      expect(after).toContain('data-answer')
      expect(before+after).not.toMatch(/NaN|Infinity|undefined/)
    }
  })
})
