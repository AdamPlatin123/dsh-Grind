import { expect, it } from 'vitest'
import { engine as algebra, conflict as systemConflict } from '../../src/model/lecture/chalk/algebra.js'
import { conflict } from '../../src/model/lecture/chalk/math-conflict.js'
import { geometryFor } from '../../src/model/lecture/chalk/math-geometry.js'
import type { Chalk } from '../../src/model/lecture/chalk/types.js'
import { checkSteps } from '../../src/model/lecture/check.js'
import { elementsOf } from '../../src/model/lecture/elements.js'
import type { LectureView, Step } from '../../src/model/lecture/types.js'
import { ensurePictures } from '../../src/model/lecture/visual/ensure.js'

const topic='点 (1,6) 到直线 y=-x+1 的距离怎么求？'
const drawing:Chalk={type:'chalk',id:'line',domain:'math',parts:[
  {id:'L',kind:'point',x:-4,y:5},{id:'R',kind:'point',x:2,y:-1},
  {id:'base',kind:'line',from:'R',to:'L',label:'y=1−x'},
  {id:'T',kind:'point',x:1,y:6},
]}
const steps:Step[]=[
  {say:'标出点 T 和直线。',do:drawing},
  {say:'作垂线，垂足是 (−2,3)。',do:{type:'revise',target:'line',add:[{id:'J',kind:'foot',point:'T',from:'L',to:'R'}]}},
  {say:'横向和纵向各走 3。',do:{type:'revise',target:'line',add:[{id:'TJ',kind:'segment',from:'T',to:'J'}]}},
  {say:'代入得 $1+6-1=6$。',do:{type:'write',id:'dist',text:'$\\sqrt{3^2+3^2}=\\sqrt{18}$，$6\\div\\sqrt2=3\\times\\sqrt2$'}},
]
function paint(source:string,part:Step[]) {
  const view={lecture:{locale:'zh',topic:source},segments:[]} as unknown as LectureView
  const check={kind:'lesson' as const,steps:part,onBoard:new Map(),checkTex:()=>null}
  const out=ensurePictures({view,kind:'lesson',title:'从已知条件出发',subject:[source],points:[],prior:[]},check)
  expect(checkSteps({...check,steps:out.steps})).toEqual([])
  return out
}

it('已有垂线图时，数字平方、根号和除法留在原笔板书上。垂足与线段均由坐标算出',()=>{
  const out=paint(topic,steps)
  expect(out.gaps).toEqual([])
  expect(out.issues).toEqual([])
  expect(out.steps.at(-1)?.do).toEqual(steps.at(-1)?.do)
  expect(out.steps.at(-1)?.beside?.type).not.toBe('chalk')
  const scene=elementsOf([{steps:out.steps}]).get('line')
  if(scene?.type!=='chalk')throw Error('Missing point-line construction')
  const geo=geometryFor(scene,true)
  expect(geo.find(o=>o.part.kind==='foot')?.ps).toEqual([[-2,3]])
  expect(geo.find(o=>o.part.kind==='segment')?.value).toBeCloseTo(3*Math.SQRT2,12)
})

it('独立数字等式中的 TeX 指令和公式外的点名不构成未知量',()=>{
  for(const text of ['三边有 $7^2+24^2=625$，$\\sqrt{625}=25$',
    'For AB, $6²+8²=100$, $\\sqrt{100}=10$.','代入得 4+5=9，\\frac{9}{3}=3']){
    expect(algebra.score({text,previous:drawing,context:topic,id:'a',zh:true})).toBe(0)
  }
})

it('无名点也核对位置和作垂线的对象。位置和直线方程以实际坐标为准',()=>{
  const query={text:topic,context:'',id:'q',zh:true}
  const shift=(id:string)=>({...drawing,parts:drawing.parts.map(p=>p.id===id?{...p,x:0}:p)})
  expect(conflict(query,drawing)).toBeUndefined()
  expect(conflict(query,shift('T'))).toContain('坐标')
  expect(conflict(query,shift('R'))).toContain('方程')
  const other={id:'H',kind:'foot',from:'L',to:'R',point:'R'}
  expect(conflict(query,{...drawing,parts:[...drawing.parts,other]})).toContain('坐标')
  expect(conflict(query,{...drawing,parts:[...drawing.parts,{...other,point:'T',to:'T'}]})).toContain('方程')
})

it('真有未知量的平方仍需保留，教师给出删幂的线性方程组不能顶替原题',()=>{
  const board:Chalk={type:'chalk',id:'linear',domain:'algebra',parts:[
    {kind:'equation',id:'first',text:'x+y=7'},{kind:'equation',id:'second',text:'x-y=3'},
  ]}
  const input=[{say:'准备消去第一列。',do:board}]
  for(const text of ['方程组 x²+y=7，x-y=3','解 $x^{2}+y=7$ 和 $x-y=3$']){
    const proposed=algebra.plan({text,context:'',id:'s',zh:true})
    expect(proposed?.steps).toEqual([])
    expect(proposed?.why).toContain('非线性')
    expect(paint(text,input).issues.some(i=>i.message.includes('非线性'))).toBe(true)
  }
  expect(paint('方程组 x+y=7，x-y=3',input).issues).toEqual([])
  const text='方程组 x+y=7，x-y=3。另有常数 (3\\times2)^2=36。可以消元吗？'
  expect(systemConflict({text,context:'',id:'a',zh:true},board)).toBeUndefined()
})
