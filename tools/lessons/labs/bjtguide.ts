import type {Example,Pair} from './cases.js'

export const subject:Pair=['三极管放大电路','BJT amplifier circuits']
export const examples:Record<string,Example>={
  bjtguide:{
    p:{mode:0},
    lecture:[
      ['先找三极管的三个端子。输入电容隔断直流。沿蓝线从电源经过基极电阻，穿过发射结回到地。集电极电阻也接在同一个电源上。','Find the three terminals. The coupling capacitor blocks DC. Follow the base current from the supply through RB and the base-emitter junction to ground. RC connects to the same supply.','drive','view'],
      ['把上面的电源线分开。现在给基极供电的是 VBB，列基极回路方程时要用它。集电极那边仍由 VCC 供电。','Separate the supplies. VBB now feeds the base, so use it in the base loop equation. VCC still supplies the collector.','end','rule',{mode:7}],
      ['再看分压偏置。上面的电流到了 B 点会分成两路。一路进基极，一路经过下面的电阻。只算空载分压会漏掉基极电流。','Now use a divider. Current reaching B splits between the base and the lower resistor. An unloaded divider calculation misses the base current.','drive','rule',{mode:6}],
      ['回到射极接地的共射电路。斜线代表电源和集电极电阻的约束，蓝线代表当前偏置下的管子。交点 Q 同时满足两边。','Return to the grounded emitter. The sloping line comes from the supply and RC. Blue shows the transistor at the chosen bias. The operating point Q satisfies both.','middle','rule',{mode:1}],
      ['对齐两条波形。输入上升，电流增大，电阻分去更多电压，集电极电压就下降。到饱和区，低谷被削平。','Align the traces. As input rises, current and the resistor drop increase. Collector voltage falls. Saturation flattens the bottom of the output.','drive','effect',{mode:2}],
      ['再把游标移到输入的负谷。截止时集电极电流几乎消失，电阻几乎不分压，输出的高侧被电源电压挡住。','Move to the input trough. At cutoff collector current nearly vanishes. With almost no resistor drop the output cannot rise above the supply.','reverse','effect'],
      ['只看静态点附近的小变化。直流电源在交流图里接地，基极和发射极之间是输入电阻。受控源从集电极拉向发射极，于是输出增量反向。','Zoom in near the bias point. The DC supply becomes AC ground. The input resistance lies between base and emitter. The controlled source draws current from C to E, giving an inverted voltage change.','end','effect',{mode:3}],
      ['把输出探头换到射极，集电极接固定电源。射极电压跟着基极升高，抵消了一部分输入变化，所以这种接法叫射极跟随。','Move the probe to the emitter and fix the collector voltage. The emitter rises with the base and opposes part of the input change. This is the emitter follower.','end','effect',{mode:4}],
      ['最后让两只管子共用一股尾电流。左边基极电位更高，就分得更多电流。相同的电阻上，左边压降更大，左集电极电位反而更低。','Now let two transistors share a tail current. A higher base potential on the left draws more current there. The equal collector resistors then give a larger left drop and a lower left collector potential.','end','effect',{mode:5}],
    ],
  },
}
