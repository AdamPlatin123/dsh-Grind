import { expect, it } from 'vitest'
import { checkSteps, salvage } from '../../src/model/lecture/check.js'
import { needsRedraw } from '../../src/model/lecture/seen.js'
import { elementsOf } from '../../src/model/lecture/elements.js'
import { matches } from '../../src/model/lecture/physics/choose.js'
import { experimentFacts } from '../../src/model/lecture/physics/registry.js'
import { bind } from '../../src/model/lecture/visual/conditions.js'
import { ensurePictures } from '../../src/model/lecture/visual/ensure.js'
import type { PartContext } from '../../src/model/lecture/visual/demand.js'
import type { LectureView, Step, Segment, PhysicsAction, Action } from '../../src/model/lecture/types.js'

function part(id:string,steps:Step[]):Segment {
  return {v:1,sessionId:'a',id,title:'读图',kind:'lesson',seq:1,steps,createdAt:'2026-12-25T00:00:00.000Z'}
}
function teach(steps:Step[],topic='模拟电子技术',overrides:Partial<PartContext>={},reserved:Segment[]=[]){
  const view={lecture:{locale:'zh',topic},segments:[]} as unknown as LectureView
  const context:PartContext={view,prior:[],subject:[topic],kind:'lesson',title:topic,points:[],...overrides}
  const onBoard=elementsOf([...context.prior,...reserved])
  const input={kind:context.kind,steps,onBoard,checkTex:()=>null}
  return ensurePictures(context,input)
}
const pic=(s:Step)=>s.beside??s.do
const action=(value:number,at='end'):PhysicsAction=>({type:'physics',model:'bjtguide',params:[{key:'mode',value}],at,id:'fig'})
it('短课题能拿到候选。术语、比喻和预告不要触发强制配图',()=>{
  for(const name of ['静态工作点','小信号等效电路','共集','差分','反相比例','负反馈','半波整流','二极管']){
    const names=matches(name,'模拟电子技术')
    expect(names.length,name).toBeGreaterThan(0)
    expect(names.length,name).toBeLessThanOrEqual(3)
  }
  for(const say of ['这节课学习静态工作点。','先给出半波整流的定义。','用户给出了负反馈。','半波整流，英文怎么拼写？','稍后再画出共射电路图。','先不画图，只讲概念。']){
    expect(teach([{say}]).steps,say).toEqual([{say}])
  }
})
it('实际要看的东西比邻近标题、公式与表格优先',()=>{
  const note:Action={type:'write',id:'label',text:'见图'}
  for(const [say,mode,at] of [
    ['看共射放大器正常工作时的输入输出波形，输出反相。',8,'drive'],
    ['看共射的截止失真。输入信号在负谷，输出的高侧削平。',9,'reverse'],
    ['对齐共射的输入输出波形，输入到正峰，输出下沿削平，达到饱和。',10,'drive'],
    ['图里的共射小信号等效电路上，电源是交流地。',3,'end'],
    ['把分压偏置的接线图画出来，发射极电阻接地。',6,'end'],
    ['看差分对，左边基极的电位更高，就分得更多的电流。',5,'reverse'],
  ] as const) {
    const p=teach([{say,do:note}])
    expect(p.gaps,say).toEqual([])
    expect(p.steps[0],say).toMatchObject({say,do:note,beside:{...action(mode,at),id:'figure'}})
  }
  const p=teach([{say:'看这个点。',do:note}],'模拟电子技术',{title:'共射',covers:[1],points:['静态工作点']})
  expect(pic(p.steps[0]!)).toMatchObject({...action(1,'middle'),id:'figure'})
})
it('不能用非反相分压器代替电压跟随器，也不能用实管的指数特性代替理想管',()=>{
  for (const [say,mode] of [['画出电压跟随器，输出直接连回反相端。',6],['画出理想二极管的伏安特性。',7]] as const){
    const seen=teach([{say,do:{type:'physics',id:'s',model:'signalguide',params:[{key:'mode',value:4}]}}])
    expect(pic(seen.steps[0]!)).toMatchObject({type:'physics',model:'signalguide',id:'s',params:[{key:'mode',value:mode}]})
  }
  const wrong=teach([{say:'画出运放差分放大电路，反馈电阻与输入电阻相等。'}])
  expect(wrong.gaps).toHaveLength(1)
})
it('同一条整流通路换半周只移游标，问到另一种接法才换图',()=>{
  const s=teach(['半波整流在正半周导通，看电流方向。','看半波整流的负半周，二极管反偏。','画出桥式整流的接线图。'].map(say=>({say})))
  expect(s.steps.map(pic)).toMatchObject([
    {type:'physics',model:'signalguide',at:'positive',params:[{key:'mode',value:1}]},
    {type:'tune',target:'figure',at:'negative'},
    {type:'physics',model:'signalguide',params:[{key:'mode',value:5}]},
  ])
})
it('跨段只借已经看过的相关图，私下答疑、未讲到的图片和划掉的图不顶替',()=>{
  const prev=part('s1',[{say:'先画共射接线。',do:action(0)}])
  const step={say:'在共射放大器的电路图上看 RB 接到哪里。'}
  expect(pic(teach([step],undefined,{prior:[prev]}).steps[0]!)).toEqual({type:'show',target:'fig'})
  const answer=teach([{...step,do:{type:'show',target:'fig'}}],undefined,{kind:'answer'},[prev])
  expect(pic(answer.steps[0]!)).toMatchObject({type:'physics',id:'figure'})
  const cross=part('s2',[{say:'划掉。',do:{type:'cross',target:'fig'}}])
  expect(pic(teach([step],undefined,{prior:[prev,cross]}).steps[0]!)).toMatchObject({type:'physics',id:'figure'})
  const future=teach([{say:'看这张图。',do:{type:'show',target:'fig'}}],'综合',{kind:'answer'},[prev])
  expect(future.gaps).toHaveLength(1)
})
it('不把后面要猜的结果放在题设边上，别的对象仍配自己的图',()=>{
  const question:Step={say:'先猜一下。',do:{type:'physics',id:'ball',model:'projectile',guess:'小球最终会落在哪儿？',at:'landing'}}
  const given={say:'这节课要研究抛体的轨迹和落点。'}
  const p=teach([given,question],'抛体')
  expect(p.steps).toEqual([given,question])
  const say='看这个电阻 R1，阻值为 5 Ω。'
  const first=teach([{say,do:{type:'write',id:'r',text:say}},question],'电路')
  expect(first.steps[0]?.beside).toMatchObject({type:'scene'})
  expect(first.steps[1]).toEqual(question)
  const answer=teach([{say:'画出共射放大器接线图。'},question])
  expect(pic(answer.steps[0]!)).toMatchObject({type:'physics',model:'bjtguide'})
  expect(answer.steps[1]).toEqual(question)
})
it('需要学生原题的量和单位，不能从别的读数补回质量',()=>{
  const shot=teach([{say:'从高 5 m 的平台以 10 m/s 水平抛出小球，g 取 10 m/s²，画出轨迹和落点。'}],'平抛运动')
  const a=pic(shot.steps[0]!) as PhysicsAction
  expect(a).toMatchObject({type:'physics',model:'projectile',at:'landing'})
  expect(experimentFacts(a)).toContain('10m')
  expect(experimentFacts(a)).not.toMatch(/ball mass|mass=|weight=/i)
  const insufficient=teach([{say:'输入 200 mV，反馈电阻 10 kΩ，画出反相运放的传输曲线，标出输出电压。'}])
  expect(insufficient.gaps).toHaveLength(1)
  expect(pic(insufficient.steps[0]!)).not.toMatchObject({type:'physics'})
})
it('即使动作类型相同，也不能把折射光线方向、阻值和后继边接反',()=>{
  const p=teach([{say:'画出光从空气射入水中的折射光线，入射角为 30°。',do:{type:'ray',id:'light',from:'water',to:'air',angle:30}}],'光的折射')
  expect(pic(p.steps[0]!)).toMatchObject({type:'ray',id:'light',from:'air',to:'water',angle:30})
  const line='画出 6 V 理想电源，3 Ω 和 6 Ω 两个电阻并联。'
  const right=pic(teach([{say:line}],'并联电路').steps[0]!)
  if (right?.type!=='schematic')throw Error('expected equivalent network')
  const wrong=structuredClone(right)
  wrong.circuit.parts[1]!.value=9
  expect(pic(teach([{say:line,do:wrong}],'并联电路').steps[0]!)).toEqual(right)
  const chain='沿着链表 A → B → C 移动指针，B 的后继是 C。'
  const diagram=pic(teach([{say:chain}],'单链表').steps[0]!)
  if (diagram?.type!=='diagram')throw Error('expected a directed list')
  const reversed=structuredClone(diagram),edge=reversed.edges[0]!
  ;[edge.from,edge.to]=[edge.to,edge.from]
  expect(pic(teach([{say:chain,do:reversed}],'单链表').steps[0]!)).toEqual(diagram)
})
it('其他一步写错时，保留这一拍原有的图。重画只在补出了画面时结束',()=>{
  const s:Step={say:'看图。',do:{type:'write',id:'line',text:'观察'},beside:action(0)}
  const input={steps:[s,{say:'再写。',do:{type:'write' as const,id:'line',text:'重名'}}],kind:'lesson' as const,onBoard:new Map(),checkTex:()=>null}
  expect(checkSteps(input).length).toBeGreaterThan(0)
  expect(salvage(input).steps[0]).toEqual(s)
  const prev={...part('s1',[s]),lost:[0],redraw:[{index:0,line:'原题'}]}
  const response={...part('s2',[{say:'稍后再说。'}]),kind:'answer' as const,anchor:'s1:0'}
  expect(needsRedraw([prev,response],prev,0)).toBe(true)
  expect(needsRedraw([prev,{...response,steps:[s]}],prev,0)).toBe(false)
})

it('接着演也要看当句，不能用运放显示共射的削顶，接法不同不能只移游标',()=>{
  const prior=[part('s1',[{say:'刚才的同相电路。',do:{type:'physics',model:'opamp',id:'op'}}])]
  const next=teach([{say:'看图，共射进入截止时输出的上沿被削平。',do:{type:'tune',target:'op'}}],'模拟电子技术',{prior})
  expect(pic(next.steps[0]!)).toMatchObject({type:'physics',model:'bjtguide',at:'reverse',params:[{key:'mode',value:9}]})
  const signal=teach([{say:'看，输入往上，输出就往下。'}],'共射放大器')
  expect(pic(signal.steps[0]!)).toMatchObject({type:'physics',model:'bjtguide',params:[{key:'mode',value:8}]})
  expect(pic(teach([{say:'这里输出从发射极取，输入在基极。'}],'共集').steps[0]!)).toMatchObject({params:[{value:4}]})
  const half=teach([{say:'半波整流电路的负半周，二极管不导通，输出电压为 0 V。'}])
  expect(pic(half.steps[0]!)).toMatchObject({model:'signalguide',at:'negative',params:[{value:1}]})
})

it('保留 12 V 电源、4.7 kΩ 集电极电阻和口语里的输入支路，不能按滑块端点截断',()=>{
  const dc=teach([{say:'VCC=12 V，RC=4.7 kΩ，β=100，IB=20 μA，直流负载线和输出曲线交点就是 Q 点。'}])
  const q=pic(dc.steps[0]!)
  if(q?.type!=='physics'||q.model!=='bjtload')throw Error('missing DC load line')
  expect(experimentFacts(q)).toContain('2.6V')
  const inv=teach([{say:'把反相比例放大电路的同相端接地，输入 0.2 V 经 2 kΩ 电阻送到负端，反馈电阻 10 kΩ。'}])
  expect(pic(inv.steps[0]!)).toMatchObject({model:'invamp',params:expect.arrayContaining([{key:'vin',value:.2},{key:'rin',value:2},{key:'rf',value:10}])})
})

it('时序要画题里点名的输出，未知电平不画成必然翻转。刹车演到停车时刻为止',()=>{
  const capture=pic(teach([{say:'画出时钟与输出的时序图，上升沿时 Q 采样 D 的值。'}],'D 触发器').steps[0]!)
  if (capture?.type!=='scene')throw Error('missing timing')
  expect(capture.parts.map(item=>item.text)).toEqual(expect.arrayContaining(['D','Q','CLK','旧值','采样值']))
  expect(capture.parts.some(item=>item.id==='a'||item.id==='b')).toBe(false)
  const stop=pic(teach([{say:'画出初速度 20 m/s，加速度 −5 m/s² 的速度时间图，刹车到停止。'}],'匀减速').steps[0]!)
  if (stop?.type!=='physics'||stop.at!=='turn')throw Error('braking did not stop')
  expect(experimentFacts(stop)).toContain('t=4s, Displacement=40m, Velocity=0m/s')
})

it('讲到截止削顶先看输出波形，讲交流短路看小信号图，不能只按标题选',()=>{
  for (const [i,line] of [
    'Q 点过低会导致截止失真，输出的正半周会被削平。',
    '把直流电源短路，耦合电容视为短路。然后用 rπ 和受控源代替三极管。',
    '从电源到基极有 R1，基极到地有 R2。射极电阻 RE 使工作点更稳。',
    '高频时，观察未旁路的 RE、负载 RL 和输出电阻 ro 都保留的共射高频等效电路。',
  ].entries()){
    const p=teach([{say:line}], '模拟电子技术',{title:'共射放大电路'})
    expect(p.gaps,line).toEqual([])
    expect(pic(p.steps[0]!)).toMatchObject({model:'bjtguide',params:[{key:'mode',value:[9,3,6,13][i]}]})
  }
  const follow=teach([{say:'看这条负反馈支路。'}],'反相比例放大器')
  expect(pic(follow.steps[0]!)).toMatchObject({model:'signalguide',params:[{key:'mode',value:2}]})
  expect(teach([{say:'正端接地，看看比较器输入和输出的接法。'}],'运放').gaps).toHaveLength(1)
})

it('两侧限幅按题面，供电不能冒充限幅，接了参考电压不能继续画虚地',()=>{
  const phrase='输入 1 V，Rin = 1 kΩ，Rf = 5 kΩ，'
  const picture=(conditions:string)=>teach([{say:phrase+conditions+'，画出反相比例放大器的限幅曲线。',do:{type:'physics',model:'opamp',id:'x'}}],'反相比例放大器')
  const exact=pic(picture('输出上限 +3 V，下限 −2 V').steps[0]!)
  if(exact?.type!=='physics') throw Error('missing transfer curve')
  expect(exact.model).toEqual('invamp')
  expect(experimentFacts(exact)).toContain('Output=-2V')
  expect(picture('供电 +3 V 和 −2 V').gaps).toHaveLength(1)
  expect(picture('同相端参考电压 0.25 V，输出限幅为 +3 V 和 −2 V').steps[0]!.say).toContain('参考电压')
})

it('符号图只讲由题设能确定的端子、曲线和通路。NPN 和 PNP 箭头相反，封装不能按电路符号猜',()=>{
  const figure=(say:string)=>pic(teach([{say}]).steps[0]!)
  const emitter=(type:string)=>{
    const a=figure('看'+type+'三极管符号，发射极的箭头向哪？')
    if (a?.type!=='scene')throw Error('missing emitter arrow')
    const arrow=a.parts.find(p=>p.arrow)!
    return Math.sign(arrow.x2!-arrow.x!)
  }
  expect(emitter('NPN')).toBe(1)
  expect(emitter('PNP')).toBe(-1)
  expect(figure('看 NPN 三极管封装，哪一只引脚是发射极？')?.type).not.toBe('scene')
  for (const [line,feature]of [
    ['看这个 CMOS 反相器，pMOS 在上面，nMOS 在下面。','drains'],
    ['从 nMOS 管的输出特性曲线上看，漏源电压增加会把它带入饱和区。','plateau'],
    ['整流管截止，滤波电容通过负载放电。','toLoad'],
    ['共基极放大器的基极交流接地，输入从发射极进，输出从集电极取。','ground'],
  ]as const){
    const a=figure(line)
    if(a?.type!=='scene')throw Error(line)
    expect(a.parts.some(p=>p.id===feature),line).toBe(true)
  }
})

it('高频等效图与差分对的后续几句只改正在看的支路，不换电路',()=>{
  const high=teach([
    {say:'高频下，先看带独立负载、未旁路的发射极电阻 RE 和晶体管输出电阻 ro 的共射高频等效电路。'},
    {say:'看输入端，Cπ 和 rπ 都跨在基极 B 与发射极 E 之间。发射极还接着 RE，电位不固定。'},
    {say:'受控电流源从 C 指向 E，大小由基极和发射极之间的电压决定。'},
    {say:'再看 Cμ 的另一端，接的是集电极 C。输出电压一变，这条跨过来的电容支路就会影响输入电流。'},
  ],'高频小信号怎样从输出回到输入',{title:'共射高频小信号等效电路'})
  const diff=teach([
    {say:'看这对匹配的 NPN 差分管，发射极接到同一个理想尾电流源。两个输入一样高时，两边均分尾电流。'},
    {say:'把左边输入稍微抬高，看看差分对里哪条支路变粗。左边分走更多，右边就得少拿一些。'},
    {say:'现在反过来，让右管输入电压更高，尾电流还是同一份。变的是分配比例。'},
  ],'差分放大器怎么分电流',{title:'从同高到一高一低'})
  for (const [p,mode,stops]of [[high,13,['end','drive','middle','reverse']],[diff,5,['middle','reverse','drive']]]as const) {
    expect(p.gaps).toEqual([])
    expect(p.steps.map(pic)).toMatchObject([
      {type:'physics',model:'bjtguide',id:'figure',params:[{key:'mode',value:mode}],at:stops[0]},
      ...stops.slice(1).map(at=>({type:'tune',target:'figure',at})),
    ])
  }
})
it('条件齐全的工程题和数学题用原值、原方向和指定时刻上板',()=>{
  for(const [topic,say,model,params,at] of [
    ['三相旋转磁场','三相对称绕组，电源频率为 60 Hz，电机有 6 极，采用 ACB 相序。画出旋转磁场，经过四分之一个电周期，磁极转过多少机械角？',
      'rotatingfield',{reverse:1,pairs:3,hz:60},'quarter'],
    ['PWM','定时器的计数时钟为 2000 kHz，从 0 向上数到 799 后回零。计数值小于 200 时输出高电平，否则输出低电平。画出 PWM 波形，算出周期和占空比。',
      'pwm',{clock:2,top:799,compare:200},'edge'],
    ['异步电机转差率','四极三相异步电机接 50 Hz 电源。空载转差率为 0.2%，额定转差率为 4.2%，按负载转矩线性插值。现在带半载，画出磁场和转子，求稳态转速。',
      'slipmotor',{pairs:2,hz:50,load:50,rated:4.2,idle:0.2},'turn'],
    ['FOC 磁场定向','表贴式永磁同步电机，极对数 p=2，电角频率 50 Hz。给定 d 轴电流 0 A，q 轴电流 4000 mA。估计电角比真实电角超前 90°。画出 FOC 电流投影，选择 B 相。',
      'vectorfoc',{error:90,iqref:4,probe:1,pairs:2,idref:0},'quarter'],
    ['定积分与黎曼和','请画出 y=x² 在 [0,2] 上的黎曼和，把区间等分成 4 份，每个小区间取右端点。',
      'riemann',{endX:2,sample:1,parts:4},undefined],
    ['单位圆与正弦','单位圆上从最右端开始，顺时针转 150°，画出正弦曲线和终点的高度。',
      'sine',{angle:-150},undefined],
  ]as const) {
    const a=pic(teach([{say}],topic).steps[0]!)
    if(a?.type!=='physics')throw Error(say)
    expect([a.model,a.at],say).toEqual([model,at])
    expect(Object.fromEntries((a.params??[]).map(p=>[p.key,p.value])),say).toEqual(params)
  }
})
it('两式同图时，第一拍就有两条曲线和同一坐标系，不能吞掉第二式或另定题设区间',()=>{
  const first=(say:string)=>teach([{say}],'微积分').steps[0]!
  const step=first('把 y=x² 和 y=x 两条曲线画在一起，找出交点。')
  expect(step.beside).toMatchObject({type:'plot',id:'figure',fn:'x^2',xMin:-.5,xMax:1.5})
  expect(step.do).toMatchObject({type:'curve',target:'figure',fn:'x'})
  expect(first('把 y=x² 和 y=x 两条曲线画在一起，区间仅取 [0,1]。').do?.type).not.toBe('curve')
})
it('局部关系用已有的向量、节点和示意图，化学键和磁感线确实在画面里',()=>{
  const get=(topic:string,say:string)=>pic(teach([{say}],topic).steps[0]!)
  expect(get('FOC','观察 d 轴和 q 轴的方向。')?.type).toBe('plane')
  expect(get('数据结构','把这个节点接在 A 和 B 之间。')?.type).toBe('diagram')
  for(const [topic,say,ids] of [
    ['电磁学','这条闭合的磁感线围着通电直导线。',['wire','near','far']],
    ['化学','请画出乙烯的分子结构。',['b1','b2','lu','ld','ru','rd']],
  ]as const) {
    const a=get(topic,say)
    if (a?.type!=='scene')throw Error(say)
    expect(a.parts.map(p=>p.id)).toEqual(expect.arrayContaining([...ids]))
  }
})

it('模型是候选，没给量值时按第一句话画电路示意图，不调用默认数值的实验',()=>{
  for (const [say,mode] of [
    ['输入正峰时，集电极电压降到最低，输出下沿被削平。',10],
    ['先看静态工作点，再看输出怎么削顶。',1],
    ['先看输出波形，再看静态工作点。',8],
  ]as const) {
    const plan=teach([{say}],'模拟电子技术',{title:'共射'})
    expect(pic(plan.steps[0]!),say).toMatchObject({type:'physics',model:'bjtguide',params:[{key:'mode',value:mode}]})
  }
})

it('从实际接法与动作选图。分压式不是固定偏置，失真需要波形，差分对等压时左右均分',()=>{
  const first=(say:string,title:string)=>pic(teach([{say}],'模拟电子技术',{title}).steps[0]!)
  for(const [say,title,mode,at]of [
    ['来画个共射放大电路，直流偏置用分压式。','共射',6,'end'],
    ['输入信号增大到一定程度，输出就失真了。','共射放大器',2,'drive'],
    ['如果两个输入电压一样高，左右两边的集电极电流相等。','差分放大电路',5,'middle'],
  ]as const)expect(first(say,title)).toMatchObject({model:'bjtguide',at,params:[{key:'mode',value:mode}]})
  const leg=first('从输出端取样，沿着反馈电阻回到反相输入端。','负反馈')
  if(leg?.type!=='scene')throw Error('应只画反馈路径')
  expect(leg.parts.map(p=>p.id)).toContain('rf')
  expect(JSON.stringify(leg.parts)).not.toMatch(/接地|ground|Rin|Vin/i)
  for (const type of ['NPN','PNP']){
    const s=first('请画出 '+type+' 管在正向放大时的常规电流方向。','双极型晶体管')
    if(s?.type!=='scene') throw Error(type)
    const c=s.parts.find(p=>p.id==='ic')!,e=s.parts.find(p=>p.id==='ie')!
    expect(c.y2!>c.y!).toBe(type==='NPN')
    expect(e.y2!>e.y!).toBe(type==='NPN')
    expect(c.x).toBe(s.parts.find(p=>p.id==='c')!.x)
  }
})
it('只比相位时电容电流超前而电感电流滞后。没有条件不猜夹角',()=>{
  const plan=(say:string)=>teach([{say}],'正弦稳态交流')
  for(const [say,up] of [
    ['对于纯电感，电流比电压滞后 90°，画出两个相量。',false],
    ['纯电容中电流超前电压 90°，看相量图。',true],
  ]as const){
    const a=pic(plan(say).steps[0]!)
    if(a?.type!=='scene')throw Error(say)
    const i=a.parts.find(p=>p.id==='current')!
    expect(i.y2!<i.y!).toBe(up)
    expect(i.x).toBeCloseTo(i.x2!)
  }
  expect(plan('把电压和电流的相位画到同一张图上。').gaps).toHaveLength(1)
  expect(plan('纯电容中电流滞后电压 90°，看相量图。').gaps).toHaveLength(1)
})
it('相量和受力图按题面换单位，区分峰值、有效值和支座方向，并复核跟着算式说出的读数',()=>{
  const ac='在 50 Hz 串联 RLC 电路中，R=30 Ω，感抗为 60 Ω，容抗为 20 Ω，电流有效值 1 A。画出电压相量，看看电源电压有效值。'
  const beam='水平简支梁，左铰右滚，跨度 6 m，距左端 2 m 处有一个竖直向下的集中力 12 kN，忽略自重。画出支座反力。'
  const b=(s:string)=>bind('simplebeam',s)
  const electrical=(s:string)=>bind('acphasor',s)
  expect(electrical(ac.replace('1 A','1000 mA'))).toEqual(electrical(ac))
  expect(electrical(ac.replace('电流有效值','电流峰值')).params.find(p=>p.key==='amps')?.value).toBeCloseTo(Math.SQRT1_2)
  for (const s of [ac.replace('串联','并联'),ac.replace('60 Ω','60 H'),ac.replace('有效值 1',' 1')])
    expect(electrical(s).status,s).not.toBe('ready')
  expect(b(beam.replace('6 m','600 cm').replace('12 kN','12000 N'))).toEqual(b(beam))
  for(const s of [beam.replace('左铰右滚','左滚右铰'),beam.replace('向下','向上'),beam.replace('2 m 处','8 m 处'),beam.replace('kN','kN/m')])
    expect(b(s).status,s).not.toBe('ready')
  for (const [setup,model,result,wrong]of [
    [beam,'simplebeam','右支座反力是 4000 N。','左支座反力是 8 N。'],
    [ac,'acphasor','总电压有效值为 50 V。','电源电压有效值是 110 V。'],
  ]as const) {
    const check=(say:string)=>teach([{say:setup},{say,do:{type:'derive',id:'sum',lines:[{tex:model==='acphasor'?'30^2+40^2=50^2':'12-4=8'}]}}],'工程基础')
    expect(pic(check(result).steps[0]!)).toMatchObject({type:'physics',model})
    expect(check(result).gaps).toEqual([])
    expect(check(wrong).gaps).toEqual([{index:1,line:wrong}])
  }
})

it('自然提到两条标准曲线时同屏，平移、限定区间或只给函数类别时不能套图',()=>{
  for(const say of ['把正弦和余弦曲线画在一起。先沿 x 轴找到 0，看看两条曲线各在多高的位置。','把正弦和余弦曲线画在一起。','同时画出 y=sin(x) 和 y=cos(x)。','Draw sine and cosine on the same axes.']){
    const beat=teach([{say}],'三角函数').steps[0]!
    expect(beat.beside,say).toMatchObject({type:'plot',fn:'sin(x)'})
    expect(beat.do,say).toMatchObject({type:'curve',fn:'cos(x)'})
  }
  for(const say of ['同时画出正弦和余弦曲线，画之前向左平移 30°。','把一条二次函数的曲线画出来。']){
    const beat=teach([{say}],'数学').steps[0]!
    expect(beat.do?.type,say).not.toBe('curve')
    expect(pic(beat)?.type,say).not.toBe('plot')
  }
})
