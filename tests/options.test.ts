/** 小测的选项：打乱以后，解析说的还得是原来那一项；导师写的正确答案差一点点也要认得。各科都来几道。 */
import { describe, expect, it } from 'vitest'

import { mendQuestion } from '../src/host/lecture/mend.js'
import { bareOptions, keepsOrder, missesQuestion, optionOf, pointsByPlace, questionFor, tidied } from '../src/model/options.js'
import { courseView } from '../src/model/course/guide.js'
import type { Course, Quiz } from '../src/model/course/types.js'
import { planned } from './course-flow.js'

describe('解析里拿位置指选项', () => {
  it.each([
    ['统计', '选 B 错在把 $n$ 当成了 $n-1$。'],
    ['化学', 'A、C 都漏了配平。'],
    ['历史', '第二个选项说的是 1905 年的事。'],
    ['英语', 'Option C mixes up the tenses.'],
    ['英语句首', 'B is what people pick when they forget the article.'],
    ['经济', '最后一项把沉没成本也算了进去。'],
    ['编程', '正确答案是（D），循环多跑了一次。'],
  ])('%s：认得出', (_, why) => { expect(pointsByPlace(why, 4)).toBe(true) })

  it.each([
    ['公式里的字母是变量', '$A$ 和 $B$ 独立，所以 $P(AB)=P(A)P(B)$。'],
    ['英文的冠词', 'A cell needs energy to move ions against the gradient.'],
    ['维生素、基因型', '维生素C 会被氧化，Aa 是杂合子。'],
    ['第几步、第几个人', '第二步要先通分，第三个月才开始还本金。'],
    ['代码', '`B` 继承自 `A`，所以先跑父类的构造函数。'],
    ['引用选项自己的话', '「4.00」是忘了开方。'],
  ])('%s：不是在指选项', (_, why) => { expect(pointsByPlace(why, 4)).toBe(false) })

  it('选项之间互相指着说的，也只能照原来的顺序放', () => {
    const base = { question: '哪些说法对？', why: '都成立。' }
    expect(keepsOrder({ ...base, options: ['光合作用放氧', '呼吸作用耗氧', '以上都对'] })).toBe(true)
    expect(keepsOrder({ ...base, options: ['speed', 'velocity', 'Both A and B'] })).toBe(true)
    expect(keepsOrder({ ...base, options: ['光合作用放氧', '呼吸作用耗氧', '两者都不放氧'] })).toBe(false)
  })
})

describe('认出正确答案是哪一项', () => {
  it('差空格、句号、美元号，或者带着字母，都认得', () => {
    expect(optionOf(['$x^2$', '$2x$'], '2x')).toBe('$2x$')
    expect(optionOf(['需求下降', '供给下降'], '供给下降。')).toBe('供给下降')
    expect(optionOf(['went', 'gone'], 'B')).toBe('gone')
    expect(tidied({ options: ['A. went', 'B. gone'], answer: 'gone' })).toEqual({ options: ['went', 'gone'], answer: 'gone' })
  })
  it('认不准就说认不准，不瞎猜', () => {
    expect(optionOf(['went', 'gone'], 'goes')).toBeUndefined()
    expect(optionOf(['3 mol', '3  mol'], '3mol')).toBeUndefined()
  })
  it('选项自己带的 A、B、C 去掉；字母就是内容的不动', () => {
    expect(bareOptions(['A. 主动运输', 'B. 协助扩散'])).toEqual(['主动运输', '协助扩散'])
    expect(bareOptions(['C. elegans', 'B. subtilis'])).toEqual(['C. elegans', 'B. subtilis'])
    expect(tidied({ options: ['A. 主动运输', 'B. 协助扩散'], answer: 'B' })).toEqual({ options: ['主动运输', '协助扩散'], answer: '协助扩散' })
  })
})

describe('出小测', () => {
  const question = (why: string) => ({ question: '方差是 $4$，标准差是多少？', options: ['16', '2', '4', '8'], answer: '2', why })
  it('解析里提到了字母，就照导师给的顺序放；没提到的照样打乱', async () => {
    const it = await planned()
    const shuffled = Array.from({ length: 20 }, () => question('开方得 $2$。')).slice(0, 5).map((one, i) => ({ ...one, question: `${one.question}（${i}）` }))
    await it.use(it.a, 'course_quiz', { lesson: 'l3', questions: [question('A 是平方了，C 是没开方。'), ...shuffled] })
    const view = (await it.call('/diagnostic-tutor/course/state?sessionId=a')).body.view as { lessons: { quiz?: { items: { options: string[] }[] } }[] }
    expect(view.lessons[2]!.quiz!.items[0]!.options).toEqual(['16', '2', '4', '8'])
  })
  it('导师带着字母写的选项和答案，照收，不退回', async () => {
    const it = await planned()
    await it.use(it.a, 'course_quiz', { lesson: 'l3', questions: [{ question: '哪个是过去分词？', options: ['A. went', 'B. gone', 'C. go'], answer: 'B. gone', why: 'gone 才和 have 连用。' }, { question: '哪个是过去式？', options: ['went', 'gone'], answer: 'went。', why: '昨天去的，用 went。' }] })
    const view = (await it.call('/diagnostic-tutor/course/state?sessionId=a')).body.view as { lessons: { quiz?: { items: { options: string[] }[] } }[] }
    expect([...view.lessons[2]!.quiz!.items[0]!.options].sort()).toEqual(['go', 'gone', 'went'])
  })
  it('升级以前打乱过的老题：解析指着字母的，标出来，好让界面提醒别照字母看', () => {
    const at = '2026-12-24T01:00:00.000Z'
    const course: Course = { v: 1, sessionId: 'a', kind: 'review', topic: '生物', locale: 'zh', createdAt: at, rounds: [], lastLesson: 0, plan: { rev: 1, note: '', by: 'tutor', lessons: [{ id: 'l1', kind: 'test', title: '测', goal: '', points: [], minutes: 5, day: 1 }] } }
    const old = (why: string, kept?: boolean): Quiz => ({ v: 1, sessionId: 'a', lessonId: 'l1', no: 1, createdAt: at, answers: [0], questions: [{ question: '哪个耗能？', options: ['扩散', '主动运输'], right: 1, why, ...(kept ? { kept } : {}) }] })
    const astray = (quiz: Quiz) => courseView({ course, quizzes: [quiz], lectureOf: () => undefined }).lessons[0]!.quiz!.items[0]!.astray
    expect(astray(old('选 B 错在不耗能。'))).toBe(true)
    expect(astray(old('选 B 错在不耗能。', true))).toBeUndefined()
    expect(astray(old('扩散不耗能。'))).toBeUndefined()
  })
})

describe('选项得答得上题目', () => {
  const CAN = ['不能，增长趋势相同，C 只是每次操作更快', '能，实测用时越短，时间复杂度就越低', '能，C 语言描述的程序，算法本身就更优', '不能，因为两者语言不同，完全无法比较']
  const ASKED = '甲把同一个冒泡排序算法分别写成 C 程序和 Python 程序，在同一台电脑上运行，C 版本用时更短。关于这两个版本的时间复杂度，哪种说法正确？'

  it.each([
    [ASKED, CAN], ['下列说法正确的是', ['对，方向相反', '不对，方向相同']], ['这说明什么？', ['会，斜率变大', '不会，斜率不变']], ['Which statement is right?', ['Yes, it doubles', 'No, it stays the same']],
  ])('对不上：%s', (question, options) => { expect(missesQuestion(question, options)).toBe(true) })

  it.each([
    ['能不能因此说 C 版本的时间复杂度更低？', CAN], ['这算做到「一字不改」了吗？', ['不算，字已经换了', '算，意思没变']], ['关于斜率，哪种说法正确？', ['不能被 3 整除的数更多', '能量守恒', '会随 $x$ 变大']],
    ['他说导数为零的点一定是极值点。', ['对，导数为零就是', '不对，还要看两边']], ['五岁的小朋友说月亮被咬了，你会怎么跟他解释？', ['对呀，是影子', '不对，亮面斜过去了']], ['哪几步会改变答案？', ['第一步', '第二步']], ['Does it double?', ['Yes, it doubles', 'No, it stays the same']],
    ['下面哪种情况最接近你？', ['没试过，不知道从哪开口', '能完整念下来，只是停顿拿不准']],
  ])('对得上、或者说不准的不管：%s', (question, options) => { expect(missesQuestion(question, options)).toBe(false) })

  it('嘴上刚问了「能不能」，板上就用嘴上那一句；接不上的不动', () => {
    const said = '两个版本都跑完了。能不能因此说，C 版本的时间复杂度更低？'
    const right = '甲把同一个冒泡排序算法分别写成 C 程序和 Python 程序，在同一台电脑上运行，C 版本用时更短。能不能因此说，C 版本的时间复杂度更低？'
    expect(questionFor(said, ASKED, CAN)).toBe(right)
    expect(mendQuestion({ say: said, do: { type: 'ask', question: ASKED, options: CAN } })).toEqual({ say: said, do: { type: 'ask', question: right, options: CAN } })
    for (const other of ['先想一想。', '你怎么看？', '它是不是更快？']) expect(questionFor(other, ASKED, CAN)).toBe(ASKED)
    expect(questionFor(said, '哪一步错了？', ['第一步', '第二步'])).toBe('哪一步错了？')
  })
})
