import type {Example,Pair} from './cases.js'

export const subject:Pair=['量子光学与统计物理','Quantum optics and statistical physics']
export const examples:Record<string,Example>={
  lightcount:{
    setup:['把单模光场制备成相干态，平均每个脉冲有 2 个光子。每次制备后用理想计数器测一次。空脉冲也记为一次，记 0。蓝线标理论，金柱记频率。',
      'Prepare one coherent mode afresh for every pulse, with mean photon number 2. An ideal counter records even an empty pulse as a zero. Blue marks theory and gold shows frequency.'],
    ask:['每次恰好数到 2 个的概率是多少？请在 n = 2 这一列标出来。','Mark the chance of exactly two photons in the n = 2 column.'],
    lecture:[
      ['相干态的光子数服从泊松分布。把均值 2 代进去，恰好两个的概率约为 27.07%。第一次的金柱只能在一列里升到顶。','For a coherent state the count is Poisson. At mean two, exactly two occurs with probability about 27.07%. One shot fills just one gold bar.',undefined,'chance'],
      ['收下八个脉冲。看纸带最右边的读数，再看金柱。前者来自一次测量，后者把八次都算进来了。','Collect eight pulses. The rightmost reading comes from one shot. The bars now account for all eight.','eight','last'],
      ['测到 512 次，蓝线一直没动。换种子会换一串读数。为什么金柱还不必和蓝线严丝合缝？','At 512 shots the blue rules have stayed fixed. A new seed gives a new record. Why might the bars still miss the rules?','end','rate'],
      ['均值保持 2，改成数态。所有读数都挤在 2 那一列，方差为零。单靠平均功率分不出这两种光。','Keep the mean at two and switch to a Fock state. Every shot lands on two and the variance vanishes. Mean power alone misses this distinction.','end','variance',{state:1}],
      ['再换单模热光，点第 0 列。空脉冲占理论分布的三分之一。偶尔出现的大数把平均值拉回 2。','Choose single-mode thermal light and select zero. A third of the probability lies here. Occasional large counts bring the mean back to two.','end','chance',{state:2,bin:0}],
      ['换成理想压缩真空。光子成对产生，所有奇数列的理论概率都是零。第 1 列空着和恰好没抽到一次，有什么区别？','In ideal squeezed vacuum photons are created in pairs. All odd counts have zero probability. How does this differ from simply missing a rare event?','many','chance',{state:3,bin:1}],
      ['试着点最右侧。它合并了 10 个及以上的读数。换一组种子，看哪些空列会被填上，哪些一定不会。','Select the far right. It groups ten photons and above. Change the seed and check which empty columns can fill and which must stay empty.','end','rate',{bin:10}],
    ],
  },
  lightnoise:{
    setup:['平衡零拍每次测一个正交分量。令真空标准差为 0.5。沿 X 压缩，G = 4 表示把 X 方差除以 4，Y 方差乘以 4。传输效率 100%，本振沿 X。',
      'Balanced homodyne measures one quadrature per shot. Vacuum has standard deviation 0.5. Squeezing with G = 4 divides X variance by four and multiplies Y variance by four. Transmission is perfect. Start along X.'],
    ask:['此时读数的理论标准差是多少？标在下方的蓝尺上。','Mark the predicted standard deviation on the lower blue scale.'],
    lecture:[
      ['先平方再开方。真空方差是 0.25，除以 4 得到 0.0625，标准差是 0.25。金色投影的半宽正好缩到原来一半。','Vacuum variance is 0.25. Divide by four to get 0.0625, then take the square root. The projected half-width is 0.25, half the former width.',undefined,'sigma'],
      ['停在第一次。短线是一次零拍读数。只用这个数，能不能判断整个分布的宽度？','Return to the first shot. The short tick shows one reading. Could that one value establish the width of a distribution?','first','last'],
      ['重复制备，比较零均值下的样本均方根和理论标准差。虚线是未经压缩的真空参照。','Repeat on fresh copies. With a known mean of zero, compare the sample RMS to the predicted width. Dashes show vacuum.','end','rms'],
      ['把本振转到 90°。Y 的标准差升到 1。一个方向测得更准，代价在另一个方向显出来。','Turn the oscillator to 90°. The Y standard deviation rises to one. The cost of a tighter X distribution appears on the other axis.','end','sigma',{angle:90}],
      ['转到 45°。从椭圆的切点往金轴作垂线。投影方差是两个主轴方差的平均值 0.53125。不能只量射线穿过椭圆的那一截。','At 45°, drop a perpendicular onto gold from each point of support. The variance is the mean of the two variances, 0.53125. The radius along that ray would be too short.','end','variance',{angle:45}],
      ['回到 X，只让一半的光通过。损耗端口带入真空噪声，所测方差变成 0.15625，已经比先前大了。','Return to X with half transmission. Vacuum enters through the loss port, increasing the variance to 0.15625.','end','variance',{angle:0,eff:50}],
      ['把透过率调到零。试着再转金色把手，为什么不论方向，标准差都停在 0.5？','Set transmission to zero. Turn the gold handle yourself. Why does the standard deviation stay at 0.5 for every direction?','end','sigma',{eff:0}],
    ],
  },
  lightpairs:{
    setup:['单发射体的光经过半透镜，送到 A、B 两个探测器。无背景，关联衰减时间 1 ns。零延时处 g² 为 0，离开零点后按指数恢复到 1。用 −1 到 1 ns 的窗统计符合。',
      'Split light from one emitter between detectors A and B. There is no background. Starting at zero at zero delay, g² returns exponentially to one with a 1 ns time constant. Count pairs between −1 and +1 ns.'],
    ask:['在零延时的竖线上标出整扇时间窗的平均 g²。','On the zero-delay line, mark the mean g² over the whole gate.'],
    lecture:[
      ['窗中心的蓝点是零，两边却都高于零。把蓝线下的面积除以 2 ns，得到金线的高度，约 0.368。','The center is zero, but both sides are above zero. Divide the area under blue by 2 ns. The gold line is about 0.368 high.',undefined,'average'],
      ['128 个采集块的偶然符合基线为 32 对。除的是期望的偶然对数，所以归一化读数可以大于 1。','The accidental baseline for 128 blocks is 32 pairs. We divide by expected accidentals, so the ratio can exceed one.','many','baseline'],
      ['把窗宽压到 0.1 ns。理论窗平均降到约 0.0246。计数也少了，少数几个符合就会明显改变实测比值。','Narrow the gate to 0.1 ns. Its predicted mean falls to about 0.0246. Few pairs are collected, so even a handful could shift the observed ratio.','end','average',{gate:.1}],
      ['窗宽降为零，只能谈点值极限。采到零对、基线也为零，拿这两个零无法估计 g²。','At zero width only a point limit remains. There are no pairs and no baseline. Dividing those two zeros gives no estimate of g².','end','point',{gate:0}],
      ['恢复 2 ns 的窗。让每路只有 80% 的计数来自信号。两边都来自信号的权重是 0.8 的平方，蓝线中心升到 0.36。','Restore 2 ns. If 80% of each arm is signal, the signal–signal weight is 0.8 squared. The center rises to 0.36.','many','zero',{gate:2,signal:80}],
      ['去掉背景，换成单偏振热光。此时会聚束，中心点值是 2，窗平均约 1.632，宽窗抹平了一部分尖峰。','Remove background and switch to polarized thermal light. Bunching gives a center value of two. The wide gate blurs this peak to about 1.632.','many','average',{mode:2,signal:100}],
      ['现在换成相干光。把下方的蓝三角左右拖动，再拉金色把手。窗平均一直是 1，模拟的计数比也一定等于 1 吗？','Switch to coherent light. Slide the lower triangle, then pull the gold gate handle. The mean remains one. Must the simulated count ratio equal one as well?','end','average',{mode:1}],
    ],
  },
}
