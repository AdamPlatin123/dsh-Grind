import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { View } from '../../src/client/lecture/chalk/chance.js'
import { engine, conflict } from '../../src/model/lecture/chalk/chance.js'
import { evaluate } from '../../src/model/lecture/chalk/chance-model.js'
import { exact } from '../../src/model/lecture/chalk/chance-mass.js'
import { chanceCounts } from '../../src/model/lecture/visual/chance-counts.js'
import type { Chalk, Inquiry } from '../../src/model/lecture/chalk/types.js'
import type { Step } from '../../src/model/lecture/types.js'

const prompt='仓库有620件货，其中60件不合格。仪器给48件不合格的报了警，还有32件合格的报过警。抽到一件报警的，真不合格的可能性有多大？我猜八成。'
const q=(text=prompt,previous?:Chalk):Inquiry=>({id:'task',text,context:'',zh:true,previous})
function scene(text=prompt){
  const c=engine.plan(q(text))?.steps[0]?.do
  if(c?.type!=='chalk')throw Error(text)
  return c
}
function render(c:Chalk,at:number,hidden=false){
  return renderToStaticMarkup(<View scene={{...c,at}} narrow zh hidden={hidden} predict={()=>{}}/>)
    .replace(/<style>[\s\S]*?<\/style>/g,'')
}
const quiz:Step={say:'这时概率是多少？',do:{type:'ask',question:'概率是多少？',options:['60%','80%'],answer:'60%'}}
const stage=(steps:Step[],index=0,prior?:Chalk)=>chanceCounts(q(prompt,prior),steps,index,()=> 'grid')
describe('题目给频数，先锁定要从哪一堆里取',()=>{
  it('takes the two individual margins from the same exact table without accepting the guessed rate',()=>{
    expect(engine.score(q())).toBe(4)
    const original=scene(),a=evaluate(original)
    expect(original.example).toBeFalsy()
    expect(scene('已知'+prompt).parts).toEqual(original.parts)
    expect(scene(prompt.replace('抽到一件报警的，真不合格的可能性有多大','报警的里面，不合格的比例是多少')).parts).toEqual(original.parts)
    expect(conflict(q(prompt.replace('八成','P(不合格|报警)=80%')),original)).toBeUndefined()
    expect(a.atoms.map(v=>exact(v.mass))).toEqual(['48','12','32','528'])
    expect([a.given?.name,exact(a.numer),exact(a.denom),exact(a.answer!)]).toEqual(['报警','48','80','3/5'])
    for(const [text,want] of [['已知不合格，报警的概率呢？','4/5'],['已知未报警，合格的概率是多少？','44/45'],['只看报警的，合格的比例呢？','2/5']]){
      const r=engine.plan(q(text,original))?.steps[0]?.do
      if(r?.type!=='revise')throw Error(text)
      const updated={...original,parts:original.parts.map(p=>({...p,...r.set?.find(e=>e.id===p.id)}))}
      expect(exact(evaluate(updated).answer!)).toBe(want)
    }
    expect(conflict(q(),{...original,parts:original.parts.map(p=>p.id==='r2'?{...p,counts:[31,529]}:p)})).toBeTruthy()
    expect(engine.plan({...q('条件概率'),context:prompt})?.steps[0]?.do).toMatchObject({parts:original.parts})
  })
  it('works with other named groups and four observed cells, without making up missing data',()=>{
    const groups='甲组有70张票，其中18张被选中。乙组有45张票，其中9张被选中。只看被选中的，来自甲组的概率是多少？'
    expect(exact(evaluate(scene(groups)).answer!)).toBe('2/3')
    const mail='12封垃圾邮件被拦截，3封垃圾邮件未被拦截，8封正常邮件被拦截，77封正常邮件未被拦截。已知被拦截，是垃圾邮件的概率？'
    expect(exact(evaluate(scene(mail)).answer!)).toBe('3/5')
    for(const bad of [prompt.replace('32件合格的报过警','32件也报过警'),prompt.replace('32件合格的报过警','一些合格的报过警'),prompt.replace('48件','68件'),
      prompt.replace('32件','-2件'),prompt.replace('620','500.2'),prompt.replace('32件','至少32件'),groups.replace('乙组有45张票，','')]){
      expect(engine.plan(q(bad))?.steps.length??0).toBe(0)
    }
    expect(evaluate(scene(prompt.replace('48件','0件').replace('32件','0件'))).issue).toBe('zero')
    expect(engine.score(q('流水线检测器报警两次，620件货应该怎么安排？'))).toBe(0)
    expect(engine.score(q(prompt+'不用画图。'))).toBe(0)
  })
  it('uses the original table and partial sums and corrects an unambiguous whole-column slip',()=>{
    const table:Step={say:'先列出两组。',do:{type:'table',id:'a',rows:[['','报警','小计'],['合格','32','560'],['不合格','48','60'],['合计','?','620']]}}
    const light:Step={say:'只看这一列里的所有报警件。',do:{type:'light',target:'a',col:2}}
    const steps:Step[]=[{say:'抽到一件报警的会怎样？'},table,{say:'你算的 48/60=80% 选的是不合格那一行。'},light,quiz]
    for(const [i,s] of steps.entries())expect(stage(steps,i)).toBe(s)
    expect(stage([table,{...light,do:{type:'light',target:'a',col:3}}],1)).toEqual(light)
    expect(typeof stage([{say:table.say,do:{type:'table',id:'a',rows:[['','报警'],['合格','48'],['不合格','32']]}}])).toBe('string')
  })
  it('supplies a missing picture, changes the highlighted denominator in place and masks answers until the reveal',()=>{
    const before:Step={say:'只看报警的这一列。'}
    const countQuiz:Step={say:'先算一算。',do:{type:'ask',question:'报警的一共是多少件？'}}
    expect(stage([before,countQuiz])).toMatchObject({do:{type:'chalk',at:1}})
    expect(render(scene(),1)).not.toContain('48 + 32')
    const first=stage([{say:'先看这批不合格的货。',do:{type:'write',id:'note',text:'从哪组里选？'}},quiz])
    if(!first||typeof first==='string'||first.beside?.type!=='chalk')throw Error('missing table')
    const c=first.beside
    const reversed=stage([{say:'把不合格的当分母，48/60=80%。'},quiz],0,c)
    expect(reversed).toMatchObject({do:{type:'revise',target:'grid',at:2,focus:['r1'],set:[{target:'c1',given:'r1'}]}})
    expect(render(c,2)).toContain('分母 · 报警 48 + 32 = 80')
    expect(render(c,2)).not.toContain('60%')
    expect(render(c,3,true)).not.toMatch(/60%|80%|ch-answer|48 \+ 32/)
    expect(render(c,3)).toContain('分母就换成 60')
    expect(stage([{say:'只看所有报警的，48/80=60%。'}],0,c)).toMatchObject({do:{type:'revise',target:'grid',at:3}})
    expect(typeof stage([{say:'所以48/80=60%。'},quiz],0,c)).toBe('string')
    expect(typeof stage([{say:'所以48/80=80%。'}],0,c)).toBe('string')
    expect(typeof stage([{say:'所以P(不合格|报警)=80%。'}],0,c)).toBe('string')
    expect(typeof stage([{say:'所以P(不合格|报警)=60%。'},quiz],0,c)).toBe('string')
  })
})
