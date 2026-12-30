import { describe, expect, it } from 'vitest'
import { branch, bridge, bulbs, crossed, meters } from '../../tools/lessons/circuit/plans.js'
import type { Circuit, Schematic } from '../../src/model/circuit/plan.js'
import { measured, solveDC } from '../../src/model/circuit/solve.js'
import { ChalkSchema } from '../../src/model/lecture/chalk-schema.js'
import { inspect, revise } from '../../src/model/lecture/chalk/state.js'
import { whatIf } from '../../src/model/lecture/chalk/prepare.js'
import { liftSchematic, gridConflict } from '../../src/model/lecture/chalk/circuit-grid.js'
import { read, solve } from '../../src/model/lecture/chalk/circuit-solve.js'
import type { Chalk, Inquiry } from '../../src/model/lecture/chalk/types.js'

const question=(text='',previous?:Chalk):Inquiry=>({id:'fresh',zh:true,context:'',text,previous})
const grid=(circuit:Circuit,trace?:string):Schematic=>({type:'schematic',id:'dc',label:'接线',circuit,trace})
function lift(c:Circuit,t='',trace?:string){
  const raw=grid(c,trace)
  const before=JSON.stringify(raw)
  const next=liftSchematic(raw,question(t))
  expect(next,t).toBeDefined()
  expect(next).toMatchObject({id:raw.id,type:'chalk',domain:'circuit',title:raw.label})
  expect(ChalkSchema.safeParse(next).success).toBe(true)
  expect(inspect(next!).ok).toBe(true)
  expect(JSON.stringify(raw)).toBe(before)
  return next!
}
function pair(serial=true,first=2,second=4,value=6):Circuit{
  return {
    parts:[{id:'E',kind:'source',a:'A1',b:'A3',value},
      {id:'R1',kind:'resistor',a:'B1',b:serial?'B2':'B3',value:first},
      {id:'R2',kind:'resistor',a:serial?'B2':'D1',b:serial?'B3':'D3',value:second}],
    wires:serial?['A1-B1','A3-B3']:['A1-D1','A3-D3'],
    nodes:[{at:'B1',name:'P'},{at:'B3',name:'G'},...(serial?[{at:'B2',name:'M'}]:[])],
  }
}
function flip(c:Circuit,id:string){
  const p=c.parts.find(p=>p.id===id)!
  const a=p.a;p.a=p.b;p.b=a
  return c
}
function ask(current:Chalk,text:string){
  const result=whatIf(current,text,true)
  if(!result.ok)throw Error(result.why+' '+text)
  return result.state.scene
}

describe('grid to named DC circuit',()=>{
  it('keeps all six grid layouts and every signed measurement, including a reverse voltmeter',()=>{
    for(const c of [branch(),branch(false),bridge(),bridge(3),bulbs(),crossed(),meters(),meters(true)]){
      const before=solveDC(c)
      if(!before.ok)throw Error(before.issue[1])
      const n=lift(c)
      const after=solve(n)
      expect(after.net.target.id).toBe(c.find!.id)
      expect(after.net.quantity).toBe(c.find!.quantity)
      expect(read(after)).toBeCloseTo(measured(c,before)!,11)
      for(const p of c.parts){
        const b=after.branch.get(p.id)!
        expect(b.i).toBeCloseTo(before.part[p.id]!.amps,10)
        expect(b.v).toBeCloseTo(before.part[p.id]!.volts,10)
        expect(b.i*b.v).toBeCloseTo(before.part[p.id]!.watts,10)
      }
      for(const p of c.nodes??[])expect(after.potential.get(p.name)).toBeCloseTo(before.volts[p.at]!,11)
      expect(after.potential.get(after.net.ground)).toBe(0)
    }
    expect(read(solve(lift(meters(true))))).toBe(-4)
    const reversed=flip(meters(),'A1')
    reversed.find={id:'A1',quantity:'current'}
    expect(read(solve(lift(reversed)))).toBe(-1)
  })

  it('keeps the source and meter poles and never changes a passive sign to make an answer fit',()=>{
    const c=flip(pair(),'E')
    const source=lift(c)
    expect(source.parts[0]).toMatchObject({id:'E',a:'G',b:'P',value:6})
    expect(solve(source).branch.get('R1')!.i).toBeCloseTo(-1)
    c.find={id:'E',quantity:'current'}
    expect(read(solve(lift(c)))).toBeCloseTo(1)
    c.find={id:'E',quantity:'power'}
    expect(liftSchematic(grid(c),question())).toBeUndefined()
    c.find={id:'R1',quantity:'current'}
    expect(liftSchematic(grid(c),question())).toBeUndefined()
    expect(gridConflict(grid(c),question())).toBeUndefined()
    c.find={id:'R1',quantity:'power'}
    expect(read(solve(lift(c)))).toBeCloseTo(2)
  })

  it('collapses only real leads, keeps crossings separate, and does not merge a balanced bridge',()=>{
    const c=lift(crossed())
    expect(c.parts.find(p=>p.id==='R1')).toMatchObject({a:'B',b:'A'})
    expect(solve(c).potential.get('A')).toBeCloseTo(3)
    const d=lift(bridge())
    expect(d.parts.find(p=>p.id==='R5')).toMatchObject({a:'A',b:'B'})
    expect(solve(d).potential.get('A')).toBeCloseTo(4)
    expect(solve(d).potential.get('B')).toBeCloseTo(4)
    const moved=ask(d,'把 R4 改成 3Ω')
    expect(read(solve(moved))).toBeCloseTo(6/47)
    expect(read(solve(d))).toBe(0)
  })

  it('retains labels on the very same wire and distinct posts of a bypassed resistor',()=>{
    const d=branch()
    d.nodes!.push({at:'B1',name:'W1'},{at:'D1',name:'J1'})
    const a=lift(d)
    const s=solve(a)
    for(const id of ['W1','J1','A'])expect(s.potential.get(id)).toBeCloseTo(3)
    expect(s.net.edges.some(p=>p.kind==='wire'&&['W1','J1'].includes(p.id))).toBe(false)
    expect(s.net.edges.find(p=>p.id==='S')!.b).not.toBe('J1')
    expect(read(solve(ask(a,'断开开关S')))).toBeCloseTo(.75)
    const short=pair()
    short.wires!.push('B2-D2','D2-D3','D3-B3')
    const p=lift(short)
    expect(solve(p).branch.get('R2')!.v).toBe(0)
    expect(solve(p).branch.get('R1')!.i).toBeCloseTo(3)
    expect(p.parts.find(p=>p.id==='R2')).toMatchObject({a:'M',b:'G'})
  })

  it('preserves a part trace, protects a quiz, a KCL view and a malformed grid',()=>{
    expect(lift(branch(),'','S').focus).toEqual(['S'])
    expect(lift(branch(),'','path').focus).toEqual(['E'])
    const c=grid(branch())
    for(const raw of [{...c,guess:'先猜'},{...c,circuit:{...c.circuit,hide:'R1'}},
      ...['kcl-A','nodes','A','missing'].map(trace=>({...c,trace})),
      {...c,circuit:{...c.circuit,wires:['A1-C3']}}]){
      expect(liftSchematic(raw,question())).toBeUndefined()
      expect(gridConflict(raw,question())).toBeUndefined()
    }
    expect(liftSchematic(grid(crossed()),question('这两根导线在交叉处连通吗？'))).toBeUndefined()
    expect(liftSchematic(grid(crossed()),question('D2 是否接通？'))).toBeUndefined()
    expect(liftSchematic(grid(bulbs()),question('开关断开，哪盏灯会灭？'))).toBeUndefined()
  })
})

describe('original givens and subsequent student edits',()=>{
  it('names a requested reading only when the grid did not already mark a target',()=>{
    const p=lift(pair(),'6 V 电源，R1=2 Ω、R2=4 Ω 串联。求 R2 的电压。')
    expect(p.parts.find(p=>p.find)).toMatchObject({id:'R2',find:'voltage'})
    expect(read(solve(p))).toBe(4)
    expect(read(solve(lift(pair(),'A 6 V battery feeds 2 ohm and 4 ohm resistors in series. What is the voltage across R2?')))).toBe(4)
    expect(read(solve(lift({...meters(true),find:undefined},'电压表的读数是多少？')))).toBe(-4)
    expect(read(solve(lift(pair(),'电源 6V，2Ω 串 4Ω，求电阻 4Ω 的电压。')))).toBe(4)
    const t=lift(branch(),'求总电流。','R1')
    expect(t.focus).toEqual(['R1'])
    expect(t.parts.find(p=>p.find)).toMatchObject({id:'R3',find:'current'})
  })

  it('edits values, a pair of terminals and physical switch state through the real local classroom API',()=>{
    const c=branch(),before=JSON.stringify(c)
    const a=lift(c,'6 V 电源，2 Ω 串联（3 Ω 并联 6 Ω），求 6 Ω 支路的电流。')
    const saved=JSON.stringify(a)
    const open=ask(a,'断开 3Ω 支路，求 6Ω 支路的电流')
    expect(open.parts.filter(p=>p.kind==='switch')).toEqual([{id:'S',kind:'switch',a:'A',b:'J1',closed:false}])
    expect(read(solve(open))).toBeCloseTo(.75)
    expect(read(solve(ask(open,'重新闭合开关 S')))).toBeCloseTo(.5)
    expect(JSON.stringify(a)).toBe(saved)
    expect(JSON.stringify(c)).toBe(before)
    const b=lift(pair())
    expect(read(solve(ask(b,'把 R1 改为 8Ω')))).toBeCloseTo(.5)
    expect(read(solve(ask(b,'换成并联')))).toBeCloseTo(4.5)
    const swapped=ask(b,'把 R2 改接到 P 和 G 之间')
    expect(swapped.parts.find(p=>p.id==='R2')).toMatchObject({a:'P',b:'G'})
    expect(read(solve(swapped))).toBeCloseTo(1.5)
    const loop=revise(b,{set:[{id:'E',a:'G'}]})
    expect(loop.ok).toBe(false)
    expect(read(solve(b))).toBe(1)
  })

  it('keeps the ammeter on its own branch through a switch change and a resistance change',()=>{
    const d:Circuit={
      parts:[
        {id:'E',kind:'source',a:'A1',b:'A5',value:7.5},
        {id:'R9',kind:'resistor',a:'A1',b:'B1',value:500},
        {id:'A2',kind:'ammeter',a:'C1',b:'C2'},
        {id:'R7',kind:'resistor',a:'C2',b:'C5',value:2000},
        {id:'S8',kind:'switch',a:'E1',b:'E2',closed:true},
        {id:'R5',kind:'resistor',a:'E2',b:'E5',value:2000},
      ],
      wires:['B1-E1','A5-E5'],nodes:[{at:'C1',name:'Z'},{at:'C5',name:'K'}],
      find:{id:'A2',quantity:'current'},
    }
    const m=lift(d,'7.5V 电源，R9=500Ω，R7=2kΩ，R5=2kΩ，R9 串联 (R7 ∥ R5)，求 A2 示数。')
    expect(read(solve(m))).toBeCloseTo(.0025,12)
    expect(solve(m).branch.get('E')!.i).toBeCloseTo(-.005,12)
    const opened=ask(m,'断开开关 S8')
    expect(read(solve(opened))).toBeCloseTo(.003,12)
    expect(solve(opened).branch.get('R5')!.i).toBe(0)
    const shifted=ask(opened,'把 R7 换成 1 千欧')
    expect(read(solve(shifted))).toBeCloseTo(.005,12)
    expect(solve(shifted).net.target.id).toBe('A2')
    expect(read(solve(m))).toBeCloseTo(.0025,12)
  })

  it('distinguishes a changed branch from an unchanged diagram and recomputes in the original grid',()=>{
    const first=lift(branch())
    const q=question('断开3Ω支路，求6Ω支路的电流',first)
    expect(gridConflict(grid(branch()),q)).toContain('S')
    expect(gridConflict(grid(branch(false)),q)).toBeUndefined()
    expect(read(solve(liftSchematic(grid(branch(false)),q)!))).toBeCloseTo(.75)
    const move=question('把 R2 改接到 A 与 B 之间',first)
    expect(gridConflict(grid(branch()),move)).toContain('R2')
    const change=question('换成并联',lift(pair()))
    expect(gridConflict(grid(pair()),change)).toContain('串并联')
    expect(gridConflict(grid(pair(false)),change)).toBeUndefined()
  })

  it('does not mistake the meter connection or the last pair for the entire load network',()=>{
    const c=grid(meters(true))
    expect(gridConflict(c,question('电压表 V1 并联在 R1 两端'))).toContain('V1')
    expect(gridConflict(c,question('电压表 V1 并联在 R2 两端'))).toBeUndefined()
    expect(gridConflict(c,question('电流表串联在 R2 上'))).toBeUndefined()
    for(const text of ['2 Ω + (3 Ω ∥ 6 Ω)，电源 6 V','3Ω和6Ω并联，再串2Ω，电源6V',
      'R1=2Ω，R2=3Ω，R3=6Ω，R2和R3并联','6V，R1=2Ω在干路，R2=3Ω、R3=6Ω并联']){
      expect(gridConflict(grid(branch()),question(text)),text).toBeUndefined()
      expect(read(solve(lift(branch(),text)))).toBeCloseTo(.5)
    }
    expect(gridConflict(grid(branch()),question('3Ω + (2Ω ∥ 6Ω)，电源 6 V'))).toContain('串并联')
    const description='R1 和 R2 分别为 2 Ω、4 Ω，串联。'
    expect(gridConflict(grid(pair()),question(description))).toBeUndefined()
    expect(gridConflict(grid(pair(true,4,2)),question(description))).toContain('R1')
  })

  it('reports only supported numerical, polarity, switch and branch contradictions',()=>{
    for(const [c,text,id] of [
      [pair(),'电源电压为 600 mV，R1=2Ω 和 R2=4Ω 串联','E'],
      [pair(),'R1=0.002 MΩ, R2=4Ω, 电源6 V','R1'],
      [pair(),'电源正极接G，负极接P','E'],
      [pair(),'E(P,0)=6V, R1(P,0)=2Ω, R2(M,0)=4Ω','R1'],
      [pair(false),'R1 与 R2 串联','串并联'],
      [branch(),'开关 S 断开，R1=2Ω，R2=3Ω，R3=6Ω','开关'],
      [branch(),'6V 电源，2Ω并联6Ω，再串3Ω','串并联'],
      [branch(),'电源6V，R1=2Ω,R2=3Ω,R3=6Ω，R2 串 (R1 ∥ R3)，求总电流？','串并联'],
    ] as const){
      const q=question(text)
      expect(gridConflict(grid(c),q),text).toContain(id)
      expect(liftSchematic(grid(c),q),text).toBeUndefined()
    }
    for(const text of ['R1 的电压为2V，R2 两端4V。','电压表读数为4V。电源电压是多少？','串联还是并联？',
      'R1=2Ω，后面再接3Ω和6Ω','原先 R1=1 Ω，改成 2Ω','先打开再闭合','电阻的等效值为6Ω','R1和R2并联吗？','R1=3欧吗？','学生说电源电压9V，对吗？','上一次 R1 是 3Ω，这一次调成 2Ω。']){
      expect(gridConflict(grid(pair()),question(text)),text).toBeUndefined()
    }
    expect(gridConflict(grid(pair()),{...question('先看接线。'),context:'另一个例子，电源电压24V'})).toBeUndefined()
    const good=lift(pair(),'R1=0.002 kΩ，R2=4000mΩ，串联电路电源 6000 mV。')
    expect(read(solve(good))).toBe(1)
  })
})
