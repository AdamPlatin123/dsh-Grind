import { describe, expect, it } from 'vitest'
import { engine,conflict } from '../../src/model/lecture/chalk/graph.js'
import { lineName,network } from '../../src/model/lecture/chalk/graph-data.js'
import { substitute } from '../../src/model/lecture/chalk/graph-edit.js'
import { frames,pathText } from '../../src/model/lecture/chalk/graph-run.js'
import { declareVertices,statedEdges } from '../../src/model/lecture/visual/graph-board.js'
import type { Chalk,Inquiry,Revise } from '../../src/model/lecture/chalk/types.js'

const q=(text:string,previous?:Chalk,context=''):Inquiry=>({id:'demo',text,zh:true,context,previous})
function apply(scene:Chalk,step:Revise):Chalk{
  expect(step.target).toBe(scene.id)
  const kept=scene.parts.filter(p=>!step.drop?.includes(p.id)).map(p=>({...p,...step.set?.find(c=>c.id===p.id)}))
  return {...scene,parts:kept.concat(step.add??[]),vars:step.vars??scene.vars,at:step.at??scene.at,focus:step.focus??scene.focus,guess:undefined}
}
function teach(question:Inquiry){
  expect(engine.score(question)).toBeGreaterThan(1)
  const p=engine.plan(question)
  expect(p?.why).toBeUndefined()
  expect(p?.steps.length).toBeGreaterThan(0)
  let scene=question.previous
  for(const {do:d} of p!.steps){
    if(question.previous)expect(d.type).toBe('revise')
    scene=d.type==='chalk'?d:apply(scene!,d)
    expect(scene.example).not.toBe(true)
    expect(engine.check(substitute(scene))).toEqual([])
    expect(conflict(question,substitute(scene))).toBeUndefined()
  }
  return scene!
}
function edges(scene:Chalk){
  const g=network(substitute(scene))
  return g.edges.map(e=>lineName(g,e)+(e.weighted?' '+e.weight:''))
}
function route(scene:Chalk){
  const g=network(substitute(scene))
  return pathText(g,frames(g,true).at(-1)!,true)
}
const garden='一组单向通道：百草园L2去飞石桥8、飞石桥81分别要 7 分钟、2 分钟，飞石桥81去飞石桥8要1分钟，飞石桥8去山房M3要4分钟，飞石桥81去山房M3要12分钟。从百草园L2到山房M3最快多久？'

describe('按中文口述搭路网',()=>{
  it('一段话中平行的目的地和耗时依次配对，站名末尾数字保留',()=>{
    const scene=teach(q(garden))
    expect(edges(scene)).toEqual(['百草园L2 → 飞石桥8 7','百草园L2 → 飞石桥81 2','飞石桥81 → 飞石桥8 1','飞石桥8 → 山房M3 4','飞石桥81 → 山房M3 12'])
    expect(route(scene)).toBe('百草园L2 → 飞石桥81 → 飞石桥8 → 山房M3 · 权重和 7 分钟')
  })
  it.each([
    ['实验楼K2去培训楼B、运动场4分别要 6 分钟、8 分钟。','实验楼K2','培训楼B','运动场4'],
    ['单向通道：出入口P21去灯塔9，戏台A，分别要 6 分钟，8 分钟。','出入口P21','灯塔9','戏台A'],
    ['各段只能单向通行。东区M3去礼堂2和北苑34分别需要6、8分钟。','东区M3','礼堂2','北苑34'],
    ['下面所有通道都是单向的：云海楼3去草木园A、游园B分别用时6分、8分。','云海楼3','草木园A','游园B'],
    ['单向通道：7号厅到旧楼W1、旧楼W10分别是6分钟和8分钟。','7号厅','旧楼W1','旧楼W10'],
  ])('两个地点相连的日常说法 %s',(s,origin,a,b)=>{
    const scene=teach(q(s!))
    expect(edges(scene)).toEqual([origin+' → '+a+' 6',origin+' → '+b+' 8'])
    expect(network(scene).unit).toBe('分钟')
  })
  it('单独问去程与回程不会偷偷多出一条通道',()=>{
    const scene=teach(q('学校有两条单向通道。东门S2去花园F3，需要3分钟。花园F3去石屋4，1分钟。从石屋4到东门S2最快要多久？'))
    expect(edges(scene)).toEqual(['东门S2 → 花园F3 3','花园F3 → 石屋4 1'])
    expect(route(scene)).not.toContain('权重和')
  })
  it('时间缺项、数量对不上、输入有歧义时不补猜测的边',()=>{
    for(const s of [
      '单向通道：云梯12去山脚南门、广场4分别要5分钟。',
      '单向通道：云梯12去山脚南门、广场4分别要5分钟、4分钟、6分钟。',
      '单向通道：云梯12去山脚南门或广场4要3分钟。',
      '单向通道：云梯12去山脚T13分钟。',
      '单向通道：云梯12去山脚南门、广场4分别要3分钟、7秒。',
      '单向通道：云梯12去山脚南门要4分钟。从云梯124去山脚南门最快多久？',
    ])expect(engine.plan(q(s))?.steps??[],s).toEqual([])
    for(const s of ['处理器A2去寄存器B和C分别要3秒和4秒。','复习单词A和B，分别要4分钟、2分钟。','去图书馆要7分钟。'])
      expect(engine.score(q(s))).toBeLessThan(2)
  })
  it('一次替换起点和终点，原边、单位、共享变量不变，最短路重算',()=>{
    const before=teach(q(garden))
    const edge=before.parts.find(p=>p.kind==='edge'&&p.weight===1)!
    edge.weight='$time'
    before.vars=[{name:'time',min:0,max:8,step:1,value:1}]
    const saved=JSON.stringify(before)
    const change=q('把飞石桥81去飞石桥8的单向通道改成从山房M3去百草园L2，时间保持原样。重新算最快要几分钟。',before)
    const scene=teach(change)
    expect(JSON.stringify(before)).toBe(saved)
    expect(scene.parts.find(p=>p.id===edge.id)).toMatchObject({from:'山房M3',to:'百草园L2',weight:'$time'})
    expect(scene.vars).toEqual(before.vars)
    expect(edges(scene)).toHaveLength(5)
    expect(route(scene)).toBe('百草园L2 → 飞石桥8 → 山房M3 · 权重和 11 分钟')
    expect(conflict(change,substitute(before))).toBeTruthy()
  })
  it('地名里的新和路不是编辑命令，明确改时间时只改目标边',()=>{
    const before=teach(q(garden))
    const changed=teach(q('将百草园L2到飞石桥8替换成新出口R4去中路9，不要改变耗时。',before))
    expect(edges(changed)[0]).toBe('新出口R4 → 中路9 7')
    expect(edges(changed).slice(1)).toEqual(edges(before).slice(1))
    const after=teach(q('把新出口R4去中路9改为中路9去百草园L2，时间改成4分钟。',changed))
    expect(edges(after)[0]).toBe('中路9 → 百草园L2 4')
  })
  it('拼错旧地点、并行边或自相矛盾时不替换',()=>{
    const before=teach(q(garden))
    for(const s of [
      '把百草园L22去飞石桥8换成飞石桥8去百草园L2，耗时不变。',
      '把飞石桥81去飞石桥8替换为百草园L2去飞石桥8，耗时不变。',
      '把飞石桥81去飞石桥8的4分钟通道换成山房M3去百草园L2，耗时不变。',
      '不要把百草园L2去飞石桥8改成山房M3去百草园L2。',
      '把百草园L2去飞石桥8换成山房M3去飞石桥8或者山房M3去百草园L2。',
    ])expect(engine.plan(q(s,before))?.steps??[],s).toEqual([])
  })
})

const intro='举个例子：白薇与叶枫是朋友，叶枫和旭阳相识，白薇旭阳并不认识。'
const topic=q('数据结构里的图')
const friends=['白薇 — 叶枫','叶枫 — 旭阳']
describe('口述熟人图',()=>{
  it('同句的肯定、否定分别处理，例子和学生给的条件分开',()=>{
    const seed=declareVertices(topic,intro)!
    expect(seed.example).toBe(true)
    expect(edges(seed)).toEqual(friends)
    const request=q(intro,undefined,topic.text)
    const supplied=teach(request)
    expect(edges(supplied)).toEqual(friends)
    expect(engine.plan(request)!.steps.map(s=>s.say).join('')).toContain('2 条边')
    const shortcut={kind:'edge',id:'shortcut',from:'白薇',to:'旭阳'}
    expect(conflict(request,{...supplied,parts:[...supplied.parts,shortcut]})).toBeTruthy()
    expect(statedEdges(supplied,'白薇和旭阳认识。')).toBeUndefined()
  })
  it('前瞻只排座位，老师说到对应关系时再补边，重复不会添第二条',()=>{
    const positions=declareVertices(topic,intro,true)!
    expect(network(positions).vertices.map(v=>v.name)).toEqual(['白薇','叶枫','旭阳'])
    expect(edges(positions)).toEqual([])
    const scene=apply(positions,statedEdges(positions,intro)!)
    expect(edges(scene)).toEqual(friends)
    expect(statedEdges(scene,intro)).toBeUndefined()
    expect(statedEdges(scene,'白薇和旭阳认识吗？')).toBeUndefined()
  })
  it('先摆人再说边，紧接着介绍新朋友能沿用旧图',()=>{
    const roster=declareVertices(topic,'让小洁、阿平和安安分别代表三个顶点。')!
    expect(network(roster).vertices.map(v=>v.name)).toEqual(['小洁','阿平','安安'])
    const one=apply(roster,statedEdges(roster,'小洁是阿平的朋友。')!)
    const next=apply(one,statedEdges(one,'阿平认识杜若，杜若与安安是好友，但安安和小洁没见过面。')!)
    expect(engine.check(next)).toEqual([])
    expect(edges(next)).toEqual(['小洁 — 阿平','阿平 — 杜若','杜若 — 安安'])
    expect(next.parts.slice(0,3)).toEqual(roster.parts.slice(0,3))
    expect(network(next).vertices[3]).toMatchObject({name:'杜若',x:expect.any(Number),y:expect.any(Number)})
  })
  it('副词和否定留在谓语里，不能接在人名末尾，也不补出第三条边',()=>{
    const spoken='小黎和阿诚是朋友、阿诚又认识晚晴，但小黎与晚晴互不认识。'
    const result=declareVertices(topic,spoken)!
    expect(network(result).vertices.map(v=>v.name)).toEqual(['小黎','阿诚','晚晴'])
    expect(edges(result)).toEqual(['小黎 — 阿诚','阿诚 — 晚晴'])
    expect(declareVertices(topic,'先认识图结构，顶点表示人，边表示两个人是朋友。')).toBeUndefined()
  })
  it('不根据可能、朋友的朋友、条件、代词、矛盾或单向关注推断边',()=>{
    const seed=declareVertices(topic,'先把宁安、寒雪、妙春当作三个顶点。')!
    for(const line of [
      '宁安和寒雪可能是朋友。','如果宁安认识寒雪，寒雪认识妙春。','宁安与寒雪是否是朋友？',
      '宁安认识寒雪，或者寒雪认识妙春。','宁安与寒雪是朋友，但寒雪不认识宁安。',
      '宁安原来和寒雪是朋友，但现在不认识了。','若宁安认识寒雪。',
      '宁安认识她。','宁安关注寒雪，寒雪是妙春的朋友。','朋友的朋友也是朋友吗？',
    ]){
      expect(declareVertices(topic,line),line).toBeUndefined()
      expect(statedEdges(seed,line),line).toBeUndefined()
    }
    expect(declareVertices(q('有向图'),intro)).toBeUndefined()
    expect(declareVertices(q('无向图，顶点为甲、乙、丙，边是甲-乙。'),intro)).toBeUndefined()
    expect(engine.score(q('宁安和寒雪相识。'))).toBeLessThan(2)
  })
})

import { routeCue } from '../../src/model/lecture/visual/route-cue.js'
import { sharedFriend } from '../../src/model/lecture/chalk/graph-people.js'
import { comparedRoute } from '../../src/model/lecture/chalk/graph-run.js'
import { arrange } from '../../src/client/lecture/chalk/graph-layout.js'

describe('把老师说的路线对回当前的图',()=>{
  it('地点状语不属于人名，共有朋友不能推出直接认识',()=>{
    const roster=declareVertices(topic,'举个例子，网球队里白薇和叶枫认识，叶枫和旭阳相识，白薇和旭阳还没见过。')!
    expect(edges(roster)).toEqual(friends)
    expect(sharedFriend('两人都有同一位朋友，他们就互相认识吗？')).toBe(true)
    expect(sharedFriend('小赵和小李都有共同的朋友，他们认识吗？')).toBe(false)
  })
  it('只标出实际可行的路线，不把另一路的长度当成最短距离',()=>{
    const s=teach(q('校内搬货走的都是单向通道。从仓库K到白楼B要 8 分钟，到杏园F要 3 分钟。从杏园F去白楼B、南台5，分别要 2 分钟、6 分钟。白楼B到广场P要 4 分钟，南台5到广场P要 2 分钟。仓库K到广场P最快多久？'))
    const g=network(s),last=frames(g,true).at(-1)!
    expect(last.distance[g.target]).toBe('9')
    const stop=routeCue({...s,at:0},'从仓库K直接到白楼B要 8 分钟，经杏园F只要 3 + 2 = 5 分钟。')!
    expect(stop.focus).toHaveLength(2)
    const alt=routeCue(s,'另一条经杏园F和南台5的路要 3 + 6 + 2 = 11 分钟。')!
    expect(comparedRoute(g,last,alt.focus!)?.total).toBe('11')
    expect(routeCue(s,'另一条经杏园F和南台5的路要 12 分钟。')).toBeUndefined()
    expect(routeCue(s,'另一条经南台5和杏园F的路要 11 分钟。')).toBeUndefined()
    const changed=teach(q('要是把杏园F到白楼B那条通道换成从仓库K直达南台5，用时不变，其他照旧，那这趟运到广场P最快要多久？',s))
    const now=network(changed)
    expect(frames(now,true).at(-1)!.distance[now.target]).toBe('4')
    expect(arrange(now,350).width).toBe(350)
  })
})
