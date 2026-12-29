import {quiz, type Problem} from '../circuit/quiz.js'
import type {LabFigure} from '../../../src/model/circuit/plan.js'
import type {Pair} from '../labs/cases.js'

/** 题图和解析共用同一组输入。选项与答案独立手算，测试再用课堂运算核验。 */
function item(model:LabFigure['model'],p:Record<string,number>,ask:Pair,options:string[],right:number,why:Pair):Problem {
  return {show:model,lab:{model,params:Object.entries(p).map(([key,value])=>({key,value}))},ask,
    options:options.map(v=>[v,v]),right,why}
}
export const problemSet:Problem[]=[
  ...quiz(),
  item('netfold',{volts:10,r1:2,r2:6,r3:3,r4:3,link:1},
    ['S 闭合，电源从 A、B 两端看到的等效电阻是多少？','With S closed, what resistance does the source see across A and B?'],
    ['5 Ω','2 Ω','4 Ω'],2,
    ['导线把 M 和 B 连成了同一个节点。R₄ 两端等电位，余下 6 Ω 与 3 Ω 并联得到 2 Ω，再串入 2 Ω。',
     'M and B are one node. R₄ has zero voltage across it. 6 Ω in parallel with 3 Ω gives 2 Ω, in series with another 2 Ω.']),
  item('nodewalk',{e1:10,e2:3,r1:2,r2:3,r3:6},
    ['图中两只电源共地，X 点对地电压是多少？','The two sources share a ground. What is the voltage at X relative to it?'],
    ['6 V','6.5 V','7 V'],0,
    ['取两边流入为正，(10 − X)/2 + (3 − X)/3 = X/6。代入 6 V，左边流入 2 mA，右边流出 1 mA，另有 1 mA 流向地。',
     'Take both side currents into X as positive. (10 − X)/2 + (3 − X)/3 = X/6. At 6 V, 2 mA enters from the left, 1 mA exits to the right and 1 mA goes to ground.']),
  item('bjtload',{ib:80,rc:1,vcc:5,beta:100},
    ['图里的基极电流升到 80 μA，集电极电流是多少？','The base current reaches 80 μA. What collector current will you read?'],
    ['8 mA','4.8 mA','5 mA'],1,
    ['按放大区估算是 8 mA，但这需要电阻两端有 8 V。进入饱和后，电源的 5 V 留出 0.2 V 给管子，电阻上剩 4.8 V。',
     '8 mA would require 8 V across the resistor. In saturation the transistor takes 0.2 V of the 5 V supply, leaving 4.8 V across 1 kΩ.']),
  item('logiccmos',{gate:0,a:1,b:0,vdd:3.3},
    ['输入稳定后，图中 CMOS 与非门的输出 Y 是几？','After settling, what logic level does the CMOS NAND gate output at Y?'],
    ['0','1'],1,
    ['B 为 0，它控制的 nMOS 断开。串联下拉路径被截断，B 控制的 pMOS 把 Y 接到电源。',
     'B is low, so its nMOS breaks the series pull-down. The pMOS controlled by B connects Y to the supply.']),
  item('latchclock',{period:2,rise:1.5,pulse:1,margin:.05},
    ['前 5 个上升沿中，有几个能稳定读到 1？','How many of the first five rising edges sample a definite high?'],
    ['1','2','0'],2,
    ['上升沿在 1、3、5、7、9 ns。高电平只在 1.5 到 2.5 ns 之间，正好从两个沿中间穿过去了。',
     'The edges are at 1, 3, 5, 7 and 9 ns. D is high only from 1.5 to 2.5 ns, entirely between the first two edges.']),
  item('clockslack',{period:1,skew:.06,early:.12,late:1.02,setup:.12,hold:.1},
    ['只看这一次保持检查。从发射沿起算，路径延迟至少要有多长？','For this hold check alone, how long must the path delay be from the launch edge?'],
    ['0.16 ns','0.1 ns','0.04 ns'],0,
    ['接收沿晚到 0.06 ns，从这里再保护 0.10 ns，最早只能在 0.16 ns 变化。延长下一周期不会移动这个界线。',
     'The capture edge arrives 0.06 ns late. Hold the data for another 0.10 ns, until 0.16 ns. Lengthening the next cycle cannot move that boundary.']),
  item('sourceport',{e1:12,e2:-6,r1:3,r2:6,rl:6},
    ['按图中参考方向，接回 6 kΩ 负载后，A 对 B 的电压是多少？','Use the polarity shown. What is the voltage of A relative to B with the 6 kΩ load connected?'],
    ['6 V','4.5 V','7.5 V'],1,
    ['只留 12 V 电源时负载电压为 6 V。换成只留 −6 V 电源时是 −1.5 V。按同一方向相加，得到 4.5 V。置零的理想电压源用导线代替。',
     'With the 12 V source alone the load gets 6 V. With the −6 V source alone it gets −1.5 V. Add with signs to get 4.5 V. A zeroed ideal voltage source becomes a wire.']),
  item('cescope',{bias:24,amp:16,vcc:5,rc:1,beta:100},
    ['当输入正弦到达正峰值，示波器下轨的 VCE 是多少？','At the positive input crest, what VCE should the lower trace show?'],
    ['4 V','2.6 V','1 V'],2,
    ['正峰时基极电流为 24 + 16 = 40 μA，集电极电流为 4 mA。在 1 kΩ 上降了 4 V，管子两端剩 1 V。把幅值改成 32 μA 再试，注意哪一端先削平。',
     'At the crest the base carries 40 μA and the collector 4 mA. The resistor drops 4 V, leaving 1 V across the transistor. Try a 32 μA amplitude and watch for clipping.']),
]
