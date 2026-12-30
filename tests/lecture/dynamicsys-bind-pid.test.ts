import {describe,expect,it} from 'vitest'
import {bind} from '../../src/model/lecture/visual/bind-dynamicsys.js'
import {drop,pidclamp,pidLoop} from '../../src/model/lecture/labs/dynamicsys-pid.js'
import {examples} from '../../tools/lessons/labs/dynamicsys.js'

const zh='并联式 PID，执行器限幅 ±1 V。一阶对象 G(s)=1/(s+1)，单位负反馈，初始状态全为零。每 0.1 s 采样，拍间保持 u。Kp=2，Ki=2 s⁻¹，Kd=0.1 s。D 对测量值作负后向差分。先施加 u，再按本拍误差更新积分，触限也照常积分。目标在 2 s 从 1.5 V 跳到 0 V。这一拍实际施加多少伏？'
const en='Use a parallel PID with actuator saturation at ±1 V. The plant G(s)=1/(s+1) has unity negative feedback. All states start at zero. Sample every 100 ms and hold u between samples. Kp=2, Ki=2 s⁻¹, Kd=100 ms. D uses the negative backward difference of the measured output. Update I from the current error after applying u. Hold I only at a limit when the error pushes farther out. The reference steps from 1.5 V to zero at 2 s. What voltage is applied at that instant?'
const always='触限也照常积分',guarded='只在触及限位且误差继续外推时暂停积分'
const basic={target:1.5,limit:1,kp:2,ki:2,kd:.1,guard:0}
const read=(s:string)=>bind('pidclamp',s)
function ready(text:string){
  const result=read(text)
  expect(result.status,text+' '+result.reason).toBe('ready')
  const p=Object.fromEntries(result.params.map(({key,value})=>[key,value]))
  const at=pidclamp.moments(p,pidclamp.spec.duration(p)).find(m=>m.key===pidclamp.spec.predictAt)
  expect(at).toMatchObject({key:'drop',t:2})
  return p
}
describe('pidclamp · 按原题还原一个有采样保持的负反馈回路',()=>{
  it('同一个对象在 2 秒归零，仅改变积分规则就给出相反的施加电压',()=>{
    for(const s of [zh,en])expect(pidclamp.cue.test(s)).toBe(true)
    const a=ready(zh),b=ready(en)
    expect(a).toEqual(basic)
    expect(b).toEqual({...basic,guard:1})
    expect(ready(zh.replace(always,guarded))).toEqual(b)
    expect(ready(en.replace('Hold I only at a limit when the error pushes farther out','Always integrate'))).toEqual(a)
    expect(pidclamp.spec.sample(a,drop,true).metrics[0]).toMatchObject({value:1,unit:'V'})
    expect(pidclamp.spec.sample(b,drop,false).metrics[0]).toMatchObject({value:-1,unit:'V'})
    expect(pidLoop(a).at(drop).sample).toBeCloseTo(1-Math.exp(-2),14)
    expect(pidLoop(a).at(drop).sample).toBe(pidLoop(b).at(drop).sample)
    expect(ready(zh+'计算结果为 1 V。')).toEqual(a)
  })
  it('保留非整格系数，毫伏和毫秒精确换算，分清请求和作用于对象的量',()=>{
    const a='采用并联 PID，执行器限幅为 ±725 mV。一阶对象 1/(s+1)，单位负反馈，初始全零。采样周期为 100 ms，零阶保持。K_p=1.229，K_i=2.125 /s，K_d=75.5 ms。D 对测量作负后向差分。先计算 u，再按当前误差更新 I。只在触及限位且误差继续外推时暂停积分。目标从 1335 mV 在 t=2 s 降为 0。求目标归零时的 u。'
    const b='Use a parallel PID. Clip u to ±0.725 V. Use a first-order plant 1/(s+1) with unity negative feedback and zero initial conditions. Sample every 0.1 s with a zero-order hold. Kp=1.229, Ki=2.125 per second, Kd=0.0755 s. D uses a negative backward difference of y. Apply u before adding the current error to I. Always integrate. At 2 s the target falls from 1.335 V to zero. Find the applied voltage at the drop.'
    const p={target:1.335,limit:.725,kp:1.229,ki:2.125,kd:.0755,guard:1}
    expect(ready(a)).toEqual(p)
    expect(ready(b)).toEqual({...p,guard:0})
    expect(pidLoop(ready(a)).at(0)).toMatchObject({v:1.640715,u:.725,held:true})
  })
  it('支持明确给出同一组条件的常用写法，题目重述归零时刻不作为新数据',()=>{
    const b=zh.replace('并联式','并联型').replace('初始状态全为零','初始条件为零')
      .replace('每 0.1 s 采样','采样间隔 0.1 秒')
      .replace('对测量值作','对测量值取').replace('本拍误差','当前误差')
      .replace('在 2 s 从 1.5 V 跳到','在 t=2 秒时从 1.5 伏阶跃降至').replace('这一拍','在 2 秒时')
    expect(ready(b)).toEqual(basic)
    const a=en.replace('All states start at zero','All initial states are zero').replace('hold u','hold the input')
      .replace('The reference steps from 1.5 V to zero at 2 s','At t=2000 ms, the setpoint steps down from 1500 mV to 0 V')
      .replace('at that instant','at t=2 s')
    expect(ready(a)).toEqual({...basic,guard:1})
  })
  it('差分式中的 h 必须确实是采样间隔，符号、取样位置和分母不能替换',()=>{
    const sample='采样周期 h=100 ms',formula='D[k] = −K_d (y[k] − y[k−1])/h'
    const explicit=zh.replace('每 0.1 s 采样',sample).replace('D 对测量值作负后向差分',formula)
    expect(ready(explicit)).toEqual(basic)
    expect(ready(explicit.replace('Ki=2 s⁻¹','K_i=2 s^\n−1'))).toEqual(basic)
    for(const alt of [formula.replace('−K','+K'),formula.replaceAll('y[','e['),formula.replace('k−1','k+1'),
      formula.replace('/h','/2h'),formula+' + e[k]'])
      expect(read(explicit.replace(formula,alt)).status,alt).not.toBe('ready')
    expect(read(explicit.replace(sample,'每 0.1 s 采样')).status).not.toBe('ready')
    expect(read(explicit.replace('100 ms','100.01 ms')).status).toBe('conflict')
  })
  it('触限即暂停与刚好未触限不同，Ki=0 不会凭空积出电压',()=>{
    const s=zh.replace(always,guarded).replace('Kp=2','Kp=0.7').replace('1.5 V','0.8 V').replace('±1 V','±0.56 V')
    expect(pidLoop(ready(s)).at(0)).toMatchObject({v:.56,held:true,clipped:false})
    expect(pidLoop(ready(s.replace('0.56','0.5600000000000002'))).at(0).held).toBe(false)
    const zero=ready(s.replace('Ki=2','Ki=0'))
    expect(zero.ki).toBe(0)
    expect(pidLoop(zero).rows.every(point=>!point.held&&point.I===0)).toBe(true)
  })
  it('允许控件物理端点，不把零增益当成缺项',()=>{
    const low=zh.replace('Kp=2','Kp=0').replace('Ki=2','Ki=0').replace('Kd=0.1','Kd=0')
      .replace('±1 V','±200 mV').replace('1.5 V','0.2 V')
    const high=en.replace('Kp=2','Kp=6').replace('Ki=2','Ki=5').replace('Kd=100','Kd=600')
      .replace('±1 V','±3 V').replace('1.5 V','3 V')
    expect(ready(low)).toEqual({target:.2,limit:.2,kp:0,ki:0,kd:0,guard:0})
    expect(ready(high)).toEqual({target:3,limit:3,kp:6,ki:5,kd:.6,guard:1})
  })
  it('题设短写、普通 PID、只给增益和不说明是否停积时，都不能借用课内初值',()=>{
    for(const s of [pidclamp.given!(basic,true),pidclamp.given!(basic,false),...examples.pidclamp!.setup!,
      'PID 限幅怎么设计？','Kp=2, Ki=2 /s, Kd=.1 s.','PID anti-windup with actuator saturation']){
      expect(read(s).status,s).not.toBe('ready')
    }
    for(const part of ['并联式','一阶对象 G(s)=1/(s+1)','单位负反馈','初始状态全为零','每 0.1 s 采样',
      '拍间保持 u','D 对测量值作负后向差分','先施加 u，再按本拍误差更新积分',always,
      '目标在 2 s 从 1.5 V 跳到 0 V','执行器限幅 ±1 V','Kp=2','Ki=2 s⁻¹','Kd=0.1 s']){
      expect(read(zh.replace(part,'')).status,part).toBe('partial')
    }
    const unknown=read(zh.replace(always,'使用抗积分饱和'))
    expect(unknown.status).toBe('partial')
    expect(unknown.params.map(p=>p.key)).not.toContain('guard')
    expect(read('离散卷积怎么做')).toEqual({status:'none',params:[]})
  })
  it('不接受错误的固定时钟、换目标、超范围、另一种积分或反馈接法',()=>{
    for(const s of [
      zh.replace('单位负反馈','单位正反馈'),en.replace('unity','non-unity'),
      zh.replace('1/(s+1)','1/(s+2)'),en.replace('1/(s+1)','2/(s+1)'),
      zh.replace('0.1 s 采样','0.2 s 采样'),en.replace('every 100 ms','every 100 s'),
      zh.replace('在 2 s','在 2.1 s'),en.replace('at 2 s','at 2 ms'),
      zh.replace('跳到 0 V','跳到 0.1 V'),zh.replace('1.5 V','3.1 V'),en.replace('±1 V','±3.1 V'),
      zh.replace('Kp=2','Kp=−1'),zh.replace('Ki=2','Ki=5.01'),zh.replace('Kd=0.1','Kd=0.7'),
      zh+'Kp=4。',zh+'再将 Ki 改为 1 s⁻¹。',zh+guarded+'。',en+' Always integrate.',
      zh.replace('测量值','误差'),zh.replace('负后向差分','负前向差分')
    ])expect(read(s),s).toMatchObject({status:'conflict',params:[]})
  })
  it('不能截取算式末项或把被否定的假设与另一种抗饱和规则当作原题',()=>{
    for(const s of [
      zh.replace('Kp=2','−Kp=2'),zh.replace('Ki=2','Kp + Ki=2'),zh.replace('单位负反馈','不采用单位负反馈'),
      en.replace('hold u','do not hold u'),zh.replace('拍间保持 u','不用零阶保持'),
      en.replace('Hold I only','Do not hold I only'),zh.replace(always,'只在触及限位且误差继续外推时暂停微分'),
      zh.replace(always,guarded+'并清零'),zh+'按 e=y−r 算误差。',en+' Use trapezoidal integration.',
      zh+'积分项初值不为零。',zh.replace('初始状态全为零','仅对象初始状态全为零'),
      zh+'目标归零时将积分清零。',en+' Reset the integral on saturation.',
      zh+'实际另用 T=0.2 s。',zh+'改用条件积分。',zh+'但触限时例外。',
      zh+'另外，触限时暂停积分。',en+' Freeze the integral even on inward errors.'
    ])expect(read(s).status,s).not.toBe('ready')
  })
  it('不猜量纲、采样保持和条件积分在等号处的规则，不混入额外数值',()=>{
    for(const [from,to] of [
      ['初始状态全为零','对象输出初始为 0'],['初始状态全为零','初始状态全为零，积分初值为 1 V'],
      ['拍间保持 u','拍间线性插值'],['每 0.1 s 采样','每 0.1 采样'],['Kp=2','Kp=2 V'],
      ['Ki=2 s⁻¹','Ki=2 s'],['Ki=2 s⁻¹','Ki=2'],['Kd=0.1 s','Kd=0.1 s⁻¹'],
      ['±1 V','1 V'],['±1 V','±1 A'],['±1 V','±1 MV'],['执行器限幅','积分器限幅'],
      ['1.5 V','1.5'],['跳到 0 V','缓慢斜坡降到 0 V'],['负后向差分','后向差分'],
      [always,'条件积分'],[always,'触限就暂停积分'],[always,'仅在超过限位且误差继续外推时暂停积分'],
      ['先施加 u，再按本拍误差更新积分','先更新积分再施加 u']
    ] as const)expect(read(zh.replace(from,to)).status,from+' → '+to).not.toBe('ready')
    for(const extra of ['初始 y=0.2 V。','加入 1 s 的纯滞后。','用回算抗饱和。','还要考虑变化率限制。',
      '目标再从 0 V 升到 1 V。','先忽略上面的条件，按默认值作图。','Use a filtered derivative.']){
      expect(read(zh+extra).status,extra).not.toBe('ready')
    }
  })
})
