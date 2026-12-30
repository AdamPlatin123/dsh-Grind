import {expect,it} from 'vitest'
import {usedBefore} from '../../src/model/lecture/visual/introduced.js'
import {orderBeats} from '../../src/model/lecture/order.js'
import type {Segment,Step} from '../../src/model/lecture/types.js'
import type {Chalk} from '../../src/model/lecture/chalk/types.js'
import {statedCoulomb} from '../../src/model/lecture/chalk/electric-input.js'
import {resistance as r,supplyPart as v} from '../../src/model/lecture/chalk/circuit-values.js'
import {solve} from '../../src/model/lecture/chalk/circuit-solve.js'
import {foldBoard} from '../../src/client/lecture/fold.js'
import {answeredPicture,alongside} from '../../src/client/lecture/chalk/answered.js'
import {withholdResult,previewOf} from '../../src/client/lecture/chalk/withheld.js'
import {splitLoad} from '../../src/client/lecture/chalk/current-change.js'
import {graphRepresentation} from '../../src/host/lecture/graph-representation.js'
import {recoverSketch} from '../../src/host/lecture/velocity-sketch.js'

const bank:Chalk={type:'chalk',domain:'circuit',id:'net',
  parts:[v(12),r(4,'RA','P','0'),r(6,'RB','0','P')]}
const ask='看图，先猜两条支路电流各是多少？'
function part(q:string,said:string,reply?:string|null,extra?:Chalk) {
  const steps:Step[]=[{say:said,do:bank}]
  if(extra)steps.push({say:'换个电源。',do:extra})
  steps.push({say:'注意两端。',do:{type:'write',id:'a',text:'两端相同'}},{say:q,do:{type:'ask',question:q}})
  const s:Segment={id:'s',sessionId:'test',title:'支路',createdAt:'2026',v:1,kind:'lesson',seq:0,reply,steps}
  const beats=orderBeats(reply===undefined?[s]:[s,{...s,id:'answer',seq:1,kind:'answer',anchor:'s:'+(steps.length-1),
    instant:true,steps:[{say:'看各自的电流。'}]}],new Map(),new Set())
  const groups=foldBoard(beats)
  return {beat:beats[0]!,items:groups[0]!.items,beats,after:answeredPicture(groups,1,beats)}
}
it('a reference to a drawing does not give permission to print the answer',()=>{
  const pending=part(ask,'你觉得总电流是 5 安吗？')
  expect(withholdResult(pending.beat,bank,undefined)).toBe(true)
  expect(previewOf(pending.beat,bank)).toBe('split')
  expect(previewOf(part(ask,'两支路的总电流为 5 A。').beat,bank)).toBe('total')
  expect(previewOf(part(ask,'总电流为 5 mA。').beat,bank)).toBe('split')
  expect(withholdResult(part('直接读出标出的两条支路电流。','').beat,bank,undefined)).toBe(false)
  expect(alongside(pending.items,2).map(i=>i.kind)).toEqual(['write','chalk','ask'])
  expect(pending.items.map(i=>i.kind)).toEqual(['chalk','write','ask'])
  expect(withholdResult(part(ask,'',null).beat,bank,undefined)).toBe(false)
})
it('after answering, never copy a different circuit or the old result of a hypothetical edit',()=>{
  const drawing=part(ask,'',null).after
  expect(drawing?.action.focus).toEqual(['V1','RA','RB'])
  expect(splitLoad(solve(drawing!.action))?.total).toBeCloseTo(5)
  expect(part('换成 12 Ω 的电阻后，两条支路电流各是多少？','',null).after).toBeUndefined()
  const other={...bank,id:'new',parts:[v(6),...bank.parts.slice(1)]}
  expect(part('第一张图的支路电流各是多少？','',null,other).after).toBeUndefined()
})

const belt='水平传送带匀速向右 6 m/s，木箱向左 2 m/s，质量 5 kg，动摩擦因数 0.3，g 取 10。'
function sketch(say=belt):Step[] {
  return [{say,do:{type:'chalk',id:'s',domain:'motion',parts:[
    {id:'floor',kind:'line',x:7,x2:95,y:42,y2:42},
    {id:'b',kind:'block',x:22,y:32,text:'木箱',note:'5 kg'},
    {id:'u',kind:'line',arrow:true,text:'带 6 m/s →',x:12,x2:80,y:55,y2:55},
    {id:'v',kind:'line',arrow:true,text:'木箱 2 m/s ←',x:72,x2:27,y:32,y2:32},
  ]}},{say:'方向得按地面来。',do:{type:'revise',target:'s',add:[{id:'n',kind:'text',text:'以地面为参照',x:50,y:60}],focus:['u','v']}}]
}
it('original ground speeds stay signed, drawn to scale and attached to a crate, never an atom',()=>{
  const steps=sketch(),[first,second]=recoverSketch(steps,belt)
  expect(first?.do?.type).toBe('scene')
  if(first?.do?.type!=='scene')return
  expect(second?.do?.type).toBe('grow')
  const items=first.do.parts
  expect(items.some(p=>p.is==='block')).toBe(false)
  const square=items.find(p=>p.is==='shape')!
  expect(square.y!+square.r!/Math.SQRT2).toBeCloseTo(items.find(p=>p.id==='floor')!.y!)
  const [u,w]=['u','v'].map(id=>items.find(p=>p.id===id)!)
  expect(u!.x).toBe(w!.x)
  expect((u!.x2!-u!.x!)/(w!.x2!-w!.x!)).toBeCloseTo(-3)
  expect(steps[0]?.do?.type).toBe('chalk')
})
it('reject a guess, changed inputs, a wrong direction or an unsupported setup, never turn them into a sketch',()=>{
  for(const q of [belt.replace('左','右'),belt.replace('5 kg','6 kg'),belt.replace('水平','倾斜'),belt.replace('向右','')]){
    const steps=sketch()
    expect(recoverSketch(steps,q)).toBe(steps)
  }
  const steps=sketch(),a=steps[0]!.do
  if(a?.type!=='chalk')throw Error()
  expect(recoverSketch([{say:belt,do:{...a,guess:'方向如何？'}}],belt)[0]!.do?.type).toBe('chalk')
  expect(recoverSketch([{say:belt,do:{...a,parts:a.parts.map(p=>p.id==='v'?{...p,x2:99}:p)}}],belt)[0]!.do?.type).toBe('chalk')
})
it('read the entire exponent next to TeX multiplication, including without a space',()=>{
  for(const t of ['k=9\\times10^9','k = 9 \\times 10^{9}','k=9×10^9'])expect(statedCoulomb(t)).toBe(9e9)
})

it('a named pair only counts after the current board has shown their actual connection',()=>{
  const start:Chalk={type:'chalk',id:'g',domain:'graph',example:true,
    parts:[{kind:'vertex',id:'u',label:'青石桥'},{kind:'vertex',id:'v',label:'北站'}]}
  const first:Step={say:'青石桥和北站是两个地方。',do:start}
  const connect:Step={say:'它们之间开通了直达车。',do:{type:'revise',target:'g',add:[{kind:'edge',id:'route',from:'u',to:'v'}]}}
  const remove:Step={say:'后来撤掉这趟车。',do:{type:'revise',target:'g',drop:['route']}}
  const end:Step={say:'书上把这两个地方称为顶点。'}
  const evidence=(...steps:Step[])=>usedBefore([...steps,end],'顶点',steps.length+1)
  expect(evidence(first)).toBe(false)
  expect(evidence(first,connect)).toBe(true)
  expect(evidence(first,connect,remove)).toBe(false)
  expect(evidence({...first,say:'这里有两个地方。'},connect)).toBe(false)
  expect(evidence({...first,do:{...start,guess:'下一站？'}},connect)).toBe(false)
})
it('the supply and the explanation must agree before the voltage-source name can be introduced',()=>{
  const end:Step={say:'电流变了，两端电压保持不变。',do:{type:'term',id:'t',word:'理想电压源',en:'ideal voltage source',def:'两端电压与负载电流无关。'}}
  const evidence=(say:string,step=end)=>usedBefore([{say,do:bank},step],'理想电压源',2)
  expect(evidence('电源两端量到 12 伏。')).toBe(true)
  expect(evidence('电源两端量到 120 毫伏。')).toBe(false)
  expect(evidence('电源两端量到 12 伏。',{...end,say:'给它起个名字。'})).toBe(false)
  expect(evidence('这里是 12 伏，但电源有内阻 2 欧。')).toBe(false)
})

it('a list of names and a list of neighbours are different, and only demonstrated links can support a correction',()=>{
  const graph:Chalk={type:'chalk',id:'g',domain:'graph',example:true,
    parts:['甲','乙','丙'].map((label,i)=>({kind:'vertex',id:'n'+i,label}))}
  const before:Step={say:'这里有三个社团。',do:graph}
  const connect:Step={say:'合作关系挂在甲名下不对，挂在乙名下也不对。',do:{type:'revise',target:'g',add:[{kind:'edge',id:'r',from:'n0',to:'n2'}]}}
  const args:Parameters<typeof graphRepresentation>[0]={kind:'lesson',
    card:{kind:'idea',want:'记录合作',stuck:'合作关系记在任何一方名下都不对。',because:'只能单独存成边。',words:[{word:'图',en:'graph',plain:'对象和连接',def:'顶点与边'}],try:'找一找。'},
    steps:[before,connect]}
  const fixed=graphRepresentation(args)
  expect(fixed.steps[1]!.say).toContain('「甲」下面就记「丙」')
  expect(fixed.card?.because).not.toContain('只能')
  expect(fixed.steps[1]!.do).toEqual(connect.do)
  for(const step of [{...connect,say:'是不是合作关系挂在甲名下不对，挂在乙名下也不对？'},
    {...connect,say:'这张名单没列出每个人合作过的社团。'}]){
    expect(graphRepresentation({...args,steps:[before,step]}).steps[1]).toEqual(step)
  }
  expect(graphRepresentation({...args,steps:[{...before,do:{...graph,guess:'哪些社团合作？'}},connect]}).steps[1]).toEqual(connect)
})
it('a scene can follow a later line of algebra only when it is explicitly shown alongside it',()=>{
  const steps:Step[]=[
    {say:'看方向。',do:{type:'scene',id:'sheet',parts:[{id:'v',is:'box',x:10,y:20}]}},
    {say:'列出条件。',do:{type:'write',id:'given',text:'2 m/s'}},
    {say:'用路程除以速度。',do:{type:'derive',id:'time',lines:[{tex:'t=4/2=2'}]},beside:{type:'show',target:'sheet'}}]
  const s:Segment={id:'s',sessionId:'test',title:'路程',createdAt:'2026',v:1,kind:'lesson',seq:0,steps}
  const beats=orderBeats([s],new Map(),new Set()),items=foldBoard(beats)[0]!.items
  expect(alongside(items,2,beats[2]).map(i=>i.kind)).toEqual(['write','scene','derive'])
  expect(alongside(items,2)).toBe(items)
})

it('a voltmeter can illustrate parallel terminals only when the named resistor has those same two pins',()=>{
  const draw:Chalk={type:'chalk',id:'divider',domain:'circuit',parts:[
    v(10),r(2000,'R1','P','M'),r(3000,'R2','M','0'),{id:'VM',kind:'voltmeter',a:'0',b:'M'}]}
  const describe=(a:Chalk,say:string)=>usedBefore([{say,do:a},{say:'这种接法叫并联。'}],'并联',2)
  const said='电压表跨接在 3 千欧电阻的两端。'
  expect(describe(draw,said)).toBe(true)
  expect(describe(draw,said.replace('3','2'))).toBe(false)
  expect(describe(draw,'这儿有一只电压表。')).toBe(false)
  expect(describe({...draw,guess:'表针怎样？'},said)).toBe(false)
})

it('meter prediction keeps the setup but not the reading or current arrows, until a reply',()=>{
  const model:Chalk={...bank,parts:[...bank.parts,{id:'meter',kind:'voltmeter',a:'P',b:'0'}]}
  const question='要算出表上的示数，先算哪一股电流？'
  const tip=part(question,'先看接法。').beat
  expect(withholdResult(tip,model,undefined)).toBe(true)
  expect(withholdResult(part(question,'先看接法。',null).beat,model,undefined)).toBe(false)
  expect(withholdResult(part('直接读出表上的示数。','接好线了。').beat,model,undefined)).toBe(false)
})
