/** 小测的选项：打乱以后，解析说的还得是原来那一项；导师写的正确答案差一点点也要认得。各科都来几道。 */
import { describe, expect, it } from 'vitest'

import { bareOptions, keepsOrder, optionOf, pointsByPlace, tidied } from '../src/model/options.js'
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
