import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { View } from '../../src/client/lecture/chalk/catalyst.js'
import { engine, conflict } from '../../src/model/lecture/chalk/catalyst.js'
import { solve, instant, frames, intervalChange } from '../../src/model/lecture/chalk/catalyst-state.js'
import { inspect, revise } from '../../src/model/lecture/chalk/state.js'
import { kineticStep } from '../../src/model/lecture/visual/kinetic-check.js'
import type { Chalk, ChalkViewProps, Revise } from '../../src/model/lecture/chalk/types.js'
import type { Step } from '../../src/model/lecture/types.js'

const pair:Chalk={type:'chalk',id:'duo',domain:'catalyst',parts:[
  {id:'pair',kind:'reaction',from:'X',to:'Y',kf:.35,kr:.15,unit:'s'},
]}
const addMix:Revise={type:'revise',target:'duo',add:[{id:'composition',kind:'mixture',of:'pair',initial:.1,time:0,unit:'s'}]}
const later=(time:number):Revise=>({type:'revise',target:'duo',set:[{id:'composition',time}]})
const addCat:Revise={type:'revise',target:'duo',add:[{id:'boost',kind:'catalyst',of:'pair',factor:3}]}
function next(s:Chalk,d:Revise){
  const out=revise(s,d)
  if(!out.ok)throw Error(out.issues.join('; '))
  return out.resolved
}
function draw(s:Chalk,opts:Partial<ChalkViewProps>={}){
  return renderToStaticMarkup(<View scene={s} narrow zh hidden={false} {...opts}/>)
}
const zero=next(pair,addMix),two=next(zero,later(2)),four=next(two,later(4))
const opts={edit:()=>{},predict:()=>{}}
const inquiry=(text:string,previous?:Chalk)=>({id:'duo',context:'',text,previous,zh:true})
function corrected(step:Step,s=two,prev:Chalk[]=[zero]){
  const r=kineticStep(step,s,prev)
  if(!r||'why' in r)throw Error(r?.why??'Expected a checked step')
  return r.step
}

describe('a reversible reaction is meaningful before a catalyst is added',()=>{
  it('starts from the two real rates, adds composition then the exact duration, and preserves the initial state',()=>{
    expect(inspect(pair).ok).toBe(true)
    expect(solve(pair)).toMatchObject({end:0,focus:'pair'})
    expect(solve(pair).cat).toBeUndefined()
    expect(solve(pair).eq).toBeCloseTo(.7)
    expect(solve(zero).now!.regular.b).toBe(.1)
    expect(solve(zero).end).toBe(0)
    expect(solve(two).now!.regular.b).toBeCloseTo(.7-.6/Math.E,13)
    expect(solve(four).now!.regular.b).toBeCloseTo(.7-.6/Math.E**2,13)
    expect(solve(four).end).toBe(frames)
    expect(solve(four).now!.faster).toBeUndefined()
    expect(solve({...four,at:frames/2}).now).toEqual(solve(two).now)
    expect(solve({...four,at:0}).now).toEqual(solve(zero).now)
    expect(solve(JSON.parse(JSON.stringify(four)) as Chalk)).toEqual(solve(four))
    expect(solve(pair).now).toBeUndefined()
  })
  it('distinguishes an equilibrium mixture from a late finite frame, with signed changes and explicit units',()=>{
    const reverse=next(four,{...later(4),set:[{id:'composition',initial:.9}]})
    expect(intervalChange(solve(reverse),0,4)).toBeCloseTo(-.2*(1-Math.exp(-2)),13)
    const equilibrium=next(four,{...later(4),set:[{id:'composition',initial:.7}]})
    expect(intervalChange(solve(equilibrium),0,4)).toBe(0)
    expect(solve(equilibrium).now!.regular.forward).toBeCloseTo(.105,14)
    expect(solve(equilibrium).now!.regular.reverse).toBeCloseTo(.105,14)
    const minutes=next(four,{...later(4),set:[{id:'composition',time:4/60,unit:'min'}]})
    expect(intervalChange(solve(minutes),0,4/60)).toBeCloseTo(intervalChange(solve(four),0,4),13)
    const late=solve(next(four,later(200)))
    expect(intervalChange(late,198,200)).toBeGreaterThan(0)
    expect(()=>intervalChange(late,200,201)).toThrow()
  })
  it('uses a single course until an explicit common multiplier is supplied',()=>{
    const implicit=next(four,{...addCat,add:[{id:'boost',kind:'catalyst',of:'pair'}]})
    expect(solve(implicit).now?.faster).toBeUndefined()
    const compare=next(four,addCat)
    expect(solve(compare).now!.regular).toEqual(solve(four).now!.regular)
    expect(solve(compare).now!.faster).toEqual(instant(solve(compare),4)!.faster)
    expect(solve(compare).now!.faster!.b).toBeCloseTo(instant(solve(four),12)!.regular.b)
    expect(solve(compare).eq).toBe(solve(four).eq)
    const undo=next(compare,{type:'revise',target:'duo',drop:['boost']})
    expect(solve(undo)).toEqual(solve(four))
    expect(revise(four,{...addCat,add:[{...addCat.add![0]!,factor:.7}]}).ok).toBe(false)
    expect(revise(pair,{...addCat,add:[{id:'levels',kind:'profile',of:'pair',left:0,right:-1,peak:4,via:2,unit:'kJ/mol'}]}).ok).toBe(false)
  })
  it('draws a named pair, single curve and ongoing fluxes without a second path or a leaked prediction',()=>{
    for(const s of [pair,zero,two,four]){
      const html=draw(s)
      expect(html).toContain('data-kinetics="baseline"')
      expect(html).not.toMatch(/NaN|Infinity|undefined|katex-error|势垒|催化|共同倍数|反应进程|加速|两组/)
      expect(html).toContain('data-chalk-id="pair"')
      const info=engine.study(s,true)
      expect([info.caption,...info.facts].join(' ')).not.toMatch(/催化|倍数|加速|两组/)
    }
    expect(draw(pair)).not.toContain('产物占比随时间')
    expect(draw(zero)).toContain('当前和平衡时')
    expect(draw(four)).toContain('产物占比随时间')
    expect(draw(four)).toContain('katex')
    expect(draw(four,opts)).toContain('沿时间轴移动')
    expect(draw(four,{narrow:false,zh:false})).toContain('Forward and reverse fluxes now')
    expect(draw(next(four,addCat))).toContain('催化后')
    const pre=draw(four,{...opts,hidden:true,guess:23})
    expect(pre).toContain('你的预测')
    expect(pre.match(/role="slider"/g)).toHaveLength(1)
    expect(pre).not.toMatch(/61\.879|70%|katex|平衡|当前|催化|调节|K ≈/)
    expect(engine.study(four,true).prediction!.value).toBeCloseTo((.7-.6/Math.E**2)*100)
    expect(draw(four,{guess:23})).toContain('你的预测')
  })
  it('declines missing identities or units and computes no time series from just K',()=>{
    const partial=next(pair,{...addMix,add:[{id:'composition',kind:'mixture',of:'pair',initial:.8}]})
    expect(solve(partial).now).toBeUndefined()
    expect(draw(partial)).not.toContain('产物占比随时间')
    const onlyK:Chalk={...four,parts:[{id:'pair',kind:'reaction',from:'X',to:'Y',K:3},four.parts[1]!]}
    expect(solve(onlyK).eq).toBe(.75)
    expect(solve(onlyK).now).toBeUndefined()
    expect(inspect({...four,parts:[{...four.parts[0]!,unit:undefined},four.parts[1]!]}).ok).toBe(false)
    expect(revise(four,{...later(0),set:[{id:'composition',of:'absent'}]}).ok).toBe(false)
    expect(revise(four,{...later(0),set:[{id:'composition',initial:-1}]}).ok).toBe(false)
  })
  it('can take a bare original problem, a later catalyst and removal on the same board',()=>{
    const q=inquiry('可逆一级反应 X ⇌ Y，kf=0.35/s，kr=0.15/s，起初 Y 占 10%，先不加催化剂，4 秒后 Y 占多少？')
    const answer=engine.plan(q)!
    const draw=answer.steps[0]!.do
    if(draw.type!=='chalk')throw Error(answer.why)
    expect(solve(draw).cat).toBeUndefined()
    expect(solve(draw).final!.regular.b).toBeCloseTo(.7-.6/Math.E**2)
    expect(conflict(q,draw)).toBeUndefined()
    expect(conflict(q,next(four,addCat))).toContain('没有催化条件')
    expect(conflict(inquiry('为什么催化剂不改变平衡？'),{...pair,example:true})).toBeUndefined()
    expect(conflict(inquiry('为什么催化剂不改变平衡？'),pair)).toBeTruthy()
    expect(conflict(inquiry('可逆一级反应 X ⇌ Y，kf=7/s，kr=4/s。'),{...pair,example:true})).toBeTruthy()
    const patch=engine.plan(inquiry('现在加催化剂，两个方向都变成原来的 3 倍。',draw))!.steps[0]!.do
    if(patch.type!=='revise')throw Error('no edit')
    const compare=next(draw,patch)
    expect(solve(compare).factor).toBe(3)
    const off=engine.plan(inquiry('去掉催化剂。',compare))!.steps[0]!.do
    if(off.type!=='revise')throw Error('no baseline')
    expect(solve(next(compare,off)).cat).toBeUndefined()
  })
})

describe('check the explanation against the same reaction and moments',()=>{
  it('distinguishes rate constants from discrete probabilities, and checks adjacent increases in percentage points',()=>{
    const a=corrected({say:'每个 X 每秒有 0.35 的机会变成 Y。',do:addMix},zero,[])
    expect(a.say).toMatch(/正逆速率常数/)
    expect(a.say).toContain('0.35')
    expect(a.say).not.toContain('0.35 的机会')
    const b=corrected({say:'到第 2 秒，Y 有 92%。',do:later(2)})
    expect(b.say).toContain('47.9')
    const c=corrected({say:'到第 4 秒，前 2 秒多了 5 个百分点，这 2 秒只多 3 个百分点。',do:later(4)},four,[zero,two])
    expect(c.say).toContain('37.93')
    expect(c.say).toContain('13.95')
    expect(c.say).not.toContain('5 个百分点，这')
    expect(c.do).toEqual(later(4))
  })
  it('does not calculate from a missing predecessor, changed rates, a conflicting time or hidden answer',()=>{
    const line={say:'前 2 秒涨了 5 个百分点，再过 2 秒涨 3 个。',do:later(4)}
    const why=(step:Step,s:Chalk,prev:Chalk[])=>expect(kineticStep(step,s,prev)).toHaveProperty('why')
    why(line,four,[])
    why(line,four,[zero,{...two,parts:[{...two.parts[0]!,kr:2},two.parts[1]!]}])
    why(line,{...four,guess:'结果呢？'},[zero,two])
    why({...line,say:'到第 9 秒，Y 占 10%。'},four,[zero,two])
    expect(kineticStep({...line,say:'先看右边的箭头。'},four)).toBeUndefined()
    expect(kineticStep({...line,say:'把时钟停在第 4 秒，现在看右边。'},four)).toBeUndefined()
    expect(kineticStep({...line,say:'平衡不代表反应停止。'},four)).toBeUndefined()
    why({...line,say:'持续抽走产物，反应就停止了。'},four,[zero,two])
    why({...line,say:'到第 4 秒，Y 有 35%。'},{...four,guess:'猜一下。'},[zero,two])
    expect(kineticStep({...line,say:'The reaction stops at 4 seconds.'},four,[zero,two],false)).toHaveProperty('step')
  })
  it('distinguishes a finite frame from equilibrium in questions and in all replies',()=>{
    const a=corrected({say:'到第 4 秒反应就停止了。',do:later(4)},four,[zero,two])
    expect(a.say).toContain('还在反应')
    const question:Step={say:'为什么反应停止了？',do:{type:'ask',question:'到第 4 秒 Y 为什么不动了？',point:3,
      options:['正逆速率相等','X 用完了','反应全部停止'],answer:'正逆速率相等',replies:['停止','停止','停止','停止']}}
    const b=corrected(question,four,[zero,two])
    if(b.do?.type!=='ask')throw Error('missing ask')
    expect(b.do.point).toBe(3)
    expect(b.do.answer).toBe(b.do.options![0])
    expect(b.do.replies).toHaveLength(4)
    expect(b.do.replies!.join('')).not.toContain('停止')
    expect(b.do.question).toContain('平衡')
  })
})
