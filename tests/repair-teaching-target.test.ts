/** U10、U13、U14　使用原题和实际注册的整套离线课程工具。 */
import { describe, expect, it } from 'vitest'
import { missedIn } from '../src/host/lecture/tools.js'
import { API_PREFIX } from '../src/host/lecture/http.js'
import { COURSE_PREFIX } from '../src/host/course/http.js'
import { courseSummary, courseView } from '../src/model/course/guide.js'
import { lessonKey } from '../src/model/course/types.js'
import type { CourseView } from '../src/model/course/types.js'
import type { LectureView } from '../src/model/lecture/types.js'
import { BASICS, lesson, QUESTIONS, start } from './course-flow.js'

const bytes = (n: number, point = 1, of?: string) => ({
  type: 'ask', question: n + ' B 等于多少 bit？', point, of,
  options: [n + ' bit', 8 * n + ' bit', 10 * n + ' bit'], answer: 8 * n + ' bit',
  replies: ['不对，每字节有八个比特，要乘八。', '对，每字节有八个比特。', '不对，换算因子是八。', '字节数乘八。'],
})
const rows = (n: number, point = 1, of?: string) => {
  const { question, options, answer } = bytes(n)
  return { question, options, answer, point, of, why: '一字节含八比特。' + n + '×8=' + (n * 8) + '。' }
}

async function course(point = 1) {
  const f = await start('long', undefined, '计算机网络')
  await f.use(f.a, 'course_ask', QUESTIONS)
  const { view } = await f.post('/basics', { answers: BASICS })
  await f.post('/answers', { roundId: view.asking!.id, answers: ['求导', null] })
  const points = point === 1 ? ['字节换算', '分组长度'] : ['分组长度', '字节换算']
  await f.use(f.a, 'course_plan', { note: '先换单位。', lessons: [{ ...lesson('计量单位'), points }, { ...lesson('到达时间', 2), points: ['传播时延'] }] })
  await f.post('/plan/confirm', { rev: 1, today: '2026-12-24' })
  const open = (lessonId: string) => f.post('/lesson', { lessonId })
  await open('l1')
  const state = async () => (await f.call(COURSE_PREFIX + '/state?sessionId=a')).body.view as CourseView
  const board = async (id = 'l1') => (await f.call(API_PREFIX + '/state?sessionId=' + lessonKey('a', id))).body.view as unknown as LectureView
  const send = (id: string, part: object) => f.use(f.a, 'whiteboard_teach', { kind: 'lesson', title: '字节换算', lesson: id, ...part })
  const cursor = async (id: string, segmentId: unknown, step = 1) => expect((await f.call(API_PREFIX + '/cursor', { sessionId: lessonKey('a', id), cursor: { segmentId, step } })).status).toBe(200)
  const reply = async (id: string, segmentId: unknown, text: string | null) => expect((await f.call(API_PREFIX + '/reply', { sessionId: lessonKey('a', id), segmentId, text })).status).toBe(200)
  const ask = async (id: string, n: number, text: string | null, of?: string) => {
    const action = bytes(n, point, of)
    const { part } = await send(id, { steps: [{ say: '每个字节是一组。', do: { type: 'write', id: 'n' + n, text: '一字节有八比特' } }, { say: action.question, do: action }] })
    await cursor(id, part)
    await reply(id, part, text)
    return part
  }
  const explain = (id: string, say: string, missed?: number[]) => send(id, { kind: 'answer', title: '单位说明', steps: [{ say }], missed })
  const quiz = (lesson: string, questions: object[]) => f.use(f.a, 'course_quiz', { lesson, questions })
  const fill = async (lessonId: string, answers: (string | null)[]) => {
    const quiz = (await state()).lessons.find(l => l.id === lessonId)!.quiz!
    for (const [index, answer] of answers.entries()) {
      const choice = answer === null ? null : quiz.items[index]!.options.indexOf(answer)
      expect(choice).not.toBe(-1)
      expect((await f.post('/quiz/answer', { lessonId, no: quiz.no, index, choice })).status).toBe(200)
    }
  }
  const first = async () => (await state()).lessons[0]!.marks[point - 1]!
  const summary = async () => (await f.sees(f.a)).text.split('[Course State]\n').at(-1)!
  return { ...f, state, board, send, open, cursor, reply, ask, explain, quiz, fill, first, summary }
}

describe('01-013、S1、S7　每笔错答只归到原课一次', () => {
  it('两笔自写待答，明确回答第二笔时按第二笔的原课滤点，不依赖数组顺序', () => {
    const sessionId = lessonKey('a', 'l2')
    const createdAt = '2026-12-24T01:00:00Z'
    const view: LectureView = {
      lecture: { v: 1, sessionId, topic: '网络', locale: 'zh', createdAt },
      segments: [1, 2].map(seq => ({
        v: 1, kind: 'lesson', sessionId, seq, id: 's' + seq, title: '换算', reply: '两个比特', owed: true, createdAt,
        steps: [{ say: '怎么换？', do: { type: 'ask', question: '怎么换？', point: seq, ...(seq === 2 ? { of: 'l1' } : {}) } }],
      })),
    }
    const route = { has: () => true, keyOf: () => sessionId, hint: () => '', points: (board: string) => board === 'a--l1' ? ['长度', '换算'] : ['传播'] }
    for (const segments of [view.segments, [...view.segments].reverse()]) {
      const both = { ...view, segments }
      expect(missedIn(both, ['s2'], [2], route)).toEqual([2])
      expect(missedIn(both, ['q4', 's2'], [2], route)).toEqual([2])
      expect(missedIn(both, ['s1'], [2], route)).toEqual([])
      expect(() => missedIn(both, ['s1', 's2'], [2], route)).toThrow(/one written answer/)
    }
  })
  it.each([1, 2])('旧课第 %i 点，点选、批改自写、未批改自写和跨课卷', async point => {
    const f = await course(point)
    const prior = await f.send('l1', { covers: [1, 2], steps: [{ say: '记住这条换算。', do: { type: 'write', id: 'w1', text: '每字节含八比特' } }] })
    await f.cursor('l1', prior.part, 0)
    await f.open('l2')
    await f.ask('l2', 1, '1 bit', 'l1')
    expect((await f.first()).slips).toMatchObject([{ in: 'l2', on: 'board' }])
    const part = await f.ask('l2', 2, '2 B 就是 2 bit', 'l1')
    await f.explain('l2', '每个字节含八个比特。', [point, point])
    expect((await f.board('l2')).segments.find(s => s.id === part)?.missed).toEqual([point])
    expect((await f.first()).slips).toMatchObject([{ on: 'board' }, { in: 'l2', on: 'words', chose: '2 B 就是 2 bit' }])
    expect((await f.state()).lessons[1]!.marks[0]?.slips).toBeUndefined()
    await f.ask('l2', 3, '我还需要想一想', 'l1')
    await f.explain('l2', '来看题目。')
    expect((await f.first()).again?.since).toBe(0)
    await f.quiz('l2', [rows(4, point, 'l1'), rows(5, 1, 'l9'), rows(6, 7, 'l1')])
    await f.fill('l2', ['4 bit', '5 bit', '6 bit'])
    expect((await f.first()).slips?.map(s => [s.in, s.on])).toEqual([['l2', 'board'], ['l2', 'words'], ['l2', 'quiz']])
    expect((await f.state()).lessons[1]!.marks[0]?.slips).toBeUndefined()
    expect(await f.summary()).toContain('"of": "l1", "point": ' + point)
  })
})

async function wrongTwice() {
  const f = await course()
  await f.ask('l1', 1, '1 bit')
  await f.ask('l1', 2, '2 bit')
  expect(await f.first()).toMatchObject({ missed: true, again: { since: 0, mended: false } })
  return f
}

describe('01-014、01-016　补讲听到哪一步，换题后是否独立答对', () => {
  it('S3 刚备好、第一步、中间一步、末步、跳回、重开和撤稿', async () => {
    const f = await wrongTwice()
    const { part } = await f.send('l1', { kind: 'answer', title: '比较两条换算', covers: [1], steps: [
      { say: '比较两个结果。', do: { type: 'write', id: 'bridge', text: '2 B 含 16 bit。' } },
      { say: '先看有几组。' }, { say: '检查单位是否一致。' },
    ] })
    for (const step of [-1, 0, 1, 2]) {
      if (step >= 0) await f.cursor('l1', part, step)
      const heard = step === 2
      expect((await f.first()).again).toMatchObject({ mended: heard, since: 0, mend: { lesson: 'l1', part } })
      expect((await f.summary()).includes('You have come back to it since')).toBe(heard)
      expect((await f.summary()).includes('prepared but not heard through')).toBe(!heard)
    }
    const board = await f.board()
    await f.cursor('l1', board.segments[0]!.id)
    await f.open('l2')
    await f.open('l1')
    expect((await f.first()).again?.mended).toBe(true)
    const past = { ...board, segments: board.segments.map(s => s.id === part ? { ...s, dropped: true } : s) }
    const read = (active: LectureView, old?: LectureView) => courseView({ course: current.course, quizzes: [], lectureOf: id => id === 'l1' ? active : undefined, pastOf: () => old ? [old] : [] }).lessons[0]!.marks[0]!
    const current = await f.state()
    expect(read(past).again?.mended).toBe(false)
    expect(read(past).again?.mend).toBeUndefined()
    expect(read({ ...board, segments: [] }, board).again).toMatchObject({ mended: true, mend: { lesson: 'l1', part, telling: 1 } })
  })

  it('S4 后课已备变式，打开、播到题目、撤稿均不算听完专项补讲', async () => {
    const f = await course()
    await f.quiz('l1', [rows(1), rows(2), rows(3)])
    await f.fill('l1', ['1 bit', '2 bit', '3 bit'])
    await f.open('l2')
    const ask = bytes(4, 1, 'l1')
    const { part } = await f.send('l2', { steps: [{ say: '换一个量。', do: { type: 'write', id: 'n4', text: '四个字节' } }, { say: ask.question, do: ask }] })
    expect((await f.first()).again?.mended).toBe(false)
    const prior = await f.board('l2')
    const current = await f.state()
    const source = await f.board('l1')
    const facts = { course: current.course, quizzes: [{ v: 1 as const, sessionId: 'a', lessonId: 'l1', no: 1, createdAt: '2026-12-20T00:00:00Z', questions: [1, 2].map(n => ({ ...rows(n), right: 1 })), answers: [0, 0] }] }
    const mark = (other: LectureView) => courseView({ ...facts, lectureOf: id => id === 'l2' ? other : source }).lessons[0]!.marks[0]!
    for (const board of [prior, { ...prior, lecture: { ...prior.lecture, early: true } }, { ...prior, segments: prior.segments.map(s => ({ ...s, dropped: true })) }]) {
      expect(mark(board).again).toMatchObject({ mended: false, since: 0 })
      expect(mark(board).again?.mend).toBeUndefined()
    }
    await f.cursor('l2', part)
    expect((await f.first()).again?.mended).toBe(false)
    await f.reply('l2', part, '32 bit')
    expect((await f.first()).again).toMatchObject({ mended: false, since: 1 })
  })

  it.each(['点选', '批改自写'])('S12 两道新题%s后解除反复，再错一次只留历史', async mode => {
    const f = await wrongTwice()
    await f.explain('l1', '一个字节含八个比特。')
    for (const n of [3, 4]) {
      const written = mode === '批改自写'
      await f.ask('l1', n, written ? n + ' B 有 ' + (8 * n) + ' bit，因为一个字节含八个比特。' : (8 * n) + ' bit')
      if (written) {
        expect((await f.first()).again?.since).toBe(n - 3)
        await f.explain('l1', '对，换算因子是八。')
      }
      expect((await f.first()).again?.since).toBe(n === 3 ? 1 : undefined)
      expect((await f.summary()).includes('Went wrong more than once')).toBe(n === 3)
    }
    await f.ask('l1', 5, '5 bit')
    expect((await f.first()).again).toBeUndefined()
    expect((await f.first()).slips).toHaveLength(3)
    expect((await f.board()).segments.at(-1)?.instant).toBe(true)
  })

  it('S6、S11 较早原题、末道原题或两道均回顾答对，和一道新题独做分别报告', async () => {
    const f = await course()
    await f.quiz('l1', [rows(1), rows(2), rows(3)])
    await f.fill('l1', ['1 bit', '2 bit', '24 bit'])
    const view = await f.state()
    expect(view.lessons[0]!.marks[0]!.again?.since).toBe(1)
    for (const passed of [[], [0], [1], [0, 1], []]) {
      const text = courseSummary(view, undefined, '2026-12-21', undefined, (id, no, i) => id === 'l1' && no === 1 && passed.includes(i))
      expect(text).toContain('Went wrong more than once')
      expect(text).toContain('1 fresh question')
      if (passed.length) expect(text).toContain(passed.length + ' original question')
    }
  })
})

describe('01-015　区分错步、不确定和当前反复', () => {
  it('S5 两次说不准，记录原始证据，不给出两次错选的诊断', async () => {
    const f = await course()
    await f.quiz('l1', [rows(1), rows(2), rows(3)])
    await f.fill('l1', [null, null])
    const mark = await f.first()
    expect(mark).toMatchObject({ asked: 2, right: 0, missed: false, uncertain: [{ chose: null }, { chose: null }] })
    expect(mark.slips).toBeUndefined()
    expect(mark.again).toBeUndefined()
    expect(await f.summary()).not.toContain('Went wrong more than once')
    expect(await f.summary()).toContain('not sure')
  })

  it('丁 6　先选了加法，后列乘法但积错了。保留第二次列对的一步', async () => {
    const f = await course()
    const attempts = [
      { question: '七排，每排八个，怎样列式？', options: ['7+8', '7×8', '8−7'], answer: '7×8', replies: ['一共七排，不是把排数加上每排数量。', '对，是七组八个。', '每一排都要计入。', '把八个加七次。'] },
      { question: '七排，每排八个，列式并算出数量。' },
    ]
    for (const [i, ask] of attempts.entries()) {
      const { part } = await f.send('l1', { steps: [{ say: '七排。', do: { type: 'write', id: 'o' + i, text: '每排八个' } }, { say: ask.question, do: { type: 'ask', point: 1, ...ask } }] })
      await f.cursor('l1', part)
      await f.reply('l1', part, i ? '7×8，答案 49' : '7+8')
    }
    await f.explain('l1', '七乘八列得可以。每排从七个增至八个，七排共增加七个。', [1])
    expect((await f.first()).slips).toMatchObject([{ on: 'board', chose: '7+8' }, { on: 'words', chose: '7×8，答案 49' }])
    expect(await f.summary()).toMatch(/7\+8.*7×8，答案 49.*setup.*product/i)
  })

  it('S2 先错后对再错，历史与当前统计一致。错一题后连对两题即重置', async () => {
    const f = await course()
    await f.ask('l1', 1, '1 bit')
    await f.ask('l1', 2, '16 bit')
    await f.ask('l1', 3, '3 bit')
    expect((await f.first()).again).toMatchObject({ count: 2, since: 0 })
    expect((await f.board()).segments.at(-1)?.instant).not.toBe(true)
    await f.explain('l1', '每组都是八个。')
    await f.ask('l1', 4, '32 bit')
    await f.ask('l1', 5, '40 bit')
    await f.ask('l1', 6, '6 bit')
    expect((await f.first()).again).toBeUndefined()
    expect((await f.first()).slips).toHaveLength(3)
    await f.ask('l1', 7, '7 bit')
    expect((await f.first()).again).toMatchObject({ count: 2 })
    expect((await f.first()).slips).toHaveLength(4)
    expect(f.asked().at(-1)).not.toContain('1 B 等于多少 bit')
  })
})
