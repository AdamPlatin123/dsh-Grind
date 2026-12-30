import {describe,expect,it} from 'vitest'
import {sliceAt,jointslice} from '../../src/model/lecture/labs/mathlens-slice.js'
import {hessianAt,hessiancut} from '../../src/model/lecture/labs/mathlens-hessian.js'
import {bind} from '../../src/model/lecture/visual/bind-mathlens.js'
import {examples} from '../../tools/lessons/labs/mathlens.js'

const ready=(params:Record<string,number>)=>({status:'ready',params:Object.entries(params).map(([key,value])=>({key,value}))})
const values=(text:string,name:string)=>Object.fromEntries(bind(name,text).params.map(({key,value})=>[key,value]))

describe('漏图补题 · 联合密度',()=>{
  const read=(text:string)=>bind('jointslice',text)
  const triangle='在三角形 0 ≤ y ≤ x ≤ 1 上均匀取点。'
  const strip='请画联合密度与条件密度，把竖带 0.5 ≤ X ≤ 0.9 收窄到 X = 0.5，标出 Y ≤ 0.3 的部分。'
  const expected={anchor:.5,edge:.9,cut:.3}
  it('中英文原题、题面与正式开场都保留相同方向和给定值',()=>{
    expect(jointslice.cue.test(triangle+strip)).toBe(true)
    for(const text of [triangle+strip,...examples.jointslice!.setup!,jointslice.given!(expected,true),jointslice.given!(expected,false)]){
      expect(read(text),text).toEqual(ready(expected))
    }
    const p=values(triangle+strip,'jointslice')
    expect(sliceAt(p,0).prob).toBeCloseTo(3/7,14)
    expect(sliceAt(p,3).prob).toBe(.5)
    expect(sliceAt(p,6).prob).toBe(.6)
  })
  it('固定上端时保留反向收缩。两端、非整格小数和零门槛不吸附到刻度',()=>{
    const text='Let (X,Y) be uniformly distributed on the triangle 0 ≤ y ≤ x ≤ 1. Draw the conditional density as the band 0.2 ≤ X ≤ 0.8 shrinks to X = 0.8. Shade Y ≤ 0.4.'
    expect(jointslice.cue.test(text)).toBe(true)
    expect(read(text)).toEqual(ready({anchor:.8,edge:.2,cut:.4}))
    const p=values(text,'jointslice')
    expect(sliceAt(p,0).b).toBe(.2)
    expect(sliceAt(p,3).b).toBe(.5)
    expect(sliceAt(p,6).prob).toBe(.5)
    expect(read(String.raw`在三角形 \(0\le y\le x\le 1\) 内均匀分布。将 \(X \in [0.125,0.9375]\) 的竖带收窄到 X=0.125，标出 Y<=0.0625。`))
      .toEqual(ready({anchor:.125,edge:.9375,cut:.0625}))
    expect(read(triangle+'将 0 ≤ X ≤ 1 收到 X=1，观察 Y≤0。')).toEqual(ready({anchor:1,edge:0,cut:0}))
  })
  it('同一三角形上的常数密度为 2。标签、重复条件和当前讲解分行给出',()=>{
    const text='在三角形 0≤Y≤X≤1 上，联合密度 f(x,y)=2，其余地方为 0。\n把 X 在 0.5 到 0.9 之间的竖带收窄到 X=0.5。\n给定 X=0.5，画出 Y≤c 的部分，c=0.3。'
    expect(read(text)).toEqual(ready(expected))
    expect(read(text.replace('=2','=1')).status).not.toBe('ready')
    expect(read(text.replace('=2','=2x')).status).not.toBe('ready')
    expect(read(triangle+'固定 X=.5，另一边从 X=.9 移向固定边，观察 Y≤.3。')).toEqual(ready(expected))
    expect(read('在三角形 D={0≤y≤x≤1} 上均匀分布。'+strip)).toEqual(ready(expected))
    expect(read(triangle+strip+'\n'+triangle+strip)).toEqual(ready(expected))
  })
  it('按模型原样读出靠边、逆向和极窄竖带，门槛不要求落在截线内',()=>{
    for(const p of [
      {anchor:1,edge:0,cut:1},{anchor:.05,edge:.05,cut:0},
      {anchor:.7125,edge:.71249,cut:.992},{anchor:.71249,edge:.7125,cut:.712491},
    ])for(const zh of [true,false])expect(read(jointslice.given!(p,zh))).toEqual(ready(p))
  })
  it('区间缺固定边、只给截线、未说明支持域/分布或没有门槛，都不补默认值',()=>{
    for(const text of [
      triangle+'画出 0.5≤X≤0.9 竖带内 Y≤0.3 的概率。',
      triangle+'给定 X=0.5，求 P(Y≤0.3 | X=0.5)。',
      triangle+'把竖带 0.5≤X≤0.9 收窄到 X=0.5。算得 Y≤0.3 的概率为 60%。',
      '在三角形 0≤y≤x≤1 中，已知给定 X 后 Y 均匀分布。'+strip,
      '在三角形里均匀取点。'+strip,'在三角形 0≤y≤x≤1 中取点。'+strip,
    ])expect(read(text).status,text).toBe('partial')
  })
  it('拒绝反转事件、不同支撑、未定义截线、两组条件、非均匀、复合量与误读单位',()=>{
    for(const text of [
      triangle+strip.replace('Y ≤','Y ≥'),triangle+strip.replace('Y ≤','Y >'),
      triangle+strip.replace('X = 0.5','X = 0.7'),triangle+strip.replace('0.5 ≤ X ≤ 0.9','0.9 ≤ X ≤ 0.5'),
      triangle+strip.replace('X = 0.5','X = 0'),triangle+strip.replace('0.3','1.1'),
      triangle.replace('y ≤ x','x ≤ y')+strip,triangle.replace('≤ 1','≤ 1.2')+strip,
      'Not uniform on the triangle 0≤y≤x≤1. '+strip,
      triangle.replace('均匀','非均匀')+strip,triangle+'联合密度 f(x,y)=2x。'+strip,
      triangle+strip+'然后把门槛改成 0.4。',triangle+strip+'另一组 X=0.9。',triangle+strip+'再取 Y≤0.25。',
      triangle+strip.replace('0.3','0.3 或 0.4'),triangle+strip.replace('0.3','0.3 米'),
      triangle+strip.replace('0.3','0.3/2'),triangle+strip.replace('0.9','0.9+0.1'),
      triangle+strip.replace('X = 0.5','2 X = 0.5'),triangle+strip.replace('0.3','0.3 分米'),
      triangle+strip.replace('收窄到','扩大到'),triangle+strip.replace('0.3','0.3 over 2'),
      triangle+strip.replace('Y ≤ 0.3','Y 高于门槛 c = 0.3'),
      triangle+strip.replace('Y ≤ 0.3','Y ≤ c/2')+'c=0.3。',
      triangle+strip.replace('Y ≤ 0.3','Y ≤ c²')+'c=0.3。',
      triangle+strip+'把门槛加倍。',triangle+strip+'移动边向右移。',
      triangle+'固定 X=0.5，另一边从 0.9 移向 0.7，门槛 c=0.3。',
      triangle+strip.replace('Y ≤','2 Y ≤'),triangle+strip.replace('Y ≤','0.1 ≤ Y ≤'),
      triangle+strip.replace('0.3','0.3%'),triangle+strip.replace('0.3','0.3x'),
    ])expect(read(text).status,text).not.toBe('ready')
    expect(read(triangle+strip+'再取 Y≤0.1。')).toMatchObject({status:'conflict',params:[]})
  })
})

describe('漏图补题 · 固定二次型',()=>{
  const read=(text:string)=>bind('hessiancut',text)
  const curve='请用二元函数的二阶判别法判断原点是否为 f(x,y) = x² + y² + 3xy 的鞍点。'
  const cut='请画沿 y = −x 的截面，取样距离 s = 0.6。'
  it('逐字原题。显式 xy 系数折半，但不能把 2cxy 中给定的 c 再折半',()=>{
    const english='For the Hessian test at the origin, take f(x,y) = x² + 2cxy + y² with c = 0.75. Draw the section along y = −x at distance s = 0.8 from the origin.'
    for(const prompt of [curve+cut,english])expect(hessiancut.cue.test(prompt),prompt).toBe(true)
    expect(read(curve+cut)).toEqual(ready({mixed:1.5,fourth:0,probe:.6}))
    expect(read(english)).toEqual(ready({mixed:.75,fourth:0,probe:.8}))
    expect(hessianAt(values(curve+cut,'hessiancut'),3).z).toBeCloseTo(-.18,14)
    expect(hessianAt(values(english,'hessiancut'),3).z).toBeCloseTo(.16,14)
    for(const text of examples.hessiancut!.setup!)expect(read(text),text).toEqual(ready({mixed:1.5,fourth:0,probe:1}))
    expect(read(String.raw`设 \(f(x,y)=x^{2}+1.375xy+y^{2}\)，在原点沿 \(y=-x\) 取距离 s=0.125。`))
      .toEqual(ready({mixed:.6875,fourth:0,probe:.125}))
  })
  it('完整的 cxy 多项式同样按交叉项系数折半，等号不是一般代数求解入口',()=>{
    const text='设 f(x,y)=x^2+cxy+y^2, c=3。原点是不是极小点？\n画 y=-x 截面，平面距离为 0.6。'
    expect(read(text)).toEqual(ready({mixed:1.5,fourth:0,probe:.6}))
    expect(read(text.replace('cxy','2cxy')).status).not.toBe('ready')
    expect(read(curve+cut+'\n'+curve+cut)).toEqual(ready({mixed:1.5,fourth:0,probe:.6}))
    expect(read(curve.replace('3xy','3*x*y')+cut)).toEqual(ready({mixed:1.5,fourth:0,probe:.6}))
    expect(read('为什么 f=x²+y²+3xy 在原点不是极小值？请画沿 y=-x 的截面，取距原点 0.6 个单位的点。'))
      .toEqual(ready({mixed:1.5,fourth:0,probe:.6}))
    expect(read('Why is the origin not a minimum of f=x²+y²+3xy? Walk 0.6 units along y=-x.'))
      .toEqual(ready({mixed:1.5,fourth:0,probe:.6}))
  })
  it('边界的 c 和距离按给定值取样，正负和零高度对照独立代入',()=>{
    for(const mixed of [0,.375,1,1.001,2])for(const probe of [.1,.356,1]){
      const text=`Take f=x²+y²+${2*mixed}xy at the origin. Draw the section along y=-x at distance s=${probe}.`
      expect(read(text),text).toEqual(ready({mixed,fourth:0,probe}))
      const x=probe/Math.SQRT2,y=-x
      expect(hessianAt(values(text,'hessiancut'),3).z).toBeCloseTo(x*x+y*y+2*mixed*x*y,14)
    }
  })
  it('不给函数、距离、方向或系数就缺参。不能拿单独的 x 坐标当平面距离',()=>{
    for(const text of [curve,cut,curve+'沿 y=-x 取 x=0.6。',curve+'取样距离 s=0.5。',curve.replace('3xy','2cxy')+cut])
      expect(read(text).status,text).not.toBe('ready')
  })
  it('不同函数、额外项、反向切线、远离原点、变参及越界量均不能照搬',()=>{
    for(const formula of ['2x²+y²+3xy','x²-y²+3xy','x²+y²-3xy','x²+y²+3xy + x⁴',
      'x²+y²+3xy+1','x²+y²+3xy²','x²+y²+3xy/2','x²+y²+3xy + qv⁴',
      'x²+y²+5xy','x²+y²+3xy|x|','x²+y²+3xy + sin(x)','x²+y²+3xy cos(x)']){
      const text=curve.replace('x² + y² + 3xy',formula)+cut
      expect(read(text).status,text).not.toBe('ready')
    }
    for(const text of [curve+cut.replace('−x','x'),curve+cut.replace('−x','−x+1'),
      curve.replace('原点','(1,1)')+cut,curve+cut.replace('0.6','1.1'),curve+cut.replace('0.6','0.6 m'),
      curve+cut.replace('0.6','0.6 或 0.3'),curve+cut.replace('0.6','0.6π'),curve+cut.replace('0.6','0.6/2'),
      curve+cut.replace('s =','2 s ='),curve+cut.replace('y =','2 y ='),curve+cut.replace('0.6','0.6 公分'),
      curve+cut.replace('0.6','0.6 over 2'),curve+cut.replace('0.6','0.6 ± 0.1'),
      curve+cut.replace('沿','从 (1,-1) 沿'),curve+cut+'现在改变 c。',curve+cut+'再取 g(x,y)=x²+y²。',
      curve+cut+'再把 c 改成 1。',curve+cut+'另取 s=0.3。',curve+cut+'改为 f=x²+y²+2xy。',
      curve.replace('3xy','2cxy')+'c=1.5，c=0.5。'+cut,curve+cut+'q=1。',
    ])expect(read(text).status,text).not.toBe('ready')
  })
  it('闲聊和其他模型不会收到数学参数',()=>{
    for(const name of ['jointslice','hessiancut'])expect(bind(name,'午饭后再讨论。').status).toBe('none')
    expect(bind('other',curve+cut).status).toBe('none')
  })
})

describe('补图时区分读数和调参',()=>{
  for(const name of ['jointslice','hessiancut'] as const)for(const lang of [0,1] as const){
    it(`${name} · ${lang?'英文':'中文'} · 对照题干和逐句讲解`,()=>{
      const example=examples[name]!,setup=example.setup![lang]
      const original=bind(name,setup)
      expect(original.status).toBe('ready')
      for(const cue of example.lecture){
        const result=bind(name,[setup,example.ask![lang],cue[lang]].join('\n'))
        if(cue[4])expect.soft(result.status,cue[lang]).not.toBe('ready')
        else expect.soft(result,cue[lang]).toEqual(original)
      }
    })
  }
})
