import {renderToStaticMarkup} from 'react-dom/server'
import {describe,expect,it} from 'vitest'
import {models} from '../../src/model/lecture/labs/waves.js'
import {views} from '../../src/client/lecture/labs/waves.js'
import {Hand} from '../../src/client/lecture/physics/drag.js'
import {Position} from '../../src/client/lecture/labs/paper.js'
import type {Params} from '../../src/model/lecture/labs/lab-kit.js'
import {motorAt,motorEnd,speedScale} from '../../src/model/lecture/labs/waves-motor.js'
import {phaseFrame} from '../../src/model/lecture/labs/machines.js'
import {phasor,meterTop} from '../../src/model/lecture/labs/waves-phasor.js'
import {alternating} from '../../src/model/lecture/labs/electric.js'
import {scopeEnd,switchedRC} from '../../src/model/lecture/labs/waves-switch.js'

function picture(name:keyof typeof models,p:Params,phase:'place'|'done',compact=true,zh=true){
  const Scene=views[name],model=models[name],forecast=model.study.forecast!
  const mark={phase,axis:{...forecast.scale(p),unit:forecast.unit},label:forecast.en,timed:false,describe:String,set:()=>{}}
  const t=model.moments(p,model.spec.duration(p)).find(v=>v.key===model.spec.predictAt)!.t
  return renderToStaticMarkup(<svg><Position.Provider value={mark}>
    <Scene uid="test" name={name} p={p} t={t} compact={compact} zh={zh}/>
  </Position.Provider></svg>)
}

describe('RC · 同一只电容在两条支路间换路',()=>{
  const p={volts:10,r:1000,cap:1000,rd:1000,cut:Math.LN2}
  it('半充时电压、电荷和能量连续，当刻取右侧电流',()=>{
    const left=switchedRC(p,p.cut-1e-10),a=switchedRC(p,p.cut),right=switchedRC(p,p.cut+1e-10)
    expect(a).toMatchObject({after:true,voltage:5,charge:5000,current:-5,before:5,right:-5})
    expect(a.energy).toBeCloseTo(.0125,10)
    for(const q of [left,right]){
      expect(q.voltage).toBeCloseTo(a.voltage,8)
      expect(q.charge).toBeCloseTo(a.charge,5)
      expect(q.energy).toBeCloseTo(a.energy,9)
    }
    expect(left.current).toBeCloseTo(5)
    expect(right.current).toBeCloseTo(-5)
  })
  it('放电电阻加倍，只影响换路之后的曲线',()=>{
    const q=models.rcswitch.study.compare!(p)
    expect(q).toEqual({...p,rd:2000})
    expect(switchedRC(q,.25).voltage).toBe(switchedRC(p,.25).voltage)
    expect(switchedRC(q,p.cut)).toMatchObject({current:-2.5,voltage:5,tauB:2})
    expect(switchedRC(q,p.cut+1).voltage).toBeCloseTo(5/Math.sqrt(Math.E),10)
    expect(switchedRC(p,p.cut+1).voltage).toBeCloseTo(5/Math.E,10)
  })
  it('零时换路、窗末换路和零电源均有定义',()=>{
    expect(switchedRC({...p,cut:0},0).voltage).toBe(0)
    expect(switchedRC({...p,volts:0},4).energy).toBe(0)
    const q={...p,cut:scopeEnd}
    expect(switchedRC(q,scopeEnd).current).toBeCloseTo(-10*(1-Math.exp(-scopeEnd)))
    expect(models.rcswitch.moments(q,scopeEnd).every(m=>m.t<=scopeEnd)).toBe(true)
  })
  it('拨刀闸只在 A 路提供，已经在 B 路时明确另开一轮',()=>{
    const Scene=views.rcswitch,controls=models.rcswitch.spec.controls
    const draw=(t:number)=>renderToStaticMarkup(<svg><Hand.Provider value={{zh:true,p,t,controls,duration:4,tick:'',change(){}}}>
      <Scene name="rcswitch" uid="test" zh trying p={p} t={t}/>
    </Hand.Provider></svg>)
    expect(draw(.25)).toContain('点刀闸，此刻换到 B')
    expect(draw(p.cut)).toContain('再充电，重新从零开始')
    expect(draw(2)).not.toContain('点刀闸，此刻换到 B')
  })
  it('先猜只画电路和电压尺，揭晓两段电流分开绘制',()=>{
    const first=picture('rcswitch',p,'place'),done=picture('rcswitch',p,'done',false,false)
    expect(first).toContain('data-guess-axis="y"')
    expect(first).not.toMatch(/data-answer|<polyline|电压 5 V|−5 mA|-5 mA/)
    expect(done).toContain('data-answer=""')
    expect(done).toContain('Voltage 5 V')
    expect(done.match(/data-spot="current"/g)).toHaveLength(2)
  })
})

describe('交流 · 分压相量、瞬时投影与有效值',()=>{
  const p={r:30,xl:60,xc:20,amps:1,hertz:50,probe:0}
  it('电压表读 30、60、20 V，合成 50 V，正峰在单独的物理时刻',()=>{
    const a=phasor(p,0)
    expect(a).toMatchObject({ur:30,ul:60,uc:20,rms:50,current:Math.SQRT2})
    expect(a.degrees).toBeCloseTo(53.1301)
    expect(phasor(p,a.voltagePeak).source).toBeCloseTo(50*Math.SQRT2,10)
    expect(phasor(p,a.period/4).current).toBe(0)
    expect(phasor(p,a.period/4).source).toBeCloseTo(-40*Math.SQRT2,10)
    expect(meterTop(p)).toBeGreaterThanOrEqual(110)
  })
  it('每刻满足电压矢量与投影求和，换电流正峰为原点后与原串联求解器一致',()=>{
    for(const xc of [20,60,80])for(let i=0;i<=36;i++){
      const t=i/(36*p.hertz),a=phasor({...p,xc},t)
      expect(a.vr+a.vl+a.vc).toBeCloseTo(a.source,11)
      expect(a.rx+a.lx+a.cx).toBeCloseTo(a.sx,11)
      expect(Math.hypot(a.sx,a.source)).toBeCloseTo(a.peak,10)
      const b=alternating({r:p.r,hertz:p.hertz,volts:a.peak,cap:a.cap!,induct:a.induct},t+a.phase/a.w)
      for(const k of ['current','source','vr','vl','vc'] as const)expect(a[k]).toBeCloseTo(b[k],10)
    }
  })
  it('一个周期内平方平均再开方，感性、谐振、容性和旁路均可读',()=>{
    for(const [xl,xc] of [[60,0],[60,20],[60,60],[60,80],[0,60],[0,0]] as const){
      const q={...p,xl,xc},a=phasor(q,0),n=128
      let sum=0
      for(let i=0;i<n;i++)sum+=phasor(q,a.period*i/n).source**2/n
      expect(Math.sqrt(sum)).toBeCloseTo(a.rms,10)
      expect(Math.sign(a.phase)).toBe(Math.sign(xl-xc))
      if(!xc)expect(a.cap).toBeNull()
    }
  })
  it('先猜保留三只电压表，隐藏波形、合成箭头和源读数',()=>{
    const first=picture('acphasor',p,'place'),done=picture('acphasor',p,'done',false,false)
    expect(first).toContain('data-guess-axis="x"')
    expect(first).toContain('60 V')
    expect(first).not.toMatch(/data-answer|data-spot="sum"|data-spot="wave-U"|>50 V</)
    expect(done).toContain('data-answer=""')
    expect(done).toContain('>50 V<')
  })
})

describe('异步电机 · 小转差稳态和两个机械标记',()=>{
  const p={hz:50,pairs:2,load:50,idle:0,rated:4}
  it('四极半载，电角 360° 只转半圈，磁场转一圈后转子落后 7.2°',()=>{
    expect(motorAt(p,.02)).toMatchObject({electrical:360,mechanical:180,rotor:176.4})
    expect(motorAt(p,.04)).toMatchObject({sync:1500,rpm:1470,delta:30,slip:2,gap:7.2,turn:.04})
  })
  it('只加负载，磁场不减速，满载 4 个机械圈后角度差累积到 57.6°',()=>{
    const q=models.slipmotor.study.compare!(p)
    expect(q).toEqual({...p,load:100})
    expect(motorAt(q,.04)).toMatchObject({sync:1500,rpm:1440,gap:14.4})
    expect(motorAt(q,motorEnd)).toMatchObject({sync:1500,rpm:1440,gap:57.6,slip:4})
    expect(motorAt({...q,load:50},.04)).toEqual(motorAt(p,.04))
  })
  it('空载无损极限和考虑空载损耗的标定不可互换',()=>{
    expect(motorAt({...p,load:0},motorEnd)).toMatchObject({rpm:1500,gap:0})
    expect(motorAt({...p,load:0,idle:.4},motorEnd)).toMatchObject({rpm:1494,slip:.4})
    expect(motorAt({...p,idle:.4},.04)).toMatchObject({rpm:1467,slip:2.2})
    expect(motorAt({...p,idle:.4,load:100},.04).rpm).toBe(1440)
  })
  it('全部极对数与原旋转磁场同相同速，整圈可达，累计夹角不越界',()=>{
    for(const pairs of [1,2,3,4])for(const hz of [25,50,60,75])for(const load of [0,50,100]){
      const q={...p,pairs,hz,load,rated:5},a=motorAt(q,motorEnd),axis=speedScale(q)
      expect(a.mechanical).toBe(phaseFrame(q,motorEnd).mechanical)
      expect(a.sync).toBe(60*hz/pairs)
      expect(a.turn).toBeLessThanOrEqual(motorEnd)
      expect(motorAt(q,a.turn).mechanical).toBeCloseTo(360,10)
      expect(a.gap).toBeLessThan(360)
      expect(a.rpm).toBeGreaterThanOrEqual(axis.min)
      expect(a.rpm).toBeLessThanOrEqual(axis.max)
    }
  })
  it('猜之前两标记从对齐开始，隐藏转速线和落后角',()=>{
    const first=picture('slipmotor',p,'place'),done=picture('slipmotor',p,'done',false,false)
    expect(first).toContain('data-guess-axis="y"')
    expect(first).not.toMatch(/data-answer|1470|7\.2°|data-spot="load-line"|<path[^>]*data-spot="gap"/)
    expect(done).toContain('data-answer=""')
    expect(done).toContain('Rotor 1470 r/min')
    expect(done).toContain('Lag 7.2°')
  })
})

it('中英文短标题指向对应实验，保留普通充放电、扫频谐振与相序给原课',()=>{
  const topics=[
    [models.rcswitch,['电容电压是否连续','充电一半切断电源','switching an RC circuit'],'RC 电路充放电'],
    [models.acphasor,['交流串联相量','有效值与峰值','RMS vs peak'],'串联 RLC 谐振与相位'],
    [models.slipmotor,['同步转速与转差','异步电动机','induction motor slip'],'三相旋转磁场与相序'],
  ] as const
  for(const [model,phrases,previous] of topics){
    for(const text of [model.spec.title,model.spec.en,...phrases])expect(model.cue.test(text),text).toBe(true)
    expect(model.cue.test(previous)).toBe(false)
  }
})
