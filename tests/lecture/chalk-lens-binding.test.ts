import { expect, it } from 'vitest'
import { modelLine } from '../../src/host/lecture/physics.js'
import { checkPrediction } from '../../src/model/lecture/physics/prediction.js'
import { imageOf } from '../../src/model/lecture/physics/waves.js'
import { bind } from '../../src/model/lecture/visual/conditions.js'
import { ensurePictures } from '../../src/model/lecture/visual/ensure.js'
import { wrongReading } from '../../src/model/lecture/visual/readings.js'
import type { LectureView, PhysicsAction, Step } from '../../src/model/lecture/types.js'

const topic='焦距 12 厘米的薄凸透镜前面 18 厘米处放一个高 2 厘米的物体，光屏放在哪儿？'
const lens:PhysicsAction={type:'physics',id:'lens',model:'lens',params:[{key:'focal',value:12},{key:'distance',value:18}]}
const bound=(s:string)=>bind('lens',s)
const values=(s:string)=>Object.fromEntries(bound(s).params.map(p=>[p.key,p.value]))

it('保留同题不同单位的焦距和物距，不把物高、像距或第二片镜的数据拼进来',()=>{
  expect(bound(topic).status).toBe('ready')
  expect(values(topic)).toEqual({distance:18,focal:12})
  expect(imageOf(values(topic))).toMatchObject({v:36,m:-2})
  expect(values('A 35 mm tall object sits 0.35 m in front of a convex lens of focal length 20 cm.')).toEqual({distance:35,focal:20})
  expect(values('物距 25 cm 焦距 15 cm，像距 37.5 cm。')).toEqual({distance:25,focal:15})
  expect(bound('物高 1 cm，焦距 10 cm，像距 15 cm').status).toBe('partial')
  for(const other of ['。焦距为 26 cm','。再接第二片透镜','。物距为 -4 cm','。物距 3 V'])expect(bound(topic+other).status).toBe('conflict')
})

it('只讲焦距时保留平行入射，之后才看实像，两个输入按原题核对',()=>{
  const steps: Step[]=[
    {say:'把物体放在凸透镜前面 18 厘米处。焦距是 12 厘米。',do:{type:'write',id:'givens',text:'f = 12 cm，u = 18 cm'}},
    {say:'平行于主光轴射来的光线，穿过凸透镜会聚在焦点。焦距是 12 厘米。',do:{type:'term',id:'f',word:'焦距',en:'focal length',def:'薄透镜的光心到焦点的距离。'}},
    {say:'物体发出的光线穿过透镜后相交。像距是 36 厘米。',do:lens},
  ]
  const view={lecture:{topic,locale:'zh'},segments:[]} as unknown as LectureView
  const v=ensurePictures({view,title:topic,prior:[],subject:[],kind:'lesson',points:[]},{steps,kind:'lesson',onBoard:new Map(),checkTex:()=>null})
  expect(v.issues).toEqual([])
  expect(v.steps[1]!.beside).toMatchObject({type:'scene',parts:expect.arrayContaining([expect.objectContaining({text:'f = 12 cm'})])})
  expect(JSON.stringify(v.steps.slice(0,2))).not.toMatch(/"model":"lens"|36 cm|36 厘米|实像/)
  expect(v.steps[2]!.do).toEqual(lens)
  expect(wrongReading(lens,{say:'像距是 0.36 m。'})).toBeUndefined()
  expect(wrongReading(lens,{say:'像距是 18 厘米。'})).toContain('36 cm')
  expect(wrongReading(lens,{say:'横向放大率是 2。'})).toBeDefined()
})

it('工具说明和实际能猜的场景一致，没法点选时不能去掉遮挡直接剧透',()=>{
  expect(modelLine('lens')).toContain('omit guess')
  expect(checkPrediction({...lens,guess:'先猜落点。'})).toContain('ask')
  expect(modelLine('projectile')).toContain('guess: landing')
})
