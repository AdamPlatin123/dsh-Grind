import type {Example,Pair} from './cases.js'

export const subject:Pair=['电路、模电与数电','Circuit analysis, analog and digital electronics']
export const examples:Record<string,Example>={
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
