import {describe,expect,it} from 'vitest'
import {halfCycle,halfrect,sine} from '../../src/model/lecture/labs/signalguide-half.js'
import {invamp,inverter} from '../../src/model/lecture/labs/signalguide-inv.js'

const h={vp:1.4,drop:.7,rl:1,hz:50},i={vin:1,rin:10,rf:30,limit:6}

describe('单管正向半波整流',()=>{
  it('同步两波形，导通门槛只接触，无电流。频率只改变实际时间',()=>{
    const b=halfCycle(h)
    expect(b.angle).toBeCloseTo(120,11)
    expect(b.at(b.on)).toMatchObject({vin:.7,v:0,current:0,edge:true,live:false})
    expect(b.at(b.off)).toMatchObject({v:0,current:0,edge:true,live:false})
    expect(b.at(b.on+1e-9).v).toBeGreaterThan(0)
    expect(b.at(b.off+1e-9).live).toBe(false)
    expect(b.at(1.5)).toMatchObject({vin:1.4,vd:.7,v:.7,current:.7,ms:5})
    expect(b.at(4.5)).toMatchObject({vin:-1.4,vd:-1.4,v:0,current:0,ms:15})
    expect(halfCycle({...h,hz:100,rl:2}).at(1.5)).toMatchObject({ms:2.5,v:.7,current:.35})
    for(const t of [0,3,6])expect(sine(t)).toBe(0)
  })
  it('独立积分检验整周期平均、有效值和两端极限',()=>{
    for(const drop of [0,.3,.7,1.38,1.4,2]){
      const b=halfCycle({...h,drop})
      let area=0,square=0
      const n=50000
      for(let k=0;k<n;k++){
        const v=Math.max(0,1.4*Math.sin(2*Math.PI*k/n)-drop)
        area+=v/n
        square+=v*v/n
      }
      expect(b.avg).toBeCloseTo(area,8)
      expect(b.rms).toBeCloseTo(Math.sqrt(square),8)
    }
    const ideal=halfCycle({...h,drop:0})
    expect(ideal.avg).toBe(1.4/Math.PI)
    expect(ideal.rms).toBe(.7)
    expect(ideal.angle).toBe(180)
    expect(halfCycle({...h,drop:1.4}).at(1.5)).toMatchObject({edge:true,current:0})
    expect(halfCycle({...h,drop:1.4+1e-12}).angle).toBe(0)
    const narrow=halfCycle({...h,drop:1.4-1e-12})
    expect(narrow.avg).toBeGreaterThan(0)
    expect(narrow.rms).toBeGreaterThan(narrow.avg)
    expect(narrow.rms).toBeLessThan(narrow.peak)
  })
  it('没有给 R 和 f 时只计算电压和相位',()=>{
    const p={...h,rl:0,hz:0}
    expect(halfCycle(p).at(1.5)).toMatchObject({ms:null,current:null,phase:90,v:.7})
    expect(halfrect.given!(p,true)).not.toMatch(/Hz|kΩ/)
    expect(halfrect.spec.sample(p,1.5,false).metrics.map(r=>r.value)).toEqual(expect.arrayContaining(['R unknown','f unknown']))
  })
})

describe('反相负反馈、限幅与虚地',()=>{
  it('正负输入与同相端接地，零输出不产生负零，未设限时不虚构电源轨',()=>{
    expect(inverter(i,0)).toMatchObject({vin:0,output:0,current:0,minus:0})
    expect(inverter(i,6)).toMatchObject({output:-3,minus:0,current:.1,gain:-3})
    expect(inverter({...i,vin:-1},6)).toMatchObject({output:3,minus:0,current:-.1})
    expect(inverter({...i,vin:7,limit:0},6)).toMatchObject({output:-21,knee:null,clipped:false})
  })
  it('十进制临界点与两侧分开，关键帧重算正确',()=>{
    const p={...i,vin:.1,rf:3,rin:1,limit:.3}
    expect(inverter(p,6)).toMatchObject({edge:true,output:-.3,minus:0,clipped:false})
    expect(inverter({...p,vin:.1-1e-12},6)).toMatchObject({edge:false,clipped:false})
    expect(inverter({...p,vin:.1+1e-12},6)).toMatchObject({edge:false,clipped:true})
    const sweep={...i,vin:3}
    const k=invamp.moments(sweep,6).find(m=>m.key==='knee')!
    expect(inverter(sweep,k.t)).toMatchObject({vin:2,edge:true,output:-6,minus:0})
    expect(inverter(sweep,6)).toMatchObject({vin:3,clipped:true,minus:.75,output:-6,current:.225})
  })
  it('限幅后仍满足两个电阻的电流守恒',()=>{
    for(const vin of [-4,-2,.6,2,3.5])for(const t of [0,1,3,5.7,6]){
      const a=inverter({...i,vin},t)
      expect((a.vin-a.minus)/a.rin).toBeCloseTo(a.current,12)
      expect((a.minus-a.output)/a.rf).toBeCloseTo(a.current,12)
      expect(Math.abs(a.output)).toBeLessThanOrEqual(a.limit)
      if(a.clipped)expect(Math.sign(a.minus)).toBe(Math.sign(a.vin))
    }
  })
})
