import { expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { View } from '../../src/client/lecture/chalk/graph.js'
import { arrange, routes } from '../../src/client/lecture/chalk/graph-layout.js'
import { network } from '../../src/model/lecture/chalk/graph-data.js'
import { finding } from '../../src/model/lecture/chalk/graph-property.js'
import { engine } from '../../src/model/lecture/chalk/graph.js'
import { revise } from '../../src/model/lecture/chalk/state.js'
import { graphDegree } from '../../src/model/lecture/visual/graph-degree.js'
import type { Step } from '../../src/model/lecture/types.js'
import type { Chalk, Revise } from '../../src/model/lecture/chalk/types.js'

const base:Chalk={type:'chalk',id:'g',domain:'graph',parts:[
  ...['M','N','P'].map(id=>({id,kind:'vertex'})),
  {kind:'edge',id:'mn',from:'M',to:'N'},
  {kind:'edge',id:'np',from:'N',to:'P'},
  {kind:'walk',id:'show',directed:true,view:'graph',property:'degree'},
]}
const flip:Revise={type:'revise',target:'g',drop:['np'],add:[{kind:'edge',id:'pn',from:'P',to:'N'}]}
function apply(c:Chalk,patch:Revise){
  const result=revise(c,patch)
  if(!result.ok)throw Error(result.issues.join(','))
  return result.scene
}
const render=(scene:Chalk,hidden=false)=>renderToStaticMarkup(<View scene={scene} narrow zh hidden={hidden}/>)
it('counts directed edge ends separately and places the arrowhead at the new destination',()=>{
  const after=apply(base,flip)
  expect(render(base)).toContain('N，入度 1，出度 1')
  expect(render(after)).toContain('N，入度 2，出度 0')
  expect(render(after)).toContain('P，入度 0，出度 1')
  expect(render(after,true)).not.toMatch(/入度|出度/)
  expect(engine.study(after,true).facts.join(' ')).toContain('N 入度 2 出度 0')
  const g=network(after),box=arrange(g,304,undefined,34)
  expect(box.width).toBeLessThanOrEqual(304)
  for(const {e,route} of routes(g,box)){
    const [x,y]=route.head.split('L')[1]!.split(' ').map(Number)
    const distance=(i:number)=>Math.hypot(x!-box.seats[i]!.x,y!-box.seats[i]!.y)
    expect(distance(e.v)).toBeLessThan(distance(e.u))
  }
})
it('a loop counts once at each end, parallel arcs count separately and undirected degree stays intact',()=>{
  const loop=apply(base,{type:'revise',target:'g',add:[
    {kind:'edge',id:'aa',from:'M',to:'M'},{kind:'edge',id:'again',from:'M',to:'N'},
  ]})
  expect(finding(network(loop),true)?.degrees).toEqual([{into:1,out:3},{into:2,out:1},{into:1,out:0}])
  const undirected=apply(loop,{type:'revise',target:'g',set:[{id:'show',directed:false}]})
  expect(finding(network(undirected),true)?.badge).toEqual([4,3,1])
  expect(render(undirected)).toContain('M，度 4')
})
it('keeps partial totals unanswered, checks fills and follows a row by vertex name',()=>{
  const steps:Step[]=[
    {say:'先看每个点。',do:{type:'table',id:'t',rows:[['点','入度','出度'],['P','1','0'],['M','0','1'],['N','1','1'],['合计','?','?']]}},
    {say:'入度合计 1+0+1=2。',do:{type:'fill',target:'t',row:4,col:2,values:['2','2']}},
    {say:'这个点只进不出。',do:{type:'light',target:'t',row:1}},
  ]
  expect(graphDegree(base,steps,0,true)).toBe(steps[0])
  expect(graphDegree(base,steps,1,true)).toBe(steps[1])
  expect(graphDegree(base,steps,2,true)).toMatchObject({beside:{type:'revise',focus:['P']}})
  steps[0]!.say='N 进来 0 条，出去 1 条。'
  expect(typeof graphDegree(base,steps,0,true)).toBe('string')
  steps[1]!.say='1 + 0 + 1 = 3'
  expect(typeof graphDegree(base,steps,1,true)).toBe('string')
  steps[1]={say:'填上两列之和。',do:{type:'fill',target:'t',row:4,col:2,values:['2','3']}}
  expect(typeof graphDegree(base,steps,1,true)).toBe('string')
})
it('a recap does not flip the arrow twice or accept bad before/after values, deltas or sums',()=>{
  const after=apply(base,flip)
  const steps:Step[]=[
    {say:'现在反转 N 到 P 的箭头。',do:flip},
    {say:'比较两端。',do:{type:'table',id:'t',rows:[['点','原来入度','原来出度','现在入度','现在出度'],['N','1','1','2','0'],['P','1','0','0','1'],['合计','2','2','2','2']]}},
    {say:'出度这边，N 少了 1，P 多了 1。两列各自加起来还是 2。',do:{type:'write',id:'w',text:'反过来只是起点和终点对调，入度之和 = 出度之和 = 边数 2。'}},
  ]
  const at=(i:number)=>graphDegree(after,steps,i,true,base)
  expect(at(0)).toBeUndefined()
  expect(at(1)).toBe(steps[1])
  expect(at(2)).toBe(steps[2])
  expect(graphDegree(after,steps,1,true)).toBeUndefined()
  if(steps[1]?.do?.type!=='table')throw Error()
  for(const c of [1,3]){
    const row=steps[1].do.rows[1]!,old=row[c]!
    row[c]='9'
    expect(typeof at(1)).toBe('string')
    row[c]=old
  }
  const write=steps[2]!
  for(const say of ['出度这边，N 多了 1','两列各自加起来还是 3。','一条边贡献 2 次出度、1 次入度']){
    steps[2]={...write,say}
    expect(typeof at(2)).toBe('string')
  }
  steps[2]={...write,say:'再把这条边反向，加起来还一样吗？'}
  expect(at(2)).toBeUndefined()
})
