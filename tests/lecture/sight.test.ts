import { expect, it } from 'vitest'
import { foldBoard } from '../../src/client/lecture/fold.js'
import { checkSteps, elementsOf } from '../../src/model/lecture/check.js'
import { orderBeats } from '../../src/model/lecture/order.js'
import { SegmentSchema, StepSchema } from '../../src/model/lecture/schema.js'
import { stepActions, type DiagramAction, type LectureView, type Schematic, type Segment, type Step } from '../../src/model/lecture/types.js'
import { ensurePictures } from '../../src/model/lecture/visual/ensure.js'
import { sameFn } from '../../src/model/lecture/visual/sight-plot.js'

const segment=(steps:Step[]):Segment=>SegmentSchema.parse({v:1,id:'s1',sessionId:'demo',seq:1,kind:'lesson',
  title:'原图',createdAt:'2026-12-25T00:00:00.000Z',steps})
function draw(topic:string, lesson:string|Step[], prior:Segment[]=[]){
  const view={lecture:{locale:'zh',topic},segments:prior} as unknown as LectureView
  const steps=typeof lesson==='string'?[{say:lesson,do:{type:'write' as const,id:'n',text:'题设'}}]:lesson
  const input={kind:'lesson' as const,steps,onBoard:elementsOf(prior),checkTex:()=>null}
  const result=ensurePictures({view,prior,subject:[topic],kind:'lesson',title:topic,points:[]},input)
  expect(checkSteps({...input,steps:result.steps}),topic).toEqual([])
  return {...result,pic:result.steps[0]!.beside??result.steps[0]!.do}
}
const graph:DiagramAction={id:'g',type:'diagram',nodes:['A','B','C'].map((label,col)=>({label,id:label,col,row:0})),
  edges:[{from:'A',to:'B'},{from:'B',to:'C'}]}
function edges(item:Step['do']){
  if(item?.type!=='diagram')throw Error('diagram missing')
  const names=new Map(item.nodes.map(n=>[n.id,n.label]))
  return item.edges.map(e=>names.get(e.from)+'→'+names.get(e.to)).sort()
}
it('把口述的边和屏上可读的节点对照，不能看内部编号、只看外形或把入边认成出边',()=>{
  const say='看这个节点 B，A 和 C 的箭头都指向它。'
  expect(edges(draw('图论',[{say,do:graph}]).pic)).toEqual(['A→B','C→B'])
  expect(edges(draw('图论','A 和 B 都指向 C，C 再指向 D。').pic)).toEqual(['A→C','B→C','C→D'])
  for(const s of ['链表 A → B → C，沿 next 走两步。','数据包从 A 发往 B，再从 B 传到 C。',
    'Look at this node B. There is an edge from A to B and an edge from B to C.']){
    expect(edges(draw('有向图',s).pic)).toEqual(['A→B','B→C'])
  }
  const hidden={...graph,nodes:graph.nodes.map(n=>({...n,label:'a'+n.col}))}
  expect(draw('有向图',[{say:'看这个节点 A。',do:hidden}]).gaps).toHaveLength(1)
  expect(draw('有向图','看这个节点 B，两条箭头都指向它。').gaps).toHaveLength(1)
})
it('只在条件完整时提早画同一图，之前的图可以调回，撤回的图不能回流',()=>{
  const say='A 指向 B，B 指向 C。'
  const steps=draw('图论',[{say,do:{type:'write',id:'note',text:'两条边'}},{say:'接着看。',do:graph}]).steps
  expect(steps[0]?.beside).toEqual(graph)
  expect(steps[1]?.do).toEqual({type:'show',target:'g'})
  const original=segment([{say,do:graph}])
  expect(draw('图论',say,[original]).pic).toEqual({type:'show',target:'g'})
  expect(draw('图论',say,[{...original,dropped:true}]).pic?.type).toBe('diagram')
})
const circuit:Schematic={id:'dc',type:'schematic',circuit:{parts:[
  {id:'V',kind:'source',value:6,a:'A1',b:'A2'},{id:'R1',kind:'resistor',value:2,a:'A1',b:'B1'},
  {id:'R2',kind:'resistor',value:4,a:'B1',b:'C1'}],wires:['C1-C2','C2-A2']}}
it('在原电路标出说到的那一个电阻，换元件不改电路，不能用电源电压冒充阻值',()=>{
  const good=draw('电路',[{say:'看这个电阻 R1。',do:circuit},{say:'再看这个电阻 R2，阻值为 4 Ω。'}])
  expect(good.steps[0]?.accent).toEqual({type:'rewire',target:'dc',trace:'R1'})
  expect(good.steps[1]).toMatchObject({do:{type:'show',target:'dc'},accent:{type:'rewire',target:'dc',trace:'R2'}})
  const result=draw('电路',[{say:'看这个电阻 R2，阻值为 6 Ω。',do:circuit}])
  expect(result.pic?.type).toBe('scene')
  expect(JSON.stringify(result.pic)).toContain('6 Ω')
  expect(draw('电路','看这个电阻 R2，两端的电压是 6 V。').gaps).toHaveLength(1)
  const split=draw('电路','看这个节点 A，流入的电流是 3 A，向右流出 1 A，向下流出 2 A。').pic
  expect(split?.type==='scene'&&split.parts.filter(p=>p.arrow)).toHaveLength(3)
  expect(draw('电路','看这个节点 A，流入 5 A，流出 1 A 和 2 A。').gaps).toHaveLength(1)
})
it('比较当前箭头方向、单位和大小，不能把转过的箭头当原箭头',()=>{
  const say='沿这个方向，力 F 水平向右，大小为 5 N。'
  const result=draw('力学',[{say,do:{type:'plane',id:'f',vectors:[{name:'F',x:-5,y:0}]}}])
  expect(result.pic).toMatchObject({type:'plane',vectors:[{name:'F',x:5,y:0,label:'F / N'}]})
  const prior=segment([...result.steps,{say:'转半周。',do:{type:'transform',target:'f',matrix:[-1,0,0,-1]}}])
  expect(draw('力学',say,[prior]).pic?.type).toBe('plane')
  expect(draw('力学','沿这个方向。').gaps).toHaveLength(1)
})
it('同心圆管只在材料上画剖线，不猜偏心孔的位置',()=>{
  const pic=draw('截面','观察这个横截面，外径 40 mm、内径 24 mm 的同心圆管，孔是空的。').pic
  if(pic?.type!=='scene')throw Error('no cross-section')
  const bore=pic.parts.find(p=>p.id==='bore')!
  expect(bore.r).toBe(15)
  const lines=pic.parts.filter(p=>/^h\d+$/.test(p.id))
  expect(lines.length).toBeGreaterThan(8)
  for(const l of lines) {
    const x=l.x!-bore.x!,y=l.y!-bore.y!,dx=l.x2!-l.x!,dy=l.y2!-l.y!
    const t=Math.max(0,Math.min(1,-(x*dx+y*dy)/(dx*dx+dy*dy)))
    expect(Math.hypot(x+dx*t,y+dy*t)).toBeGreaterThanOrEqual(bore.r! - 1e-8)
  }
  expect(draw('截面','看这个横截面，圆管外径 40 mm，内径 24 mm，孔偏心。').gaps).toHaveLength(1)
})
it('波形要看到两条边、时宽和电平。无标签的函数图不能顶替',()=>{
  const pic=draw('信号与系统','这个波形从 0 V 跳到 5 V，保持 2 ms 后又回到 0 V。').pic
  if(pic?.type!=='scene')throw Error('no waveform')
  expect(pic.parts.map(p=>p.text)).toEqual(expect.arrayContaining(['0 V','5 V','2 ms']))
  expect(draw('信号与系统',[{say:'看这个波形。',do:{id:'p',type:'plot',fn:'x^2',xMin:-2,xMax:2}}]).gaps).toHaveLength(1)
})
it('公式、原函数与阴影同拍到达屏幕，存取之后不丢。导师没有新增任意叠画的权限',()=>{
  const result=draw('定积分',[{say:'在 y = x² 下方，x 从 0 到 2，这块区域在曲线和横轴之间。',
    do:{type:'derive',id:'a',lines:[{tex:'S=\\int_0^2 x^2\\,dx'},{tex:'=\\frac{8}{3}'}]}}])
  const s=result.steps[0]!
  expect(stepActions(s).map(a=>a.type)).toEqual(['plot','derive','area'])
  expect(StepSchema.safeParse(s).success).toBe(false)
  const saved=segment(result.steps)
  const beats=orderBeats([saved],new Map(),new Set())
  const plot=foldBoard(beats)[0]!.items.find(a=>a.kind==='plot')
  expect(plot).toMatchObject({areas:[{beat:0,action:{from:0,to:2}}]})
  expect(()=>segment([{...s,accent:{type:'area',target:'other',from:0,to:1}}])).toThrow()
  expect(sameFn('2*3*x','23*x')).toBe(false)
  expect(draw('高数','在 y = 1/x 下方，x 从 -1 到 2，这块区域在曲线和横轴之间。').gaps).toHaveLength(1)
})
it('点要在曲线上，尾部要有阈值和方向，比较符号与题目一致',()=>{
  const p=draw('函数图像','在函数 y = x² 上标出点 P (2,4)。').steps[0]!
  expect(p.accent).toMatchObject({type:'point',x:2,name:'P',label:'P'})
  expect(draw('函数图像','在函数 y = x² 上标出点 P (2,5)。').gaps).toHaveLength(1)
  expect(draw('概率','画出标准正态分布在 Z ≤ 1 时的左尾区域。').steps[0]?.accent)
    .toMatchObject({type:'area',from:-4,to:1,label:'Z ≤ 1'})
  expect(draw('概率','正态分布的均值是 10，标准差是 2。横轴上 12 以右的面积就是超过 12 的概率。').steps[0]?.accent)
    .toMatchObject({type:'area',from:12,to:18,label:'X > 12'})
})
it('预告、空泛比喻、定义与明确不画时都不追加图',()=>{
  for(const say of ['先不画图，节点 A 指向 B。','先不用图，直接算这个定积分。','看这个方向是否值得研究。',
    '这个结构让文章开头更简洁。','今天先了解分布函数的定义。','电阻是表示导体对电流阻碍作用大小的物理量。']){
    const result=draw('图论',say)
    expect(result.required,say).toBe(false)
  }
})

it('按可见对象、数和单位核图。15 Ω 不能冒充 5 Ω，参考方向和量纲也要相符',()=>{
  const named=(text:string,force=false):Step=>{
    const lines=[{id:'wire',is:'line' as const,x:12,y:50,x2:80,y2:50,arrow:force}]
    if(!force)lines.push({id:'tail',is:'line',x:80,y:50,x2:92,y2:50,arrow:false})
    return {say:force?'沿这个方向，力 F 水平向右，大小为 5 N。':'看这个电阻 R1，阻值为 5 Ω。',
      do:{type:'scene',id:'s',parts:[...lines,{id:'key',is:'text',x:50,y:38,text}]}}
  }
  for(const text of ['R1 5 Ω','R1 0.005 kΩ'])expect(draw('电路',[named(text)]).pic).toEqual(named(text).do)
  for(const text of ['R1 15 Ω','R1 5 mΩ','R2 5 Ω']){
    const scene=draw('电路',[named(text)]).pic
    if(scene?.type!=='scene')throw Error(text)
    expect(scene.parts.map(p=>p.text)).toEqual(expect.arrayContaining(['R1','5 Ω']))
  }
  const good=named('F = 5.0 N',true)
  expect(draw('力学',[good]).pic).toEqual(good.do)
  for(const text of ['F 15 N','G 5 N','F 5 N/kg','F 5 cm'])
    expect(draw('力学',[named(text,true)]).pic).toMatchObject({type:'plane',vectors:[{x:5,y:0,name:'F'}]})
})

it('不用学生先说图论，结构关系本身就能决定图和边的方向',()=>{
  const a=draw('综合','A 指向 B，B 再指向 C。').pic
  expect(edges(a)).toEqual(['A→B','B→C'])
  const b=draw('综合','A、B 都指向 C，再由 C 指向 D。').pic
  expect(edges(b)).toEqual(['A→C','B→C','C→D'])
  const chain=draw('链表','看这条链表，A.next 指向 B，B.next 指向 C。').pic
  expect(edges(chain)).toEqual(['A→B','B→C'])
  if(chain?.type==='diagram')expect(chain.edges.map(e=>e.label)).toEqual(['next','next'])
  expect(draw('逻辑','逻辑蕴含 A → B → C。').pic?.type).not.toBe('diagram')
})
