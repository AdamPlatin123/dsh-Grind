import {it,expect} from 'vitest'
import {basisStage} from '../../src/model/lecture/visual/basis.js'
import {noteElement,type Element} from '../../src/model/lecture/elements.js'
import {checkSteps} from '../../src/model/lecture/check.js'
import type {PlaneAction,Step} from '../../src/model/lecture/types.js'

const source='我在学线性代数，矩阵 [[1,2],[0,1]] 到底把平面怎么了？'
const plane:PlaneAction={type:'plane',id:'axes',square:true,vectors:[{name:'e1',x:1,y:0},{name:'e2',x:0,y:1}]}
const setup:Step={say:'平面上的点都按同一规则移动。',do:{type:'write',id:'matrix',text:String.raw`$$A=\begin{pmatrix}1&2\\0&1\end{pmatrix}$$`}}
const columns:Step={say:'变换之后，第一列是 (1,0)，第二列是 (2,1)。',
  do:{type:'derive',id:'cols',lines:[
    {tex:String.raw`Ae_1=\begin{pmatrix}1\\0\end{pmatrix}`,why:'第一列'},
    {tex:String.raw`Ae_2=\begin{pmatrix}2\\1\end{pmatrix}`,why:'第二列'}]}}
const identity:Step={say:'任意一点都能写成两根基向量的线性组合。',
  do:{type:'write',id:'identity',text:String.raw`$(x,y)=x\,e_1+y\,e_2$，所以 $A(x,y)=x\,Ae_1+y\,Ae_2$。`}}
const ask:Step={say:'现在轮到你了。',do:{type:'ask',question:'单位方格变换后的第 4 个角在哪里？'}}
const known=new Map<string,Element>([[plane.id,plane]])
const fresh=()=>'mapped'

it('keeps the matrix and derivation, reuses its images for a linear identity and leaves the fourth corner unshown',()=>{
  const steps=[setup,{say:'单位方格和两支箭头。',do:plane},columns,identity,ask]
  const board=new Map<string,Element>()
  let latest=''
  for(let i=0;i<steps.length;i++){
    const step=basisStage(source,steps,i,board,latest,fresh)
    if(typeof step==='string')throw Error(step)
    if(step)steps[i]=step
    const action=steps[i]!.beside??steps[i]!.do
    noteElement(board,action)
    if(action?.type==='plane')latest=action.id
  }
  expect(steps[0]).toEqual(setup)
  expect(steps[2]!.do).toEqual(columns.do)
  const images=steps[2]!.beside
  if(images?.type!=='plane')throw Error('Expected basis images')
  expect(images.square).toBeFalsy()
  expect(images.vectors.map(({x,y})=>[x,y])).toEqual([[1,0],[2,1]])
  expect(images.vectors.every(v=>!v.combo&&!v.from)).toBe(true)
  expect(steps[3]).toEqual({...identity,beside:{type:'show',target:'mapped'}})
  expect(steps[4]).toEqual(ask)
  expect(checkSteps({kind:'lesson',steps:steps.slice(0,-1),onBoard:new Map(),checkTex:()=>null})).toEqual([])
})

it('uses the original row order, including signed, nonintegral and singular 2 × 2 matrices',()=>{
  const say='M e₁ 和 M e₂ 是变换后的两支基向量。'
  const given='矩阵 M = [[−1, 0.5],[3, −1.5]] 对平面做什么？'
  const pending:Step={say:'现在才移动方格。',do:{type:'transform',target:plane.id,matrix:[-1,.5,3,-1.5]}}
  expect(basisStage(given,[{say},pending],0,known,plane.id,fresh)).toMatchObject({beside:{type:'plane'}})
  expect(basisStage(given,[{say:'A e₁、A e₂'}],0,known,plane.id,fresh)).toBeUndefined()
  expect(basisStage(given,[{say}],0,known,plane.id,fresh)).toMatchObject({
    do:{type:'transform',target:plane.id,matrix:[-1,.5,3,-1.5]}})
  expect(basisStage(given,[{say},ask],0,known,plane.id,fresh)).toMatchObject({
    beside:{type:'plane',vectors:[{name:'Me1',x:-1,y:3},{name:'Me2',x:.5,y:-1.5}]}})
})

it('never assumes an example or converts an actual system, ambiguous setup or wrong column to a reuse',()=>{
  const run=(source:string,step=columns)=>basisStage(source,[step],0,known,plane.id,fresh)
  for(const text of ['矩阵怎么改变平面？','矩阵 [[1,2],[0,1],[1,3]]','矩阵 [[1,2],[0,1]] 和 [[1,0],[0,1]]','解方程组，矩阵 [[1,2],[0,1]]'])
    expect(run(text)).toBeUndefined()
  expect(typeof run('矩阵 [[1,0],[2,1]]')).toBe('string')
  expect(typeof run(source,{...identity,say:'A(x,y)=xAe2+yAe1'})).toBe('string')
  expect(run(source,{say:'联立方程组 x+y=1，x−y=2。'})).toBeUndefined()
  expect(run(source,{say:'用 Ae₁ 和 Ae₂ 求 x+y=1，x−y=2。'})).toBeUndefined()
  expect(basisStage(source,[columns],0,new Map(),plane.id,fresh)).toBeUndefined()
})
