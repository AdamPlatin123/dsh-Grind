/** 离线练习和课堂走查用的讲稿。与导师共用指令，不往正式课程里自动添加例题。 */
import type { Segment, Step } from '../../../src/model/lecture/types.js'
import type { Circuit } from '../../../src/model/circuit/plan.js'
import type { Rewire } from '../../../src/model/circuit/lesson.js'
import type { Pair } from '../labs/cases.js'
import { branch, bridge, bulbs, crossed, meters } from './plans.js'

type Beat=[trace:string,zh:string,en:string,edit?:Partial<Pick<Rewire,'change'|'circuit'>>]
interface Setup{title:Pair;goal:Pair;guess:Pair;paper:Circuit;beats:Beat[]}
const drafts:Record<string,()=>Setup>={
  branch:()=>({
    title:['断开支路，电流怎么变？','Open a branch'],
    goal:['只断开 S，盯住另一条支路 R3。','Open only S. Watch the other branch, R3.'],
    guess:['先看 S 闭合的原图。6 Ω 的 R3 里有多少安？','With S still closed, how many amperes flow through the 6 Ω resistor R3?'],
    paper:branch(),
    beats:[
      ['R3','沿 R3 往上、往下找，别把电源的 6 V 全算在它身上。','Trace the two ends of R3. Does it really get the full 6 V?'],
      ['nodes','R2 和 R3 都跨在 A、B 之间。它们并联，3 Ω 和 6 Ω 合起来相当于 2 Ω。','R2 and R3 both span A and B. The 3 Ω and 6 Ω branches together act like 2 Ω.'],
      ['path','干路里还有 2 Ω 的 R1。6 V 除以总共 4 Ω，电源送出 1.5 A。','R1 adds another 2 Ω in series. Dividing 6 V by 4 Ω gives 1.5 A at the source.'],
      ['R3','R1 分走 3 V，R3 只分到 3 V。3 V 除以 6 Ω，得到 0.5 A。','R1 takes 3 V, leaving 3 V for R3. Divide by 6 Ω to get 0.5 A.'],
      ['S','现在只断开 S。R2 这条路不通了，电流只经过 R1 和 R3。','Open S. The path through R2 is broken. R1 and R3 are now in series.',{change:{id:'S',closed:false}}],
      ['path','总电阻升到 8 Ω，总电流从 1.5 A 降到 0.75 A。','The total resistance rises to 8 Ω. Total current falls from 1.5 A to 0.75 A.'],
      ['R1','看 R1。流过它的电流减半，它占的电压也从 3 V 减到 1.5 V。','Look at R1. Half the current means half the drop, 1.5 V instead of 3 V.'],
      ['R3','这就给 R3 留了 4.5 V。总电流小了，R3 的电流却从 0.5 A 升到了 0.75 A。','That leaves 4.5 V across R3. Its current rises from 0.5 A to 0.75 A even as the total falls.'],
    ],
  }),
  kirchhoff:()=>({
    title:['基尔霍夫电流定律 · KCL','Kirchhoff’s current law'],
    goal:['先找 A、B 两个接点。从 A 到 B，电流能走哪几条路？','Find junctions A and B. Which paths can carry current from A to B?'],
    guess:['S 闭合。A 点左侧流入 1.5 A，向右流出 0.5 A。向下流过 R2 的有多少安？','S closed. At A, 1.5 A enters from the left and 0.5 A goes right. How much flows down R2?'],
    paper:{...branch(),find:{id:'R2',quantity:'current'}},
    beats:[
      ['kcl-A','在 A 点，流入的 1.5 A 减去向右的 0.5 A，向下还剩 1 A。','At A, take the 0.5 A going right from the 1.5 A entering. That leaves 1 A going down.'],
      ['R2','两条支路都是 3 V。R2 的阻值只有 R3 的一半，分到的电流就是它的两倍。','Both paths have 3 V across them. R2 has half the resistance of R3, so it carries twice the current.'],
      ['kcl-B','顺着箭头到 B 点。上方来的 1 A 和右边来的 0.5 A 汇合，仍有 1.5 A 流向左边。','At B, 1 A from above joins 0.5 A from the right. All 1.5 A returns to the left.'],
      ['kcl-A','稳态下，接点不积累电荷。流入的总电流等于流出的总电流，这叫基尔霍夫电流定律（KCL）。','At steady state charge does not build up at a junction. Total current in equals total current out. This is Kirchhoff’s current law (KCL).'],
      ['S','断开 S。下方的通路断了，原来的 1 A 会全挤到右边去吗？','Open S. Will the whole missing ampere now go right?',{change:{id:'S',closed:false}}],
      ['kcl-A','看左边，流入的电流也变了。现在只有 0.75 A 进来，全部从右边流出。','The incoming current changed too. Just 0.75 A comes in now, and all of it goes right.'],
      ['kcl-B','在 B 点，只有右边来的 0.75 A。把 S 合上再改 R2，看看这条等式还能不能对上。','Only 0.75 A reaches B from the right. Close S, change R2, and check the balance again.'],
    ],
  }),
  bridge:()=>({
    title:['惠斯通电桥 · 中点电位','Wheatstone bridge'],
    goal:['横着的 R5 接通了。它有电流吗？','R5 joins the two branches. Does it carry current?'],
    guess:['电源是 6 V。估一下流过 R5 的电流，单位用 A。','The supply is 6 V. Predict the current through R5 in A.'],
    paper:bridge(),
    beats:[
      ['R5','先想象拿掉 R5，分别算出 A 和 B 的电位。电源负端取 0 V。','Imagine lifting R5. Work out the two node voltages relative to the negative terminal.'],
      ['A','左边 2 Ω 和 4 Ω 分 6 V。下半段分到三分之二，A 在 4 V。','On the left the lower 4 Ω takes two thirds of 6 V. A is at 4 V.'],
      ['B','右边 3 Ω 和 6 Ω 的比例完全一样，B 也在 4 V。','The right pair has the same ratio. B is also at 4 V.'],
      ['R5','把 R5 接回去，两端没有电压差，横支路电流为 0。两边竖着的支路仍然有电流。','Put R5 back. Zero voltage difference means zero current through it. Both vertical branches still carry current.'],
      ['R4','只把右下的 R4 改成 3 Ω。右边的分压比例变了。','Change just the lower right resistor R4 to 3 Ω. This changes the right divider.',{change:{id:'R4',value:3}}],
      ['nodes','电桥失衡，R5 开始影响两侧。接着它时，A 约为 3.83 V，B 约为 3.19 V。','The bridge is unbalanced and R5 now loads the dividers. A is about 3.83 V and B about 3.19 V.'],
      ['R5','用两端电位差除以 5 Ω，电流约为 0.128 A，从 A 流向 B。','Divide the difference by 5 Ω. About 0.128 A flows from A to B.'],
    ],
  }),
  meters:()=>({
    title:['电表接法与极性','Meter polarity'],
    goal:['只换表笔，电路里的电流会变吗？','If only the probes swap, will the current change?'],
    guess:['理想电表按图接好。V1 的带符号读数是多少伏？','With ideal meters wired as shown, what signed voltage does V1 read?'],
    paper:meters(),
    beats:[
      ['V1','看 V1 的两条接线。它跨在 R2 两端，本身不分走电流。','V1 spans the two ends of R2. This ideal voltmeter draws no current.'],
      ['A1','理想电流表 A1 串在干路里，电阻为 0。电源送出的 1 A 全经过它。','A1 is in series. This ideal ammeter has zero resistance and carries the full 1 A.'],
      ['R2','1 A 流过 4 Ω，上端比下端高 4 V。','With 1 A through 4 Ω, the top is 4 V above the bottom.'],
      ['V1','对调 V1 的表笔。正端接到了低电位，所以示数变成 −4 V。','Swap the probes on V1. The positive probe is now at the lower potential, so it reads −4 V.',{circuit:meters(true)}],
      ['A1','再看 A1，还是 1 A。改的是测量方向。','A1 still reads 1 A. Only the measurement direction changed.'],
    ],
  }),
  crossing:()=>({
    title:['跨线与接点','Crossing or junction?'],
    goal:['一根线跨过另一根线，电流能拐弯吗？','Can current turn where these wires cross?'],
    guess:['看清小拱桥和实心点。R1 里有多少安？','Look at the hump and the solid dots. How many amperes flow through R1?'],
    paper:crossed(),
    beats:[
      ['B','从 B 往上走，竖线从小拱桥下穿过，一直接到电源正端。','Trace up from B. The vertical wire passes below the hump to reach the positive terminal.'],
      ['A','A 处有实心点，三条线在这里接通。沿 A 向右，只能到 R2 上端。','At A the filled dot joins three lines. Tracing right from A takes you to the top of R2.'],
      ['nodes','看两端，R1 和 R3 都接在 A、B 之间。它们的并联电阻是 2 Ω。','R1 and R3 both span A and B. Together they act as 2 Ω.'],
      ['R1','再与 2 Ω 的 R2 串联，电压平分。R1 两端是 3 V，电流是 0.5 A。','In series with the 2 Ω resistor R2 the voltage splits equally. R1 has 3 V across it and carries 0.5 A.'],
    ],
  }),
  lamps:()=>({
    title:['灯泡 · 哪一支变暗？','Parallel lamps'],
    goal:['两灯按定值电阻算，用功率比较。','Treat the lamps as fixed resistors. Compare power.'],
    guess:['S 闭合时，L2 消耗的功率是多少瓦？','With S closed, how many watts does L2 dissipate?'],
    paper:bulbs(),
    beats:[
      ['L2','L2 单独跨在 6 V 电源两端，电阻是 6 Ω，流过 1 A，功率是 6 W。','L2 has all 6 V across its 6 Ω resistance. It draws 1 A and dissipates 6 W.'],
      ['L1','L1 同样分到 6 V，电阻却有 12 Ω。它只流过 0.5 A，功率是 3 W。','L1 has the same 6 V across 12 Ω. It draws 0.5 A and dissipates 3 W.'],
      ['S','断开 S，L2 熄灭。L1 仍然直接接在电源两端。','Open S. L2 goes out. L1 is still connected directly across the supply.',{change:{id:'S',closed:false}}],
      ['L1','理想电源仍提供 6 V，L1 的功率仍是 3 W。实际灯丝的电阻会随温度改变。','The ideal supply holds 6 V, so L1 stays at 3 W. A real filament changes resistance with temperature.'],
    ],
  }),
}
export const dcTopics=Object.fromEntries(Object.entries(drafts).map(([key,maker])=>[key,maker().title]))
export function circuitLesson(name:string,zh:boolean):Segment{
  const c=drafts[name]!(),key=zh?0:1,id='network'
  const steps:Step[]=[{say:c.goal[key],do:{type:'write',id:'given',text:c.goal[key]}},...c.beats.map<Step>(([trace,cn,en,edit],i)=>({
    say:zh?cn:en, do:i===0?{type:'schematic',id,circuit:c.paper,guess:c.guess[key],trace}:{type:'rewire',target:id,trace,...edit},
  }))]
  return {v:1,id:name,sessionId:'offline',seq:1,kind:'lesson',title:c.title[key],steps,createdAt:'2026-12-29T00:00:00Z'}
}
