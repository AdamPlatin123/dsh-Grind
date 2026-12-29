import type {Pair} from '../labs/cases.js'

// 操作提示已经在图下。这里给能用同一幅图判别的第二个问题，试验结束就换回原旁白。
export const tasks:Record<string,Pair>={
  commutator:['停在 180°，只换接线。两支力怎么变？转矩呢？','At 180°, change only the connection. Which forces reverse? What about torque?'],
  threephase:['交换 B、C。能只看 0 ms 这一刻认出相序吗？','Swap B and C. Can you identify the sequence from 0 ms alone?'],
  rotatingfield:['频率不变，极对数翻倍。同一段时间里，哪个角度变了？','Double the pole pairs at fixed frequency. Which angle changes in the same time?'],
  slipmotor:['负载从一半加到满载。哪个标记走慢了？','Go from half to full load. Which marker slows down?'],
  inductionrun:['同样是 12 N·m，启动就加和等 0.6 s 再加，差在哪儿？','Keep 12 N·m. Compare applying it at rest and after 0.6 s. What changes?'],
  syncrotor:['保持励磁不变，逐渐加负载。两根轴还在同步时，什么在变？','Raise the load at fixed excitation. What changes while the axes stay in sync?'],
  stepdrive:['让第 5 个脉冲开始折返。走完 8 步会停在哪里？','Reverse from pulse 5. Where does the shaft stop after 8 pulses?'],
  sixstep:['找一段悬空的相。沿这段拖动，反电势一直为 0 吗？','Find a floating phase. Does its back EMF stay at zero as you scrub that interval?'],
  vectorfoc:['电流大小不变。让电流方向转向磁极，观察转矩。','Keep current magnitude fixed. How does torque change as current aligns with the pole?'],
  bandflow:['给满带和部分填充的带同样的冲量。哪些箭头刚好能抵消？','Apply the same kick to a full and a partly filled band. Which arrows cancel?'],
  doping:['等量加入两种杂质，再都移除。哪些数相同？晶格里有什么不同？','Compare equal doping with no dopants. Which numbers match? How do the lattices differ?'],
  pnfield:['试着让两侧一样宽。你改了偏压，还是掺杂浓度？','Make the two sides equally wide. Did you need to change the bias or the doping?'],
  junction:['选 PN 结，把偏压从正调到负。空位和电子分别往哪走？','Choose PN junction and reverse the bias. Which way do the vacancy and electron move?'],
  diodeload:['电源不变，把串联电阻加倍。电流正好减半吗？','Double the series resistance at fixed supply. Does current exactly halve?'],
  mostube:['漏端刚夹断时，把探针拖到源端。整条沟道都空了吗？','At drain pinch-off, move the probe to the source. Is the whole channel empty?'],
  bjtload:['只增加基极电流。在哪一点以后，集电极电流不再成比例地增加？','Increase only base current. When does collector current stop rising in proportion?'],
  cmosgate:['保持输入为电源的一半，只增强上拉管。输出往哪边走？','Keep input at half the supply. Strengthen the pull-up only. Which way does output move?'],
  logiccmos:['保持一个输入为 0。另一个输入翻转时，哪种门的输出会变？','Hold one input at 0. Which gate changes output when the other input flips?'],
  lithography:['窗口对准，刻深改成 80 nm。正对铜线就能碰到铜吗？','Align the opening and etch 80 nm. Does perfect alignment guarantee contact?'],
  chipvia:['A、B 都接上，只拔掉 Z。电流还在吗？Z 能算作 0 V 吗？','Connect A and B, then remove only Z. Does current still flow? Is Z at 0 V?'],
  wirelag:['只给两条线加同样的负载电容。过半时间还是 4 倍吗？','Add the same load capacitance to both wires. Is the half-rise ratio still 4?'],
  latchclock:['让 D 在 2 个上升沿之间变成 1 再回到 0。Q 会跟着动吗？','Raise and lower D between two rising edges. Does Q follow it?'],
  clockslack:['只改周期，能同时消掉建立和保持违例吗？','Can a period change alone fix both setup and hold?'],
}
