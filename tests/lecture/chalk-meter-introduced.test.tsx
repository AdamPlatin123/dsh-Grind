// @vitest-environment jsdom
import {renderToStaticMarkup} from 'react-dom/server'
import {expect,it} from 'vitest'
import {usedBefore} from '../../src/model/lecture/visual/introduced.js'
import {checkTalk} from '../../src/model/lecture/talk.js'
import type {Chalk,Part} from '../../src/model/lecture/chalk/types.js'
import {resistance as r,supplyPart as v} from '../../src/model/lecture/chalk/circuit-values.js'
import {solve} from '../../src/model/lecture/chalk/circuit-solve.js'
import {orderBeats} from '../../src/model/lecture/order.js'
import type {Segment,Step} from '../../src/model/lecture/types.js'
import {foldBoard} from '../../src/client/lecture/fold.js'
import {answeredPicture} from '../../src/client/lecture/chalk/answered.js'
import {withholdResult} from '../../src/client/lecture/chalk/withheld.js'
import {View} from '../../src/client/lecture/chalk/circuit.js'

const bank:Chalk={type:'chalk',id:'d',domain:'circuit',parts:[v(15),r(3000,'R1','P','A'),r(6000,'R2','A','0')]}
const meter={kind:'voltmeter',id:'Vm',a:'A',b:'0'}
const shunt=r(6000,'Rm','A','0')
const explain='把电压表跨在 6 千欧两端。表里那 6 千欧的内阻，也跨在同一对点上，成了第二条路。'
const term:Step={say:'两条路接在同一对点上，电流分两路，这种接法叫并联。'}
function lesson(add:Part[]=[meter,shunt],say=explain,scene=bank):Step[]{
  return [{say:'理想电源内阻为 0 欧，两个电阻首尾相接。',do:scene},
    {say:'没接表时，6 千欧两端是 10 伏。'},
    {say,do:{type:'revise',target:scene.id,add}},term]
}
const early=(steps:Step[])=>checkTalk({kind:'lesson',before:[],steps,title:'接上表会怎样？',zh:true,
  card:{kind:'idea',want:'测电压',stuck:'表会影响电路',because:'多一条路',words:[
    {word:'并联',en:'parallel',plain:'两路在同一对点之间',def:'各支路电压相同'}],try:'换一只表。'}
}).some(issue=>issue.message.includes('"并联" is a new word'))

it('recognises the measured resistor separately from the finite voltmeter resistance',()=>{
  expect(early(lesson())).toBe(false)
  expect(usedBefore(lesson(),'并联',4)).toBe(true)
  expect(early(lesson([r(12000,'inner','ground','A'),meter],
    '把内阻为 12 千欧的电压表接在 6 千欧电阻的两端。'))).toBe(false)
  expect(early(lesson([meter,r(9000,'Ri','A','0')],
    'Connect the voltmeter across the 6 kΩ resistor. Its internal resistance is 9 kΩ.'))).toBe(false)
  const loaded={...bank,parts:[...bank.parts,meter,shunt]}
  expect(solve(bank).branch.get('R2')!.v).toBeCloseTo(10)
  expect(solve(loaded).branch.get('Vm')!.v).toBeCloseTo(7.5)
  expect(solve(loaded).branch.get('Vm')!.i).toBe(0)
  expect(solve(loaded).branch.get('Rm')!.i).toBeCloseTo(.00125)
})

it('refuses the wrong shunt, wrong load, missing parts, invisible or withdrawn evidence',()=>{
  const wrongPins={a:'P',b:'A'}
  for(const steps of [lesson([meter]),lesson([shunt]),lesson([meter,{...shunt,value:3000}]),
    lesson([{...meter,...wrongPins},shunt]),lesson([meter,{...shunt,...wrongPins}]),
    lesson([meter,shunt],explain.replace('6 千欧两端','3 千欧两端')),
    lesson([meter,shunt],'把 8 千欧的电压表跨在 6 千欧电阻两端。'),
    lesson([meter,shunt],'电压表没有跨在 6 千欧两端。'),
    lesson([meter,shunt],explain.replace('6 千欧的内阻','60 千欧的内阻')),
    lesson([meter,shunt],explain,{...bank,guess:'表接在哪儿？'}),
    [{say:explain},term],[term,...lesson()],
    [...lesson().slice(0,3),{say:'先拆掉表。',do:{type:'revise',target:'d',drop:['Vm']}} as Step,term]
  ])expect(usedBefore(steps,'并联',steps.indexOf(term)+1)).toBe(false)
  const broken={...bank,parts:[...bank.parts,shunt,{...meter,...wrongPins}]}
  expect(early([{say:explain+'电流分成两路。',do:broken},term])).toBe(true)
})

it('keeps the actual pins and resistors but withholds the loaded reading until the response',()=>{
  const loaded={...bank,parts:[...bank.parts,shunt,meter]}
  const question='电压表接上以后，从 A 到地这一整段的电阻是多少？'
  const run=(q:string,reply?:string|null)=>{
    const s:Segment={v:1,sessionId:'test',id:'s',seq:1,kind:'lesson',title:'电压表',createdAt:'2026',reply,
      steps:[...lesson(),{say:q,do:{type:'ask',question:q}}]}
    const instant:Segment={...s,id:'a',seq:2,anchor:'s:4',kind:'answer',instant:true,steps:[{say:'两条路合起来是 3 千欧。'}]}
    const beats=orderBeats(reply===undefined?[s]:[s,instant],new Map(),new Set())
    const after=answeredPicture(foldBoard(beats),1,beats)
    const hidden=withholdResult(beats[2],loaded,undefined)
    return renderToStaticMarkup(<View zh narrow scene={after?.action??loaded} hidden={hidden}/>)
  }
  for(const q of [question,'表应该怎么接？','What is the equivalent resistance?','表的读数是多少？']){
    const masked=run(q)
    expect(masked).toContain('data-chalk-id="Vm"')
    expect(masked).toContain('data-chalk-id="Rm"')
    expect(masked).toContain('6 kΩ')
    expect(masked).not.toMatch(/7\.5 V|data-current|1\.25 mA/)
  }
  expect(run('直接读出表上的示数。')).toContain('7.5 V')
  expect(run(question,'3 千欧')).toContain('7.5 V')
  expect(run(question,null)).toContain('7.5 V')
})

it('fits all three meter paths above the 390 px quiz without shrinking text or jumping on reveal',()=>{
  const draw=(parts:Part[],hidden:boolean)=>{
    const d=document.createElement('div')
    d.innerHTML=renderToStaticMarkup(<View zh narrow scene={{...bank,parts}} hidden={hidden}/>)
    const svg=d.querySelector('svg')!
    const width=Number(svg.getAttribute('width'))
    const height=Number(svg.getAttribute('height'))
    expect(width).toBe(307)
    expect(height*355/width).toBeLessThan(225)
    const positions=['R2','Rm','Vm'].map(id=>{
      const group=svg.querySelector('[data-chalk-id="'+id+'"]')!
      const y=Number(group.getAttribute('transform')!.match(/translate\(\S+ (\S+)\)/)![1])
      const label=group.querySelector(':scope > text')!
      expect(label.getAttribute('font-size')).toBe('14')
      expect(label.textContent).toBe(id==='Vm'?id:id+' · 6 kΩ')
      expect(y+Number(label.getAttribute('y'))-14).toBeGreaterThan(0)
      expect(y+22).toBeLessThan(height)
      return y
    })
    expect(Math.abs(positions[0]!-positions[1]!)).toBeGreaterThanOrEqual(44)
    expect(Math.abs(positions[1]!-positions[2]!)).toBeGreaterThanOrEqual(44)
    return [height,...positions]
  }
  for(const parts of [[...bank.parts,shunt,meter],[...bank.parts.slice(0,2),meter,shunt,bank.parts[2]!]]){
    expect(draw(parts,true)).toEqual(draw(parts,false))
  }
})
