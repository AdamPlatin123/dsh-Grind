import type {Example,Pair} from './cases.js'

export const subject:Pair=['电路、模电与数电','Circuit analysis, analog and digital electronics']
export const examples:Record<string,Example>={
  cescope:{
    setup:['NPN 发射极接地，电源 5 V，集电极电阻 1 kΩ，β 为 100，饱和时 VCE 取 0.2 V。基极在 24 µA 偏置上叠加 1 kHz、幅值 32 µA 的正弦，电流最低为零。','An NPN has a grounded emitter, 5 V supply, a 1 kΩ collector resistor, β of 100 and a 0.2 V saturation floor. Add a 1 kHz sine of amplitude 32 µA to a 24 µA base bias. Clip the drive at zero.'],
    ask:['看上轨的正峰。在同一时刻，下轨的集电极对地电压是多少？','At the crest of the upper trace, where is the collector voltage on the lower trace?'],
    lecture:[
      ['基极电流到 56 微安，集电极电压却落到 0.2 伏。先看输入回到偏置时，是什么把输出拉了下来。','The base current reaches 56 microamps, yet the collector falls to 0.2 volts. Return to the bias level and see what pulls the output down.','crest','vce'],
      ['空心圈标出静态工作点。基极 24 微安对应集电极 2.4 毫安，电阻上降了 2.4 伏，管子还分到 2.6 伏。','The open circle marks the bias point. With 24 microamps at the base, 2.4 milliamps flow through the collector. The resistor takes 2.4 volts, leaving 2.6 volts.','start','ic'],
      ['顺着蓝线升高，实心点沿负载线向左上移动。基极到 48 微安时，电阻已经分走 4.8 伏。这里恰好碰到饱和边界。','As the blue curve rises, the solid dot moves up and left on the load line. At 48 microamps the resistor takes 4.8 volts. This is exactly the saturation boundary.','knee','knee'],
      ['继续推到波峰，集电极电流仍只有 4.8 毫安。下轨的平底就是这样形成的。','Drive the input all the way to its crest. The collector still carries only 4.8 milliamps. That limit makes the bottom of the output flat.','crest','ic'],
      ['换到另一个半周。基极电流降到零，电阻不再分压，输出停在电源电压 5 伏。平顶来自截止。','Look at the other half-cycle. Base current stops, so the resistor drops nothing. The collector sits at the 5-volt supply. Cutoff creates the flat top.','trough','vce'],
      ['只把正弦幅值降到 12 微安。基极电流最小时还有 12 微安。集电极电压最高 3.8 伏，离电源仍有余量。','Reduce only the sine amplitude to 12 microamps. Base current never drops below 12 microamps. The largest collector voltage is now 3.8 volts, below the supply.','trough','vce',{amp:12}],
      ['沿着同一个游标看输入正峰。基极 36 微安，集电极电压 1.4 伏。电阻分得越多，管子分得越少，所以两条波形反相。','Read both traces at the input crest. Base current is 36 microamps and the collector is at 1.4 volts. As the resistor takes more voltage, the transistor gets less. This inverts the signal.','crest','vce'],
      ['保持这个幅值，把偏置升到 42 微安。输出现在只有底部被削平。试着拖回偏置，看看平底从哪儿消失。','Keep that amplitude and raise the bias to 42 microamps. Only the bottom now clips. Drag the bias back and find where the flat part disappears.','crest','phase',{bias:42}],
    ],
  },
  sourceport:{
    setup:['两路理想电压源的正参考端都在右侧。12 V 经过 3 kΩ，−6 V 经过 6 kΩ，两路接在 A。A 和 B 间接 6 kΩ 负载，B 接地。','The two sources use a positive reference on the right. The 12 V source feeds A through 3 kΩ and the −6 V source through 6 kΩ. Connect a 6 kΩ load from A to ground B.'],
    ask:['两个电源都接通时，A 相对 B 是多少伏？在尺上标出带符号的值。','Mark the signed voltage of A relative to B with both sources and the load connected.'],
    lecture:[
      ['A 比 B 高 4.5 伏。看两幅电路，同样的负载接在原电路和等效源上，端口电压相同。现在把这个数拆开。','A is 4.5 volts above B. Look at the two circuits. This load sees the same voltage at the original port and at its equivalent. Let us separate the contributions.','end','v'],
      ['只留第一个电源。第二个电源调成零伏，原地接上一段导线。下面的 6 千欧还在，负载读到 6 伏。','Keep only the first source. Replace the second with a wire at zero volts. Its 6-kilohm resistor stays connected. The load reads 6 volts.','first','u1'],
      ['换成第二个电源单独工作。它的电压是负的，电流从 B 穿过负载流向 A，这次贡献负 1.5 伏。','Now keep the second source alone. Its voltage is negative, driving current from B to A through the load. Its contribution is minus 1.5 volts.','second','u2'],
      ['顺着两段箭头，6 伏加负 1.5 伏得到 4.5 伏。先相加再平方，得到 3.375 毫瓦。把两次单独的功率相加会算成 6.375 毫瓦。','Follow the two arrows. Add minus 1.5 volts to 6 to get 4.5 volts. Squaring after adding gives 3.375 milliwatts. Adding the separate powers would give 6.375 milliwatts.','sum','power'],
      ['把负载断开，保留两个电源。负载没有电流，两路电源之间仍有电流。开路电压 6 伏就是等效源的电压。','Disconnect the load with both sources active. Load current stops, though current still circulates between the two sources. The 6-volt open-circuit reading sets the equivalent voltage.','open','uth'],
      ['保持负载断开，把两个电压源都换成导线。从 A、B 看进去，3 千欧和 6 千欧并联，得到 2 千欧。','Leave the load open and replace both sources with wires. Looking into A and B, 3 and 6 kilohms in parallel give a resistance of 2 kilohms.','off','rth'],
      ['还原电源并接回负载。等效图上，6 伏经 2 千欧内阻和 6 千欧负载分压，负载分到四分之三。','Restore the sources and the load. In the equivalent drawing, the 2-kilohm internal resistance and 6-kilohm load divide the 6 volts. The load takes three quarters.','end','v'],
      ['把负载换成 2 千欧。它现在和内阻相等，两幅电路的端口电压一起变为 3 伏。','Change the load to 2 kilohms. It now matches the internal resistance. Both circuits give the same new port voltage of 3 volts.','end','v',{rl:2}],
    ],
  },
  nodewalk:{
    setup:['两电源负端接地，正端分别是 10 V 和 3 V。它们经 2 kΩ 和 3 kΩ 接到 X。X 再经 6 kΩ 接地。','Both negative terminals are grounded. The 10 V and 3 V sources feed X through 2 kΩ and 3 kΩ respectively. A 6 kΩ resistor connects X to ground.'],
    ask:['把 X 相对地的电位标在尺上。','Mark the voltage of X relative to ground.'],
    lecture:[
      ['X 是 6 伏，正好比右电源高 3 伏。看右边，实际电流从 X 流向电源，和细箭头反向。','X is at 6 volts, 3 volts above the right source. Current flows from X toward that source, opposite the thin arrow.','solve','vx'],
      ['把指向 X 的两路电流都按流入记。左边是 2 毫安，右边是负 1 毫安，合起来正好等于向地流出的 1 毫安。','Count both side currents as positive toward X. The left gives 2 milliamps and the right gives minus 1. Their sum equals the 1 milliamp flowing to ground.','start','i2'],
      ['把每条支路写成电位差除以电阻。沿细箭头，左边用 10 减 X，右边用 3 减 X，中间用 X 减零。','Divide each voltage difference by its resistance. Follow the thin arrows. Start with 10 minus X on the left, 3 minus X on the right, and X minus zero in the middle.','terms','i1'],
      ['把含 X 的项放到一起。三个电导相加是 1 毫西门子，两个电源项相加是 6 毫安。相除得到 6 伏。','Collect the terms in X. The three conductances sum to 1 millisiemens, and the source terms sum to 6 milliamps. Their ratio gives 6 volts.','solve','g'],
      ['沿左回路从地出发。电源升 10 伏，左电阻降 4 伏，经过 X 再降 6 伏，回到零。','Start at ground on the left loop. Rise 10 volts in the source, drop 4 across the left resistor, then drop 6 from X back to ground.','left','drop1'],
      ['换右回路。电源先升 3 伏，逆着实际电流穿过右电阻，又升 3 伏。最后降 6 伏，同样回到零。','Walk the right loop. The supply adds 3 volts. Crossing the resistor against the current adds another 3. Dropping 6 volts completes the loop.','right','drop2'],
      ['把右电源调到 7.5 伏。X 也正好是 7.5 伏，右支路的粗箭头消失，只有参考方向还留着。','Raise the right source to 7.5 volts. X also reaches 7.5 volts. The thick arrow disappears, leaving just the reference direction.','solve','i2',{e2:7.5}],
      ['再升到 9 伏。X 跟到 8 伏，右边的实际电流已经转向 X。沿右回路再核对一次。','Raise it to 9 volts. X follows to 8 volts. The right current now flows toward X. Check the right loop one more time.','right','i2',{e2:9}],
    ],
  },
  netfold:{
    setup:['10 V 电源接在 A、B 间。R₁ 为 2 Ω，R₂ 为 6 Ω，R₃ 和 R₄ 各 3 Ω。连接 M 和 B 的开关 S 断开。','A 10 V supply feeds terminals A and B. R₁ is 2 Ω, R₂ is 6 Ω, and R₃ and R₄ are 3 Ω each. Switch S between M and B is open.'],
    ask:['从电源看进去，在尺上标出 A、B 间的等效电阻。','Mark the equivalent resistance seen by the source across A and B.'],
    lecture:[
      ['电源看到 5 欧，送出 2 安。R₁ 和 R₂ 虽然画在同一条直线上，中间的 X 处却还有一条路。','The supply sees 5 ohms and delivers 2 amps. R₁ and R₂ line up on the page, but there is another path at X.','end','req'],
      ['从 X 出发，上路经过 R₂ 回到 B，下路经过 R₃ 和 R₄。开关断开，电流在 M 无处分流。','From X the upper path reaches B through R₂. The lower path crosses R₃ and R₄. With S open, no current branches off at M.','start','vm'],
      ['沿下路走，两只 3 欧先串成 6 欧。简化图里，两个接线端仍然是 X 和 B。','Combine the two 3-ohm resistors along the lower path. The resulting 6-ohm branch still connects X and B.','leg','leg'],
      ['看共同的两端。两个 6 欧支路都从 X 到 B，电压相同，并联得到 3 欧。','Trace the shared endpoints. Both 6-ohm branches run from X to B, so they share a voltage. Together they give 3 ohms.','parallel','parallel'],
      ['此时 X 不再分支。加上前面的 2 欧，得到 5 欧。用 10 伏除以 5 欧，核对电源的 2 安。','Now X has only one path onward. Add the first 2 ohms to get 5 ohms. Dividing 10 volts by 5 ohms confirms the 2 amps.','end','req'],
      ['闭合 S，M 直接连到 B。R₄ 的两端落在同一节点上，电压和电流都为零。下路只算 R₃。','Close S to wire M directly to B. Both ends of R₄ are now at the same node. It has zero voltage and zero current. Only R₃ contributes on the lower path.','leg','i4',{link:1}],
      ['这回是 3 欧和 6 欧并联，再串 2 欧。总共 4 欧，电源送出 2.5 安。','This time 3 and 6 ohms are in parallel, followed by 2 ohms in series. The total is 4 ohms and the supply delivers 2.5 amps.','end','total'],
      ['把 R₄ 提到 9 欧。开关仍闭合，它的两端仍等电位，电源电流一点没变。自己再断开开关看看。','Raise R₄ to 9 ohms. With S closed its two ends remain at equal potential. The source current stays put. Try opening the switch again.','end','i4',{r4:9}],
    ],
  },
}
