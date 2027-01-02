/** 说话像不像人、学生听不听得进去：念稿的句子要提醒导师，但不为这个退回；中文课才给中文对照；一道题里英文名只带一次。 */
import { describe, expect, it } from 'vitest'

import { LECTURE_PROTOCOL } from '../../src/host/lecture/protocol.js'
import { expected, toSpec } from '../../src/host/lecture/tool-spec.js'
import { VOICE_ZH, voiceFor } from '../../src/host/lecture/voice.js'
import { namedOnce } from '../../src/model/course/once.js'
import { TeachArgsSchema } from '../../src/model/lecture/schema.js'
import { crowded, spokenAdvice } from '../../src/model/lecture/spoken.js'
import { untold } from '../../src/model/lecture/talk.js'
import { pacing, reminders, stillNew, stillTheirs } from '../../src/model/lecture/turns.js'
import type { LessonCard, Segment, Step } from '../../src/model/lecture/types.js'

const derive: Step['do'] = { type: 'derive', id: 'd', lines: [{ tex: 'x^2+6x+9=16', why: '两边加 9' }, { tex: '(x+3)^2=16', why: '写成平方' }, { tex: 'x+3=\\pm4', why: '开方' }] }

describe('嘴上说的', () => {
  it('照着推导念、一句塞太多，都认得出；对照里「讲」的那几句一句也不冤枉', () => {
    expect(crowded({ say: '两边加 9 得 $x^2+6x+9=16$，也就是 $(x+3)^2=16$，开方得 $x+3=\\pm4$。', do: derive })).toMatch(/reads the derivation out/)
    expect(crowded({ say: '左边 $a$、$b$、$c$ 加起来，等于 $d$ 减 $e$。' })).toMatch(/5 formulas/)
    expect(crowded({ say: '充分性保证它能算；完备性保证它唯一；公式保证它最小。' })).toMatch(/semicolons/)
    const spoken = VOICE_ZH.split('\n').filter((line) => line.startsWith('- 讲')).flatMap((line) => [...line.matchAll(/「([^」]+)」/g)].map(([, say]) => say!))
    expect(spoken.length).toBeGreaterThan(5)
    for (const say of spoken) expect(crowded({ say, do: derive }), say).toBeUndefined()
  })
  it('英文的示范课自己也不念稿；提醒里点得出是第几步', () => {
    const steps = TeachArgsSchema.parse(JSON.parse(/## Example call\n.*\n([\s\S]*?)\n\n## /.exec(LECTURE_PROTOCOL)![1]!)).steps
    expect(spokenAdvice(steps)).toBeUndefined()
    expect(spokenAdvice([{ say: '好。' }, { say: '甲对；乙对；丙也对。' }])).toMatch(/step 2 strings .*From the next part on/)
  })
  it('中文课才带中文对照', () => { expect(voiceFor('zh')).toBe(VOICE_ZH); expect(voiceFor('en')).toBe('') })
  it('「要让学生看见什么」写成必填，漏了照样收', () => {
    const spec = JSON.stringify(expected(toSpec(TeachArgsSchema), 'card', 'see'))
    expect(spec).toMatch(/"see":\{.*?"required":true/)
    expect(TeachArgsSchema.safeParse({ kind: 'lesson', title: 'x', steps: [{ say: 'x' }], card: { want: 'a', stuck: 'b', because: 'c', words: [], try: 'd' } }).success).toBe(true)
  })
})

describe('让学生自己从头做一遍', () => {
  const part = (action?: Step['do']): Segment => ({ kind: 'lesson', steps: [{ say: '好。', ...(action ? { do: action } : {}) }] }) as unknown as Segment
  const pick: Step['do'] = { type: 'ask', question: '哪个？', options: ['甲', '乙'], answer: '甲', replies: ['a', 'b', 'c'] }
  const card = { kind: 'solve' } as unknown as LessonCard
  it('到第三段还只选过选项，就提醒；留过一道自己写的，或者板上留着空，就不提醒', () => {
    expect(stillTheirs(card, [part(pick)], [{ say: '好。' }])).toBeUndefined()
    expect(stillTheirs(card, [part(pick), part()], [{ say: '好。', do: pick }])).toMatch(/has not done the whole thing once/)
    expect(stillTheirs(card, [part({ type: 'ask', question: '算出来。' }), part()], [{ say: '好。' }])).toBeUndefined()
    expect(stillTheirs(card, [part({ type: 'write', id: 'w', text: '答案：……?' }), part()], [{ say: '好。' }])).toBeUndefined()
  })
  it('讲历史的课不提醒', () => { expect(stillTheirs({ kind: 'past' } as unknown as LessonCard, [part(), part(), part()], [{ say: '好。' }])).toBeUndefined() })
})

describe('他没学过的词', () => {
  const says = (say: string) => [{ title: '', steps: [{ say }] }]
  const needs = (...words: string[]) => ({ needs: words.map((word) => ({ word, plain: '……' })) }) as unknown as LessonCard
  it('带括号的、单个记号的，说到过也认得出；以前的卡没有这一栏，照常读', () => {
    expect(stillNew(needs('自由度（df）', 'σ'), says('袋数减 1，叫自由度。'))).toMatch(/^Not learned yet, not come up yet: "σ" = /)
    expect(stillNew(needs('自由度（df）', 'σ'), says('自由度是 35，σ 是 2.5。'))).toBeUndefined()
    expect(stillNew({} as unknown as LessonCard, says('好。'))).toBeUndefined()
  })

  it('头一回说出来，旁边没说它是什么的，认得出是第几步；只报了个数不算说过', () => {
    const at = (word: string, ...say: string[]) => untold(needs(word), [], say.map((one) => ({ say: one }))).map(({ step }) => step)
    // 两句都是真课里的：列进了「没学过」，还是一上来就用
    expect(at('标准差', '厂家说每袋平均 500 克。', '这 36 袋的袋重标准差是 6 克。', '先假设厂家没有装少。')).toEqual([2])
    expect(at('向量', '我们只给“它”算一个新向量。', '数字是我编的例子。')).toEqual([1])
    expect(at('钙离子内流', '接下来是钙离子内流（calcium influx）。')).toEqual([1])
    for (const [word, say] of [
      ['动作电位', '电信号，也就是动作电位，沿着轴突传到了末端。'], ['离子通道', '它要靠离子通道，也就是让特定离子通过的小门。'], ['平方根', '6 乘自己等于 36，这个 6 叫 36 的平方根。'],
      ['虚数单位', '$i$ 是虚数单位，$i^2=-1$。'], ['点积', '这个算法有个名字：点积，英文叫 dot product。'], ['钙通道', '细胞膜上让钙离子通过的小门——钙通道——就打开了。'], ['细胞外液', '缝里充满细胞外液——细胞外面那层含盐的液体。'], ['神经末梢', '它到了神经末梢（轴突最末端那一小段）就停了。'],
      ['standard deviation', 'That 6 is called the standard deviation.'], ['σ', '袋和袋差多少，记作 $σ$。'],
    ] as const) expect(at(word, say), say).toEqual([])
  })
  it('下一步才说它是什么，或者贴了名词卡，都算当场说了；前面几段说过的不再查', () => {
    const word = needs('标准差')
    expect(untold(word, [], [{ say: '标准差是 6 克。' }, { say: '标准差衡量每袋之间差多少。' }])).toEqual([])
    expect(untold(word, [], [{ say: '标准差是 6 克。', do: { type: 'term', id: 't', word: '标准差', def: '方差的算术平方根。' } }])).toEqual([])
    expect(untold(word, says('标准差是 6 克。') as unknown as Segment[], [{ say: '标准差还是 6 克。' }])).toEqual([])
  })
  it('单子上写「t 分布」，课上写「$t$ 分布」，认得是同一个词；单个字母要自己站着才算', () => {
    const at = (word: string, ...steps: Step[]) => untold(needs(word), [], steps).map(({ step }) => step)
    // 也是真课里的：词先躲在别的词的定义里，后面就直接用了
    const card: Step = { say: '差几个标准误，这个数叫 $t$ 统计量。', do: { type: 'term', id: 't', word: 't 统计量', def: '原假设成立时服从自由度为 n−1 的 t 分布。' } }
    for (const word of ['自由度', 't 分布']) expect(at(word, card), word).toEqual([1])
    expect(at('t分布', { say: '好。' }, { say: '查自由度为 $35$ 的 $t$ 分布，得到约 $1.1\\%$。' })).toEqual([2])
    expect(at('膜电位', { say: '带正电的离子流入，让下一个细胞膜电位升高、更容易兴奋。' })).toEqual([1])
    expect(at('t 分布', { say: '反复抽很多次，算出来的 $t$ 堆成一座小山，这座小山叫 $t$ 分布。' })).toEqual([])
    expect(at('n', { say: '水平的分力是 $\\sin30^\\circ$。' }, { say: '袋数 $n=36$。' })).toEqual([2])
    expect(stillNew(needs('t 分布'), says('查 $t$ 分布表。'))).toBeUndefined()
  })
  it('收下一段以后，没说是什么就用了的、还没说到的，一起提醒', () => {
    const { needs: said } = reminders(needs('标准差', '自由度'), [], { title: '', steps: [{ say: '标准差是 6 克。' }] })
    expect(said).toMatch(/^Used in this part without saying what it is: "标准差" = .*Not learned yet, not come up yet: "自由度" = /)
  })
  it('英文示范课的单子上，列的是后面才会说到的词', () => {
    const { card, steps, title } = TeachArgsSchema.parse(JSON.parse(/## Example call\n.*\n([\s\S]*?)\n\n## /.exec(LECTURE_PROTOCOL)![1]!))
    expect(stillNew(card!, [{ title, steps }])).toContain('"card balance"')
    expect(untold(card!, [], steps)).toEqual([])
  })
})

describe('讲够了没有', () => {
  const plan = { minutes: 8, goal: '能自己写出二分查找' }
  const say = (count: number): Step[] => Array.from({ length: count }, () => ({ say: '中间这个数比要找的小，左边这一半就都不用看了。' }))
  const part = (steps: Step[]): Segment => ({ v: 1, id: 's', sessionId: 'x', seq: 1, kind: 'lesson', title: '', steps, createdAt: '' })
  it('按真正说的话算用了几分钟，说出下课前要做完什么；快到时间了就不说，不催着凑长', () => {
    expect(pacing(plan, [part(say(12))], say(12))).toMatch(/^About 2 of the planned 8 minutes.*能自己写出二分查找/)
    expect(pacing(plan, [part(say(50)), part(say(50))], say(12))).toBeUndefined()
    expect(pacing(undefined, [], say(1))).toBeUndefined()
  })
})

describe('一道题里，英文名只带头一回', () => {
  it('题目、选项、解析合起来只留一处；答案跟着选项一起改；代码和公式不碰', () => {
    const one = namedOnce({ question: '充分统计量（sufficient statistic）保证什么？', options: ['充分统计量（sufficient statistic）唯一', '`f(name)` 与充分统计量（sufficient statistic）无关'], answer: '充分统计量（sufficient statistic）唯一', why: '充分统计量（Sufficient statistic）留住信息，完备性（completeness）才保证唯一。' })
    expect(one).toEqual({ question: '充分统计量（sufficient statistic）保证什么？', options: ['充分统计量唯一', '`f(name)` 与充分统计量无关'], answer: '充分统计量唯一', why: '充分统计量留住信息，完备性（completeness）才保证唯一。' })
  })
  it('考的就是英文名时，选项不动', () => {
    const same = { question: '栈（stack）是哪个？', options: ['栈（stack）', '栈'], answer: '栈（stack）', why: '……' }
    expect(namedOnce(same).options).toEqual(same.options)
  })
})
