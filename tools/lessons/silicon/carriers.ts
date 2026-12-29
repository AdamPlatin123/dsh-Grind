import type {Example,Pair} from '../labs/cases.js'

// 专题路线里先把空穴和二极管讲完，沟道留给后面的 mostube。旧单课仍可在 PN / nMOS 间切换。
export const carriers:Record<string,Example & {title:Pair}>={
  bandflow:{
    title:['价带填得越满，电流就越大吗？','Does adding more electrons always mean more current?'],
    p:{states:0},
    lecture:[
      ['先看下方的价带。5 个实心点是占了电子的位置。下面每根短柱代表 1 个位置对电流的贡献，向上算正，向下算负。',
        'Five filled dots in the lower band mark occupied states. Each bar shows one contribution to current, positive up and negative down.','start','valence'],
      ['给这些电子同一个冲量，位置沿着曲线挪 30°。把正负短柱加起来，合电流约为 1.866，这里用相对值。',
        'Give all five electrons the same impulse. Their positions shift by 30° along the curve. The signed bars add to about 1.866 in relative units.','end','flow'],
      ['现在把 12 个位置全填满。还给同样的冲量，电流会更大吗？',
        'Now fill all 12 states. Will the same impulse produce more current?','start','valence',{states:1}],
      ['盯着两处 A。一个贡献 +0.5，另一个贡献 −0.5，正好抵消。其余每组也一样，满带的合电流为 0。',
        'Watch the two A states. One contributes +0.5 and the other −0.5. Each remaining pair also cancels. A full band carries zero net current.','end','flow'],
      ['电子总数还是 12。把价带顶端的 1 个电子提到上方的导带，原位留下了 1 个空穴。',
        'Keep all 12 electrons but lift one from the top of the valence band into the conduction band. It leaves a hole.','start','conduction',{states:2}],
      ['再挪 30°。价带少了 +0.5，导带多了 −0.5。这两处变化方向相同，总和变成 −1。',
        'Shift by 30° again. The valence band loses +0.5 and the conduction band gains −0.5. The changes add to −1.','end','flow'],
    ],
  },
  junction:{
    title:['空穴向右走，是哪颗原子搬走了？','When a hole moves right, which atom moves?'],
    lecture:[
      ['先盯住 P 侧的小圆圈。给 300 K 的 PN 结加 0.1 V 正向偏压，看看空位旁边的电子往哪儿走。',
        'Watch the vacant site on the P side. Apply 0.1 V of forward bias to a PN junction at 300 K. Which way does the neighbouring electron go?','start','diodeI'],
      ['右边的电子向左补了 1 格，缺口就到了右边。我们说空穴向右移动，下面那排离子没搬家。',
        'The electron on the right fills the gap to its left. The vacancy is now on the right. The hole moved, but the ions below stayed put.','hop','diodeI'],
      ['图上的步速只表示方向。取反向饱和电流 1 nA，用理想二极管方程算，正向电流约 46.85 nA。',
        'The animation shows direction only. For a saturation current of 1 nA, the ideal diode equation gives about 46.85 nA of forward current.','mid','diodeI'],
      ['只把偏压改为 −0.1 V。空穴改向左走，电流约 −0.979 nA。反过来，大小也变了。',
        'Change only the bias to −0.1 V. Holes move left. The current is about −0.979 nA. Both sign and magnitude have changed.','mid','diodeI',{bias:-.1}],
      ['偏压回到 0 V。扩散和漂移相互抵消，所以图上不再向一边挪。载流子仍在做热运动。',
        'Return to zero bias. Diffusion and drift balance, so we stop drawing net motion. The carriers still move thermally.','end','diodeI',{bias:0}],
    ],
  },
}
