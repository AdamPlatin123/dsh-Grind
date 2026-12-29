import type {Example,Pair} from './cases.js'

export const subject:Pair=['电机与驱动','Electric machines and drives']
export const examples:Record<string,Example>={
  commutator:{
    setup:['外力带动 10 匝线圈逆时针转。每边长 100 mm，半径 50 mm。右向磁场 0.5 T，电流 2 A。P 起初在右，圆点表示电流朝外，叉表示朝里。',
      'An external drive turns a 10-turn coil counterclockwise. Each side is 100 mm long, radius 50 mm. The field is 0.5 T right, current 2 A. P starts at right. A dot means out, a cross means in.'],
    ask:['用电刷换向。转过半圈，合转矩是多少？在 180° 线上标出，逆时针为正。','With a split ring, mark net torque at 180°. Counterclockwise is positive.'],
    lecture:[
      ['盯住橙色的 P。它转到左边时，线圈会朝哪边拧？','Track orange P. Which way will the loop twist when P reaches the left?',undefined,'torque'],
      ['先回到起点。P 边电流朝外，受力向上。Q 边受力向下。两边各贡献 50 mN·m。','At the start, current comes out at P and its force points up. Q is pushed down. Each contributes 50 mN·m.','start','force'],
      ['P 升到顶端，电刷正对绝缘缝。此刻线圈断流，橙色水平力臂也缩到了零。','P reaches the top. Both brushes face the gaps. Current stops for an instant, and the orange horizontal arm shrinks to zero.','neutral','current'],
      ['越过缝，P 对应的铜片换到正刷。叉表示电流转向纸里，力也翻到向下。','Past the gap, the copper segment for P meets the positive brush. The cross means current into the page. The force now points down.','after','force'],
      ['半圈后，P 在左，向下的力仍让轴逆时针拧。两边合计正 100 mN·m。','After half a turn, the downward force on the left still twists the shaft counterclockwise. Together the sides give +100 mN·m.','half','torque'],
      ['只换成两个完整滑环，停在原角度。P 边电流一直向外。现在力朝上，转矩变成负 100 mN·m。','Change only the connection to two full slip rings. At the same angle, P still carries current out. Its force is up. Net torque is now −100 mN·m.','half','torque',{mode:1}],
      ['把滑环退回 90°。电流仍有 2 A，两条力的作用线却都过轴心。自己试着拖过这条线，再切换接线。','Return to 90° with slip rings. Current is still 2 A, but both forces act through the shaft. Scrub past that line and switch connections yourself.','neutral','x'],
    ],
  },
  inductionrun:{
    p:{after:0},
    setup:['四极异步电机接 50 Hz 额定电压。峰值转矩 20 N·m。轴从静止开始，制动器从第一刻就要求 12 N·m，轴不会倒转。',
      'A four-pole induction motor runs on rated 50 Hz supply. Peak torque is 20 N·m. From rest the brake demands 12 N·m immediately and prevents reverse motion.'],
    ask:['负载比峰值小。2.4 秒后转速有多高？标在蓝色纵线上。','The load is below peak torque. Mark the speed after 2.4 s on the blue line.'],
    lecture:[
      ['起步时，电机能用上绿色曲线的哪一点？','Which point on the green curve can the motor use at launch?',undefined,'rpm'],
      ['从左端读。起动转矩只有约 9.41 N·m。制动器足以压住轴，蓝线贴着零速。','Read the left edge. Starting torque is only 9.41 N·m. The brake holds the shaft and the blue line stays at zero.','start','start'],
      ['只把加载推迟到 0.6 秒。空载起转，转速上升。经过峰值后，电磁转矩逐渐变小。','Delay the same brake to 0.6 s. The unloaded motor accelerates. After the peak, motor torque falls as speed rises.',.28,'torque',{after:.6}],
      ['制动器刚夹住，转速还来不及突变。电磁转矩小于负载要求，蓝线开始向下弯。','The brake grips. Speed cannot jump. Motor torque is below demand, so the speed trace turns downward.','brake','load'],
      ['转速下降，转差增大，电磁转矩又回升。右侧交点给出稳定的 1375 转每分。','Slowing down increases slip and restores torque. At the right crossing the motor settles at 1375 r/min.','end','rpm'],
      ['改成 20 N·m，橙线刚好碰到峰顶。只能从高速侧靠近每分钟 1125 转，跌到它以下就回不去。','At 20 N·m the orange line just touches the peak. Speed can approach 1125 r/min from above. Below that it cannot recover.','end','peak',{load:20}],
      ['提高到 24 N·m。没有交点。惯量能让轴再转一会，不能让电机一直带着这个负载。','Raise demand to 24 N·m. No crossing remains. Inertia keeps the shaft moving for a while, but it cannot carry this load indefinitely.','later','alpha',{load:24}],
      ['轴停住了。自己试时把负载拉回 12 N·m，左右拖金色三角，找出能起转的加载时机。','The shaft has stopped. Return the load to 12 N·m and slide the gold triangle. How long must you wait before braking?','end','rpm'],
    ],
  },
  syncrotor:{
    setup:['一台两对极的同步电动机接 50 Hz 电源，已经带着 10 N·m 负载同步运行。蓝三角跟随合成磁链，橙点跟着一个转子北极。',
      'A synchronous motor with two pole pairs is locked to a 50 Hz supply under 10 N·m load. Blue tracks the resultant flux axis and orange tracks one rotor north pole.'],
    ask:['经过一个电周期 20 ms，蓝轴转过多少机械角？在下方蓝尺上标出。','How far does blue turn mechanically in 20 ms, one electrical cycle? Mark the blue scale.'],
    lecture:[
      ['从蓝三角朝右的时刻开始，别跟丢这根轴。','Start with the blue triangle pointing right. Track that same axis.',undefined,'travel'],
      ['回到起点。电角曲线上，负载与上升支交在 30°。剖面有两对极，金色夹角只有 15°。','Return to the start. The load meets the rising curve at 30 electrical degrees. With two pole pairs, the gold gap is just 15 mechanical degrees.','start','gap'],
      ['过了 10 毫秒，蓝轴走了 90°。橙点也走了 90°。它始终落后 15°，没有越落越远。','In 10 ms the blue axis moves 90°. So does the orange dot. The rotor stays 15° behind without falling further back.','half','travel'],
      ['一个电周期，电角走满 360°，轴只转半圈。再看转速，两者都是每分钟 1500 转。','One electrical cycle gives 360 electrical degrees but only half a shaft turn. Both axes rotate at 1500 r/min.','cycle','rpm'],
      ['换到 15 N·m 的稳态。金弧拉长到约 24.3°，两轴仍在同一转速。','Compare steady operation at 15 N·m. The gold arc widens to about 24.3° while both speeds stay the same.','cycle','gap',{load:15}],
      ['保持负载，把励磁降到 75%。峰顶刚好落在负载线上，电角到 90°，再多一点负载就撑不住了。','Keep the load. At 75% excitation the peak just touches the load line at 90 electrical degrees. There is no torque reserve.','cycle','status',{excite:75}],
      ['降到 60%，曲线够不到橙线。同步解消失。此时蓝轴还在转，稳态公式不能告诉我们转子在哪。','At 60% the curve cannot reach the orange line. The blue axis still turns, but the steady equation can no longer locate the rotor.','cycle','status',{excite:60}],
      ['改看 150% 励磁下的同步解。自己拖金点和橙点，看看同样的输出转矩还可以用多大的夹角得到。','Compare the locked solution at 150% excitation. Drag gold and orange. How small can the gap be for the same output torque?','cycle','delta',{excite:150}],
    ],
  },
  stepdrive:{
    setup:['两相永磁步进电机有两对极。先让 A 相通正电流保持在起点。每个脉冲让它按表切换一列，假设转子都能跟上，逆时针为正。',
      'A two-phase PM stepper has two pole pairs. Positive A holds the starting position. Each pulse advances one column. Assume ideal settling. Counterclockwise is positive.'],
    ask:['正向单相整步。两个脉冲后，机械位移是多少？标在脉冲 2 下方。','After two forward one-phase steps, mark mechanical travel below pulse 2.'],
    lecture:[
      ['脉冲 2 时，A 相已经反号了。这代表转子折回来了吗？','Phase A has changed sign by pulse 2. Did the rotor go back?',undefined,'travel'],
      ['第一个脉冲从正 A 换到正 B。电流箭头转过 90°，金弧只走了 45°，因为有两对极。','The first pulse changes positive A to positive B. The current arrow turns 90°. The gold arc spans only 45° because there are two pole pairs.','first','step'],
      ['第二个脉冲换成负 A。相对于正 B，箭头仍沿同一方向转。橙点累计走了正 90°。','The second pulse selects negative A. From positive B the arrow keeps turning the same way. The orange dot has advanced 90° in total.','second','travel'],
      ['第四个脉冲又是正 A。电流重复了，橙点却在对面。轴再走四步才回到原来那一侧。','Pulse 4 returns to positive A. The current pattern repeats, but the orange dot is opposite its start. It takes four more pulses to return.','fourth','travel'],
      ['现在把第 3 步设为折返点。第 4 步回到第 2 步的接线。阶梯下降，轴退了 45°。','Reverse after pulse 3. Pulse 4 now repeats the wiring of pulse 2. The staircase drops by 45°.','fourth','step',{turn:3}],
      ['三步去，三步回。六个脉冲已经发完，累计位移却是零。','Three steps out and three back. Six pulses have arrived, yet the net travel is zero.','sixth','travel'],
      ['双相整步让两个绕组同时通电。起点移到两轴之间，每个脉冲仍走 45° 机械角。','Two-phase full stepping powers both coils. The initial position shifts between the axes. Each pulse still advances 45 mechanical degrees.','first','size',{turn:8,mode:1}],
      ['改成半步，在单相和双相之间交替。第一步只有 22.5°。自己点选各列，看合成箭头的长度也在变化。','Half stepping alternates one and two active phases. The first step is only 22.5°. Tap through the columns and watch the vector length change too.','first','step',{mode:2}],
    ],
  },
}
