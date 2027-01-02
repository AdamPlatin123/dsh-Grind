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

  it('词中间不认，短词后面只许跟变化的词尾', () => {
    expect([cued(/\bbiot\b|biot/i, 'antibiotic'), cued(/biot/i, 'biotic'), cued(/ROC/i, 'process'), cued(/ROC/i, 'rocket'), cued(/sinc/i, 'since'), cued(/SIR/i, 'the siren')]).toEqual([false, false, false, false, false, false])
    expect([cued(/biot/i, 'the Biot number'), cued(/rivet/i, 'rivets'), cued(/GAN/i, 'two GANs'), cued(/hybridiz/i, 'hybridization')]).toEqual([true, true, true, true])
  })

  it('每一样的中文名、英文名，认得出自己的不比按字面少', () => {
    const lost = materials().flatMap(({ name, cue, title }) => title.filter((text) => cue.test(text!) && !cued(cue, text!)).map((text) => `${name}: ${text}`))
    expect(lost).toEqual([]); expect(materialOf('epidemic')).toBeDefined()
  })
})
