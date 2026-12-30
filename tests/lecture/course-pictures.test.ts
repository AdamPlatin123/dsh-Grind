import {expect,it} from 'vitest'
import {demosFor} from '../../src/host/lecture/demos.js'
import {matches,selectModels} from '../../src/model/lecture/physics/choose.js'
import {modelOf} from '../../src/model/lecture/physics/registry.js'
import {checkSteps, elementsOf} from '../../src/model/lecture/check.js'
import {ensurePictures} from '../../src/model/lecture/visual/ensure.js'
import {bind} from '../../src/model/lecture/visual/conditions.js'
import {visualNeed} from '../../src/model/lecture/visual/need.js'
import {bioReading} from '../../src/model/lecture/visual/sight-life.js'
import {SegmentSchema} from '../../src/model/lecture/schema.js'
import type {LectureView, Step} from '../../src/model/lecture/types.js'
import {lesson} from '../../tools/lessons/labs/cases.js'

const context=(topic:string)=>({lecture:{topic,locale:'zh'},segments:[]}) as unknown as LectureView

function teach(topic:string,steps:Step[]){
  const view=context(topic)
  return ensurePictures({view,kind:'lesson',title:topic,prior:[],subject:[topic],points:[]},
    {steps,kind:'lesson',onBoard:elementsOf([]),checkTex:()=>null})
}

const courses=[
  ['pidclamp','执行器到了上限，PID 的积分项还在累积。看目标突然归零后的响应曲线。'],
  ['foldsum','把序列反折再移位，看离散卷积和里哪几项重叠。'],
  ['pulseconv','画出矩形脉冲的卷积，平移后标出重叠区。'],
  ['iqdecision','移动 QPSK 的接收点，看判决边界两边的比特。'],
  ['slidercrank','转动曲柄滑块机构，看曲柄和连杆什么时候共线。'],
  ['shafttwist','画出空心圆轴扭转的切应力，孔内和内壁有何不同？'],
  ['jointtruss','画出三杆桁架，标出各杆受拉还是受压。'],
  ['pitothead','看皮托管两个取压口，流速加倍后压差怎么变？'],
  ['bypassmux','流水线有数据冒险，旁路从 EX/MEM 还是 MEM/WB 接过来？'],
  ['prioritylock','画出优先级反转的时间线，M 抢占持锁者以后，谁还在等待？'],
  ['clockpage','CLOCK 页面置换遇到脏页时，先清访问位，还是先写回？'],
  ['packettrain','画出两跳存储转发的时序图，末比特何时到达？'],
  ['iicwrite','看 I²C 写入时 SCL 和 SDA 的波形，第九拍是哪边拉低？'],
  ['polarcell','极坐标换元时，把扇环的两条弧拉直，比较面积。'],
  ['hessiancut','看这个鞍点，沿坐标轴切开和沿对角线切开的截面不一样。'],
  ['rankfiber','秩降低时，零空间变大，图里的解集会变成什么？'],
  ['jointslice','把联合密度的竖带收窄，看条件密度的高度怎么变。'],
  ['zerocov','协方差为零时仍可能不独立，比较左右两列中 Y 的分布。'],
  ['aminocharge','看甘氨酸电荷随 pH 变化的曲线，等电点时还有带电基团吗？'],
  ['bufferpair','两种缓冲液的初始 pH 相同，观察缓冲容量和曲线的变化。'],
  ['oxybind','观察血红蛋白和肌红蛋白的氧解离曲线，哪一段更陡？'],
  ['enzrate','画出竞争性抑制前后的米氏曲线，比较平台和半最大速率的位置。'],
  ['atpcoupling','观察 ATP 偶联的两支箭头，磷酸基转移后总反应的自由能怎么变？'],
  ['glycolysis','一分子葡萄糖拆成两个三碳分子，后半程的每一步都走了两遍。'],
  ['citriccycle','沿三羧酸循环追踪碳原子，第一圈排出的两个二氧化碳从哪里来？'],
  ['atprotor','看 ATP 合酶怎么转，质子沿着哪条路流回去？'],
  ['respchain','电子沿呼吸链传递，质子从线粒体基质被泵到膜间隙。'],
] as const

it.each(courses)('%s · 自然提问会选到，正式例题保留先猜与全部动作',(key,line)=>{
  const title=modelOf(key)!.title
  expect(matches(line)[0]).toBe(key)
  expect(visualNeed(line,[title])?.models).toContain(key)
  expect(demosFor(context(title),undefined,undefined)).toContain(key)
  const s=lesson(key,true)
  expect(s.steps.length).toBeLessThanOrEqual(9)
  const plan=teach(title,s.steps)
  expect(plan.issues).toEqual([])
  expect(plan.steps).toEqual(s.steps)
  expect(plan.steps.filter(x=>x.do?.type==='physics' && x.do.guess)).toHaveLength(1)
  expect(checkSteps({kind:'lesson',steps:plan.steps,onBoard:new Map(),checkTex:()=>null})).toEqual([])
  expect(SegmentSchema.parse({...s,steps:plan.steps}).steps).toEqual(plan.steps)
})

it('不把学科当成上板理由，短标题在邻近语境消歧，避开相近但不同的模型',()=>{
  expect(selectModels(['旁路'],['计算机组成原理'])).toEqual(['bypassmux'])
  expect(selectModels(['等电点'],['生物化学'])).toEqual(['aminocharge'])
  expect(selectModels(['卷积'],['离散时间信号'])).toEqual(['foldsum'])
  expect(selectModels(['卷积'],['连续时间信号'])).toEqual(['pulseconv'])
  for(const [q,k] of [['网络缓冲容量','bufferpair'],['图像卷积层','foldsum'],['I²C 读取数据的时序','iicwrite'],
    ['叶绿体的电子传递链','respchain'],['KMP 失配后的回退','bypassmux'],['超静定空间桁架','jointtruss']] as const)
    expect(matches(q),q).not.toContain(k)
  expect(teach('生物化学',[{say:'今天先介绍糖酵解的定义。'}]).required).toBe(false)
  const m=demosFor(context('ATP 水解'),undefined,undefined)
  expect(m).toContain('Breaking a bond')
  expect(demosFor(context('有向图'),undefined,undefined)).not.toContain('Breaking a bond')
})

it('各科给定条件足够时在原题上补模型，保留同拍的笔记；数值不足或冲突不补',()=>{
  const cases:[string,string,Record<string,number>][]=[
    ['jointtruss','画出三杆桁架，A 铰支、B 滚支，跨度 8 m，C 在跨中，高 3 m，仅受向下 12 kN 的集中力，不计自重。',{span:8,height:3,load:12,apex:4}],
    ['foldsum','离散卷积和的两列都从下标 0 开始，x[n]=[1,2,3]，h[n]=[2,−1,1]，其余项为零。把 h 反折移位，看 y[2] 的相乘项。',{n:2,h1:-1}],
    ['polarcell','环扇形内半径 1，径向宽度 1，角宽 30°。把两条弧拉直，比较极坐标换元后的面积。',{radius:1,width:1,angle:30}],
    ['aminocharge','游离甘氨酸在 pH = 9.60 时，图上三种电荷状态各占多少？',{amino:0,ph:9.6}],
    ['bufferpair','画出缓冲液的 pH 曲线，pKa=6.5，C=10mM，初始比 [A⁻]/[HA]=1:2，净酸当量为 3.2 mmol/L。',{total:10,pka:6.5,ratio:0.5,load:-3.2}],
    ['oxybind','请画血红蛋白的氧结合曲线，Hb P₅₀=26.12 Torr，Hill 系数 n=2.78，氧分压 13.25 Torr。',{pressure:13.25,p50:26.12,hill:2.78}],
    ['enzrate','画出酶的初速曲线，[S] = Km = 2 mM，Vmax 为 120 μM/s，反竞争性抑制 α′=2.5。',{s:2,km:2,vmax:120,alpha:1,prime:2.5}],
    ['packettrain','连续发送 3 个分组，每包 1000 B。两条链路之间采用存储转发，入口速率 8 Mb/s，出口速率 4 Mb/s，每跳传播时间 1 ms。忽略处理时间，无其他流量。画出时序图。',{count:3,size:1000,rateIn:8,rateOut:4,propIn:1,propOut:1}],
    ['iicwrite','I²C 主机以 100 kHz 向 7 位地址 0x50 写一个字节 0xA5。总线上只有地址为 0x50 的器件，它会应答地址并接收数据。画出写时序。',{address:80,target:80,data:165,accept:1,fast:0}],
    ['atprotor','ATP 合酶的 c 环有 8 个位点，向合成方向转两整圈。看看这些质子走过多少个位点。',{ring:0,turns:2}],
    ['glycolysis','从 2 个游离葡萄糖开始，画出糖酵解的 ATP 收支。',{glucose:2}],
    ['atpcoupling','生化标准态下，葡萄糖磷酸化为 +13.8 kJ/mol，ATP 水解为 −30.5 kJ/mol，两者一比一偶联。让箭头首尾相接，画出总反应的自由能变化。',{cost:13.8,hydrolysis:-30.5,linked:1}],
    ['citriccycle','从一个丙酮酸出发，追踪三羧酸循环第一圈排出的碳。入环前的那一步也算进去。',{entry:1}],
    ['respchain','在线粒体呼吸链上，一对电子由基质 NADH 传递给氧，不考虑质子回流。画出质子跨膜的方向和数量。',{donor:0,back:0}],
  ]
  for(const [k,say,want] of cases){
    const ink={type:'write' as const,id:'given',text:'题设'}
    const r=teach(modelOf(k)!.title,[{say,do:ink}])
    expect(r.issues,k).toEqual([])
    const row=r.steps[0]!
    expect(row.do).toEqual(ink)
    if(row.beside?.type!=='physics')throw Error(k)
    expect(row.beside.model).toBe(k)
    expect(Object.fromEntries(row.beside.params!.map(p=>[p.key,p.value]))).toMatchObject(want)
  }
  expect(bind('atpcoupling','目标反应 12 kJ/mol，ATP 水解 −35 kJ/mol。').status).toBe('partial')
  expect(bind('atpcoupling','葡萄糖磷酸化 5 kJ/mol，ATP 水解 −30.5 kJ/mol，1:1 偶联。').status).not.toBe('ready')
  expect(bind('citriccycle','三羧酸循环第一圈从一个丙酮酸或从一个乙酰辅酶 A 开始。').status).toBe('conflict')
  for(const phrase of ['c₁₂ 环转 1 圈','c₈ 环逆向转 1 圈','c 环有 8 个位点，转 2 圈半','c₁₀ 环转 3.5 圈','转 2 圈'])
    expect(bind('atprotor','ATP 合酶的 '+phrase).status,phrase).not.toBe('ready')
  expect(bind('respchain','线粒体一对电子从琥珀酸进入，7 个质子回流。').status).toBe('conflict')
})
it('只说方向就画内膜，不冒充按某个电子入口算出的数量；不把讲过的同一个例子换掉',()=>{
  const plan=teach('呼吸链',[{say:'电子沿呼吸链传递，质子从线粒体基质被泵到膜间隙。'}])
  const a=plan.steps[0]?.do
  if(a?.type!=='scene')throw Error('missing membrane')
  const out=a.parts.find(p=>p.id==='exit')!
  expect(out.y2).toBeLessThan(out.y!)
  const change=teach('糖酵解',[{say:'一分子葡萄糖拆成两个三碳分子，后半程的每一步都走了两遍。',
    do:{type:'physics',id:'s',model:'glycolysis',params:[{key:'glucose',value:2}],at:'split'}}])
  expect(change.steps[0]?.do).toMatchObject({type:'physics',model:'glycolysis',params:[{key:'glucose',value:1}],at:'split'})
})
it('核对整段反应和明确断言的 ATP 净额，不把疑问或反例判成错误',()=>{
  const a={type:'physics' as const,id:'x',model:'atpcoupling'}
  expect(bioReading(a,'断开 ATP 的高能磷酸键本身就释放能量。')).toBeTruthy()
  expect(bioReading(a,'断开 ATP 的高能磷酸键本身就释放能量吗？')).toBeUndefined()
  expect(bioReading(a,'断键要耗能，整个水解反应的自由能降低。')).toBeUndefined()
  const g={...a,model:'glycolysis',params:[{key:'glucose',value:2}],at:'finish'}
  expect(bioReading(g,'糖酵解共生成 8 个 ATP，净得 4 个 ATP。')).toBeUndefined()
  expect(bioReading(g,'净得 8 个 ATP。')).toBeTruthy()
})
