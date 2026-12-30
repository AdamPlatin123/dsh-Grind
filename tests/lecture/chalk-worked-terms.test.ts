import {expect,it} from 'vitest'
import {usedBefore} from '../../src/model/lecture/visual/introduced.js'
import {gridRecall} from '../../src/model/lecture/visual/grid-recall.js'
import type {Step} from '../../src/model/lecture/types.js'
import type {Schematic} from '../../src/model/circuit/plan.js'

function example(work:string,rule:string) {
  const steps:Step[]=[
    {say:'先从已知量算出结果。',do:{type:'derive',id:'work',lines:[{tex:work}]}},
    {say:'这就是关系式。',do:{type:'term',word:'关系式',def:'刚用的计算关系。',id:'law',tex:rule}},
  ]
  return usedBefore(steps,'关系式',2)
}
it('counts a literal substitution even if subscripts and typeset units separate the numbers',()=>{
  const rule='I=\\frac{U}{R}'
  expect(example('I_{x} = \\frac{9\\,\\mathrm{V}}{3\\,\\mathrm{k}\\Omega} = 3\\,\\mathrm{mA}',rule)).toBe(true)
  expect(example('I_2=8V/4Ω=2A',rule)).toBe(true)
  expect(example('F=4\\,\\mathrm{kg}\\cdot 3\\,\\mathrm{m/s}^2=12\\,\\mathrm{N}','F=ma')).toBe(true)
  for(const work of ['I=8/4=2','I=8V/4Ω=2mA','I=8Ω/4V=2A','I=8V/4Ω=2W',
    'I=8V/4Ω=3A','I=8V/0Ω=0A','I=8V*4Ω=32A','I=8V/4Ω','I=0V/0Ω=0A']){
    expect(example(work,rule),work).toBe(false)
  }
})
it('a named arrow needs an earlier path, two visible endpoints and the spoken direction',()=>{
  const scene:Step={say:'从起点出发，经过一次转弯。',do:{type:'scene',id:'s',parts:[
    {is:'shape',id:'a',x:20,y:25,text:'起点'},{is:'shape',id:'b',x:65,y:40,text:'终点'},
    {is:'line',id:'east',x:20,y:25,x2:65,y2:25,arrow:true},{is:'line',id:'down',x:65,y:25,x2:65,y2:40,arrow:true},
  ]}}
  const diagonal:Step={say:'从起点直指终点。',do:{type:'grow',target:'s',add:[
    {is:'line',id:'path',x:20,y:25,x2:65,y2:40,arrow:true},{is:'text',id:'tag',x:31,y:38,text:'位移'},
  ]}}
  const evidence=(s:Step)=>usedBefore([scene,s],'位移',2)
  expect(evidence(diagonal)).toBe(true)
  for(const say of ['我们来看看。','从终点到起点。','位移从起点直指终点。'])
    expect(evidence({...diagonal,say})).toBe(false)
  const bad=structuredClone(diagonal)
  if(bad.do?.type==='grow')bad.do.add![0]!.x2=54
  expect(evidence(bad)).toBe(false)
})
it('uses a verified branch of the existing network while a different voltage question is pending',()=>{
  const shown:Schematic={type:'schematic',id:'c',circuit:{parts:[
    {kind:'source',id:'V1',value:12,a:'A1',b:'A5'},
    {kind:'resistor',id:'R1',value:6,a:'C1',b:'C5'},
    {kind:'resistor',id:'R2',value:5,a:'E1',b:'E3'},
    {kind:'resistor',id:'R3',value:7,a:'E3',b:'E5'},
  ],wires:['A1-E1','A5-E5']}}
  const here=(say:string)=>gridRecall('12 V 电源两端并联两条支路。',[
    {say:'先看接法。',do:shown},{say,do:{type:'derive',id:'line',lines:[{tex:'12/6=2'}]}},
    {say:'另一支呢？',do:{type:'ask',question:'R2 上有多少伏？'}}
  ],1,shown,true)
  expect(here('先看 6 欧电阻，它两端是 12 伏，电流是 2 安。')).toMatchObject({
    beside:{type:'show',target:'c'},accent:{type:'rewire',trace:'R1',target:'c'}})
  expect(here('这只 6 欧电阻的电流是 3 安。')).toContain('R1')
  expect(here('如果新接入一只 6 欧电阻，电压变成了 8 V。')).toBeUndefined()
})
