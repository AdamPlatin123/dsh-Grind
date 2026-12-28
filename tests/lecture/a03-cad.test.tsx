import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { models } from '../../src/model/lecture/labs/cad.js'
import { offsetAt } from '../../src/model/lecture/labs/cad-offset.js'
import { depthAt } from '../../src/model/lecture/labs/cad-depth.js'
import { views } from '../../src/client/lecture/labs/cad.js'
import { Position } from '../../src/client/lecture/labs/paper.js'
import type { Params } from '../../src/model/lecture/labs/lab-kit.js'

function picture(name:string,p:Params,phase:'place'|'done',compact=true,zh=true){
  const Scene=views[name]!, model=models[name]!, forecast=model.study.forecast!
  const mark={phase,axis:{...forecast.scale(p),unit:forecast.unit},label:forecast.en,timed:false,describe:String,set:()=>{}}
  return renderToStaticMarkup(<svg><Position.Provider value={mark}>
    <Scene uid="test" name={name} p={p} t={model.spec.duration(p)} compact={compact} zh={zh}/>
  </Position.Provider></svg>)
}

describe('CAD-2 · 两孔随同一次改宽更新',()=>{
  const p={initial:80,width:120,right:10,left:70}
  it('从右边回量，80 → 120 → 80，甲移动 40，乙不动',()=>{
    expect(offsetAt(p,0)).toMatchObject({rightX:70,leftX:70,shift:0,gap:0})
    expect(offsetAt(p,1.25)).toMatchObject({rightX:82.5,leftX:70,shift:12.5,gap:12.5})
    expect(models.holeoffset!.spec.sample(p,4,true).metrics.map(v=>v.value)).toEqual([110,70,40,40,120])
    expect(offsetAt({...p,initial:120,width:80},4)).toMatchObject({rightX:70,leftX:70,shift:-40,gap:0})
  })
  it('间距取绝对值，反向越过对齐点也可精确停住',()=>{
    const q={...p,initial:120,width:75,right:16.5}
    const t=models.holeoffset!.moments(q,4).find(m=>m.key==='align')!.t
    expect(offsetAt(q,t)).toMatchObject({width:86.5,rightX:70,gap:0})
    expect(offsetAt(q,t-.01).rightX).toBeGreaterThan(70)
    expect(offsetAt(q,t+.01).rightX).toBeLessThan(70)
    expect(offsetAt(q,4).gap).toBe(11.5)
  })
  it('猜题只给原图与目标边界，静态题也不预填孔位',()=>{
    const before=picture('holeoffset',p,'place')
    expect(before).toContain('data-guess-axis="x"')
    expect(before).not.toMatch(/data-answer|110 mm/)
    expect(picture('holeoffset',{...p,width:80},'place')).not.toContain('x = 70')
    expect(picture('holeoffset',p,'done',false,false)).toContain('x = 110 mm')
  })
})

describe('CAD-3 · 孔轴上的材料',()=>{
  const p={initial:12,thickness:16,depth:12}
  it('12 厚切 8 留 4。初始都贯通，加厚后只有定深孔有底',()=>{
    expect(depthAt({...p,thickness:12,depth:8},4)).toMatchObject({cut:8,floor:4,open:false})
    expect(depthAt(p,0)).toMatchObject({open:true,cut:12,through:12,floor:0})
    expect(depthAt(p,2.5)).toMatchObject({open:false,cut:12,through:14.5,floor:2.5})
    expect(models.boredepth!.spec.sample(p,4,true).metrics.map(m=>m.value)).toEqual([4,12,16,16,'有底','无底'])
  })
  it('板厚小于或等于切深时不画底，穿过临界厚度后才出现余量',()=>{
    const q={...p,initial:8,thickness:19,depth:11.7}
    const t=models.boredepth!.moments(q,4).find(m=>m.key==='flush')!.t
    expect(depthAt(q,t)).toMatchObject({cut:q.depth,floor:0,open:true})
    expect(depthAt(q,t-1e-8).open).toBe(true)
    expect(depthAt(q,t+1e-8).floor).toBeGreaterThan(0)
    expect(depthAt({...p,initial:16,thickness:8},4)).toMatchObject({floor:0,open:true,cut:8,through:8})
  })
  it('沿剖面自下向上猜底厚，先猜不预填，揭晓区分实切深度',()=>{
    const before=picture('boredepth',p,'place')
    expect(before).toContain('data-guess-axis="y"')
    expect(before).not.toMatch(/data-answer|已贯穿|有底|实切/)
    const after=picture('boredepth',p,'done',false,false)
    expect(after).toContain('Floor 4 mm')
    expect(after).toContain('Cut 16 mm')
    expect(after).toContain('Open through')
  })
})

it('CAD 短标题与日常用语分开',()=>{
  for(const title of ['尺寸驱动孔位','板宽与孔位','孔位随尺寸变化'])expect(models.holeoffset!.cue.test(title)).toBe(true)
  for(const text of ['这个主题贯穿全部课程','Follow through all the steps'])expect(models.boredepth!.cue.test(text)).toBe(false)
  expect(models.boredepth!.cue.test('从顶面沿法向将圆孔设成贯穿全部')).toBe(true)
})
