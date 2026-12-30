import {describe,expect,it} from 'vitest'
import {bind} from '../../src/model/lecture/visual/bind-mechanisms.js'
import {pitot,pitothead} from '../../src/model/lecture/labs/mechanisms-pitot.js'
import {pitotLesson} from '../../tools/lessons/labs/mechanisms-pitot.js'

const water='水在管中以 2 m/s 匀速流动，静压为 30 kPa（表压）。皮托管迎流口与管壁静压孔同高，接等粗 U 形差压计。来流密度为 1000 kg/m³，测压液密度为 13600 kg/m³。取 g = 9.81 m/s²，忽略损失。两侧液面高度差是多少？'
const oil='A Pitot nose and a wall tap at the same elevation feed a uniform U-tube. The inlet speed is 3 m/s and the static gauge pressure is 24500 Pa. The stream density is 800 kg/m³ and the manometer liquid density is 13.6 g/cm³. Assume steady incompressible flow, ignore losses and use g = 9.81 m/s². What is the total gauge pressure?'
const parse=(text:string)=>bind('pitothead',text)
function ready(text:string){
  const b=parse(text)
  expect(b.status,b.reason??text).toBe('ready')
  return Object.fromEntries(b.params.map(p=>[p.key,p.value]))
}
function reject(text:string,changes:readonly (readonly [string,string])[]){
  for(const [before,after] of changes){
    const s=text.replace(before,after)
    expect(s).not.toBe(text)
    expect(parse(s).status,before+' → '+after).not.toBe('ready')
  }
}

describe('同高皮托管与 U 形差压计的题面绑定',()=>{
  it('入口流速、静压表压与两密度直接驱动原课，两支各移动液面差的一半',()=>{
    const a=ready(water),b=ready(oil)
    expect(a).toEqual(pitotLesson.p)
    expect(b).toEqual({speed:3,static:24.5,density:800,liquid:13600})
    const end=pitothead.moments(a,8).find(m=>m.key==='end')!.t
    const full=pitot(a,end)!
    expect(full).toMatchObject({v:2,base:30,q:2,total:32})
    expect(full.head).toBeCloseTo(16.180444315,8)
    expect(full.up).toBeCloseTo(8.0902221575,8)
    expect(full.down).toBe(-full.up)
    expect(pitot(b,end)!.total).toBeCloseTo(28.1,12)
    expect(pitot(b,end)!.head).toBeCloseTo(28.66972477,8)
    expect(pitot(b,4)!.q).toBeCloseTo(.9,12)
  })
  it('共用末尾密度单位须有介质顺序，分别给单位时按各自角色换算',()=>{
    expect(ready(pitotLesson.setup![0])).toEqual(pitotLesson.p)
    for(const zh of [true,false])expect(ready(pitothead.given!(pitotLesson.p!,zh))).toEqual(pitotLesson.p)
    const named=pitotLesson.setup![1].replace('Densities','Stream and gauge liquid densities')
    expect(ready(named)).toEqual(pitotLesson.p)
    const inputs=water.replace('来流密度为 1000 kg/m³，测压液密度为 13600 kg/m³','测压液密度 13.6 g/cm³，来流密度 1 g/cm³')
    expect(ready(inputs)).toEqual(pitotLesson.p)
    const variants=water.replace('静压为 30 kPa（表压）','静压（表压）为 0.030125 MPa').replace('2 m/s','2.125 m/s')
    expect(ready(variants)).toEqual({...pitotLesson.p,speed:2.125,static:30.125})
    expect(ready(oil.replace('static gauge pressure is 24500 Pa','static pressure is 24.5 kPa (gauge)'))).toEqual(ready(oil))
    expect(ready(water.replace('2 m/s','0 m/s').replace('30 kPa','0 Pa'))).toEqual({...pitotLesson.p,speed:0,static:0})
    expect(ready(water+'计算得两侧液面差 16.18 mm。')).toEqual(pitotLesson.p)
    const symbols=water.replace('水在管中以 2 m/s 匀速流动','来流速度 v = 2 m/s').replace('静压为','静压 p =').replace('来流密度为','ρ =').replace('测压液密度为','ρₘ =')
    expect(ready(symbols)).toEqual(pitotLesson.p)
    expect(ready(water.replace('30 kPa','30 千帕').replace('同高','等高'))).toEqual(pitotLesson.p)
    expect(ready(water.replace('忽略损失','不考虑损失，忽略毛细作用'))).toEqual(pitotLesson.p)
    const level=oil.replace('A Pitot nose and a wall tap at the same elevation feed a uniform U-tube.','The two Pitot taps are level and feed a uniform U-tube.')
    expect(ready(level)).toEqual(ready(oil))
  })
  it('提问中的候选值和不明位置不能冒充题设',()=>{
    for(const [before,after,key] of [
      ['静压为 30 kPa（表压）。','静压为 30 kPa（表压）吗？','static'],
      ['静压为 30 kPa（表压）。','静压为 30 kPa（表压）还是 50？','static'],
      ['测压液密度为 13600 kg/m³。','测压液密度为 13600 kg/m³ 吗？','liquid'],
      ['水在管中以 2 m/s 匀速流动，','来流速度为 2 m/s 吗？','speed'],
    ] as const){
      const b=parse(water.replace(before,after))
      expect(b.status,after).not.toBe('ready')
      expect(b.params.map(p=>p.key),after).not.toContain(key)
    }
    reject(water,[
      ['皮托管迎流口与管壁静压孔同高','皮托管迎流口与地面同高，静压孔在另一点'],
      ['皮托管迎流口与管壁静压孔同高','皮托管接管壁静压孔，两点不在同一高度'],
      ['水在管中以 2 m/s 匀速流动','非定常水流的入口速度为 2 m/s'],
      ['忽略损失','不能忽略损失'],['忽略损失','迎流口未对准来流'],
    ])
  })
  it('不从总压、压差、绝对压、U 管液面位置或缺项倒填入口静压和速度',()=>{
    for(const s of ['水在管中以 2 m/s 匀速流动，','静压为 30 kPa（表压）。','来流密度为 1000 kg/m³，','测压液密度为 13600 kg/m³。']){
      expect(parse(water.replace(s,'')).status,s).toBe('partial')
    }
    for(const label of ['总压','动压','压差','差压','滞止压强','迎流口压力','静压与总压之差','压力','表压']){
      const b=parse(water.replace('静压为',label+'为'))
      expect(b.status,label).not.toBe('ready')
      expect(b.params.map(p=>p.key)).not.toContain('static')
    }
    reject(water,[
      ['（表压）',''],['（表压）','（绝压）'],['30 kPa','30'],['30 kPa','30 mm'],['30 kPa','30 kPa/s'],
      ['静压为 30 kPa（表压）','液面差为 30 mm'],['水在管中以 2 m/s 匀速流动','已知差压 2 kPa'],
      ['水在管中以 2 m/s 匀速流动','液面速度为 2 m/s'],['水在管中以 2 m/s 匀速流动','迎流口处速度为 0 m/s'],
      ['水在管中以 2 m/s 匀速流动','出口流速为 2 m/s'],['2 m/s','2 mm'],['2 m/s','2'],
      ['30 kPa（表压）','30 kPa，另有 32 kPa 表压'],['30 kPa（表压）','30 kPa，静压是表压吗？'],
    ])
    reject(oil,[['inlet speed','outlet flow speed'],['static gauge','total gauge'],['static gauge','static'],['static gauge','dynamic'],['24500 Pa','24.5 mm']])
    expect(parse('等粗 U 形管两液面相差 20 mm。求压力差。').status).toBe('none')
  })
  it('不猜测水和水银的密度，不对调两个已标明的密度，不拿未知物性作默认',()=>{
    expect(parse(pitotLesson.setup![1]).status).toBe('partial')
    reject(water,[
      ['来流密度为 1000 kg/m³','来流是水'],['测压液密度为 13600 kg/m³','测压液是水银'],
      ['测压液密度为 13600 kg/m³','来流密度为 13600 kg/m³'],['1000 kg/m³','1000'],['13600 kg/m³','13600 kg'],
      ['13600 kg/m³','1000 kg/m³'],['13600 kg/m³','990 kg/m³'],['13600 kg/m³','26000 kg/m³'],
      ['来流密度为 1000 kg/m³，测压液密度为 13600 kg/m³','两者密度为 1000、13600 kg/m³'],
      ['来流密度为 1000 kg/m³，测压液密度为 13600 kg/m³','来流与测压液密度分别为 1000 或 13600 kg/m³'],
    ])
    expect(parse(water.replace('13600 kg/m³','1000 kg/m³')).status).toBe('conflict')
    const wrongOrder=pitotLesson.setup![0].replace('1000、13600','13600、1000')
    expect(parse(wrongOrder).status).toBe('conflict')
  })
  it('不混用异高、倒置、可压缩、变参和不同重力，拒绝多余的已给差压或液面差',()=>{
    expect(parse(water.replace('同高','')+'两孔同高吗？').status).not.toBe('ready')
    reject(water,[
      ['同高','不等高'],['同高','并非同高'],['同高','高度不同'],['同高','，两液面等高'],['等粗 U 形差压计','普通压力表'],
      ['等粗','倒置'],['等粗','两支不等粗的'],['忽略损失','考虑黏性损失'],['匀速流动','非稳态流动'],
      ['2 m/s','−2 m/s'],['2 m/s','81 m/s'],['30 kPa','−1 kPa'],['30 kPa','5.001 MPa'],
      ['9.81 m/s²','10 m/s²'],['9.81 m/s²','9.81 m/s'],['2 m/s','2 或 4 m/s'],['30 kPa','默认 30 kPa'],
    ])
    reject(oil,[['incompressible','compressible'],['uniform U-tube','inverted U-tube'],['the same elevation','different elevations'],['at the same elevation','not at the same elevation']])
    for(const more of ['把速度改成 4 m/s。','若静压提高 20% 呢？','如果入口流速是 4 m/s 呢？','如果静压是 40 kPa 表压呢？','已知液面差为 1 mm。','已知总压为 55 kPa。','压差为 10 kPa。']){
      expect(parse(water+more).status,more).not.toBe('ready')
    }
  })
})
