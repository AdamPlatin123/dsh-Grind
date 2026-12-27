/** 长期课：上过的课留下了什么，导师在状态里看得到；提前备的课，要是过几天才打开，也先说好。 */
import { describe, expect, it } from 'vitest'

import { pageText } from '../src/model/book/find.js'
import { API_PREFIX as LECTURE_PREFIX } from '../src/host/lecture/http.js'
import { lessonKey } from '../src/model/course/types.js'
import { heard, planned, quiz, TEACH } from './course-flow.js'

const stateOf = (text: string): string => text.slice(text.lastIndexOf('[Course State]\nTopic'))
const NOTES = { words: [{ word: '极限', en: 'limit', def: '自变量靠近某个数时，函数值靠近的那个数。', tex: '\\lim_{x\\to a}f(x)' }], learned: ['靠近 2 的时候，值靠近 4'] }

describe('接着上过的课讲', () => {
  it('上过的课留下的词、情境和结论都在；错题写着正确答案；隔天的课提前备时就按隔天来开头', async () => {
    const it = await planned()
    await it.post('/lesson', { lessonId: 'l1' })
    await it.use(it.a, 'whiteboard_teach', { ...TEACH, lesson: 'l1', notes: NOTES })
    await heard(it, 'l1')
    await it.use(it.a, 'course_quiz', quiz('l1'))
    const { view } = await it.post('/lesson', { lessonId: 'l1' })
    const [first] = view.lessons[0]!.quiz!.items
    await it.post('/quiz/answer', { lessonId: 'l1', no: 1, index: 0, choice: first!.options.indexOf('1') })
    await it.post('/quiz/answer', { lessonId: 'l1', no: 1, index: 1, choice: null })
    const text = stateOf((await it.sees(it.a)).text)
    expect(text).toMatch(/- l1 .*taught: .*极限/)
    // 错题收在一处，课表里不重复写
    expect(text).toMatch(/Still wrong in quizzes[^\n]*\n- l1 [^\n]*\(chose "1"; right: "2"\)\n- l1 [^\n]*"not sure"/)
    expect(text.match(/chose "1"/g)).toHaveLength(1)
    expect(text).toContain('Lesson to prepare ahead: l2')
    expect(text).toContain('They open l2 on a later day than l1')
    expect(text).toMatch(/Earlier lessons that l2 most likely stands on[^]*- l1 "极限"[^]*limit\) = 自变量靠近[^]*靠近 2 的时候，值靠近 4/)
  })

  it('学习者还没打开，导师就把整节连小测都备好了：打开、听完、做完，照样算上完', async () => {
    const it = await planned()
    await heard(it, 'l1')
    await it.use(it.a, 'course_quiz', quiz('l1'))
    for (const index of [0, 1]) await it.post('/quiz/answer', { lessonId: 'l1', no: 1, index, choice: 0 })
    await it.use(it.a, 'whiteboard_teach', { ...TEACH, lesson: 'l2' })
    await it.use(it.a, 'course_quiz', quiz('l2'))
    await heard(it, 'l2')
    let view = (await it.post('/quiz/answer', { lessonId: 'l2', no: 1, index: 0, choice: 0 })).view
    view = (await it.post('/quiz/answer', { lessonId: 'l2', no: 1, index: 1, choice: 0 })).view
    expect(view).toMatchObject({ next: 'l3', lessons: [{ done: true }, { taught: true, done: true }, {}] })
  })

  it('备好的几段推倒重写：作废那几段的编号可以再用', async () => {
    const it = await planned()
    await it.post('/lesson', { lessonId: 'l1' })
    await it.use(it.a, 'whiteboard_teach', { ...TEACH, lesson: 'l1' })
    await expect(it.use(it.a, 'whiteboard_teach', { ...TEACH, lesson: 'l1' })).rejects.toThrow('already used')
    expect(await it.use(it.a, 'whiteboard_teach', { ...TEACH, lesson: 'l1', replan: true })).toMatchObject({ ok: true, discarded: ['s1'] })
    const { segments } = (await it.call(`${LECTURE_PREFIX}/state?sessionId=${lessonKey('a', 'l1')}`)).body.view as { segments: { id: string; dropped?: boolean }[] }
    expect(segments.filter(({ dropped }) => !dropped).map(({ id }) => id)).toEqual(['s2'])
  })
})

it('表格里的几格读给导师时空开，挨着的字不拆', () => {
  const lines = [{ y: 0.1, h: 0.01, runs: [[0.1, 0.1, 'Next day'], [0.25, 0.04, '71.8'], [0.32, 0.04, '72.6']] as [number, number, string][] }, { y: 0.2, h: 0.01, runs: [[0.1, 0.05, '第二'], [0.15, 0.02, 'day']] as [number, number, string][] }]
  expect(pageText({ lines })).toBe('Next day   71.8   72.6\n第二day')
})
