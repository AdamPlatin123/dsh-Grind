import {describe,expect,it} from 'vitest'
import {bind} from '../../src/model/lecture/visual/bind-mechanisms.js'
import {jointtruss} from '../../src/model/lecture/labs/mechanisms-truss.js'
import {trussLesson} from '../../tools/lessons/labs/mechanisms-truss.js'

const parse=(s:string)=>bind('jointtruss',s)
const caseZh='三杆桁架，A 铰支，B 滚支，跨度 8 m，C 在跨中，高 3 m，C 点向下加载 12 kN。'
const ready=(s:string,p:Record<string,number>)=>{
  const b=parse(s)
  expect(b.status,b.reason??s).toBe('ready')
  expect(Object.fromEntries(b.params.map(v=>[v.key,v.value]))).toEqual(p)
}
describe('三杆桁架题面绑定',()=>{
  it('题面和示例的中英文条件均落到原数，换单位和荷载方向有明确依据',()=>{
    for(const s of trussLesson.setup!)ready(s,trussLesson.p!)
    for(const zh of [true,false])ready(jointtruss.given!(trussLesson.p!,zh),trussLesson.p!)
    ready(caseZh,trussLesson.p!)
    ready('三杆桁架 A铰B滚，跨度8米，C在跨中，高3米，C向下12千牛。',trussLesson.p!)
    ready('Three-bar truss, pin at A and roller at B, span 8 m, C is 3 m above midspan, 12 kN downward at C.',trussLesson.p!)
    ready('三角形桁架 A 为固定铰支座，B 为可动铰支座。跨度 800 cm，C 距 A 水平 2500 mm，高 3 米，C 受竖直向下集中力 12000 N。求 AB 杆的轴力。',{...trussLesson.p!,apex:2.5})
    ready('Triangular truss, A pinned, B on rollers. Span 5 m. C is 2 m right of A at height 2.2 m. Downward load 9 kN at C.',{span:5,apex:2,height:2.2,load:9})
    ready(caseZh.replace('跨中','A 正上方'),{...trussLesson.p!,apex:0})
    ready(caseZh.replace('跨中','B 正上方'),{...trussLesson.p!,apex:8})
  })
  it('不能从斜杆长度或默认值猜位置、方向、支承、荷载或单位',()=>{
    for(const t of ['跨度 8 m，','C 在跨中，','A 铰支，','B 滚支，','向下','12 kN',' 3 m',' kN']){
      expect(parse(caseZh.replace(t,'')).status,t).toBe('partial')
    }
    for(const s of [caseZh.replace('跨中','跨中偏右'),caseZh.replace('C 在跨中','AC 长 5 m'),caseZh.replace('C 在跨中，','').replace('C 点',''),caseZh.replace('12 kN','选项 A 12 kN')])
      expect(parse(s).status).not.toBe('ready')
    expect(bind('simplebeam',caseZh)).toEqual({status:'none',params:[]})
    expect(parse('本课讲滑块')).toEqual({status:'none',params:[]})
  })
  it('几何条件里提到过 C，不能把下一句不明位置的荷载或别处的力移到 C',()=>{
    const optional=caseZh.replace('C 点向下加载','向下加载')
    expect(parse(optional).status).toBe('partial')
    for(const pos of ['D 点','底杆 AB 中点','斜杆 AC 处','A 和 B 两点同时']){
      expect(parse(caseZh.replace('C 点',pos)).status,pos).not.toBe('ready')
    }
    expect(parse('Three-bar truss, pin at A and roller at B, span 8 m, C is 3 m above midspan, 12 kN downward at D.').status).not.toBe('ready')
  })
  it('矛盾时不出图，已算出的反力不当成施加荷载',()=>{
    ready(caseZh+'计算得反力 6 kN。',trussLesson.p!)
    for(const s of ['另有向下集中力 4 kN。','跨度改为 7 m。','x=3 m。','计入自重。','水平力 3 kN。','C 点上还有 12 kN。'])
      expect(parse(caseZh+s).status,s).toBe('conflict')
    for(const [from,to] of [['向下','向上'],['12 kN','12 kN/m'],['12 kN','-12 kN'],['12 kN','12 kg'],
      ['A 铰支','A 滚支'],['B 滚支','B 铰支'],['C 点向下','A 点向下'],['C 在跨中','C 在 A 右侧 9 m'],['高 3 m','高 0 m']] as const)
      expect(parse(caseZh.replace(from,to)).status,to).toBe('conflict')
  })
})
