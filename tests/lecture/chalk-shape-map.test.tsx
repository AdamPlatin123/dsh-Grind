// @vitest-environment jsdom
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { View } from '../../src/client/lecture/chalk/math.js'
import { engine } from '../../src/model/lecture/chalk/math.js'
import { mathState } from '../../src/model/lecture/chalk/math-state.js'
import { simulate } from '../../src/model/lecture/chalk/math-lesson.js'
import type { Inquiry, Chalk } from '../../src/model/lecture/chalk/types.js'
import type { Step } from '../../src/model/lecture/types.js'
import { shapeStage } from '../../src/model/lecture/visual/shape-map.js'

const q=(text:string,previous?:Chalk):Inquiry=>({text,previous,zh:true,context:'',id:'free'})
const task='三角形 DEF 的顶点是 D(-1,2)、E(4,2)、F(2,5)，每个点变为 (x-3y,y)，面积会变吗？'
const original:Chalk={type:'chalk',domain:'math',id:'tri',parts:[
  {id:'D',kind:'point',x:-1,y:2},{id:'E',kind:'point',x:4,y:2},{id:'F',kind:'point',x:2,y:5},
  {id:'boundary',kind:'polygon',points:['D','E','F']}
]}
const steps:Step[]=[
  {say:'先看原三角形的顶点。',do:{type:'write',id:'w',text:'把每个点变成 (x-3y,y)'}},
  {say:'原图的底边是 DE。',do:original},
  {say:'原来有多高？',do:{type:'derive',id:'h',lines:[{tex:'h=5-2'}]}},
  {say:'现在按规则移动每个顶点。',do:{type:'derive',id:'m',lines:[{tex:'D:(-1,2)\\mapsto(-7,2)'}]}}
]
function visible(scene:Chalk,hidden=false){
  const node=document.createElement('div')
  node.innerHTML=renderToStaticMarkup(<View scene={scene} zh narrow hidden={hidden}/>)
  return node.textContent+' '+[...node.querySelectorAll('[aria-label]')].map(el=>el.getAttribute('aria-label')).join(' ')
}
describe('Construct the source polygon, then apply the point map on that same board',()=>{
  it('keeps real names, uses the following board ID once and reveals no area or determinant',()=>{
    const stage=(i:number,prev?:Chalk)=>shapeStage(q(task,prev),steps,i,()=> 'auto') as Step
    const first=stage(0)
    expect(first.do).toEqual(steps[0]!.do)
    const scene=first.beside as Chalk
    expect(scene).toMatchObject({...original,focus:['D','E','F']})
    expect(stage(1,scene).do).toEqual({type:'show',target:'tri'})
    expect(stage(2,scene).beside).toEqual({type:'show',target:'tri'})
    expect(visible(scene)).not.toMatch(/面积|det|行列式|′/)
    const step=stage(3,scene)
    expect(step.do).toEqual(steps[3]!.do)
    if(step.beside?.type!=='revise')throw Error('Missing in-place transformation')
    expect(step.beside.target).toBe('tri')
    const moved=simulate(scene,step.beside)
    expect(engine.check(moved)).toEqual([])
    expect(mathState(moved,true).geo.at(-1)?.ps).toEqual([[-7,2],[-2,2],[-13,5]])
    expect(engine.study(moved,true).prediction).toBeUndefined()
    expect(visible(moved)).toContain('F′ (−13, 5)')
    expect(visible(moved)+' '+(engine.study(moved,true).caption??'')).not.toMatch(/面积|det|行列式/)
    expect(visible(moved,true)).not.toMatch(/′|面积|det|行列式|[−-]13/)
  })
  it('recognizes other points, nonsingular and singular maps, and edited coordinates',()=>{
    for(const [prompt,expected] of [
      ['点 P(-6,2) 按 (x,y) → ((x-y)/2,3x) 变换',[[-4,-18]]],
      ['Transform the quadrilateral A(0,0), B(2,0), C(2,1), D(0,1) by the matrix [[0,-1],[1,0]].',[[0,0],[0,2],[-1,2],[-1,0]]],
      ['顶点 J(2,-2)、K(4,0)、L(1,1) 逐个变成 (2x+y,4x+2y)',[[2,4],[8,16],[3,6]]],
      ['三角形 PQR 的坐标是 (0,0)、(2,0)、(1,3)。变换为 x′=x/2, y′=-y',[[0,0],[1,0],[0.5,-3]]]
    ] as const){
      const plan=engine.plan(q(prompt))
      expect(plan?.steps.length,prompt).toBeGreaterThan(1)
      const source=plan!.steps[0]!.do,apply=plan!.steps[1]!.do
      if(source.type!=='chalk'||apply.type!=='revise')throw Error(prompt)
      expect(source.parts.every(p=>p.kind==='point'||p.kind==='polygon')).toBe(true)
      const scene=simulate(source,apply)
      expect(mathState(scene,true).geo.at(-1)?.ps,prompt).toEqual(expected)
      const m=scene.parts.find(p=>p.kind==='matrix')!
      const edit=engine.plan(q('把矩阵改成 [[2,0],[0,1]]',scene))?.steps[0]?.do
      expect(edit).toMatchObject({type:'revise',target:scene.id,set:[{id:m.id,a:2,b:0,c:0,d:1}]})
    }
  })
  it('rejects ambiguous, nonlinear and translated rules and a different claimed image',()=>{
    for(const change of ['xy','x²','x+2','x/y','x-3y,y) 再变为 (y']){
      const prompt=task.replace('x-3y',change)
      expect(engine.plan(q(prompt))?.steps??[]).toHaveLength(0)
      expect(typeof shapeStage(q(prompt),steps,0,()=> 'a')).toBe('string')
    }
    const incorrect:Step={say:'现在代入。',do:{type:'derive',id:'x',lines:[{tex:'D:(-1,2)\\mapsto(5,2)'}]}}
    expect(typeof shapeStage(q(task,original),[incorrect],0,()=> 'a')).toBe('string')
    const swapped={...original,parts:original.parts.map(p=>p.id==='F'?{...p,x:6}:p)}
    expect(typeof shapeStage(q(task),[{say:'原三角形',do:swapped}],0,()=> 'a')).toBe('string')
    expect(shapeStage(q('不用画图，'+task),steps,0,()=> 'a')).toBeUndefined()
    const byName=engine.plan(q('四边形 ABCD 的点 C(2,2)、A(0,0)、B(2,0)、D(0,2) 变换为 (x+y,y)'))?.steps[0]?.do
    expect(byName?.type==='chalk'&&byName.parts.at(-1)?.points).toEqual(['A','B','C','D'])
    expect(shapeStage(q('两个向量 (3,2)、(2,-1) 的和'),steps,0,()=> 'a')).toBeUndefined()
  })
})
