import {describe,expect,it} from 'vitest'
import {bind} from '../../src/model/lecture/visual/bind-mechanisms.js'
import {shaft,shafttwist} from '../../src/model/lecture/labs/mechanisms-shaft.js'
import {crank,slidercrank} from '../../src/model/lecture/labs/mechanisms-crank.js'
import {shaftLesson} from '../../tools/lessons/labs/mechanisms-shaft.js'
import {crankLesson} from '../../tools/lessons/labs/mechanisms-crank.js'

const tube='等截面空心圆轴受纯扭转，一端固定。外径 40 mm，内径 20 mm，轴长 0.8 m，剪切模量 80 GPa。从自由端看施加逆时针扭矩 100 N·m。在线弹性范围内，右侧孔壁的切应力是多少？'
const solid='A uniform solid circular shaft in pure torsion has diameter 25 mm, length 60 cm and shear modulus 26000 MPa. One end is fixed. Apply a torque of 40000 N·mm clockwise as viewed from the free end. Assume linear elasticity. Find the twist angle.'
const drive='对心曲柄滑块机构，曲柄半径 25 mm，连杆长 65 mm。曲柄从水平向右起，以 60 rpm 逆时针匀速转动。滑块受向左推力 120 N，忽略摩擦和惯性。曲柄转到 90° 时，滑块销距轴心多远？'
const linkage='An in-line slider-crank has a crank radius of 3 cm and a rod length of 0.1 m. The crank starts pointing right and rotates counterclockwise at a constant 120 rpm. A 0.2 kN push acts left on the slider. Ignore friction and inertia. Find the slider velocity at 270°.'
type Name='shafttwist'|'slidercrank'
function ready(model:Name,text:string){
  const b=bind(model,text)
  expect(b.status,b.reason??text).toBe('ready')
  return Object.fromEntries(b.params.map(a=>[a.key,a.value]))
}
function reject(model:Name,text:string,changes:readonly (readonly [string,string])[]){
  for(const [old,next] of changes){
    const s=text.replace(old,next)
    expect(s).not.toBe(text)
    expect(bind(model,s).status,old+' → '+next).not.toBe('ready')
  }
}

describe('理想圆轴条件绑定',()=>{
  it('观察端不明时不传有符号扭矩，也不从问题借视角或正号约定',()=>{
    const noView=tube.replace('从自由端看','')
    for(const text of [noView,noView+'请从自由端看，扭转角为正吗？',tube.replace('逆时针','')+'问逆时针为正吗？']){
      const b=bind('shafttwist',text)
      expect(b.status,text).toBe('partial')
      expect(b.params.map(p=>p.key)).not.toContain('torque')
    }
  })
  it('内外直径换成半径，顺时针为负，数字接回原模型和真实孔壁停点',()=>{
    const h=ready('shafttwist',tube),s=ready('shafttwist',solid)
    expect(h).toEqual(shaftLesson.p)
    expect(s).toEqual({outer:12.5,inner:0,length:600,shear:26,torque:-40})
    expect(ready('shafttwist','请画出这道题。'+tube.replace('施加逆时针扭矩 100 N·m','自由端受 100 N·m 的逆时针扭矩'))).toEqual(h)
    expect(ready('shafttwist',solid.replace('Apply a torque of 40000 N·mm clockwise','Apply a 40000 N·mm clockwise torque'))).toEqual(s)
    const right=shafttwist.moments(h,8).find(m=>m.key==='right')!
    expect(shaft(h,right.t)!.local).toBeCloseTo(4.244131816,8)
    expect(shaft(s,8)!.deg).toBeCloseTo(-1.379115365,8)
    for(const t of shaftLesson.setup!)expect(ready('shafttwist',t)).toEqual(shaftLesson.p)
  })
  it('保留非整格原值、符号、大小写和复合单位，实心才可由题意得出 r = 0',()=>{
    const s='等截面空心圆轴一端固定，弹性纯扭转。R=2.015 cm，r=9.95 mm，L=0.8012 m，G=79000 MPa。以自由端看逆时针为正，T=−0.125 kN·m。'
    expect(ready('shafttwist',s)).toEqual({outer:20.15,inner:9.95,length:801.2,shear:79,torque:-125})
    expect(ready('shafttwist',tube.replace('逆时针扭矩 100 N·m','顺时针扭矩 100000 N mm')).torque).toBe(-100)
    expect(ready('shafttwist',solid.replace('diameter 25 mm','radius 12.5 mm')).inner).toBe(0)
    expect(ready('shafttwist',tube.replace('80 GPa','80000 N/mm²')).shear).toBe(80)
  })
  it('方向要来自题设。题尾的反问、反向的正方向约定或第二种工况都不能代入',()=>{
    const missing=tube.replace('逆时针','').replace('右侧孔壁的切应力是多少？','它会逆时针转吗？')
    expect(bind('shafttwist',missing).status).toBe('partial')
    expect(bind('shafttwist',tube.replace('逆时针','').replace('N·m。','N·m，是顺时针吗？')).status).toBe('partial')
    reject('shafttwist',tube,[
      ['施加逆时针扭矩','顺时针为正，施加扭矩'],['100 N·m','100 N·m，再增至 200'],
      ['逆时针扭矩','扭矩'],['逆时针扭矩 100 N·m','逆时针扭矩 100 N·m，随后扭矩反向'],
    ])
    const positive=solid.replace('40000 N·mm clockwise','+40000 N·mm counter-clockwise')
    expect(ready('shafttwist',positive).torque).toBe(40)
  })
  it('不从缺项、相反视角、单位错误、已知读数或变参偷补题设',()=>{
    expect(bind('shafttwist',tube.replace('内径 20 mm，','')).status).toBe('partial')
    expect(bind('shafttwist',solid.replace('solid ','')+' Is the shaft solid?').status).toBe('partial')
    for(const missing of ['等截面','一端固定','在线弹性范围内','剪切模量 80 GPa']){
      expect(bind('shafttwist',tube.replace(missing,'')).status,missing).toBe('partial')
    }
    expect(bind('shafttwist',tube+'把扭矩改为 80 N·m。').status).toBe('conflict')
    expect(bind('shafttwist',tube+'把内径增大 10% 会怎样？').status).toBe('conflict')
    reject('shafttwist',tube,[
      ['外径 40 mm','外径 40'],['内径 20 mm','内径 40 mm'],['空心圆轴','实心圆轴'],['空心圆轴','开键槽的空心圆轴'],
      ['等截面','阶梯'],['等截面','非均匀'],['施加逆时针','在轴中点施加逆时针'],['一端固定','两端固定'],['轴长 0.8 m，',''],['剪切模量','杨氏模量'],['80 GPa','80 MPa/s'],
      ['剪切模量 80 GPa','读数为 80 GPa'],['逆时针',''],['从自由端看','从固定端看'],['100 N·m','−100 N·m'],
      ['100 N·m','100 N'],['100 N·m','100 N/m'],['100 N·m','100 N·m 或 200 N·m'],['100 N·m','±100 N·m'],
      ['100 N·m','100 N·m，再把内径减半'],['100 N·m','100 N·m，另加轴向拉力 5 kN'],
    ])
    reject('shafttwist',solid,[['solid ',''],['solid ','non-solid '],['clockwise','counterclockwise or clockwise'],['40000 N·mm','40000 N·m']])
  })
})

describe('对心曲柄滑块条件绑定',()=>{
  it('未明确转向或受力点时不回传有方向的参数，忽略摩擦与惯性时允许恒力',()=>{
    for(const [key,text] of [
      ['rpm',drive.replace('逆时针','')],['push',drive.replace('向左','')],
      ['push',drive.replace('滑块受','滑块旁的连杆受')],
      ['push',drive.replace('滑块受','滑块施加').replace('120 N','120 N 给连杆')],
      ['rpm',drive.replace('以 60 rpm','连杆以 60 rpm')],
    ] as const){
      const b=bind('slidercrank',text)
      expect(b.status,text).not.toBe('ready')
      expect(b.params.map(p=>p.key)).not.toContain(key)
    }
    expect(ready('slidercrank',drive.replace('向左推力','向左的恒力').replace('摩擦和惯性','摩擦与惯性'))).toEqual(crankLesson.p)
  })
  it('杆长、转速与滑块推力分别取值，转角留给停点选择',()=>{
    const a=ready('slidercrank',drive),b=ready('slidercrank',linkage)
    expect(a).toEqual(crankLesson.p)
    expect(b).toEqual({radius:30,rod:100,rpm:120,push:200})
    expect(crank(a,2)?.x).toBe(60)
    const t=slidercrank.moments(b,8).find(m=>m.key==='return')!.t
    expect(crank(b,t)?.velocity).toBeCloseTo(120*Math.PI,10)
    expect(crank(b,t)?.torque).toBeCloseTo(-6,12)
    for(const t of crankLesson.setup!)expect(ready('slidercrank',t)).toEqual(crankLesson.p)
    expect(ready('slidercrank',drive.replace('60 rpm','60.125 r/min')).rpm).toBe(60.125)
  })
  it('不偷换偏置、驱动力、方向、转动方式、死点退化与未知条件',()=>{
    expect(bind('slidercrank',drive.replace('向左','')).status).toBe('partial')
    expect(bind('slidercrank',drive.replace('对心','')+'是对心机构吗？').status).toBe('partial')
    expect(bind('slidercrank',drive.replace('忽略摩擦和惯性','')+'能忽略摩擦和惯性吗？').status).toBe('partial')
    const wrong=drive.replace('滑块受向左推力 120 N','滑块上有销，向左推力 120 N 施加在连杆上')
    expect(bind('slidercrank',wrong).status).not.toBe('ready')
    expect(bind('slidercrank',drive.replace('逆时针','')+'曲柄会逆时针转吗？').status).not.toBe('ready')
    reject('slidercrank',drive,[
      ['对心','偏置'],['对心','非对心'],['滑块受','滑块位于左侧支路，滑块受'],['对心',''],['逆时针','顺时针'],['逆时针',''],['向左推力','向右推力'],['向左推力','推力'],
      ['滑块受','连杆受'],['120 N','−120 N'],['120 N','120 N·m'],['120 N','120'],['60 rpm','60 rad/s'],
      ['60 rpm','60 或 80 rpm'],['65 mm','25 mm'],['65 mm','64 mm，后来改成 65 mm'],['忽略摩擦','考虑摩擦'],['忽略摩擦','不能忽略摩擦'],
      ['60 rpm','60 rpm 后转速加倍，再'],['曲柄从水平向右起','曲柄从竖直向上起'],
    ])
    reject('slidercrank',linkage,[['counterclockwise','clockwise'],['Ignore','Do not ignore'],['0.2 kN','0.2 kN or 0.3 kN'],['acts left','acts right']])
    expect(bind('shafttwist',drive).status).toBe('none')
    expect(bind('slidercrank',solid).status).toBe('none')
    expect(bind('pitothead',solid).status).toBe('none')
  })
})
