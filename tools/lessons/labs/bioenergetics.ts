/** 每个猜题都能沿原图回到中间帧，再只换一个条件。 */
import type { Example, Pair } from './cases.js'
export const subject: Pair = ['生物化学 · 能量代谢', 'Biochemistry · energy metabolism']
export const examples: Record<string,Example> = {
  atpcoupling: {
    p: { cost:13.8, hydrolysis:-30.5, linked:1 },
    setup: ['生化标准态下，葡萄糖磷酸化为 +13.8 kJ/mol，ATP 水解为 −30.5 kJ/mol，两者一比一偶联。', 'Biochemical standard values are +13.8 kJ/mol for glucose phosphorylation and −30.5 kJ/mol for ATP hydrolysis. Couple them one to one.'],
    ask: ['偶联后，自由能变化落在刻度的哪里？', 'Where on the scale does the coupled free-energy change land?'],
    lecture: [
      ['蓝箭头向右，水解那支向左。把两支箭头首尾接起来，终点在零的左边，合计负 16.7 千焦每摩尔。', 'The blue arrow goes right. The hydrolysis arrow goes left. Join them end to end and the tip lands at minus 16.7 kilojoules per mole.', 'net', 'net'],
      ['倒回来，看两支箭头刚接上时的长度。断开一个键要耗能。这里比较的是整个反应前后，箭头也没有告诉我们反应有多快。', 'Look again at the lengths as the arrows meet. Breaking a bond costs energy. Each arrow compares whole states and says nothing about speed.', 'align','hydrolysis'],
      ['葡萄糖直接接过 ATP 的末端磷酸基，形成葡萄糖 6-磷酸，也就是图中的 G6P。', 'Glucose receives the terminal phosphoryl group directly from ATP. This gives glucose 6-phosphate, shown as G6P.', 'net','net'],
      ['让两反应分开。ATP 照样可以水解，磷酸化单独看仍然是正 13.8 千焦每摩尔。', 'Separate the reactions. ATP can still hydrolyze, but the change for phosphorylation alone stays at plus 13.8 kilojoules per mole.', 'net','net',{linked:0}],
      ['换一个底物，重新偶联。两支箭头恰好等长反向，净驱动力为零。再把蓝箭头拉长一点，会偏向哪边？', 'Couple ATP to a different substrate. Equal and opposite arrows give zero net drive. Which way would a slightly longer blue arrow favor?', 'net','net',{linked:1,cost:30.5}],
    ],
  },
  glycolysis: {
    p: { glucose:1 },
    setup: ['从 1 个游离葡萄糖出发，沿糖酵解走到丙酮酸。先只算这段直接用掉和做出的 ATP。', 'Start with one free glucose. Count only the ATP spent and formed during glycolysis up to pyruvate.'],
    ask: ['一个葡萄糖走完糖酵解，净得几个 ATP？', 'How many ATP are gained, net, from one glucose in glycolysis?'],
    lecture: [
      ['先看最后一行。生成 4 个 ATP，减去先投入的 2 个，净得 2 个。那 4 个是怎么凑齐的？', 'The bottom row shows four ATP made and two spent, a net gain of two. Where did the four come from?', 'finish','net'],
      ['回到分开前。六个碳还连在一起，糖上有两个磷酸基，已经用掉两个 ATP。', 'Rewind to just before the split. Six carbons still sit together. The sugar now carries two phosphates at a cost of two ATP.', 'invest','spent'],
      ['切开后，每边三个碳。两种三碳糖经过转换，都能以甘油醛 3-磷酸继续走。', 'The split gives two three-carbon sugars. After rearrangement both proceed as glyceraldehyde 3-phosphate.', 'split','carbons'],
      ['每条支路再接一个无机磷酸，各生成一个 NADH。看左下角，这一步没有再花 ATP。', 'Each branch takes up inorganic phosphate and makes one NADH. The ATP cost at bottom left has stayed put.', 'oxidize','nadh'],
      ['两边各给 ADP 一个磷酸基。现在生成两个 ATP，刚好抵掉开头的投入。', 'Each branch transfers a phosphoryl group to ADP. The two ATP made so far just cover the opening cost.', 'first','net'],
      ['到丙酮酸时，两边各再生成一个 ATP。两个 NADH 另记，六个碳都还在。', 'Each branch pays out one more ATP on the way to pyruvate. Count the two NADH separately. All six carbons remain.', 'finish','pyruvate'],
      ['现在换成两个葡萄糖。先数出四条三碳支路，再核对投入四个、生成八个，净得四个 ATP。', 'With two glucose molecules, count four three-carbon branches. Eight ATP made minus four spent leaves four ATP net.', 'finish','net',{glucose:2}],
    ],
  },
}
