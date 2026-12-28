/** 01-017、018、020　从真实客户端、注册课程工具和临时 HTTP 接口穿一遍摸底。 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { answer, batchOf, getCourse, loadCourse, resetCourseForTests } from '../src/client/course/state.js'
import { COURSE_PREFIX } from '../src/host/course/http.js'
import { NONE_YET, saysNever, toldIn, withWayOut } from '../src/model/course/level.js'
import { isNewcomer } from '../src/model/course/types.js'
import type { CourseView } from '../src/model/course/types.js'
import { boot } from './boot.js'
import { lesson } from './course-flow.js'

afterEach(() => { resetCourseForTests(); vi.unstubAllGlobals() })

const basics = (answer: string, goal = '想用在工作中') => [{ question: '你现在的基础是？', answer }, { question: '想学到什么地步？', answer: goal }, { question: '每周能花多少时间？', answer: '三到五个小时' }]
const choices = [
  { question: '你想用它做什么？', options: ['工作', '学习', '好奇'], newcomer: true },
  { question: '你已熟悉哪些反应类型？', options: ['取代', '加成', '消去'] },
  { question: '哪些量你会换算？', options: ['长度', '时间', '质量'], before: true },
  { question: '你能解释为什么等式两边同乘非零数后解不变吗？', options: ['能举例', '能证明', '能检查推理'], before: true },
]

async function create(topic: string, textbooks = false) {
  const f = await boot()
  const a = await f.agent('a')
  const call = async (path: string, body: object) => {
    const r = await f.call(COURSE_PREFIX + path, { sessionId: 'a', ...body })
    expect(r.status).toBe(200)
    return r.body.view as CourseView
  }
  await call('/start', { kind: 'long', locale: 'zh', topic, textbooks })
  const posts: unknown[] = []
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const payload = init?.body ? JSON.parse(String(init.body)) : undefined
    if (url.endsWith('/answers')) posts.push(payload.answers)
    const { status, body } = await f.call(url, payload)
    return { ok: status === 200, status, json: async () => body }
  })
  const ask = (questions: object[]) => f.use(a, 'course_ask', { questions })
  const prompt = async () => (await f.sees(a)).text.split('[Course State]\n').at(-1)!
  return { f, a, call, ask, posts, prompt }
}

describe('01-017、N3、N4、丁 7', () => {
  const matrices = { question: '矩阵运算会哪些？', options: ['相乘', '转置', '求逆'] }
  const vectors = { question: '向量运算会哪些？', options: ['相加', '数乘', '点乘'] }
  it.each([[matrices, vectors], [vectors, matrices]])('只答第一问 %o，第二问保留未知', async (first, second) => {
    const h = await create('线性代数')
    await h.ask([first, second])
    await h.call('/basics', { answers: basics('学过一部分，不成体系') })
    await loadCourse('a')
    await answer(batchOf(getCourse().reply!.view!)!, NONE_YET.zh)
    expect(h.posts).toEqual([[NONE_YET.zh, null]])
    await loadCourse('a')
    expect(getCourse().reply!.view!.course.rounds[0]!.answers).toEqual([NONE_YET.zh, null])
    const text = await h.prompt()
    expect(text).toContain(first.question + ' → ' + NONE_YET.zh)
    expect(text).not.toContain(second.question + ' →')
  })
  it('旧记录中连带填写的“没学过”不作本人陈述，真实先修、不同答案和主动略过都保留', () => {
    const first = withWayOut(matrices, 'zh')
    const second = withWayOut(vectors, 'zh')
    const none = NONE_YET.zh
    const one = { question: matrices.question, answer: none }
    const inferred = { questions: [first, second], answers: [none, none] }
    expect(toldIn(inferred)).toEqual([one])
    expect(inferred.answers).toEqual([none, none])
    expect(toldIn({ ...inferred, questions: [first, { ...second, before: true }] })).toEqual([one, { question: vectors.question, answer: none }])
    expect(toldIn({ ...inferred, answers: [none, '相加'] })).toEqual([one, { question: vectors.question, answer: '相加' }])
    expect(toldIn({ ...inferred, answers: ['转置', null] })).toEqual([{ question: matrices.question, answer: '转置' }, { question: vectors.question, answer: null }])
  })
  it('必要先修仍亲答。位移可合成右三下三，不能替学生断言不会向量', async () => {
    const h = await create('线性代数')
    await h.ask([matrices, { ...vectors, before: true }])
    await h.call('/basics', { answers: basics('学过一部分') })
    await loadCourse('a')
    const batch = batchOf(getCourse().reply!.view!)!
    await answer(batch, NONE_YET.zh)
    expect(h.posts).toEqual([])
    await answer(batch, '相加，合成右 3 下 3')
    expect(h.posts).toEqual([[NONE_YET.zh, '相加，合成右 3 下 3']])
    expect(await h.prompt()).toContain('向量运算会哪些？ → 相加，合成右 3 下 3')
  })
  it.each(['你能解释为什么等式两边同乘非零数后解不变吗？', '你能解释等式两边同乘非零数后解不变的原因吗？', 'Can you explain why the solution stays the same?'])('先修问法有出口 %s', question => {
    expect(withWayOut({ ...choices[3]!, question }, 'zh').none).toBe(NONE_YET.zh)
  })
})

describe('01-018、N1–2、X07', () => {
  it.each(['没学过', '我从没学过', '从未学过', '我一点基础都没有', '完全没接触过', '我从来没有学过有机化学', '有机化学我从未接触过'])('本课自述 %s', said => {
    expect(saysNever(said, '有机化学')).toBe(true)
  })
  it.each(['无机化学没学过', '给零基础同学讲有机化学', '我的同桌没学过有机化学', '有机化学不是没学过', '我学过有机化学，后面没深入学过', '我教的是零基础学生', '我不是零基础', '我学过有机化学，零基础同学没学过', '完全没学过，但有机化学学过一部分'])('邻科、他人、否定或学过 %s', said => {
    expect(saysNever(said, '有机化学')).toBe(false)
  })
  it.each([['I have never studied organic chemistry', true], ['I’ve never studied it', true], ['I have no background at all', true], ['I am an absolute beginner', true], ['I have never studied inorganic chemistry', false], ['I teach organic chemistry to beginners', false], ['My friend has never learned organic chemistry', false], ['I am not new to organic chemistry', false], ['I am a beginner, but I studied some organic chemistry', false], ['I am a student and I’m new to organic chemistry', true]] as const)('%s', (said, expected) => {
    expect(saysNever(said, 'Organic chemistry')).toBe(expected)
  })
  it('目的栏提到初学者不会改写本人基础，中英文一致', () => {
    const zh = { kind: 'long' as const, topic: '有机化学', locale: 'zh' as const }
    expect(isNewcomer({ ...zh, basics: basics('学过一部分，不成体系', '想给零基础同学讲有机化学') })).toBe(false)
    expect(isNewcomer({ ...zh, basics: basics('听说过一点', '完全没接触过') })).toBe(false)
    expect(isNewcomer({ ...zh, topic: 'Organic chemistry', locale: 'en', basics: [{ question: 'How far do you want to go?', answer: 'Never touched it' }] })).toBe(false)
  })
  it.each([['我从没学过', true], ['我一点基础都没有', true], ['无机化学没学过', false], ['学过一部分，不成体系', false]] as const)('真实标准五问 %s', async (said, fresh) => {
    const h = await create('有机化学')
    await h.ask(choices)
    await loadCourse('a')
    const all = batchOf(getCourse().reply!.view!)!
    for (const value of [said, '想给零基础同学讲有机化学', '三到五个小时', null, null]) await answer(all, value)
    const view = getCourse().reply!.view!
    expect(isNewcomer(view.course)).toBe(fresh)
    expect(view.asking!.questions.map(q => q.question)).toEqual(choices.filter((_, i) => !fresh || i !== 1).map(q => q.question))
  })
})

it('01-020 选书期间说清在等谁，跳过后只报实际留下的三题。已有待答、已有路线各用自己的提示', async () => {
  const h = await create('有机化学', true)
  const before = await h.call('/basics', { answers: basics('完全没接触过') })
  expect(before.phase).toBe('textbooks')
  await expect(h.ask(choices)).rejects.toThrow(/choosing a textbook/)
  await h.call('/textbooks', { choice: 'skip' })
  expect(await h.ask(choices)).toMatchObject({ questionCount: 3 })
  await expect(h.ask(choices)).rejects.toThrow(/still waiting/)
  await loadCourse('a')
  const { asking } = getCourse().reply!.view!
  expect(asking!.questions).toHaveLength(3)
  await h.call('/answers', { roundId: asking!.id, answers: ['工作', null, null] })
  await h.f.use(h.a, 'course_plan', { note: '先认识分子。', lessons: [lesson('乙烷的结构')] })
  await expect(h.ask(choices)).rejects.toThrow(/route already exists/)
})
