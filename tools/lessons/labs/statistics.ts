import type { Example,Pair } from './cases.js'
export const subject:Pair=['概率统计','Statistics']
export const examples:Record<string,Example>={
  coin:{lecture:[
    ['这是公平硬币。前 10 次里正面有 6 次。看第 3 次，比例又偏离了中线。','A fair coin gave six heads in ten tosses. At toss three the rate moved away from the line.','ten','freq'],
    ['200 次里有 101 次正面。换个种子，曲线会走另一条路。','This run gave 101 heads in 200 tosses. Change the seed to see another path.','end','freq'],
  ]},
  coverage:{lecture:[
    ['竖线是总体均值 10，每次取 16 个数估计它。看 20 条区间，有没有和竖线错开的？','The mean is 10. Each sample has size 16. Which of the first 20 intervals miss the line?','twenty','miss'],
    ['100 条里有 9 条没盖住。这里的 95% 说的是长期覆盖率。把种子改成 38 再看。','Nine of these 100 intervals miss. The 95% describes long-run coverage. Try seed 38.','end','miss'],
  ]},
  bayes:{
    setup:['1,000 张卡片里，只有 10 张盖过章。机器会把一些卡片标出来。','Ten of 1,000 cards have stamps. A scanner flags some cards.'],
    ask:['在下面的横线上标出被标记卡片中真正有章的比例。','Mark the fraction of flagged cards that really carry a stamp.'],
    lecture:[
      ['9 张有章卡片被标记，还有 99 张没章的也被标记。分母是 108，里面只有 9 张有章。','It flags 9 stamped cards and 99 others. Only 9 of the 108 flags have a stamp.',undefined,'prob'],
      ['只把有章比例调到 50%。相同的识别能力，标记结果里的真章比例变成了 90%。','Now half the cards carry stamps. With unchanged detection rates, 90% of flags are genuine.','all','prob',{base:50}],
    ]},
  sampling:{lecture:[
    ['每组只抽 1 个数，下面记 1 次。120 组抽完，均值散在整个区间里。','Each group has one draw. These 120 means spread across the interval.','end','se'],
    ['换成每组抽 16 个。上面还能抽到两头的数，下面的均值却往中间挤了。','With 16 draws per group, raw values can still be extreme. Their averages cluster in the middle.','end','se',{sample:16}],
  ]},
  simpson:{lecture:[
    ['看两条分界线。甲做的题里，简单题占 20%，乙有 80%。分开看，甲都多答对 10 个百分点。','A has 20% easy items and B has 80%. A leads by 10 points in each group.','groups','shares'],
    ['把每行涂实的面积摊平。甲总共答对 50%，乙答对 70%。甲做的难题多得多。','Level each filled area. A scores 50% overall, B scores 70%. A faced more hard items.','end','gap'],
    ['让甲的简单题占比也变成 80%。两边题型配比一相同，甲又领先了。','Give A the same 80% easy share. With the mix held equal, A leads again.','end','gap',{a:80}],
  ]},
}
