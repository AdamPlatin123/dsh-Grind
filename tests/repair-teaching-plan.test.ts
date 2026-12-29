/** U16　课程排课入口，使用临时目录、离线工具和真实 HTTP。 */
import { describe, expect, it } from 'vitest'
import { COURSE_PREFIX } from '../src/host/course/http.js'
import type { CourseView } from '../src/model/course/types.js'
import { lesson, QUESTIONS, start } from './course-flow.js'

const basics = (level = '学过一部分，不成体系', time = '三到五个小时') => [
  { question: '你现在的基础是？', answer: level }, { question: '想学到什么地步？', answer: '动手解决问题' }, { question: '每周能花多少时间？', answer: time },
]
const first = { note: '先做一个例子。', lessons: [lesson('高斯消元')] }
const exam = (when = '明天', footing = '没学过，第一次接触') => [
  { question: '什么时候考？', answer: when }, { question: '现在是什么感觉？', answer: footing }, { question: '想考到什么程度？', answer: '及格就行' },
]

async function begin(kind: 'long' | 'review' = 'long') {
  const h = await start(kind, undefined, '消元')
  const plan = (args: object = first) => h.use(h.a, 'course_plan', args)
  const ask = () => h.use(h.a, 'course_ask', QUESTIONS)
  const read = async () => (await h.call(COURSE_PREFIX + '/state?sessionId=a')).body.view as CourseView
  const prompt = async () => (await h.sees(h.a)).text.split('[Course State]\n').at(-1)!
  return { ...h, plan, ask, read, prompt }
}

describe('01-019　未摸底不能静默出路线', () => {
  it('N7 非新手只答标准题，排课前要问过或有学生主动略过记录', async () => {
    const f = await begin()
    const initial = await f.post('/basics', { answers: basics() })
    expect(initial.view.phase).toBe('asking')
    expect(await f.prompt()).toContain('course_ask')
    for (const _ of [1, 2]) await expect(f.plan()).rejects.toThrow(/course_ask/)
    expect((await f.read()).course.plan).toBeUndefined()
    const skipped = await f.post('/intake/skip')
    expect(skipped.status).toBe(200)
    expect(skipped.view.phase).toBe('planning')
    expect(skipped.view.course.intakeSkippedAt).toBeTruthy()
    expect(skipped.view.course.rounds).toHaveLength(0)
    expect(await f.prompt()).toContain('skipped the remaining intake')
    await expect(f.ask()).rejects.toThrow(/skipped/)
    expect(await f.plan()).toMatchObject({ ok: true, rev: 1 })
    const saved = await f.read()
    expect(saved.phase).toBe('draft')
    expect(saved.course.confirmedAt).toBeUndefined()
    expect((await f.post('/intake/skip')).status).toBe(409)
  })
  it('错轮次、过早、漏传轮次和过长数组无效。学生跳过余题保留已答内容', async () => {
    const f = await begin()
    expect((await f.post('/intake/skip')).status).toBe(409)
    await f.ask()
    const { view } = await f.post('/basics', { answers: basics() })
    const roundId = view.asking!.id
    await expect(f.plan()).rejects.toThrow(/not finished/)
    expect((await f.post('/intake/skip')).status).toBe(409)
    expect((await f.post('/intake/skip', { roundId: 'other' })).status).toBe(409)
    expect((await f.post('/intake/skip', { roundId, answers: ['求导', null, null] })).status).toBe(400)
    const skipped = await f.post('/intake/skip', { roundId, answers: ['求导'] })
    expect(skipped.status).toBe(200)
    expect(skipped.view.course.rounds[0]).toMatchObject({ answers: ['求导', null], skippedFrom: 1 })
    const prompt = await f.prompt()
    expect(prompt).toContain('下面哪一步你能自己做完？ → 求导')
    expect(prompt).not.toContain('最怕哪种题？ →')
    expect((await f.post('/answers', { roundId, answers: ['求极限', null] })).status).toBe(409)
    expect(await f.plan()).toMatchObject({ rev: 1 })
  })
  it('仍可交一份全部请导师决定的摸底答卷', async () => {
    const f = await begin()
    await f.ask()
    const { view } = await f.post('/basics', { answers: basics() })
    const skipped = await f.post('/answers', { roundId: view.asking!.id, answers: [null, null] })
    expect(skipped.view.phase).toBe('planning')
    expect(await f.plan()).toMatchObject({ ok: true })
  })
})

describe('01-019　新手先学第一步', () => {
  it('N5 无卷明天考试，第一天纯测试第三天才讲课不能反复交成草稿。改为今天先讲才能进入确认', async () => {
    const f = await begin('review')
    await f.post('/basics', { answers: exam() })
    const invalid = { note: '试卷与讲解', lessons: [lesson('消元测试', 1, 'test'), lesson('高斯消元', 3)] }
    for (const _ of [1, 2]) await expect(f.plan(invalid)).rejects.toThrow(/day 1.*prerequisite.*worked example.*independent.*day 3/i)
    expect((await f.read()).phase).toBe('planning')
    expect(await f.plan({ note: '先问倍数，再示范，最后独立做一道。', lessons: [lesson('高斯消元', 1), lesson('消元测试', 1, 'test')] })).toMatchObject({ ok: true, rev: 1 })
    expect((await f.read()).phase).toBe('draft')
  })
  it('N6 高斯消元首课四点原样再投不通过。按实际开课日排序，拆分后可继续', async () => {
    const f = await begin()
    await f.post('/basics', { answers: basics('完全没接触过') })
    const heavy = { ...lesson('高斯消元'), points: ['倍数', '减法', '回代', '检验'] }
    const short = lesson('方程')
    for (const list of [[heavy], [heavy], [lesson('方程', 2), heavy]]) {
      await expect(f.plan({ note: '首节四点', lessons: list })).rejects.toThrow(/4 points are too many/)
      expect((await f.read()).phase).toBe('planning')
    }
    expect(await f.plan({ note: '拆开', lessons: [short, { ...heavy, day: 2 }] })).toMatchObject({ ok: true, rev: 1 })
  })
})

describe('U16 草稿按真实分钟和排课日估时', () => {
  const long = Array.from({ length: 42 }, (_, i) => ({
    ...lesson('消元练习' + (i + 1), Math.floor(i / 11) * 7 + i % 6 + 1), minutes: 6, unit: '消元第' + (Math.floor(i / 7) + 1) + '组',
  }))
  it('42 节，每节 6 分钟。单节不能写成 0.1 分钟。确认后重开，时长、周次和进度原样保留', async () => {
    const f = await begin()
    await f.ask()
    const { view } = await f.post('/basics', { answers: basics() })
    await f.post('/answers', { roundId: view.asking!.id, answers: ['求导', null] })
    await expect(f.plan({ note: '每节六秒', lessons: long.map(l => ({ ...l, minutes: 0.1 })) })).rejects.toThrow(/minutes/)
    const result = await f.plan({ note: '先学基础', lessons: long })
    expect(result).toMatchObject({ lessonCount: 42, totalMinutes: 252 })
    expect(result.timing).toMatch(/180–300 min.*week 1 has 66 min/)
    const before = await f.read()
    expect(before.schedule).toEqual({ totalMinutes: 252, weekly: { low: 180, high: 300, minutes: [66, 66, 66, 54] } })
    expect(before.phase).toBe('draft')
    expect((await f.prompt())).toContain('week 1 has 66 min')
    expect((await f.post('/plan/confirm', { rev: 1, today: '2026-12-24' })).status).toBe(200)
    const again = await start('long', f.root)
    const old = (await again.call(COURSE_PREFIX + '/state?sessionId=a')).body.view as CourseView
    expect(old.course.plan).toEqual(before.course.plan)
    expect(old.schedule).toEqual(before.schedule)
    expect(old.phase).toBe('learning')
  })
  it.each(['每周 3～5 小时', '3–5 hours', 'Three to five hours', '3 - 5 小时', '180 至 300 分钟'])('目标 %s，保留空周并分别检查超时与不足', async time => {
    const f = await begin()
    await f.post('/basics', { answers: basics('完全没接触过', time) })
    const lessons = [1, 2, 3, 4, 15].map((day, i) => ({ ...lesson('消元' + i, day), minutes: i === 4 ? 60 : 90, unit: '消元' }))
    const result = await f.plan({ note: '分周练习', lessons })
    expect(result.timing).toContain('week 1 has 360 min')
    expect(result.timing).toContain('week 2 has 0 min')
    expect((await f.read()).schedule?.weekly).toEqual({ low: 180, high: 300, minutes: [360, 0, 60] })
  })
  it('边界刚好达标、含糊时间和日程未知都不报错', async () => {
    for (const time of ['三到五个小时', '想尽量多学', '3 小时或者 5 小时，看工作']) {
      const f = await begin()
      await f.post('/basics', { answers: basics('完全没接触过', time) })
      const result = await f.plan({ note: '分周练习', lessons: [1, 4, 8, 10].map(day => ({ ...lesson('消元' + day, day), minutes: 90 })) })
      expect(result.timing).toBeUndefined()
      expect(!!(await f.read()).schedule?.weekly).toBe(time === '三到五个小时')
    }
  })
  it.each(['这周内', '还有一两周', '明天或者下周', '还早，先复习起来'])('不臆测考试日期 %s', async when => {
    const f = await begin('review')
    await f.post('/basics', { answers: exam(when) })
    const result = await f.plan({ note: '安排', lessons: [lesson('消元', 1), lesson('模拟考', 3, 'test')] })
    expect(result.timing).toBeUndefined()
    expect((await f.read()).schedule?.exam).toBeUndefined()
  })
  it('早已有基础可先测。明天考的晚课显示冲突，编辑移到今天后消失', async () => {
    const f = await begin('review')
    await f.post('/basics', { answers: exam('明天', '学过，大部分忘光了') })
    await f.post('/gauge/skip')
    const lessons = [lesson('消元测试', 1, 'test'), lesson('消元', 3)]
    // 没写带多深，先退一次；再交一样的就收下
    await expect(f.plan({ note: '摸底再讲解', lessons })).rejects.toThrow('how deep it goes')
    const result = await f.plan({ note: '摸底再讲解', lessons })
    expect(result.timing).toMatch(/Exam on day 2.*day 3/)
    expect((await f.read()).schedule?.exam).toMatchObject({ day: 2, late: 1, lastDay: 3, fresh: false })
    const edited = await f.post('/plan/edit', { rev: 1, lessons: lessons.map(l => ({ ...l, day: 1 })) })
    expect(edited.view.schedule?.exam?.late).toBe(0)
    expect(edited.view.phase).toBe('draft')
    expect((await f.post('/plan/confirm', { rev: 2, today: '2026-12-24' })).view.schedule?.exam).toBeUndefined()
  })
})
