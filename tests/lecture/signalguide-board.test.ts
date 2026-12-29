import {describe,it,expect} from 'vitest'
import {page} from '../../src/client/circuit/paper.js'
import {solveDC} from '../../src/model/circuit/solve.js'
import {checkSteps} from '../../src/model/lecture/check.js'
import {bend} from '../../src/model/lecture/ray.js'
import {aloudOf} from '../../src/model/lecture/said.js'
import {ActionSchema} from '../../src/model/lecture/schema.js'
import {corners,placesOf,rectOf} from '../../src/model/lecture/scene.js'
import {electricalDrawing} from '../../src/model/lecture/visual/signalguide-board.js'

const c='画出 6 V 理想电源，3 Ω 和 6 Ω 两个电阻并联。'
const r='入射角为 30°，光从空气进入水中。画出法线和折射光线。'
const g='把 A 和 B 接到与门，输出再接一个非门，画出逻辑电路。'
const picture=(line:string,kind='wiring',context:string[]=[],zh=true)=>electricalDrawing(kind,[],line,context,'drawing',zh)
function checked(line:string,kind='wiring',context:string[]=[],zh=true){
  const action=picture(line,kind,context,zh)
  if(!action)throw Error('Missing drawing for '+line)
  expect(ActionSchema.parse(action)).toEqual(action)
  expect(checkSteps({kind:'lesson',steps:[{say:line,do:action}],onBoard:new Map(),checkTex:()=>null})).toEqual([])
  return action
}

describe('迁移 21 · 电源和电阻只有一种明确接法',()=>{
  it('原句与朗读均为真正的电阻并联，两个支路同压，干路电流等于支路之和',()=>{
    for(const line of [c,aloudOf(c)]){
      const a=checked(line,'wiring',['并联电路','电路'])
      if(a.type!=='schematic')throw Error(a.type)
      expect(a.circuit.parts.map(p=>[p.kind,p.value])).toEqual([['source',6],['resistor',3],['resistor',6]])
      const s=solveDC(a.circuit)
      if(!s.ok)throw Error(s.issue[1])
      expect(s.graph.dots).toHaveLength(2)
      expect(s.part.R1).toMatchObject({volts:6,amps:2})
      expect(s.part.R2).toMatchObject({volts:6,amps:1})
      expect(s.total).toBe(3)
      const plan=page(a.circuit,s.graph)
      expect(plan.W).toBeLessThanOrEqual(382)
      expect([...plan.captions.values()].every(q=>q.y>0&&q.y<plan.H&&q.x>0&&q.x<plan.W)).toBe(true)
    }
  })
  it('串联保留阻值和编号，输入支持明确单位和相邻一句的省略',()=>{
    const examples:[string,string[],number[]][]=[
      ['电池电压为 12 伏，画出 2 欧、4 欧、6 欧三个电阻串联。',[],[12,2,4,6]],
      ['Draw two resistors of 2-kilohms and 1-kilohm in series with a 9 V source.',[],[9,2000,1000]],
      ['画出这个串联电路。',['理想电源为 0.6 V，R₂ = 200 mΩ，R₁ = 0.4 Ω。'],[.6,.2,.4]],
      [String.raw`画出 $9\,\mathrm{V}$ 电源，$3\,\Omega$ 和 $6\,\Omega$ 两个电阻串联。`,[],[9,3,6]],
    ]
    for(const [line,context,values] of examples){
      const a=checked(line,'wiring',context,!line.startsWith('Draw'))
      if(a.type!=='schematic')throw Error(a.type)
      expect(a.circuit.parts.map(p=>p.value)).toEqual(values)
      if(context.length)expect(a.circuit.parts.map(p=>p.id)).toEqual(['V','R2','R1'])
      const s=solveDC(a.circuit)
      if(!s.ok)throw Error(s.issue[1])
      expect(s.graph.dots).toHaveLength(0)
      const total=values[0]!/values.slice(1).reduce((x,y)=>x+y)
      for(const p of a.circuit.parts.slice(1))expect(s.part[p.id]!.amps).toBeCloseTo(total,10)
    }
  })
  it('不借用默认值、不丢元件、不凭一个电压数字认定电源',()=>{
    for(const line of [
      '画出 3 Ω 和 6 Ω 并联。','画出 6 V 电源和两个电阻并联。','6 V 电池、3 Ω 和 6 Ω，画出接线。',
      '6 V 电源，3 Ω 和 6 Ω 串联，再和 9 Ω 并联。','6 V 电源，画出 3 Ω、6 Ω 加一个未知 R3 并联。',
      '6 V 电源，画出 3 Ω 和 6 Ω 两个电阻并联一只电容。','6 V 电源，画出 3 Ω 和 6 Ω 两个灯泡并联。',
      '电源未知，R1 两端电压为 6 V，3 Ω、6 Ω 两电阻串联。','画出 6 V 交流电源，3 Ω 和 6 Ω 并联。',
      '画出 6 V 电源，3 Ω、6 Ω 三个电阻串联。','画出 6 V 电源，−3 Ω、6 Ω 两电阻串联。',
      '画出 6 V 电源，0 Ω 和 6 Ω 并联。','6 V 和 9 V 两个电源，3 Ω 和 6 Ω 串联。',
      'Draw a 6 V battery with 3 and 6 ohm resistors in parallel.','不用画图。'+c,
    ])expect(picture(line),line).toBeUndefined()
    expect(picture('画出两个电阻并联。','wiring',['这一步先看电阻。',c])).toBeUndefined()
    expect(picture('继续。','wiring',[c])).toBeUndefined()
  })
})

describe('迁移 22 · 有向的单界面折射',()=>{
  it('原题与朗读使用原生介质表，写清近似；换方向后按相应入射角判断全反射',()=>{
    for(const line of [r,aloudOf(r)]){
      const a=checked(line,'geometry',['光的折射','物理'])
      if(a.type!=='ray')throw Error(a.type)
      expect(a).toMatchObject({from:'air',to:'water',angle:30})
      expect(a.label).toMatch(/近似/)
      expect(bend(a).out).toBeCloseTo(22.03,2)
    }
    const b=checked('Draw the ray from water into air. The angle of incidence is 60 degrees.','geometry',[],false)
    if(b.type!=='ray')throw Error(b.type)
    expect(b).toMatchObject({from:'water',to:'air',angle:60})
    expect(bend(b).out).toBeNull()
    expect(b.label).toMatch(/approx/)
  })
  it('入射角与法线夹角都能读，正入射不折转，保留给定角度',()=>{
    for(const [line,angle] of [
      ['画出从空气射入水中的光路，入射光线与法线的夹角为 0°。',0],
      ['画出从空气以 45° 的入射角射入水中的光线。',45],
      ['入射角 85°，光从空气进入水中，看折射方向。',85],
      [String.raw`光从空气入射到水中，入射角 $32.5^\circ$，画出光路。`,32.5],
    ] as const){
      const a=checked(line,'geometry')
      if(a.type!=='ray')throw Error(a.type)
      expect(a.angle).toBe(angle)
      expect(bend(a).out).toBeCloseTo(Math.asin(Math.sin(Math.PI*angle/180)/1.333)*180/Math.PI,9)
    }
    expect(checked('画出法线与折射光线。','geometry',['光从水射入空气，入射角为 20°。'])).toMatchObject({from:'water',to:'air',angle:20})
  })
  it('拒绝未知材料、题给其他折射率、相反角度、镜面或多界面',()=>{
    for(const line of [
      '入射角 30°，画出折射光线。','从空气进入水中，画出法线和折射线。','光从某介质进入水中，入射角 30°。',
      '光和水面夹角为 30°，光从空气进入水中。画出光路。','折射角是 30°，光从空气进入水中。画光路。',
      '入射角为 30°，空气和水的交界面，画出折射光线。','入射角 90°，光从空气进入水中。',
      '入射角 30°，从空气入射到海水中。','入射角 30°，从空气进入水银。','入射角 30°，从空气进入玻璃。',
      '入射角为 30°，从空气进入水中，水的折射率为 1.4。','入射角 30° 或 45°，光从空气射向水。',
      '入射角 30°，从空气射入水中再射到空气中。','入射角 −10°，从空气进入水中。','不必画。'+r,
    ])expect(picture(line,'geometry'),line).toBeUndefined()
  })
})

describe('迁移 19 · 与门接非门',()=>{
  it('按题画两个独立逻辑符号与中间导线，取反圆接触非门输出引脚',()=>{
    for(const line of [g,aloudOf(g),'Wire A and B to an AND gate followed by a NOT gate.']){
      const a=checked(line,'wiring',['组合逻辑','数字逻辑'],!line.startsWith('Wire'))
      if(a.type!=='scene')throw Error(a.type)
      const parts=Object.fromEntries(a.parts.map(p=>[p.id,p])),at=placesOf(a.parts)
      const edge=(key:string,side:'left'|'right')=>{
        const xs=corners(parts[key]!,at.get(key)!).map(p=>p.x)
        return side==='left'?Math.min(...xs):Math.max(...xs)
      }
      expect(parts.between!.x).toBeCloseTo(edge('and','right'))
      expect(parts.between!.x2).toBeCloseTo(edge('not','left'))
      expect(parts.bubble!.x!-parts.bubble!.r!).toBeCloseTo(edge('not','right'))
      expect(parts.bubble!.x!+parts.bubble!.r!).toBe(parts.leadOut!.x)
      for(const p of a.parts.filter(v=>v.is==='text')){
        const q=rectOf(p,at.get(p.id)!,3)
        expect(q.x>=0&&q.x+q.w<=100&&q.y>=0&&q.y+q.h<=70).toBe(true)
      }
    }
  })
  it('单颗与非门与两级区分，拒绝未给输入、混接、错序与真值表',()=>{
    const a=checked('把 X 和 Z 接入一个与非门，画出接线。')
    if(a.type!=='scene')throw Error(a.type)
    expect(a.parts.filter(p=>p.is==='shape')).toHaveLength(2)
    expect(a.parts.find(p=>p.id==='inA')!.text).toBe('X')
    expect(a.parts.some(p=>p.id==='between')).toBe(false)
    for(const line of ['画与门接非门。','A 和 B 接到非门再接与门。','A、B、C 接到与门。','A 和 B 接到或门再接非门。','列出 A 和 B 的与非门真值表。','A 和 B 接到与门和非门。','画出电阻的伏安曲线。'])
      expect(picture(line),line).toBeUndefined()
  })
})

it('省略说法不得悄悄删掉支路、取反、界面约束，旧题不能替换当前问题',()=>{
  for(const line of [
    '6 V 电源，3 Ω 和 6 Ω 并联后再串 2 Ω，画图。','画出 6 V 电池，先串 3 Ω、6 Ω，再并 2 Ω。',
    '画出 6 V 电源，3 Ω 和 6 Ω 并联，第三条支路阻值未知。','6 V 电源，3 Ω 和 6 Ω 串联另接一个电流计。',
    '把 A 和 B 接到与门，输出再接一个或非门。','把 A 和 B 分别接到两个与门。','画出 A 和 B 先取反再接与门。',
    '把 a、b、c 接入一个与门。','把 A 和 B 接到与门，输出推动 LED。',
  ])expect.soft(picture(line),line).toBeUndefined()
  for(const line of [
    '入射角 30° 是相对界面量的，光从空气进入水中。','光从氨水进入空气，入射角 30°。',
    '入射角 30°，光从空气进入水中，后面还有一层玻璃。','入射角 30°，光从空气进入水中，图上只画反射光。',
  ])expect.soft(picture(line,'geometry'),line).toBeUndefined()
  expect.soft(picture('折射这个概念的定义是什么？','geometry',[r])).toBeUndefined()
  expect.soft(picture('这里的电阻两个字怎么写？','wiring',[c])).toBeUndefined()
  expect.soft(picture('这句话里逻辑电路是什么意思？','wiring',[g])).toBeUndefined()
})
