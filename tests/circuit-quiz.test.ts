import { afterEach,expect,it,vi } from 'vitest'
import { branch, bridge, meters } from '../tools/lessons/circuit/plans.js'
import { quiz as exercises } from '../tools/lessons/circuit/quiz.js'
import { wrongQuiz } from '../src/model/lecture/worked.js'
import { STUDY_PREFIX } from '../src/host/http-study.js'
import { QuizArgsSchema, QuizSchema } from '../src/model/course/schema.js'
import { quizView } from '../src/model/course/guide.js'
import { circuitProblems,needsDiagram } from '../src/model/circuit/quiz.js'
import { copyCircuit } from '../src/model/circuit/plan.js'
import { notesMarkdown, notesOf } from '../src/model/course/notes.js'
import { heard,planned,start } from './course-flow.js'

const q1={question:'如图，开关 S 合上时，流过 R3 的电流多大？',circuit:branch(),options:['0.5 A','1.5 A','0.75 A'],answer:'0.5 A',why:'R3 和 R2 两端的电压相同。R3 的电流是 0.5 A。',point:1}
const q2={question:'断开开关 S，流过 R3 的电流多大？',circuit:branch(false),options:['0.5 A','0.75 A','1 A'],answer:'0.75 A',why:'电流只经过 R1 和 R3。',point:1}
const old={question:'电流的国际单位是什么？',options:['安培','伏特'],answer:'安培',why:'安培，符号是 A。',point:1}
const args={lesson:'l1',questions:[q1,q2,old]}
afterEach(()=>vi.useRealTimers())

it('新读图题要带图并能定位，定义题与老题不用图',()=>{
  for(const q of [q1,q2,old])expect(circuitProblems(q)).toEqual([])
  for(const question of ['如图，哪个灯最亮？','将电压表接在 R1 两端，示数是多少？','Which bulb is brighter in the circuit shown?','闭合开关 S 后会发生什么？'])expect(needsDiagram(question),question).toBe(true)
  for(const question of ['电压表的定义是什么？','电流的单位是什么？','交换机如何转发分组？','开关电源的英文全称是什么？'])expect(needsDiagram(question),question).toBe(false)
  expect(circuitProblems({...q1,circuit:undefined})).not.toHaveLength(0)
  expect(circuitProblems({...q1,question:'图中 A、C 两点之间的电压是多少？'}).join()).toContain('C')
  expect(circuitProblems({...q1,question:'开关 K 闭合后，R4 电流？'}).join()).toContain('R4')
  expect(circuitProblems({...q1,answer:'0.75 A'}).join()).toContain('0.5 A')
  expect(circuitProblems({...q1,options:[...q1.options,'500 mA']})).not.toHaveLength(0)
  expect(circuitProblems({...q1,answer:'500 mA',options:['500 mA','1 A']})).toEqual([])
  expect(circuitProblems({...q1,question:'V1 的示数？',circuit:meters(true),options:['4 V','−4 V'],answer:'−4 V'})).toEqual([])
  expect(QuizArgsSchema.safeParse(args).success).toBe(true)
  expect(QuizArgsSchema.safeParse({...args,questions:[q1,{...q2,circuit:{...branch(),hint:'0.75 A'}}]}).success).toBe(false)
  const legacy=QuizSchema.parse({v:1,sessionId:'a',lessonId:'l1',no:1,createdAt:'',questions:[{question:'如图，旧题',options:['x','y'],right:0,why:'x'}],answers:[]})
  expect(quizView(legacy).items[0]).toEqual({question:'如图，旧题',options:['x','y']})
})
it('说得清的道理、条件写全的计算、画不出来的元件，都不逼着附图：逼了导师就一直交不上去',()=>{
  for(const q of ['并联的两条支路，哪个量一定相同？','并联电路的总电阻比任何一个支路都小，为什么？','断开一条支路，另一条支路的电流怎么变？','两个 6 Ω 的电阻并联，总电阻是多少？',
    '电桥平衡的条件是什么？','家里的灯是串联还是并联？','为什么电流表要串联？','闭合开关的瞬间，电容两端的电压是多少？','同相放大器里 R1 = 1 kΩ，R2 = 10 kΩ，输出电压是多少？',
    'R1 = 2 Ω 和 R2 = 3 Ω 串联后接 6 V 电源，R1 两端的电压是多少？','$R_1=2\\,\\Omega$、$R_2=3\\,\\Omega$ 并联，总电阻是多少？','Two resistors in parallel share which quantity?'])
    expect(circuitProblems({question:q,options:['a','b'],answer:'a'}),q).toEqual([])
  for(const q of ['R1 和 R2 并联，流过 R1 的电流多大？','开关 S 闭合后，两只灯泡的亮度怎么变？','如图，两只灯泡哪个亮？'])
    expect(circuitProblems({question:q,options:['a','b'],answer:'a'}),q).toHaveLength(1)
})
it('离线课堂的每个中英文选项与同一份题图和课堂核算一致',()=>{
  for(const lang of [0,1] as const)for(const p of exercises()){
    const q={question:p.ask[lang],options:p.options.map(pair=>pair[lang]),answer:p.options[p.right]![lang],
      why:p.why[lang],...(p.circuit?{circuit:p.circuit}:{})}
    expect(circuitProblems(q),q.question).toEqual([])
    expect(wrongQuiz([q]),q.question).toEqual([])
  }
})
it('反求数值和开关状态时，未答视图不携带被遮住的量',()=>{
  for(const id of ['R4','E','S']){
    const original=id==='S'?branch():bridge()
    const d=copyCircuit({...original,hide:id},true)
    expect(d.parts.find(p=>p.id===id)).not.toHaveProperty(id==='S'?'closed':'value')
    expect(original.parts.find(p=>p.id===id)).toHaveProperty(id==='S'?'closed':'value')
  }
})
it('真实课程工具写入，关掉再开，原题、错题、小抄和次日回顾接线相同',async()=>{
  vi.useFakeTimers({toFake:['Date']})
  vi.setSystemTime(new Date('2026-12-29T10:00'))
  const app=await planned()
  await heard(app,'l1')
  await app.use(app.a,'course_quiz',args)
  const id={lessonId:'l1'}
  const initial=(await app.post('/lesson',id)).view.lessons[0]!.quiz!
  expect(initial.items.map(i=>i.circuit)).toEqual([branch(),branch(false),undefined])
  expect(initial.items.every(i=>i.right===undefined&&i.why===undefined)).toBe(true)
  initial.items[0]!.circuit!.parts[2]!.closed=false
  const submit=async(index:number,choice:string)=>app.post('/quiz/answer',{...id,no:1,index,choice:initial.items[index]!.options.indexOf(choice)})
  expect((await submit(0,'1.5 A')).view.lessons[0]!.quiz!.items[0]).toMatchObject({circuit:branch(),why:q1.why})
  await submit(1,'0.75 A')
  expect((await submit(2,'安培')).view.lessons[0]!.quiz!.correct).toBe(2)
  await app.stop()
  vi.setSystemTime(new Date('2026-12-30T10:00'))
  const next=await start('review',app.root)
  const restored=(await next.post('/lesson',id)).view
  expect(restored.lessons[0]!.quiz!.items.map(i=>i.circuit)).toEqual([branch(),branch(false),undefined])
  expect(restored.lessons[0]!.marks[0]!.slips?.[0]?.circuit).toEqual(branch())
  expect(notesOf(restored,()=>undefined)[0]?.missed[0]?.circuit).toEqual(branch())
  // 存成文件画不了图：用话写清题图里有什么，别把给导师看的接线清单倒给学生
  const saved=notesMarkdown('电路',notesOf(restored,()=>undefined),'zh','2026-12-30')
  expect(saved).toContain('题图里有：直流电源 E 6 V')
  expect(saved).toContain('开关 S 闭合')
  expect(saved).not.toMatch(/source [A-Z]\d|wires /)
  const recall=STUDY_PREFIX+'/recall'
  const due=(await next.call(recall)).body.cards as {circuit:unknown;id:string;options:string[]}[]
  expect(due).toHaveLength(1)
  expect(due[0]?.circuit).toEqual(branch())
  expect(due[0]).not.toHaveProperty('why')
  expect(due[0]).not.toHaveProperty('right')
  const {body}=await next.call(recall,{id:due[0]!.id,choice:due[0]!.options.indexOf('0.5 A')})
  expect(body).toMatchObject({correct:true,circuit:branch(),why:q1.why})
})

it('简短题干也识图；地图、Git 分支和网络交换机不触发接线要求',()=>{
  for(const q of ['图中 A 点电位多少？','V1 示数多少？','电阻 R2 的阻值？','R_3 的电流是多少？',
    'S 已断开。现在 R3 电流是多少？','How much current goes through R2?','What does V1 read?','Switch S is open. What happens?'])
    expect(needsDiagram(q),q).toBe(true)
  for(const q of ['地图中的山脉在哪里？','流程图中的循环怎么表示？','Git branch lists the current branch. Why?',
    'How does a network switch connect computers?','电阻的基本单位是什么？','什么是电流表的示数？'])
    expect(needsDiagram(q),q).toBe(false)
})
it('反求输入必须遮住对应量。对题面明示的初态也做交叉核算',()=>{
  const d=branch()
  delete d.find
  const inverse={question:'R2 是 3 Ω，R3 的阻值是多少？',answer:'6 Ω',options:['3 Ω','6 Ω'],circuit:d}
  expect(circuitProblems(inverse).join()).toContain('hide to R3')
  const correct={...inverse,circuit:{...d,hide:'R3'}}
  expect(circuitProblems(correct)).toEqual([])
  expect(circuitProblems({...correct,answer:'3 Ω'}).join()).toContain('6 Ω')
  expect(circuitProblems({...inverse,question:'R2 和 R3 并联的等效电阻是多少？',options:['2 Ω','9 Ω'],answer:'2 Ω'})).toEqual([])
  const supply={...inverse,question:'电源电压是多少？',answer:'6 V',options:['3 V','6 V']}
  expect(circuitProblems(supply).join()).toContain('hide to E')
  expect(circuitProblems({...supply,circuit:{...d,hide:'E'}})).toEqual([])
  const state={...inverse,question:'开关 S 是断开还是闭合？',answer:'闭合',options:['闭合','断开']}
  expect(circuitProblems(state).join()).toContain('hide to S')
  expect(circuitProblems({...state,circuit:{...d,hide:'S'}})).toEqual([])
  expect(circuitProblems({...state,circuit:{...d,hide:'S'},answer:'断开'}).join()).toContain('differ')
  expect(circuitProblems({...q1,question:'如图，S 已断开。流过 R3 的电流是多少？'}).join()).toContain('position of S')
  expect(circuitProblems({...q1,question:'What is the voltage between A and C?'}).join()).toContain('C in the question')
})
