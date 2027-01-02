/** 素材的关键词：日常英文不许误认成素材，真讲这个的要认得出，夹在中文里的英文照认。 */
import { describe, expect, it } from 'vitest'

import { cued } from '../../src/model/lecture/chalk/kit-cue.js'
import { materialOf, materials, materialsIn } from '../../src/model/lecture/chalk/kit-shelf.js'

const named = (text: string): string[] => materialsIn([text], 99).map(({ name }) => name)

describe('认素材', () => {
  it.each([
    'Since the process went on, the desire for reform finally won, sir.', 'Take a rest, then read the next page and promise to react calmly.', 'Her antagonist in the novel is a lawyer with a sympathetic smile.',
    'The western trench held, and the settlement grew around the camp.', 'They got the cat, a cow and a fat dog; the cart broke at the margin of the road.', 'Modern dance needs a sense of tension and fatigue is part of the work.',
    'Two friends join the class and resolve a collision of opinions.', 'A sensor in the office; the overall strategy is to streamline hiring.', 'Of mice and men: a study of friendship in the Great Depression', 'The rule of law and the separation of powers',
    'Play the chord again with the left hand, then the butterfly stroke in the pool.', 'School dropout rates and how to keep students in class', 'He took the bus to work and read the paper', 'A monitor for my laptop: which screen should I buy',
  ])('日常英文不误认：%s', (text) => { expect(named(text)).toEqual([]) })

  it.each([
    ['劳动仲裁要走哪几步'], ['唐朝是怎么由盛转衰的'], ['合同成立要满足什么条件'], ['怎么挑一台显示器'], ['宋词的平仄和格律'], ['公司怎么做市场调查'], ['围棋的布局和定式'],
  ])('文科和日常的中文不误认：%s', (text) => { expect(named(text)).toEqual([]) })

  it.each([
    ['The SIR model of an epidemic', 'epidemic'], ['An ROC curve and its AUC', 'score-cut'], ['REST API: one address per resource', 'api-call'], ['Promises and the JavaScript event loop', 'event-loop'], ['try, catch and finally', 'throw-up'],
    ['Metal fatigue and the endurance limit', 'fatigue-life'], ['Settlement of a building on clay', 'ground-settle'], ['The cAMP pathway', 'signal-relay'], ['A stroke on the left side of the brain', 'stroke-sides'], ['Western blot step by step', 'western-steps'],
    ['The Transformer architecture', 'transformer-stack'], ['The sympathetic nervous system', 'fight-or-rest'], ['A plasmid as a cloning vector', 'cut-and-paste'], ['The Adam optimizer', 'optimizer-race'], ['The Bode plot of a filter', 'rc-filter'], ['Hash collisions', 'hash-probe'],
  ])('真讲这个的认得出：%s', (text, name) => { expect(named(text)).toContain(name) })

  it.each([
    ['画 roc 曲线', 'score-cut'], ['SIR模型怎么推', 'epidemic'], ['用 Promise 处理异步', 'event-loop'], ['REST 接口怎么设计', 'api-call'], ['Adam 优化器', 'optimizer-race'], ['fork 一个子进程', 'copy-on-write'],
  ])('夹在中文里的英文照认：%s', (text, name) => { expect(named(text)).toContain(name) })

  it.each([
    ['任意无偏估计 $\\delta$ 都有方差不更小'], ['体积微元是 $dV=4\\pi x^2\\,dx$'], ['求根公式 $x=-2\\pm j$'], ['合格与否服从伯努利分布 $\\mathrm{Bernoulli}(p)$'], ['$\\frac{100}{110}\\approx 0.91$'],
    ['地平线上的月亮，正午太阳光线与地平面的夹角'], ['机器翻译和逐词查词典有什么不同，翻译器先读完英文'], ['把闭区间上的驻点 $x=2$ 和端点一起比'], ['第 5 拍写回寄存器'], ['解码器 decoder 一个词一个词往外写'],
    ['先用高斯消元（elimination）把第三行清掉'], ['二极管只让电流从阳极流向阴极'], ['两条曲线在原点相遇'], ['你所在的海岸对着隆起时就是高潮'], ['这笔税英文叫 per-unit tax'], ['看像高和物高是哪一组距离之比'],
    ['两个输入门电路各控一路'], ['向量 vector 的坐标'], ['$2x=4$ 乘 0 不可逆'],
  ])('真课里误认过的，不再认：%s', (text) => {
    const wrong = ['river-valley', 'charge-drift', 'metal-titration', 'narrow-pipe', 'crystal-plane', 'bp-drugs', 'ribosome-steps', 'stream-past', 'write-policy', 'decoder-mux', 'lose-to-alkene', 'electrolysis', 'two-movers', 'coast-shapes', 'fault-current', 'histogram', 'lstm-gates', 'cut-and-paste', 'free-expansion']
    expect(named(text).filter((name) => wrong.includes(name))).toEqual([])
  })

  it.each([
    ['核糖体上怎么翻译出蛋白质', 'ribosome-steps'], ['伯努利方程', 'narrow-pipe'], ['Cache 的写回法和写直达', 'write-policy'], ['3-8 译码器', 'decoder-mux'], ['河口三角洲怎么形成', 'river-valley'], ['氨氯地平属于哪类降压药', 'bp-drugs'], ['质粒作载体 vector', 'cut-and-paste'],
    ['甲乙两车相向而行，几小时后相遇', 'two-movers'], ['海蚀崖和海岸地貌', 'coast-shapes'], ['电解池的阴极和阳极', 'electrolysis'], ['SDS-PAGE 条带', 'protein-gel'], ['晶面 (110) 的间距', 'crystal-plane'], ['遗忘门和输入门', 'lstm-gates'],
  ])('收紧以后该认的还认得出：%s', (text, name) => { expect(named(text)).toContain(name) })

  it('词中间不认，短词后面只许跟变化的词尾', () => {
    expect([cued(/\bbiot\b|biot/i, 'antibiotic'), cued(/biot/i, 'biotic'), cued(/ROC/i, 'process'), cued(/ROC/i, 'rocket'), cued(/sinc/i, 'since'), cued(/SIR/i, 'the siren')]).toEqual([false, false, false, false, false, false])
    expect([cued(/biot/i, 'the Biot number'), cued(/rivet/i, 'rivets'), cued(/GAN/i, 'two GANs'), cued(/hybridiz/i, 'hybridization')]).toEqual([true, true, true, true])
  })

  it('每一样的中文名、英文名，认得出自己的不比按字面少', () => {
    const lost = materials().flatMap(({ name, cue, title }) => title.filter((text) => cue.test(text!) && !cued(cue, text!)).map((text) => `${name}: ${text}`))
    expect(lost).toEqual([]); expect(materialOf('epidemic')).toBeDefined()
  })
})
