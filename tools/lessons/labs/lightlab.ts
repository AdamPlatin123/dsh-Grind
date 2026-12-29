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
}
