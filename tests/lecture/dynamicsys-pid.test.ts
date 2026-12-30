import {describe,expect,it} from 'vitest'
import {pidLoop} from '../../src/model/lecture/labs/dynamicsys-pid.js'

const start={target:1.5,kp:2,ki:2,kd:.1,limit:1,guard:0}
describe('dynamicsys · pidclamp',()=>{
  it('同一限幅，同一对象输出，参考刚切换时执行器的方向相反',()=>{
    const a=pidLoop(start),b=pidLoop({...start,guard:1})
    const sum=2*.1*(20*.5+(1-Math.exp(-2))/(1-Math.exp(-.1)))
    const y=1-Math.exp(-2),D=Math.exp(-2)-Math.exp(-1.9)
    for(const run of [a,b]){
      expect(run.at(2-Number.EPSILON).k).toBe(19)
      expect(run.at(2).k).toBe(20)
      expect(run.at(2).y).toBeCloseTo(y,14)
      expect(run.at(2).D).toBeCloseTo(D,14)
      expect(run.at(2).e).toBeCloseTo(-y,14)
    }
    expect(a.at(2)).toMatchObject({held:false,clipped:true,u:1})
    expect(a.at(2).I).toBeCloseTo(sum,13)
    expect(a.at(2).v).toBeCloseTo(sum-2*y+D,13)
    expect(a.at(2.1).I).toBeLessThan(a.at(2).I)
    expect(b.at(2)).toMatchObject({held:true,clipped:true,u:-1,I:0})
    expect(a.at(2.6).y).toBeCloseTo(.9257264217856663,13)
    expect(b.at(2.6).y).toBeCloseTo(.1247068863687799,13)
  })
  it('贴住限位才暂停向外积分，Ki 为零时不显示虚假的暂停',()=>{
    const p={...start,guard:1,target:.5}
    expect(pidLoop(p).at(0)).toMatchObject({v:1,clipped:false,held:true})
    expect(pidLoop({...p,limit:1+Number.EPSILON}).at(0).held).toBe(false)
    expect(pidLoop({...p,ki:0}).rows.every(r=>!r.held&&r.I===0)).toBe(true)
    const slow=pidLoop({...p,kp:0,kd:0,guard:0})
    expect(slow.at(0)).toMatchObject({v:0,u:0,I:0})
    expect(slow.at(.1)).toMatchObject({I:.1,u:.1})
  })
  it('拍间只让对象按解析解变化，超出时间范围停在端点',()=>{
    const a=pidLoop({...start,target:1.335,kp:1.229,limit:.725})
    const s=a.at(.365)
    expect(s.y).toBeCloseTo(.725*(1-Math.exp(-.365)),14)
    expect(s.sample).toBe(a.at(.3).sample)
    expect(a.at(20)).toEqual(a.at(6))
    expect(a.at(-1)).toEqual(a.at(0))
  })
})
