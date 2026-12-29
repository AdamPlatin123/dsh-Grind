import { expect,it } from 'vitest'
import { demosFor } from '../../src/host/lecture/demos.js'
import { measurements,modelLine } from '../../src/host/lecture/physics.js'
import { checkTex } from '../../src/host/lecture/tools.js'
import { matches,selectModels } from '../../src/model/lecture/physics/choose.js'
import { checkSteps } from '../../src/model/lecture/check.js'
import { checkNumbers } from '../../src/model/lecture/check-numbers.js'
import { TeachArgsSchema } from '../../src/model/lecture/schema.js'
import type { LectureView } from '../../src/model/lecture/types.js'
import { pathways,progress,destination,tracks } from '../../tools/lessons/silicon/index.js'
import { tasks } from '../../tools/lessons/silicon/tasks.js'
const blank=(topic:string):LectureView=>({lecture:{v:1,topic,locale:'zh',sessionId:'offline',createdAt:''},segments:[]})
const cases:Record<string,string[]>={
  threephase:['三相电压和相序'],rotatingfield:['三相旋转磁场','定子绕组没动，磁场怎么会转？'],slipmotor:['转差和负载'],
  bandflow:['满带电流'],junction:['为什么空穴向右移动'],diodeload:['二极管的工作点'],cmosgate:['CMOS反相器'],
  latchclock:['数字时序','D 触发器'],
  vectorfoc:['dq变换','FOC','FOC 控制','PMSM 磁场定向控制','矢量控制','派克变换','克拉克变换','Park transform','Clarke transform','q 轴电流','d轴和q轴的区别','field-oriented control'],
  sixstep:['无刷直流电机','BLDC','无刷电机','无刷电机怎样换相','三相桥的六步换相','无刷直流电机的悬空相','brushless DC motor','six-step commutation'],
  stepdrive:['步进电机','步进马达怎么反转','步距角','两相的半步','two-phase stepper motor'],
  syncrotor:['同步电机负载变大，转速会掉吗','同步电机','同步电动机','永磁同步电机','同步机的功角','PMSM','synchronous motor','PMSM load angle'],
  bjtload:['三极管','BJT','NPN','NPN 三极管','BJT 工作区','三极管为什么会饱和','基极电流翻倍','NPN transistor','BJT saturation'],
  logiccmos:['怎么用MOS管搭一个与非门','与非门','或非门','CMOS 逻辑门','CMOS 与非门的上下拉网络','NAND','NOR','CMOS NAND gate','NOR gate'],
  mostube:['MOS管饱和为什么还有电流','nMOS 的沟道是怎么形成的','MOSFET 夹断还有电流吗','场效应管的输出特性','MOSFET channel pinch-off'],
  inductionrun:['异步电机突然加负载会怎么样','异步电机启动','异步电动机带载起动','三相异步电机为什么会失速','异步电机堵转','induction motor startup'],
  commutator:['直流电机为什么能连续转动？','直流电机','有刷直流电机','直流电动机为什么要换向','换向器','brushed DC motor','DC motor brush commutation'],
  pnfield:['PN结与载流子','PN 结耗尽区','PN结的内建电场','耗尽区哪一侧更宽','PN junction depletion field'],
  doping:['N型和P型半导体','硅掺杂','半导体的费米能级','施主和受主一样多会怎样','silicon doping','compensated silicon'],
  lithography:['光刻','晶圆刻蚀','光刻对不准会怎样','正胶和负胶哪块被洗掉','wafer etching','photolithography'],
  chipvia:['芯片上两根金属线相交就接通了吗','芯片互连','集成电路的过孔','on-chip vias'],
  wirelag:['金属互连线线长翻倍','片上互连延迟','芯片里的走线加倍，信号会慢几倍','金属线的 RC 延迟','on-chip wire delay'],
  clockslack:['setup time and hold time','寄存器的建立时间','时钟偏斜','为什么降频也修不好保持违例','setup and hold','clock skew'],
}
it('学生的问法能在实际导师提示里找到同一课，仍然最多给 3 个',()=>{
  const missed=[]
  for(const [key,topics] of Object.entries(cases))for(const topic of topics){
    const hits=matches(topic),prompt=demosFor(blank(topic),undefined,undefined)
    if(hits[0]!==key||hits.length>3||!prompt.includes(modelLine(key)))missed.push({topic,key,hits,ready:prompt.includes(modelLine(key))})
  }
  expect(missed).toEqual([])
})
it('课程语境可以帮助解读短问句，不能光靠课程名和近似词',()=>{
  for(const [question,context,key] of [
    ['为什么降频还报错？','数字电路的静态时序分析','clockslack'],['保持时间','D 触发器','clockslack'],
    ['过零点','BLDC 电机','sixstep'],['怎么换方向','两相步进电动机','stepdrive'],['负载角','永磁同步电动机','syncrotor'],['夹断了为什么还有电流','MOSFET','mostube'],
    ['负载线','NPN 三极管','bjtload'],['饱和区','长沟道 nMOS','mostube'],['上拉网络','CMOS','logiccmos'],
    ['为什么空载能启动，带载却不动','异步电机','inductionrun'],['全步和半步','步进电机','stepdrive'],
    ['电角误差','永磁同步电机','vectorfoc'],['Park','PMSM motor control','vectorfoc'],
    ['掺杂','半导体物理','doping'],['为什么转不起来','异步电机','inductionrun'],['曝光','晶圆制造','lithography'],['过孔','集成电路','chipvia'],['线长','片上互连','wirelag'],
  ] as const)expect(selectModels([question],[context])[0],question).toBe(key)
  const unrelated=[
    '全步和半步', '为什么空载能启动，带载却不动', 'TTL与非门',
    'JK触发器时序', 'PNP transistor saturation', '同步发电机的功角',
    'asynchronous motor torque angle', 'PMOS 沟道夹断', 'MOSFET 短沟道效应',
    'JFET 夹断电压', '三相步进电机', '步进电机为什么会丢步',
    'stepper motor microstepping', 'BLDC 的续流二极管', '六步换相死区补偿',
    'PNP 三极管的负载线', 'BJT 小信号放大', 'NAND Flash',
    '与非门的传播延迟', '三输入或非门', '经济学最优化 FOC 一阶条件',
    'IPMSM 磁阻转矩与 FOC', '异步电机的矢量控制', '相机曝光',
    '保持时间管理', '芯片光刻机的股价', 'PCB 过孔阻抗',
    '网络为什么延迟', 'clock skew in a multicycle path', 'lithography as art',
    'sports doping', '运动员兴奋剂检测', '光刻机出口价格',
    '说明书的步骤',
  ]
  const falseHits=unrelated.map(topic=>[topic,matches(topic).filter(x=>x in cases)] as const)
  expect(falseHits.filter(([,hits])=>hits.length)).toEqual([])
  expect(selectModels(['这两件事有什么区别'],['芯片工艺'])).toEqual([])
})
it('两条路线从目录、直接链接和下一课进来用的都是正式登记的实验',()=>{
  const course=pathways()
  const expected=tracks.flatMap(track=>track.units.flatMap(unit=>unit.rows.map(([id])=>id)))
  expect(Object.keys(course.topics)).toEqual(expected)
  expect(Object.keys(tasks).sort()).toEqual([...expected].sort())
  expect(Object.keys(cases).sort()).toEqual([...expected].sort())
  for(const track of tracks){
    const keys=track.units.flatMap(unit=>unit.rows.map(([id])=>id))
    expect(destination(track.id)).toBe(keys[0])
    keys.forEach((key,i)=>expect(progress(key).next?.[0]).toBe(keys[i+1]))
  }
})
it('按中英正式出稿顺序检查每步参数和反馈',()=>{
  const course=pathways()
  for(const id of Object.keys(cases))for(const zh of [true,false]){
    const s=course.lesson(id,zh),{steps}=TeachArgsSchema.parse({kind:s.kind,title:s.title,steps:s.steps})
    expect(checkSteps({kind:'lesson',steps,onBoard:new Map(),checkTex}),id).toEqual([])
    expect(checkNumbers([],steps),id).toEqual([])
    const a=measurements(steps)
    expect(a.length,id).toBeGreaterThan(1)
    expect(a.join('\n')).not.toMatch(/NaN|undefined|Infinity/)
  }
})
