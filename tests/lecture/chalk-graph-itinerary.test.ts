import { expect,it } from 'vitest'
import type { Chalk, Revise } from '../../src/model/lecture/chalk/types.js'
import type { Step } from '../../src/model/lecture/types.js'
import { engine,conflict } from '../../src/model/lecture/chalk/graph.js'
import { counts,parseQuestion } from '../../src/model/lecture/chalk/graph-ask.js'
import { network } from '../../src/model/lecture/chalk/graph-data.js'
import { frames } from '../../src/model/lecture/chalk/graph-run.js'
import { revise } from '../../src/model/lecture/chalk/state.js'
import { graphItinerary } from '../../src/model/lecture/visual/graph-itinerary.js'
import { graphStart } from '../../src/model/lecture/visual/graph-start.js'

const source='从北苑到南湖有直达车，坐 23 分钟。从北苑到灯塔要 6 分钟，灯塔到云港 8 分钟，云港到南湖 4 分钟。就这四趟车，都只按给定的方向开，换车不花时间。怎么走用时最少？'
const map:Chalk={type:'chalk',id:'roads',domain:'graph',example:true,parts:[
  {kind:'vertex',id:'n',label:'北苑'},{kind:'vertex',id:'s',label:'南湖'},
  {kind:'vertex',id:'t',label:'灯塔'},{kind:'vertex',id:'p',label:'云港'},
  {kind:'edge',id:'express',from:'n',to:'s',weight:23},
  {kind:'edge',id:'x',from:'n',to:'t',weight:6},
  {kind:'edge',id:'y',from:'t',to:'p',weight:8},
  {kind:'edge',id:'z',from:'p',to:'s',weight:4},
  {kind:'walk',id:'trip',view:'graph',directed:true,algorithm:'none',unit:'分钟'},
]}
const question=(text=source)=>({id:'roads',context:'',text,zh:true})
const show=(step:Step,scene=map)=>graphItinerary(scene,step,source)
const intro:Step={say:'从北苑到南湖，一共有两条路——直达，或者经灯塔、云港换两次车。',
  do:{type:'write',id:'costs',text:'直达：北苑→南湖 **23** 分钟\n换乘：北苑→灯塔 6\n灯塔→云港 8\n云港→南湖 4'}}
const running:Step={say:'换车不花时间，所以总时间只需要把 6 + 8 + 4 加起来。',
  do:{type:'derive',id:'sum',lines:[{tex:'6+8=14',why:'北苑→灯塔→云港'},{tex:'14+4=18',why:'再加上云港→南湖'}]}}
const result:Step={say:'18 比 23 少 5 分钟。最少用时是 18 分钟，北苑到灯塔，换云港，再换南湖。',
  do:{type:'write',id:'path',text:'最少用时 18 分钟\n北苑→灯塔→云港→南湖\n$18 < 23$，少 5 分钟'}}
const trace=(focus:string[])=>({type:'revise',target:map.id,focus})
const apply=(scene:Chalk,edit:Revise|string|undefined):Chalk=>{
  if(!edit||typeof edit==='string')throw Error(edit??'no cue')
  const next=revise(scene,edit)
  if(!next.ok)throw Error(next.issues.join(','))
  return next.scene
}
it('distinguishes a complete supplied trip from a partial graph or an unrelated example',()=>{
  const parsed=parseQuestion(source)
  expect(parsed.error).toBeUndefined()
  expect(parsed.names).toHaveLength(4)
  expect(parsed.links.map(l=>l.weight)).toEqual([23,6,8,4])
  expect(parsed.links.every(l=>l.directed)).toBe(true)
  expect(engine.plan(question())?.steps.at(-1)?.say).toContain('18 分钟')
  expect(graphStart(map,undefined,source,'')).not.toHaveProperty('example')
  expect(map.example).toBe(true)
  const incomplete={...map,parts:map.parts.filter(p=>p.id!=='x')}
  expect(conflict(question(),incomplete)).toBeUndefined()
  expect(graphStart(incomplete,undefined,source,'')).toHaveProperty('example',true)
  for(const update of [{weight:5},{from:'p',to:'t'},{directed:false}]){
    const other={...map,parts:map.parts.map(p=>p.id==='y'?{...p,...update}:p)}
    expect(conflict(question(),other)).toBeTruthy()
    expect(graphStart(other,undefined,source,'')).toHaveProperty('example',true)
    expect(show(result,other)).toBeUndefined()
  }
  for(const bad of [source.replace('四趟','三趟'),source.replace('不花时间','需要 3 分钟'),source.replace('南湖 4','北苑 4'),source.replace('4 分钟','4 小时')]){
    expect(engine.plan(question(bad))?.why,bad).toBeTruthy()
    expect(graphStart(map,undefined,bad,'')).toHaveProperty('example',true)
  }
})
it('a dash introduces alternatives; route costs and partial sums focus only on existing arcs',()=>{
  const saved=structuredClone(map)
  expect(parseQuestion(intro.say,network(map)).links).toEqual([])
  expect(parseQuestion('甲——乙',network(map)).links).toHaveLength(1)
  expect(show(intro)).toEqual(trace(['express']))
  expect(show(running)).toEqual(trace(['x','y','z']))
  expect(show({say:'换乘时先把前两段用时相加，6 + 8 = 14 分钟。'})).toEqual(trace(['x','y']))
  expect(show(result)).toEqual(trace(['x','y','z']))
  for(const step of [intro,running,result])expect(apply(map,show(step)).parts).toEqual(map.parts)
  expect(map).toEqual(saved)
  for(const step of [
    {...intro,say:intro.say.replace('两条','三条')},
    {...intro,say:intro.say.replace('灯塔、云港','云港、灯塔')},
    {...result,say:result.say.replace('少 5','少 8')},
    {...result,say:result.say.replace('18 分钟','23 分钟')},
    {...running,say:running.say.replace('6 + 8','8 + 6')},
    {...running,say:running.say.replace('6 + 8 + 4','6 + 8 + 5')},
    {...result,do:{type:'write',id:'bad',text:'18 < 23，少 7 分钟。'}},
    {...result,do:{type:'write',id:'bad',text:'南湖→北苑 23 分钟'}},
    {...intro,do:{type:'write',id:'bad',text:'北苑→灯塔 23 分钟'}},
    {...result,do:{type:'write',id:'bad',text:'北苑→灯塔→云港→南湖 18 元'}},
  ] as Step[])expect(show(step),step.say).toBeTypeOf('string')
  for(const say of ['先猜哪条路最快。','把北苑到南湖的时间改成 15 分钟。','新增北苑到南湖的直达车。'])expect(show({...intro,say})).toBeUndefined()
  expect(show(result,{...map,guess:'哪条路？'})).toBeUndefined()
})
it('a real edit checks the old cost, keeps the other fares and recomputes the winner',()=>{
  const q='如果云港到南湖这段施工，从 4 分钟变成 11 分钟，其余几趟不变。从北苑到南湖最少要多少分钟？'
  const plan=(text:string)=>engine.plan({...question(text),previous:map})
  const p=plan(q)
  const edit=p?.steps[0]?.do
  if(edit?.type!=='revise')throw Error(p?.why??'no edit')
  const next=apply(map,edit)
  expect(network(next).edges.map(e=>e.weight)).toEqual([23,6,8,11])
  expect(p?.steps.at(-1)?.say).toContain('23 分钟')
  for(const s of [q.replace('4 分钟','6 分钟'),q.replace('云港到南湖','南湖到云港'),q.replace('11 分钟','11 秒')])
    expect(plan(s)?.why,s).toBeTruthy()
})

const topic='为什么 BFS 和 DFS 对同一批点，从同一个点出发，顺序却不一样？'
const tree:Chalk={type:'chalk',domain:'graph',id:'tree',at:0,example:true,parts:[
  ...['K','L','M','N','P'].map(id=>({kind:'vertex',id})),
  ...['KM','KL','LP','MN'].map(id=>({kind:'edge',id,from:id[0]!,to:id[1]!})),
  {kind:'walk',id:'w',algorithm:'bfs',start:'K',order:'asc',directed:false},
]}
const seq=(s:Step,c=tree)=>graphItinerary(c,s,topic)
const bfs:Step={say:'次序是 K、L、M、P、N。',do:{type:'table',id:'orders',rows:[
  ['次序','1','2','3','4','5'],['甲','K','L','M','P','N'],['乙','…','…','…','…','…']]}}
const dfs:Step={say:'另一串是 K、L、P、M、N。',do:{type:'fill',target:'orders',row:2,col:2,values:['K','L','P','M','N']}}
it('a shared origin is not a one-vertex count; each row matches its actual sorted traversal',()=>{
  expect(counts(topic).n).toBeUndefined()
  expect(counts('从同一个点出发，图有 5 个顶点和 4 条边。')).toEqual({n:5,m:4})
  expect(conflict(question(topic),tree)).toBeUndefined()
  expect(conflict(question(topic+' 图有 4 个顶点。'),tree)).toBeTruthy()
  expect(graphStart(tree,undefined,topic,'')).toHaveProperty('example',true)
  expect(seq({say:'一个点连着几个未访问的邻居时，按字母顺序处理。'})).toMatchObject({focus:['K']})
  const one=apply(tree,seq(bfs)),two=apply(one,seq(dfs,one))
  for(const [scene,order,algo] of [[one,'KLMPN','bfs'],[two,'KLPMN','dfs']] as const){
    const g=network(scene)
    expect(g.algorithm).toBe(algo)
    expect(g.order).toBe('asc')
    expect(g.edges).toEqual(network(tree).edges)
    expect(frames(g,true)[scene.at!]!.order.map(i=>g.vertices[i]!.name).join('')).toBe(order)
  }
  const taken='遍历顺序是 K→L→P→M→N。'
  expect(parseQuestion(taken,network(tree)).links).toEqual([])
  expect(engine.plan({...question(taken),previous:tree})).toBeUndefined()
  expect(seq({say:taken})).toMatchObject({set:[{id:'w',algorithm:'dfs'}]})
  expect(engine.plan({...question('再加一条边 L→M。'),previous:tree})?.steps[0]?.do).toMatchObject({type:'revise',add:[{from:'L',to:'M'}]})
  expect(seq({...bfs,say:'次序是 K、M、N、L、P。'})).toBeTypeOf('string')
  expect(seq({...dfs,say:'BFS 访问次序是 K、L、P、M、N。'})).toBeTypeOf('string')
  expect(seq({...dfs,say:'先猜哪两个点会换顺序。'})).toBeUndefined()
  expect(seq({...dfs,say:'删掉 K 到 M 这条边。'})).toBeUndefined()
})
