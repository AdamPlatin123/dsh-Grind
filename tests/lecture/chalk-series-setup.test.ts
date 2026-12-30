import {expect,it} from 'vitest'
import {solveDC} from '../../src/model/circuit/solve.js'
import type {Schematic} from '../../src/model/circuit/plan.js'
import {wrongWork} from '../../src/model/lecture/worked.js'
import {seriesSetup} from '../../src/model/lecture/visual/series-setup.js'
import type {Step} from '../../src/model/lecture/types.js'

const topic='标着 6 伏 3 瓦和 6 伏 6 瓦的两只灯泡串联接 9 伏理想电源，灯丝电阻不变，按实际功率判断亮度。'
const v={kind:'source' as const,id:'V1',value:9,a:'A1',b:'A4'}
const a={kind:'lamp' as const,id:'L1',value:12,a:'A1',b:'C1'}
const b={kind:'lamp' as const,id:'L2',value:6,a:'C1',b:'E1'}
const d:Schematic={type:'schematic',id:'light',label:'9 V 电源，两灯串联',circuit:{parts:[v,a,b],wires:['E1-E4','E4-A4']}}
const intro:Step={say:'两只灯泡串在同一个回路里。',do:{type:'write',id:'setup',text:'甲：6 V 3 W\n乙：6 V 6 W\n电源：9 V'}}
const mark:Step={say:'很容易以为乙更亮。',do:{type:'mark',target:'setup',snippet:'6 V 6 W',style:'highlight'}}
const words='两只灯分享 9 V，没有哪一只单独占着 6 V。'
function steps(diagram=d,say=words):Step[]{
  return [intro,{say:'正极出来先过甲、再过乙。电阻为 12 Ω 和 6 Ω。',do:diagram},mark,
    {say,do:{type:'ask',question:'哪只灯更亮？',options:['甲','乙','两只一样亮'],answer:'甲',
      replies:['按功率比较。','标签上的瓦数是 6 V 时的数，串起来就不是它了。','电流相同。','看实际功率。']}}]
}

it('brings the same schematic alongside the original givens, preserving highlights and the unrevealed quiz',()=>{
  const original=steps(),saved=JSON.stringify(original)
  const result=seriesSetup(topic,original)!
  expect(result.issue).toBeUndefined()
  const out=result.steps
  expect(out[0]?.do).toBe(intro.do)
  expect(out[0]?.beside).toBe(d)
  expect(out[1]?.do).toEqual({type:'show',target:'light'})
  expect(out[1]!.say).toContain('甲（L1）、再过乙（L2）')
  expect(out[2]).toBe(mark)
  expect(out[3]!.say).toContain('电阻占总电阻的比例')
  expect(out[3]!.say).not.toMatch(/更亮|甲|乙|3 V|0\.5/)
  const ask=out[3]!.do,was=original[3]!.do
  if(ask?.type!=='ask'||was?.type!=='ask')throw Error('missing question')
  expect(ask.options).toBe(was.options)
  expect(ask.question).toBe(was.question)
  expect(ask.answer).toBe(was.answer)
  expect(ask.replies![1]).toContain('按每只灯实际分到的电压核对功率')
  const s=solveDC(d.circuit)
  if(!s.ok)throw Error('invalid circuit')
  expect(s.part.L1).toMatchObject({volts:6,amps:.5,watts:3})
  expect(s.part.L2).toMatchObject({volts:3,amps:.5,watts:1.5})
  expect(wrongWork(out)).toEqual([])
  expect(JSON.stringify(original)).toBe(saved)
  expect(seriesSetup(topic,out)).toBeUndefined()
})

it('derives the lamps from other ratings and wire groups, even when parts and pins reverse',()=>{
  const q='两只定阻灯泡 4 V 2 W 和 8 V 4 W 串联接在 12 V 理想电源两端，按实际功率比较亮度。'
  const board={...d,label:'12 V 串联',circuit:{...d.circuit,parts:[{...b,value:16,a:b.b,b:b.a},{...v,value:12},{...a,value:8}]}}
  const part=(say:string):Step[]=>[{say:q,do:{type:'write',id:'given',text:'两只灯泡串联'}},
    {say:'电流走同一条路。',do:board},{say}]
  const read=(say:string)=>seriesSetup(q,part(say))!.steps[2]!.say
  expect(read('两盏灯都没分到 4 V。')).toContain('比例')
  expect(read('两灯的电压都是 8 伏。')).toContain('比例')
  expect(read('两灯电压一样。')).toContain('比例')
  expect(read('两只灯一样亮。')).toContain('实际功率')
  for(const say of ['两灯电流一样。','两只都没分到 6 V。','你猜两灯一样亮吗？','有人以为两只灯一样亮。'])
    expect(read(say)).toBe(say)
  expect(seriesSetup(q,part('两只灯一样。'))?.issue?.step).toBe(3)
})

it('refuses mismatched lamp order, false resistances, wrong supplies and valid parallel or open circuits',()=>{
  for(const circuit of [
    {...d.circuit,parts:[v,{...a,value:6},{...b,value:12}]},
    {...d.circuit,parts:[v,{...a,value:18},b]},
    {...d.circuit,parts:[{...v,value:12},a,b]},
    {parts:[v,{...a,a:'C1',b:'C4'},{...b,a:'E1',b:'E4'}],wires:['A1-E1','A4-E4']},
    {parts:[v,a,b]},
  ]){
    const original=steps({...d,circuit})
    const res=seriesSetup(topic,original)!
    expect(res.issue?.step).toBe(2)
    expect(res.steps).toEqual(original)
  }
  const original=steps()
  original[1]!.say='灯丝电阻 12 Ω 和 5 Ω。'
  expect(seriesSetup(topic,original)?.issue?.step).toBe(2)
  original[1]!.say='电流从正极出来先过乙再过甲。'
  expect(seriesSetup(topic,original)?.issue?.step).toBe(2)
  for(const q of [topic.replace('灯丝电阻不变','不能按定阻处理'),topic.replace('灯丝电阻不变','灯丝电阻随温度变化'),topic.replace('串联','并联'),'两只灯泡串联怎么比较？'])
    expect(seriesSetup(q,steps())).toBeUndefined()
  expect(seriesSetup(topic,steps({...d,guess:'先猜亮度。'}))).toBeUndefined()
  expect(seriesSetup(topic,[intro,mark,...steps().slice(1)])).toBeUndefined()
})
