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
}
