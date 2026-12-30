import { expect, it } from 'vitest'
import { layoutDiagram } from '../../src/model/lecture/layout.js'
import type { Step, DiagramAction } from '../../src/model/lecture/types.js'
import { pointerDiagram } from '../../src/model/lecture/visual/pointers.js'

const table=(rows:string[][],id='cells'):Step=>({say:'顺着 next 看。',do:{type:'table',id,rows}})
const fill=(row:number,col:number,...values:string[]):Step=>({say:'改掉这个指针。',do:{type:'fill',target:'cells',row,col,values}})
const cells=table([['结点','存的数据','next 指向'],['m4','竹苑','m2'],['m2','扶桑','m7'],['m7','月台','空']])
const light:Step={say:'回到原来的第二行。',do:{type:'light',target:'cells',row:2}}
const show=(step:Step,...past:Step[])=>pointerDiagram(step,past,'list')
const edges=(d:DiagramAction)=>d.edges.map(e=>e.from+'→'+e.to)

it('draws the actual chain with ids, labels and an explicit null from the first table',()=>{
  const d=show(cells)!
  expect(d.nodes.map(n=>n.label)).toEqual(['m4 竹苑','m2 扶桑','m7 月台'])
  expect(d.nodes[2]?.value).toBe('next = NULL')
  expect(edges(d)).toEqual(['m4→m2','m2→m7'])
  expect(d.edges.every(e=>e.label==='next')).toBe(true)
})

it('keeps the detached tail, without borrowing a new successor from speech or another diagram',()=>{
  const routes:Step={say:'两地之间有车。',do:{type:'diagram',id:'routes',nodes:[
    {id:'a',label:'松亭',col:0,row:0},{id:'b',label:'月台',col:1,row:0},
  ],edges:[{from:'a',to:'b',label:'直达'}]}}
  const edit={...fill(1,3,'松亭（扶桑没了）'),say:'后面接着月台。'}
  const d=show(edit,routes,cells)!
  const added=d.nodes.find(n=>n.label==='松亭')!
  expect(added.value).toBe('next 未给出')
  expect(edges(d)).toEqual(['m4→'+added.id,'m2→m7'])
  expect(d.nodes[0]?.col).not.toBe(d.nodes[1]?.col)
  const narrow=layoutDiagram(d,340)
  expect(narrow.width).toBeLessThanOrEqual(340)
  expect(narrow.edges).toHaveLength(2)
  expect(show(light,routes,cells,edit)).toEqual(d)
  expect(edges(show(cells)!)).toEqual(['m4→m2','m2→m7'])
})

it('resolves unique names and explicit ids, leaves repeated names and alternatives open',()=>{
  const same=fill(1,3,'月台')
  expect(edges(show(same,cells)!)).toEqual(['m4→m7','m2→m7'])
  const dup=fill(2,2,'月台','m7')
  expect(edges(show(same,cells,dup)!)).toEqual(['m2→m7'])
  expect(edges(show(fill(1,3,'m2'),cells,dup)!)).toEqual(['m4→m2','m2→m7'])
  for(const target of ['待定','待补充','未给出','或许是月台','扶桑或月台','扶桑和月台','m2(竹苑)','m2 → m7','?','']){
    const d=show(fill(1,3,target),cells)!
    expect(d.nodes).toHaveLength(3)
    expect(edges(d)).toEqual(['m2→m7'])
    expect(d.nodes[0]?.value).not.toBe('next = NULL')
  }
})

it('replays sequential edits, reuses an explicit id, and never assumes a replacement inherits a link',()=>{
  const first=fill(1,3,'m8 (晨雾)')
  const second=fill(2,3,'m8 (晨雾)')
  const d=show(second,cells,first)!
  expect(d.nodes.map(n=>n.label)).toEqual(['m4 竹苑','m2 扶桑','m7 月台','m8 晨雾'])
  expect(edges(d)).toEqual(['m4→m8','m2→m8'])
  expect(d.nodes[3]?.value).toBe('next 未给出')
  const undo=fill(1,3,'m2（扶桑）')
  expect(edges(show(light,cells,first,second,undo)!)).toEqual(['m4→m2','m2→m8'])
  expect(edges(show(fill(2,3,'NULL'),cells,first,second,undo)!)).toEqual(['m4→m2'])
  const reset=table([['id','next'],['r1','r2'],['r2','r3'],['r3','nil']])
  expect(edges(show(light,cells,first,reset)!)).toEqual(['r1→r2','r2→r3'])
})

it('supports reordered columns and cycles, and keeps numeric addresses visible',()=>{
  const cycle=table([['Next pointer','Address','Value'],['42','16','rose'],['90','42','fern'],['16','90','ivy']])
  const d=pointerDiagram(cycle,[],'loop',false)!
  expect(d.nodes.map(n=>n.label)).toEqual(['16 rose','42 fern','90 ivy'])
  expect(new Set(d.nodes.map(n=>n.row+':'+n.col)).size).toBe(3)
  expect(d.edges.map(e=>e.to)).toEqual([d.nodes[1]!.id,d.nodes[2]!.id,d.nodes[0]!.id])
  const short=table([['Node','next'],['p7 (bay)','p2'],['p2 hill','p1'],['p1(river)','NULL']])
  expect(edges(show(short)!)).toEqual(['p7→p2','p2→p1'])
})

it('ignores unrelated, missing, erased or malformed tables, and requires one next field',()=>{
  expect(show(light)).toBeUndefined()
  expect(show(light,cells,{say:'撤下。',do:{type:'cross',target:'cells'}})).toBeUndefined()
  expect(show(fill(0,3,'月台'),cells)).toBeUndefined()
  expect(show(fill(2,3,'月台','竹苑'),cells)).toBeUndefined()
  expect(show(fill(2,3,'m2'),table([['节点','next'],['m1','m2'],['m2','m3'],['m3','NULL']],'other'))).toBeUndefined()
  for(const headings of [['城市','线路','下一站'],['节点','名称','后继'],['节点','左','右'],['id','prev','next'],['node','next','next']]){
    expect(show(table([headings,['p','q','r'],['q','r','s'],['s','x','NULL']]))).toBeUndefined()
  }
  expect(show(table([['节点','next'],['p','q'],['p','q'],['q','空']]))).toBeUndefined()
})
