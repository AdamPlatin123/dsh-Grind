import { it,expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { View } from '../../src/client/lecture/chalk/sightline.js'
import { inspect,revise } from '../../src/model/lecture/chalk/state.js'
import type { Chalk } from '../../src/model/lecture/chalk/types.js'
import { conflict } from '../../src/model/lecture/chalk/sightline.js'
import { traceView } from '../../src/model/lecture/chalk/sightline-path.js'
import { planQuestion,whatIf } from '../../src/model/lecture/chalk/prepare.js'
import { followCue } from '../../src/model/lecture/visual/cue.js'

const q=(text:string)=>({id:'view',text,context:'',zh:true})
function picture(text:string){
  const p=planQuestion(q(text))
  const step=p.steps[0]?.do
  if(step?.type!=='chalk'||step.domain!=='sightline')throw Error(p.why??text)
  return step
}
function water(angle:number,n=1.5,observer=1,pair=false):Chalk{
  return {type:'chalk',id:'optics',domain:'sightline',parts:[
    {kind:'slab',id:'glass',n,depth:6},{kind:'eye',id:'eye',angle,n:observer,unit:'m',pair}]}
}
it('takes the small-angle limit without dividing 0 by 0, at any positive layer depth',()=>{
  expect(traceView(water(0)).apparent).toBe(4)
  expect(traceView(water(.0000001)).apparent).toBeCloseTo(4,11)
  const s=picture('自下而上，玻璃板厚 9 cm，折射率 1.5，再覆 40 mm 水，折射率 4/3。正上方看底部的视深？')
  expect(traceView(s)).toMatchObject({depth:13,unit:'cm',apparent:9})
  expect(whatIf(s,'改成从 24° 看',true).ok).toBe(true)
  expect(whatIf(s,'厚度改成 12 cm',true).ok).toBe(false)
})
it('conserves n sin θ, measures from normal and backtracks both rays to one intersection',()=>{
  const a=traceView(water(30))
  expect(a.x).toBeCloseTo(6/Math.sqrt(8),11)
  expect(a.apparent).toBeCloseTo(6*Math.sqrt(3/8),11)
  for(const angle of [2,25,42,70]){
    const t=traceView(water(angle,4/3,1,true))
    for(const r of [t,t.pair!.second]){
      expect(4/3*Math.sin(r.slabs[0]!.angle*Math.PI/180)).toBeCloseTo(Math.sin(r.angle*Math.PI/180),11)
      expect(r.x-t.apparent*Math.tan(r.angle*Math.PI/180)).toBeCloseTo(t.pair!.intercept,10)
    }
    expect(t.apparent).toBeLessThan(6)
    expect(traceView(water(angle,1.6,1.6,true)).apparent).toBeCloseTo(6,10)
  }
  expect(traceView(water(25,1,1.25)).apparent).toBeGreaterThan(6)
  expect(inspect(water(45,1,1.5)).ok).toBe(false)
  expect(inspect(water(90)).ok).toBe(false)
})
it('keeps a qualitative slant explicitly illustrative, revises the same ray bundle and hides the result',()=>{
  const s=picture('站在河边往河底斜着看，水里石头怎么显得比较浅？')
  expect(s.example).toBe(true)
  const first=followCue(s,'穿过水面时偏离法线。')!
  const second=followCue(s,'顺着进入眼睛的方向往回推。')!
  expect(first.at).toBe(1)
  expect(second.at).toBe(2)
  const fin=revise(s,second)
  if(!fin.ok)throw Error('reveal')
  const test=whatIf(fin.scene,'水深改为 80 cm，观察角为 28°',true)
  expect(test.ok&&traceView(test.state.scene)).toMatchObject({depth:80,unit:'cm',angle:28})
  const draw=(hidden:boolean)=>renderToStaticMarkup(<View scene={fin.resolved} narrow zh hidden={hidden}/>)
  const show=draw(false)
  expect(show).toContain('邻近光线')
  expect(show).toContain('视深')
  expect(draw(true)).not.toMatch(/邻近光线|视深 [0-9]|反向延长|0\.576/)
  expect(draw(false)).toEqual(show)
})
it('declines an unlabeled number, unsupported incidence and conflicting original depth',()=>{
  for(const s of ['水中硬币视深，水深 8，折射率 1.5','视深，入射角 45°，水深 9 米','视深，玻璃厚 3 cm',
    '视深，水深 -2 米，折射率 4/3','水中浮力有多大','空气湿度影响看起来的就业压力'])
    expect(planQuestion(q(s)).steps[0]?.do).not.toMatchObject({domain:'sightline'})
  expect(conflict(q('水底硬币的视深，深度为 2 m，折射率 1.5'),water(0))).toBeTruthy()
})
