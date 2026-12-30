import {describe,expect,it} from 'vitest'
import {polarAt,polarcell} from '../../src/model/lecture/labs/mathlens-polar.js'
import {bind} from '../../src/model/lecture/visual/bind-mathlens.js'
import {examples} from '../../tools/lessons/labs/mathlens.js'

describe('极坐标 · 扫过弧长的积分',()=>{
  const p={radius:1,width:1,angle:30}
  it('内弧矩形和新增三角形分别随宽度线性和二次缩放',()=>{
    const a=polarAt(p,6)
    expect(a.ratio).toBe(.25)
    expect(a.rectangle).toBe(1/6)
    expect(a.extra).toBe(1/12)
    expect(polarAt(p,3).ratio).toBeCloseTo(5/48,14)
    expect(polarAt({...p,radius:3},6).ratio).toBeCloseTo(7/12,14)
    expect(polarAt({...p,radius:0},6).ratio).toBe(1/12)
    expect(polarAt({...p,width:.1},6).extra).toBeCloseTo(1/1200,14)
  })
  it('弧长逐圈增加。任意中间面积都等于外扇形扣去内扇形，极薄时预测尺仍可用',()=>{
    for(const radius of [0,.3,1,4])for(const width of [.05,1,2])for(const angle of [5,30,120]){
      const params={radius,width,angle}
      for(const time of [0,1.234,3,6]){
        const a=polarAt(params,time)
        const outer=radius+width*time/6
        expect(a.area).toBeCloseTo((outer**2-radius**2)*Math.PI*angle/360,12)
        expect(a.arc).toBeCloseTo(outer*Math.PI*angle/180,12)
      }
      const f=polarcell.study.forecast!,scale=f.scale(params),guess=f.read(params,6)
      expect(guess).toBeGreaterThanOrEqual(15*scale.step)
      expect(guess).toBeLessThanOrEqual(scale.max)
    }
  })
})

describe('补图 · 独立识别内外半径、径向宽度与角宽',()=>{
  const read=(text:string)=>bind('polarcell',text)
  const ready=(radius:number,width:number,angle:number)=>({status:'ready',params:[
    {key:'radius',value:radius},{key:'width',value:width},{key:'angle',value:angle},
  ]})
  it('给定题和中英讲稿复用同一组真实条件',()=>{
    for(const zh of [true,false]){
      expect(read(polarcell.given!({radius:1,width:1,angle:30},zh))).toEqual(ready(1,1,30))
      const given=examples.polarcell!.setup![zh?0:1]
      expect(polarcell.cue.test(given)).toBe(true)
      expect(read(given)).toEqual(ready(1,1,30))
    }
    expect(read('内半径 0，外半径 2 厘米，角宽 60°')).toEqual(ready(0,2,60))
    expect(read('极坐标 r=1 Δr=0.2 Δθ=30°')).toEqual(ready(1,.2,30))
    expect(read('极坐标 r = 1.125，Δr=0.125，Δθ=π/6')).toEqual(ready(1.125,.125,30))
    expect(read('环扇形内半径 0.30 cm，外半径 0.35 cm，角宽 30°')).toEqual(ready(.3,.05,30))
    expect(read(String.raw`polar area element, r=1, \Delta r=1, \Delta\theta=\frac{\pi}{6}`)).toEqual(ready(1,1,30))
  })
  it('不把复合式首项、系数、错误单位或没有角宽的角位置代入',()=>{
    for(const text of [
      '极坐标 r=1π，Δr=1，Δθ=30°',
      '极坐标 2r=2，Δr=1，Δθ=30°',
      '极坐标 r=1，r+Δr=2，Δθ=30°',
      '极坐标 r=1，Δr=1，2Δθ=60°',
      '极坐标 r=1，Δr=1，Δθ=π/6°',
      '极坐标 r=1，Δr=1，Δθ=30°+θ',
      '环扇形内半径 1 千米，外半径 2 厘米，角宽 30°',
      '极坐标 r=1，Δr=1，Δθ=30°，角宽变为 45°',
      'polar cell, inner radius 1, radial width 1, starting angle 30°',
    ])expect(read(text).status,text).not.toBe('ready')
    const radians=read('内半径 1，径向宽度 0.1，角宽 0.5 弧度')
    expect(radians.status).toBe('ready')
    expect(radians.params.at(-1)?.value).toBeCloseTo(90/Math.PI,12)
  })
  it('不从答案、默认值、冲突或模糊量补题',()=>{
    expect(read('环扇形内半径 1，角宽 30°。算得宽度 1')).toMatchObject({status:'partial'})
    expect(read('极坐标 r=1，Δr=1，Δθ=30')).toMatchObject({status:'partial'})
    expect(read('极坐标 r=1，Δr=1，算得 Δθ=30°')).toMatchObject({status:'partial'})
    for(const text of ['环扇形内半径 1，角宽 30°，径向宽度 2，外半径 2',
      '极坐标 r=1, Δr=1, Δθ=30°, Δθ=45°','极坐标 r=1，Δr=1，Δθ=π/0',
      '内半径 1 cm，外半径 2 m，角宽 30°','极坐标 r=-1，Δr=1，Δθ=30°',
      '极坐标 r=1，Δr=1，Δθ=30° 或 45°','极坐标默认 r=1，Δr=1，Δθ=30°']){
      expect(read(text),text).toMatchObject({status:'conflict',params:[]})
    }
    expect(bind('else','极坐标 r=1，Δr=1，Δθ=30°')).toEqual({status:'none',params:[]})
  })
})
