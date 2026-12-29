// @vitest-environment jsdom
import {createElement} from 'react'
import {renderToStaticMarkup} from 'react-dom/server'
import {expect,it} from 'vitest'
import {LecturePlayer} from '../../src/client/lecture/player.js'
import {SceneCard} from '../../src/client/lecture/views/scene.js'
import {checkSteps} from '../../src/model/lecture/check.js'
import {ActionSchema} from '../../src/model/lecture/schema.js'
import {placesOf,rectOf,type SceneAction} from '../../src/model/lecture/scene.js'
import {fieldDrawing} from '../../src/model/lecture/visual/bjtguide-field.js'

const spring='看弹簧振子的位移和速度曲线，穿过平衡位置时速度最大。'
const charge='画出正点电荷的电场线，箭头从电荷向外。'
const magnet='看磁铁 N 极靠近线圈时的磁场方向。'

function board(kind:string,say:string,context:string[]=[],zh=true,models:string[]=[]){
  const action=fieldDrawing(kind,models,say,context,'fig',zh)
  if(action?.type!=='scene')throw Error(say)
  expect(ActionSchema.parse(action)).toEqual(action)
  expect(checkSteps({kind:'lesson',steps:[{do:action,say}],onBoard:new Map(),checkTex:()=>null})).toEqual([])
  return action
}

function painted(action:SceneAction){
  const width=300,px=width/100,places=placesOf(action.parts)
  const rects=action.parts.filter(p=>p.is==='text').map(p=>rectOf(p,places.get(p.id)!,px))
  for(const [i,a] of rects.entries()){
    expect(Math.min(a.x,a.y,100-a.x-a.w,70-a.y-a.h)).toBeGreaterThanOrEqual(0)
    for(const b of rects.slice(0,i)){
      expect(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y).toBe(true)
    }
  }
  const el=document.createElement('div')
  el.innerHTML=renderToStaticMarkup(createElement(SceneCard,{
    item:{kind:'scene',action,at:'demo:1',beat:-1,grows:[]},width,player:new LecturePlayer(),free:false,
  }))
  expect(el.querySelectorAll('[data-part]')).toHaveLength(action.parts.length)
  const lines=(selector:string)=>[...el.querySelectorAll<SVGPathElement>(selector)].map(p=>{
    const [x,y,x2,y2]=p.getAttribute('d')!.slice(1).split(/[ L]/).map(n=>Number(n)/px) as [number,number,number,number]
    return {x,y,x2,y2}
  })
  return {el,lines}
}

it('位移向上和向下过零时，速度分别达到正峰和负峰。按渲染后的两条时间轨迹逐点核相位',()=>{
  for(const demo of [
    board('force',spring,['弹簧振子','力学'],true,['spring']),
    board('function','看位移和速度曲线，比较相位。',['忽略摩擦的弹簧振子']),
    board('wave','Plot displacement and velocity over time for an undamped spring.',[],false),
  ]){
    const {el,lines}=painted(demo)
    const samples=lines('[data-part^=phase] path')
    expect(samples).toHaveLength(32)
    for(const {x,y,x2,y2} of samples){
      for(const [t,r] of [[x,y],[x2,y2]] as const){
        const theta=(t-17)/66*2*Math.PI-Math.PI/4
        expect(r<35?(21-r)/9:(49-r)/9).toBeCloseTo(r<35?Math.sin(theta):Math.cos(theta),7)
      }
    }
    for(const [t,v] of [[25.25,40],[58.25,58]] as const){
      expect(samples.some(({x,y})=>Math.abs(x-t)<1e-6&&Math.abs(y-21)<1e-6)).toBe(true)
      expect(samples.some(({x,y})=>Math.abs(x-t)<1e-6&&Math.abs(y-v)<1e-6)).toBe(true)
    }
    expect(el.textContent).toMatch(/速率最大|speed peaks/)
  }
})

it('正负点电荷的八条场线均沿径向，箭头实际朝向与中心符号一致',()=>{
  for(const [demo,sign] of [
    [board('field',charge,['电场强度','电磁学']),1],
    [board('field','请画出电场线。',['一个孤立的负点电荷']),-1],
    [board('field','Show the field lines of a positive point charge.',[],false),1],
    [board('field','Draw the electric field lines around a negative point charge.',[],false),-1],
  ] as const){
    const {el,lines}=painted(demo)
    expect(el.querySelector('[data-part=sign]')?.textContent).toBe(sign>0?'+':'−')
    const rays=lines('path[marker-end]')
    expect(rays).toHaveLength(8)
    for(const {x,y,x2,y2} of rays){
      expect((x-50)*(y2-35)-(y-35)*(x2-50)).toBeCloseTo(0,6)
      expect(sign*((x-50)*(x2-x)+(y-35)*(y2-y))).toBeGreaterThan(0)
    }
  }
})

it('N 极沿轴靠近。换观察面时外场、感应场和闭合线圈电流同时翻转',()=>{
  for(const [demo,opposite] of [
    [board('field',magnet,['电磁感应','电磁学']),false],
    [board('field','N 极从右侧靠近线圈，从右看磁场方向。'),false],
    [board('field','磁铁 N 极从左侧靠近线圈，从右看感应电流方向。'),true],
    [board('field','Show the field as the north pole approaches a coil.',[],false),false],
    [board('field','Draw the induced current viewed from the back.',['A north pole approaches a closed loop.'],false),true],
  ] as const){
    const {el,lines}=painted(demo)
    expect(el.textContent).toMatch(/从.{1,5}看|view from/)
    expect(el.querySelector('[data-part=appliedCrossA]')!==null).toBe(!opposite)
    expect(el.querySelector('[data-part=inducedCrossA]')!==null).toBe(opposite)
    expect(el.querySelector('[data-part=appliedDot]')!==null).toBe(opposite)
    expect(el.querySelector('[data-part=inducedDot]')!==null).toBe(!opposite)
    const arrows=lines('[data-part=current] path[marker-end]')
    expect(arrows).toHaveLength(4)
    for(const {x,y,x2,y2} of arrows){
      // SVG 纵轴朝下，逆时针时有向面积为负。
      expect(Math.sign((x-75)*(y2-34)-(y-34)*(x2-75))).toBe(opposite?1:-1)
    }
  }
})

it('不替换题目中的参数、边界、对象或视角，邻句也不代替当步作图请求',()=>{
  const bad:[string,string,string[]?][]=[
    ['force','画阻尼弹簧振子的位移和速度曲线。'],['force',spring,['振幅 5 cm。']],
    ['function','画弹簧振子的位移速度相图。'],['wave','画弹簧振子的位移和速度曲线，速度滞后。'],
    ['wave','Plot the displacement and velocity of a driven spring.'],
    ['force','看弹簧振子的位移和速度曲线，经过平衡点速度最小。'],['force','画位移和速度曲线。',['平抛运动']],['function',spring,['从右端静止释放']],
    ['field','看三个正点电荷的电场线。'],['field','比较两个正点电荷的电场线图。'],['field','画出点电荷的电场线。'],
    ['field','画正点电荷的电场线，箭头向内。'],['field','画出正点电荷与负点电荷的电场线。'],
    ['field','画匀强电场中的正点电荷的电场线。'],['field','不要画正点电荷的电场线。'],
    ['field','Draw field lines of a positive point charge with a second negative point charge.'],
    ['field','现在看磁场方向。',['磁铁靠近线圈。']],['field','看磁铁 S 极靠近线圈的磁场方向。'],
    ['field','看磁铁 N 极靠近线圈时感应电流的大小。'],['field','看磁铁 N 极离开线圈的磁场方向。'],['field',magnet,['线圈断开。']],
    ['field',magnet,['从左看。']],['field',magnet,['从 N 极看感应电流顺时针。']],
    ['field','Draw the field as a north pole approaches an open loop.'],
    ['field',magnet,['线圈 20 匝。']],['field','看这里。',[magnet]],
    ['field','点电荷的定义是什么？',[charge]],['map',charge],['wiring',magnet],
  ]
  for(const [kind,line,context=[]] of bad)expect(fieldDrawing(kind,[],line,context,'fig',true),line+context.join('')).toBeUndefined()
})
