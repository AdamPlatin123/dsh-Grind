import { describe, expect, it } from 'vitest'
import { transformCard, transformSteps } from '../../src/host/lecture/transform-steps.js'
import { checkSteps } from '../../src/model/lecture/check.js'
import { mathState } from '../../src/model/lecture/chalk/math-state.js'
import type { Chalk } from '../../src/model/lecture/chalk/types.js'
import { elementsOf } from '../../src/model/lecture/elements.js'
import { modelOf } from '../../src/model/lecture/physics/registry.js'
import { unshown } from '../../src/model/lecture/seen.js'
import type { LessonCard, LectureView, Step, TableAction, TransformAction } from '../../src/model/lecture/types.js'
import { ensurePictures } from '../../src/model/lecture/visual/ensure.js'

const topic='边长为 3 的正方形在第一象限，一个角在原点，两边沿坐标轴。每个点变为 (x-y,-2y)，面积和朝向怎么变？'
const scene:Chalk={type:'chalk',id:'box',domain:'math',parts:[
  {kind:'point',id:'Q',x:3,y:3,label:'(3,3)'},{kind:'point',id:'R',x:0,y:3},
  {kind:'point',id:'O',x:0,y:0},{kind:'point',id:'T',x:3,y:0},
  {kind:'polygon',id:'edge',points:['O','T','Q','R']}
]}
const table:TableAction={type:'table',id:'values',rows:[
  ['点','原来 (x,y)','(x-y,-2y)'],['R','(0,3)','(-3,-6)'],['Q','(3,3)','(3-3,-2*3)=(0,-6)'],
  ['O','(0,0)','(0,0)'],['T','(3,0)','(3,0)']
]}
const move:TransformAction={type:'transform',target:'box',matrix:[1,-1,0,-2],label:'(x,y) → (x-y,-2y)'}
const steps:Step[]=[
  {say:'原正方形的底边是 OT。',do:scene},
  {say:'把各点代入规则。',do:table},
  {say:'把整张网格按规则移动，新的顶点是 O′(0,0)、T′(3,0)、Q′(0,-6)、R′(-3,-6)。',do:move},
  {say:'换一个规则，面积怎么变？',do:{type:'ask',question:'如果每个点变为 (x-y,y)，面积会变化吗？'}}
]
const card:LessonCard={want:'面积变化',stuck:'朝向',because:'底和高',words:[],try:'换一个规则',see:[
  {what:'新坐标',with:'table',id:'values'},{what:'原正方形连同网格被变换',with:'transform',id:'box'}
]}
function checked(input:Step[],source:string,lesson?:LessonCard){
  const converted=transformSteps(input,source,new Map())
  expect(converted).not.toBe(input)
  const adapted=transformCard(lesson,input,converted)
  const view={lecture:{locale:'zh',topic:source},segments:[]} as unknown as LectureView
  const check={kind:'lesson' as const,steps:converted,onBoard:new Map(),checkTex:()=>null}
  const out=ensurePictures({view,kind:'lesson',title:'顶点的线性变换',subject:[source],points:[],prior:[],card:adapted},check)
  expect(out.gaps).toEqual([])
  expect(out.issues).toEqual([])
  expect(checkSteps({...check,steps:out.steps})).toEqual([])
  expect(unshown(adapted,[{kind:'lesson',steps:out.steps}],name=>modelOf(name)!==undefined)).toEqual([])
  return out.steps
}

describe('Translate an incompatible plane command on a verified math polygon',()=>{
  it('keeps the first picture through the table, then maps the same ordered vertices without answering the next question',()=>{
    const out=checked(steps,topic,card)
    expect(out[1]).toMatchObject({do:table,beside:{type:'show',target:'box'}})
    expect(out[2]?.say).not.toContain('网格')
    expect(out[2]?.do).not.toHaveProperty('title',move.label)
    expect(out[2]?.do).toMatchObject({type:'revise',target:'box',focus:['O','T','Q','R'],add:[{kind:'matrix',on:['O','T','Q','R']}]})
    expect(out[3]).toEqual(steps[3])
    const before=elementsOf([{steps:out.slice(0,2)}]).get('box')
    const after=elementsOf([{steps:out}]).get('box')
    if(before?.type!=='chalk'||after?.type!=='chalk')throw Error('Lost the polygon')
    expect(before.parts).toHaveLength(5)
    expect(before.parts[0]?.label).toBe('Q')
    expect(after.parts.slice(0,5)).toEqual(before.parts)
    expect(mathState(after,true).geo.at(-1)?.ps).toEqual([[0,0],[3,0],[0,-6],[-3,-6]])
    expect(scene.parts[0]?.label).toBe('(3,3)')
    expect(steps[2]?.do).toEqual(move)
  })
  it('also works with an explicit triangle and a singular linear map',()=>{
    const source='三角形 DEF 的顶点 D(-1,1)、E(3,1)、F(1,3)，变成 (x+y,2x+2y)。'
    const origin:Chalk={...scene,parts:[
      {kind:'point',id:'D',x:-1,y:1},{kind:'point',id:'E',x:3,y:1},{kind:'point',id:'F',x:1,y:3},
      {kind:'polygon',id:'edge',points:['D','E','F']}
    ]}
    const out=checked([{say:'原来三个顶点不在一条直线上。',do:origin},
      {say:'现在按规则移动三角形。',do:{type:'transform',target:'box',matrix:[1,1,2,2]}}],source)
    const final=elementsOf([{steps:out}]).get('box')
    if(final?.type!=='chalk')throw Error('Missing result')
    expect(mathState(final,true).geo.at(-1)?.ps).toEqual([[0,0],[4,8],[4,8]])
  })
  it('does not accept inconsistent, unclear, held or mixed conditions',()=>{
    for(const source of [topic.replace('3','4'),topic.replace('一','二'),topic.replace('第一象限','平面上'),
      topic.replace('一个角','中心'),topic.replace('一个角','顶点 Q'),topic.replace('正方形','正方形 ABCD'),
      topic.replace('x-y','x-y+1'),'请先猜。'+topic,'不用画图。'+topic]){
      expect(transformSteps(steps,source,new Map()),source).toBe(steps)
    }
    const wrong=structuredClone(table)
    wrong.rows[2]![2]='(3+3,-2*3)=(0,-6)'
    for(const substitution of [
      {say:'新坐标 Q′(-3,-6)。',do:move},
      {say:'新的角是 (0,0)、(3,0)、(3,0)、(-3,-6)。',do:move},
      {say:'先猜位置。',do:move},
      {say:'新图。',do:{...move,label:'(x,y) → (x+y,-2y)'}},
      {say:'新图。',do:{...move,matrix:[1,0,-1,-2]}},
      {say:'新图。',do:{...move,target:'other'}}
    ] as Step[]){
      const take=[steps[0]!,substitution]
      expect(transformSteps(take,topic,new Map())).toBe(take)
    }
    const cases:Step[][]=[
      [steps[0]!,{say:'代入',do:wrong},steps[2]!],
      [{say:'原图。',do:{...scene,guess:'哪一边更长？'}},steps[2]!],
      [steps[0]!,steps[2]!,{say:'再核对',do:{type:'ask',question:'面积是多少？'}}],
      [steps[0]!,steps[2]!,steps[2]!],
      [{say:'平面。',do:{type:'plane',id:'box',vectors:[]}},steps[2]!]
    ]
    for(const take of cases)expect(transformSteps(take,topic,new Map())).toBe(take)
    expect(transformSteps(steps,topic,new Map([['box',scene]]))).toBe(steps)
  })
  it('corrects only the goal with a matching id after a successful change',()=>{
    const goals={...card,see:[...card.see!,{what:'另一个',with:'transform',id:'other'},{what:'未知',with:'transform'},
      {what:'时刻',with:'transform',id:'box',at:1}]}
    const fixed=transformCard(goals,steps,transformSteps(steps,topic,new Map()))
    expect(fixed?.see?.[1]).toEqual({what:'原正方形被变换',with:'chalk',id:'box'})
    expect(fixed?.see?.slice(2)).toEqual(goals.see.slice(2))
    expect(transformCard(goals,steps,steps)).toBe(goals)
  })
})
