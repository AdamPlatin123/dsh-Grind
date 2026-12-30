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

const context=(topic:string,locale:'en'|'zh'='zh')=>({lecture:{topic,locale},segments:[]}) as unknown as LectureView

function teach(topic:string,steps:Step[],locale:'en'|'zh'='zh'){
  const view=context(topic,locale)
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
  const en=lesson(key,false),inEnglish=teach(modelOf(key)!.en,en.steps,'en')
  expect(inEnglish.issues).toEqual([])
  expect(inEnglish.steps).toEqual(en.steps)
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
  const cases:[string,string,Record<string,number>,string?][]=[
    ['pidclamp','并联式 PID，执行器限幅 ±1 V。一阶对象 G(s)=1/(s+1)，单位负反馈，初始状态全为零。每 0.1 s 采样，拍间保持 u。Kp=2，Ki=2 s⁻¹，Kd=0.1 s。D 对测量值作负后向差分。先施加 u，再按本拍误差更新积分，触限也照常积分。目标在 2 s 从 1.5 V 跳到 0 V。这一拍实际施加多少伏？',{target:1.5,limit:1,kp:2,ki:2,kd:0.1,guard:0},'drop'],
    ['pitothead','水在管中以 2 m/s 匀速流动，静压为 30 kPa（表压）。皮托管迎流口与管壁静压孔同高，接等粗 U 形差压计。来流密度为 1000 kg/m³，测压液密度为 13600 kg/m³。取 g = 9.81 m/s²，忽略损失。两侧液面高度差是多少？',{speed:2,static:30,density:1000,liquid:13600},'end'],
    ['bypassmux','五级流水线有旁路，寄存器初值都为 0。前两条加法先后把 7、12 写进 x1，第三条紧接着把 x1 加 3，写到 x2。第三条最后写进 x2 的数是多少？',{load:0,dest:0,forward:1,first:7,second:12,imm:3},'end'],
    ['rankfiber','研究线性映射的秩与零空间。设 A(x₁,x₂,x₃) = (x₁+x₂,kx₃)，k = −1，目标 b = (0.6,0.4)。试点高度 x₃ = −0.15。请画出 Ax = b 的解集和试点的输出。',{k:-1,first:0.6,second:0.4,lift:0.25},'mid'],
    ['zerocov','X 等可能取 −1、0、1。令 Y = X²。请画出零协方差却不独立的反例，观察 X = 0 这一列。',{mix:100,column:0},'end'],
    ['slidercrank','对心曲柄滑块机构，曲柄半径 25 mm，连杆长 65 mm。曲柄从水平向右起，以 60 rpm 逆时针匀速转动。滑块受向左推力 120 N，忽略摩擦和惯性。曲柄转到 90° 时，滑块销距轴心多远？',{radius:25,rod:65,rpm:60,push:120},'quarter'],
    ['shafttwist','等截面空心圆轴受纯扭转，一端固定。外径 40 mm，内径 20 mm，轴长 0.8 m，剪切模量 80 GPa。从自由端看施加逆时针扭矩 100 N·m。在线弹性范围内，右侧孔壁的切应力是多少？',{outer:20,inner:10,length:800,shear:80,torque:100},'right'],
    ['jointslice','在三角形 0 ≤ y ≤ x ≤ 1 上均匀取点。请画联合密度与条件密度，把竖带 0.5 ≤ X ≤ 0.9 收窄到 X = 0.5，标出 Y ≤ 0.3 的部分。',{anchor:0.5,edge:0.9,cut:0.3},'end'],
    ['hessiancut','用二阶判别法研究二元函数 f(x,y) = x² + y² + 3xy 在原点的鞍点。请画沿 y = −x 的截面，取样距离 s = 0.6。',{mixed:1.5,fourth:0,probe:0.6},'diagonal'],
    ['iqdecision','相干 QPSK，先 I 后 Q，0 对应 +1 V，1 对应 −1 V。符号周期 1 ms，载波 2 kHz。发送 00，ΔI = −1.4 V，ΔQ = −0.2 V。符号末按最近点判决，会错几位？',{symbol:0,di:-1.4,dq:-0.2},'sample'],
    ['pulseconv','求连续卷积。x(t) 在 [0, 3) s 为 1 V。h(t) 在 [0, 1.5) s 为 1 s⁻¹，在 [1.5, 3) s 为 −1 s⁻¹。其余为零。求 t = 3.5 s 时的输出电压。',{width:3,span:1.5,beta:1,probe:3.5},'probe'],
    ['clockpage','用基本 CLOCK。四个页框顺时针放着 A、B、C、D，指针指向 A。访问位全是 1，只有 A 是脏页。现在要读 E。选定换出页，一共要看几次访问位？同一页再看也算一次。',{reference:15,dirty:8,head:0,request:0,write:0},'end'],
    ['prioritylock','单核抢占，优先级从高到低是 H、M、L，初始关闭优先级继承。L 从 0 持锁工作 5 ms。H 在 1 ms 请求锁，获锁后工作 2 ms。M 在 2 ms 到达，只用 CPU 4 ms。从请求到拿到锁，H 一共等了多少毫秒？',{inherit:0,critical:5,high:1,middle:2,work:4},'take'],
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
  for(const [k,say,want,at] of cases){
    const ink={type:'write' as const,id:'given',text:'题设'}
    const r=teach(modelOf(k)!.title,[{say,do:ink}])
    expect(r.issues,k).toEqual([])
    const row=r.steps[0]!
    expect(row.do).toEqual(ink)
    if(row.beside?.type!=='physics')throw Error(k)
    expect(row.beside.model).toBe(k)
    if(at) expect(row.beside.at,k).toBe(at)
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

it('推导读数不当作新题设；换错单位或改了题设仍须修正，同一圈可停在任意角度',()=>{
  for (const [k,say] of [
    ['shafttwist','100 N·m 要先换成 100 N·mm。'],
    ['slidercrank','半径 28 mm，连杆的水平投影就是图里的长度。'],
  ] as const) {
    const [first,next]=lesson(k,true).steps
    const r=teach(modelOf(k)!.title,[first!,{...next!,say}])
    expect(r.issues,k).toHaveLength(1)
  }
  const say='对心曲柄滑块机构，曲柄半径 25 mm，连杆长 65 mm。曲柄从水平向右起，以 60 rpm 逆时针匀速转动。滑块受向左推力 120 N，忽略摩擦和惯性。曲柄转到 112.5° 时，滑块销距轴心多远？'
  const r=teach('曲柄滑块',[{say,do:{type:'write',id:'title',text:'题设'}}])
  expect(r.steps[0]!.beside).toMatchObject({model:'slidercrank',at:2.5})
})
