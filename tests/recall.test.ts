/** 今日回顾：哪天问哪一题，只看真实的作答；答案不先给界面；答过的不能再算一次。 */
import { afterEach, describe, expect, it, vi } from 'vitest'

import { STUDY_PREFIX } from '../src/host/http-study.js'
import { dayDate, localDay } from '../src/model/course/types.js'
import { GAPS, turnAfter } from '../src/model/recall.js'
import type { RecallReply, RecallView } from '../src/model/recall.js'
import { heard, planned, quiz, start } from './course-flow.js'

const RECALL = `${STUDY_PREFIX}/recall`
const DAY = '2026-12-24'
/** 只改日期，计时器照常走。 */
const goTo = (day: string): void => { vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date(`${day}T10:00`)) }
afterEach(() => { vi.useRealTimers() })

type Flow = Awaited<ReturnType<typeof planned>>
const look = async ({ call }: Pick<Flow, 'call'>): Promise<RecallView> => (await call(RECALL)).body as unknown as RecallView
const reply = async ({ call }: Pick<Flow, 'call'>, id: string, choice: number | null) => {
  const { status, body } = await call(RECALL, { id, choice })
  return { status, ...body as unknown as RecallReply }
}
/** 做完一份小测：第一题答对，第二题说不准。 */
async function tested(): Promise<Flow> {
  goTo(DAY)
  const it = await planned()
  await heard(it, 'l1')
  await it.use(it.a, 'course_quiz', quiz('l1'))
  const { view } = await it.post('/lesson', { lessonId: 'l1' })
  await it.post('/quiz/answer', { lessonId: 'l1', no: 1, index: 0, choice: view.lessons[0]!.quiz!.items[0]!.options.indexOf('2') })
  await it.post('/quiz/answer', { lessonId: 'l1', no: 1, index: 1, choice: null })
  return it
}

describe('排在哪天', () => {
  it('答对了隔得越来越久，五轮都对就不再问；答错了从明天重新来', () => {
    let step = 0
    const waits: (number | null)[] = []
    for (;;) {
      const turn = turnAfter(step, true, DAY)
      waits.push(turn.due === null ? null : GAPS[turn.step]!)
      if (turn.due === null) break
      expect(turn.due).toBe(dayDate(DAY, GAPS[turn.step]! + 1))
      step = turn.step
    }
    expect(waits).toEqual([3, 7, 14, 30, null])
    expect(turnAfter(4, false, DAY)).toEqual({ step: 0, right: false, due: '2026-12-25' })
  })
})

describe('从小测到回顾', () => {
  it('当天不问；答错的明天问，答对的过三天问；题目里不带答案', async () => {
    const it = await tested()
    expect(await look(it)).toMatchObject({ today: DAY, cards: [], coming: [{ sessionId: 'a', date: '2026-12-27', count: 1 }, { sessionId: 'a', date: '2026-12-25', count: 1 }] })
    goTo('2026-12-25')
    const { cards } = await look(it)
    expect(cards).toHaveLength(1)
    expect(cards[0]).toMatchObject({ sessionId: 'a', lessonId: 'l1', topic: '极限和导数', lesson: '极限', question: '2 + 2 = ?' })
    expect(Object.keys(cards[0]!).sort()).toEqual(['id', 'lesson', 'lessonId', 'options', 'question', 'sessionId', 'topic'])
  })

  it('后来答对的，不再当成没弄懂的报给导师；隔几天回来，导师知道上次听的是哪一节', async () => {
    const it = await tested()
    const state = async (): Promise<string> => (await it.sees(it.a)).text
    expect(await state()).toContain(`l1 "2 + 2 = ?"`)
    expect(await state()).not.toContain('Last lesson heard')
    goTo('2026-12-27')
    const { cards } = await look(it)
    const again = cards.find(({ question }) => question === '2 + 2 = ?')!
    // 又答错一次，还是没弄懂
    await reply(it, again.id, null)
    expect(await state()).toContain(`l1 "2 + 2 = ?"`)
    goTo('2026-12-28')
    await reply(it, again.id, again.options.indexOf('4'))
    await it.post('/lesson', { lessonId: 'l2' })
    const text = await state()
    expect(text).toContain('quiz: 1 of 2 answered correctly, 1 more right when asked again later')
    expect(text).not.toContain('"2 + 2 = ?" (chose')
    expect(text).toContain('Last lesson heard: l1 "极限", 4 days ago')
  })

  it('重讲旧课时，跨节错题的薄弱提示跟着最近一次回顾变化', async () => {
    goTo(DAY)
    const it = await planned()
    await heard(it, 'l1')
    await heard(it, 'l2')
    const paper = quiz('l2')
    await it.use(it.a, 'course_quiz', { ...paper, questions: paper.questions.map((q, i) => i === 1 ? { ...q, of: 'l1', point: 1 } : q) })
    const { view } = await it.post('/lesson', { lessonId: 'l2' })
    const items = view.lessons[1]!.quiz!.items
    for (const [index, answer] of ['2', '5'].entries()) {
      await it.post('/quiz/answer', { lessonId: 'l2', no: 1, index, choice: items[index]!.options.indexOf(answer) })
    }
    expect((await it.post('/lesson/again', { lessonId: 'l1' })).view.lessons[0]!.again?.no).toBe(2)
    const weak = async () => /^- l1 .*weak points: "要点"/m.test((await it.sees(it.a)).text)
    expect(await weak()).toBe(true)
    for (const [day, answer, correct] of [['2026-12-25', '4', true], ['2026-12-28', '5', false], ['2026-12-29', '4', true]] as const) {
      goTo(day)
      const card = (await look(it)).cards.find(one => one.question === items[1]!.question)!
      expect(await reply(it, card.id, card.options.indexOf(answer))).toMatchObject({ status: 200, correct })
      expect(await weak()).toBe(!correct)
    }
  })

  it('答完当场给对错和原因，同一题当天不能再答；记录重启以后还在', async () => {
    const it = await tested()
    goTo('2026-12-27')
    const { cards } = await look(it)
    // 上次没答对的排在前面
    expect(cards.map(({ question }) => question)).toEqual(['2 + 2 = ?', '1 + 1 = ?'])
    const [missed, known] = [cards[0]!, cards[1]!]
    expect(await reply(it, missed.id, missed.options.indexOf('4'))).toMatchObject({ status: 200, correct: true, right: missed.options.indexOf('4'), why: '再数一数', due: '2026-12-30' })
    expect((await reply(it, missed.id, 0)).status).toBe(409)
    expect(await reply(it, known.id, null)).toMatchObject({ correct: false, due: '2026-12-28' })
    expect((await look(it)).cards).toEqual([])
    await it.stop()
    const again = await start('review', it.root)
    expect((await look(again)).coming).toEqual([{ sessionId: 'a', date: '2026-12-28', count: 1 }, { sessionId: 'a', date: '2026-12-30', count: 1 }])
  })

  it('没做完的小测、没到日子的题、不存在的选项都不算；答一题记进当天的学习记录', async () => {
    const it = await tested()
    await it.post('/quiz', { lessonId: 'l1' })
    await it.use(it.a, 'course_quiz', quiz('l1'))
    goTo('2026-12-25')
    const { cards } = await look(it)
    expect(cards).toHaveLength(1)
    expect((await reply(it, cards[0]!.id, 7)).status).toBe(409)
    expect((await reply(it, cards[0]!.id.replace(/1$/, '0'), 0)).status).toBe(409)
    expect((await it.call(RECALL, { id: '../x', choice: 0 })).status).toBe(400)
    expect((await look(it)).cards).toHaveLength(1)
    await reply(it, cards[0]!.id, 0)
    await vi.waitFor(async () => { expect((await it.call(`${STUDY_PREFIX}/activity`)).body.days).toContainEqual({ date: localDay(), steps: 0, answers: 1 }) })
  })

  it('收起来的主题不问，放回来接着问', async () => {
    const it = await tested()
    goTo('2026-12-25')
    await it.call(`${STUDY_PREFIX}/arrange`, { sessionId: 'a', away: true })
    expect(await look(it)).toMatchObject({ cards: [], coming: [] })
    await it.call(`${STUDY_PREFIX}/arrange`, { sessionId: 'a', away: false })
    expect((await look(it)).cards).toHaveLength(1)
  })
})
