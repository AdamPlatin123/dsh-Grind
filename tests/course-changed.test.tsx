// @vitest-environment jsdom
/** 导师改完路线，写明和刚才比差在哪。真实组件配假的接口。 */
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { differenceOf } from '../src/client/course/changed.js'
import { CourseBoard } from '../src/client/course/index.js'
import { getCourse, loadCourse, resetCourseForTests } from '../src/client/course/state.js'
import { setLocale } from '../src/client/text.js'
import { courseView } from '../src/model/course/guide.js'
import type { Course, LessonView, PlanLesson } from '../src/model/course/types.js'

const at = '2026-12-24T01:00:00.000Z'
const lesson = (id: string, title: string, day = 1, more: Partial<PlanLesson> = {}): PlanLesson => ({ id, kind: 'lesson', title, goal: `会做${title}`, points: ['要点一'], minutes: 20, day, ...more })
const courseOf = (sessionId: string, lessons: PlanLesson[]): Course => ({ v: 1, sessionId, kind: 'long', topic: '统计', locale: 'zh', createdAt: at, basics: [], rounds: [{ id: 'r-1', askedAt: at, questions: [{ question: '学过吗？', options: ['学过', '没有'] }], answers: [null], answeredAt: at }], confirmedAt: at, startOn: '2026-12-24', lastLesson: lessons.length, plan: { rev: 1, note: '先打底子', by: 'tutor', lessons } })
const START = [lesson('l1', '平均数', 1), lesson('l2', '抽样', 2), lesson('l3', '假设检验', 3), lesson('l4', '回归', 4)]

let courses: Record<string, Course>
let running: boolean
let posts: { path: string; body: Record<string, unknown> }[]
let box: HTMLElement
let unmount: () => void

const line = (): string | undefined => box.querySelector('[data-dt2-changed]')?.textContent ?? undefined
const fresh = (): string[] => [...box.querySelectorAll('.dt2-new')].map((tag) => tag.closest('.dt2-line')!.querySelector('b')!.textContent!)
const load = (id = 'a'): Promise<void> => act(async () => { await loadCourse(id) })
/** 换一版路线，像导师或学习者交上来那样。 */
const put = (lessons: PlanLesson[], { by = 'tutor' as 'tutor' | 'learner', busy = false, id = 'a' } = {}): Promise<void> => {
  const course = courses[id]!
  courses[id] = { ...course, plan: { ...course.plan!, rev: course.plan!.rev + 1, note: '日子换过了', by, lessons } }
  running = busy
  return load(id)
}
const press = (selector: string): Promise<void> => act(async () => { const el = box.querySelector<HTMLElement>(selector); if (!el) throw new Error(`没有 ${selector}`); el.click() })
const type = (selector: string, text: string): Promise<void> => act(async () => {
  const field = box.querySelector(selector)!
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(field) as object, 'value')!.set!.call(field, text)
  field.dispatchEvent(new Event('input', { bubbles: true }))
})

beforeEach(async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  courses = { a: courseOf('a', START), b: courseOf('b', [lesson('l1', '唐诗'), lesson('l2', '宋词', 2)]) }
  running = false; posts = []
  setLocale('zh'); resetCourseForTests(); localStorage.clear()
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const { pathname, searchParams } = new URL(url, 'http://localhost')
    const body = init?.method === 'POST' ? JSON.parse(String(init.body)) as Record<string, unknown> : {}
    if (init?.method === 'POST') posts.push({ path: pathname.replace('/diagnostic-tutor/course', ''), body })
    const course = courses[String(body.sessionId ?? searchParams.get('sessionId'))]!
    return { ok: true, status: 200, json: async () => ({ ok: true, view: courseView({ course, quizzes: [], lectureOf: () => undefined }), tutorRunning: running }) }
  })
  box = document.body.appendChild(document.createElement('div'))
  const root = createRoot(box)
  unmount = () => { root.unmount(); box.remove() }
  await act(async () => { root.render(<CourseBoard sessionId="a" onHome={() => {}} />) })
})
afterEach(async () => { await act(async () => { unmount() }); vi.unstubAllGlobals() })

describe('和刚才比', () => {
  it('刚打开不写；只换了日子，只说几节换了日子，不标成新加的', async () => {
    expect(line()).toBeUndefined()
    await put([START[0]!, lesson('l5', '抽样', 3), lesson('l6', '假设检验', 4), lesson('l7', '回归', 5)])
    expect(line()).toBe('和刚才比：3 节换了日子。')
    expect(fresh()).toEqual([])
    // 就在路线说明的下面
    expect(box.querySelector('.dt2-route-note')!.nextElementSibling).toBe(box.querySelector('[data-dt2-changed]'))
    expect(box.querySelector('.dt2-route-note')!.textContent).toContain('日子换过了')
  })
  it('少了一节，写出是哪一节', async () => {
    await put([START[0]!, lesson('l5', '抽样', 2), lesson('l6', '回归', 4)])
    expect(line()).toBe('和刚才比：少了「假设检验」。')
  })
  it('少一节、多两节、换了日子，连成一句；多出来的标「新加的」', async () => {
    await put([START[0]!, lesson('l5', '抽样', 3), lesson('l6', '置信区间', 4), lesson('l7', '功效', 4), lesson('l8', '回归', 5)])
    expect(line()).toBe('和刚才比：少了「假设检验」，多了 2 节，2 节换了日子。')
    expect(fresh()).toEqual(['置信区间', '功效'])
  })
  it('重排时多了一节，别的只是往后挪', async () => {
    await put([START[0]!, lesson('l5', '抽样', 2), lesson('l6', '置信区间', 3), lesson('l7', '假设检验', 4), lesson('l8', '回归', 5)])
    expect(line()).toBe('和刚才比：多了 1 节，2 节换了日子。')
    expect(fresh()).toEqual(['置信区间'])
  })
  it('少了超过 3 节：先写 3 节，点开看全，还能收起', async () => {
    await put(Array.from({ length: 5 }, (_, i) => lesson(`l${i + 5}`, `旧课${i + 1}`, i + 1)))
    await put([lesson('l10', '新课', 1)])
    expect(line()).toBe('和刚才比：少了「旧课1」「旧课2」「旧课3」等 5 节，多了 1 节。看全')
    await press('[data-dt2-changed] button')
    expect(box.querySelector('[data-dt2-changed] button')!.getAttribute('aria-expanded')).toBe('true')
    expect(line()).toBe('和刚才比：少了「旧课1」「旧课2」「旧课3」「旧课4」「旧课5」，多了 1 节。收起')
    await press('[data-dt2-changed] button')
    expect(line()).toContain('等 5 节')
  })
  it('改了课名：照实算少一节、多一节', async () => {
    await put([START[0]!, START[1]!, lesson('l5', '显著性检验', 3), START[3]!])
    expect(line()).toBe('和刚才比：少了「假设检验」，多了 1 节。')
  })
  it('编号没变只改了名字的，不算少也不算多；换过编号但什么都没变，不写', async () => {
    await put(START.map((one) => (one.id === 'l3' ? { ...one, title: '显著性检验' } : one)))
    expect(line()).toBeUndefined()
    await put([START[0]!, lesson('l5', '抽样', 2), lesson('l6', '显著性检验', 3), lesson('l7', '回归', 4)])
    expect(line()).toBeUndefined()
  })
  it('两节同名：照先后一个对一个；课和测试同名不混', () => {
    const views = (...list: PlanLesson[]): LessonView[] => courseView({ course: courseOf('a', list), quizzes: [], lectureOf: () => undefined }).lessons
    const twice = views(lesson('l1', '练习', 1), lesson('l2', '练习', 3), lesson('l3', '回归', 4))
    const kept = differenceOf(twice, views(lesson('l4', '练习', 1), lesson('l5', '练习', 5), lesson('l6', '回归', 4)))
    expect([kept.gone.length, kept.added.size, kept.moved]).toEqual([0, 0, 1])
    const fewer = differenceOf(twice, views(lesson('l4', '练习', 1), lesson('l6', '回归', 4)))
    expect([fewer.gone.map(({ id }) => id), fewer.added.size, fewer.moved]).toEqual([['l2'], 0, 0])
    const test = differenceOf(twice, views(lesson('l4', '练习', 1), lesson('l5', '练习', 3, { kind: 'test' }), lesson('l6', '回归', 4)))
    expect([test.gone.map(({ id }) => id), [...test.added]]).toEqual([['l2'], ['l5']])
  })
})

describe('什么时候写', () => {
  it('只是加课：标「新加的」就够了，后面的日子往后挪也不另写一行', async () => {
    await put([START[0]!, lesson('l5', '中位数', 2), ...START.slice(1).map((one) => ({ ...one, day: one.day + 1 }))])
    expect(line()).toBeUndefined()
    expect(fresh()).toEqual(['中位数'])
  })
  it('点「加课」加的也一样，不重复显示', async () => {
    running = true
    await press('.dt2-more-end [data-dt2-more-way]')
    expect(posts.at(-1)!.path).toBe('/plan/ask')
    await put([...START, lesson('l5', '贝叶斯', 5)])
    expect(line()).toBeUndefined()
    expect(fresh()).toEqual(['贝叶斯'])
  })
  it('重排多出了课，「学细一点」照样点得开', async () => {
    const inUnit = (one: PlanLesson, unit: string): PlanLesson => ({ ...one, unit })
    await put([inUnit(START[0]!, '描述'), inUnit(lesson('l5', '抽样', 2), '推断'), inUnit(lesson('l6', '置信区间', 3), '推断')])
    expect(fresh()).toEqual(['置信区间'])
    await press('[data-dt2-more="推断"]')
    expect(box.querySelector('[data-dt2-more-in="推断"]')).not.toBeNull()
    expect(line()).toContain('少了')
  })
  it('再请导师改，先收起上一次的；改好了只跟这一次之前比', async () => {
    await put([START[0]!, lesson('l5', '抽样', 2), lesson('l6', '回归', 4)])
    expect(line()).toContain('假设检验')
    await type('.dt2-route-foot textarea, .dt2-route-foot input', '第 2 天没空')
    running = true
    await press('.dt2-route-foot button[type="submit"]')
    expect(posts.at(-1)).toMatchObject({ path: '/plan/ask', body: { request: '第 2 天没空' } })
    expect(line()).toBeUndefined()
    await put([START[0]!, lesson('l7', '抽样', 3), lesson('l8', '回归', 4)])
    expect(line()).toBe('和刚才比：1 节换了日子。')
  })
  it('导师一口气交了两版：跟改之前比，不跟中间那一版比；停下以后再改，才从新的算起', async () => {
    await put([START[0]!, lesson('l5', '回归', 4)], { busy: true })
    expect(line()).toBe('和刚才比：少了「抽样」「假设检验」。')
    await put([START[0]!, lesson('l6', '抽样', 2), lesson('l7', '假设检验', 3), lesson('l8', '回归', 5)], { busy: true })
    expect(line()).toBe('和刚才比：1 节换了日子。')
    running = false
    await load()
    expect(line()).toBe('和刚才比：1 节换了日子。')
    await put([START[0]!, lesson('l9', '抽样', 2), lesson('l10', '回归', 5)])
    expect(line()).toBe('和刚才比：少了「假设检验」。')
  })
  it('学习者自己改的不用说给他听；他一改，上一次的也收起来', async () => {
    await put([START[0]!, START[1]!, START[3]!], { by: 'learner' })
    expect(line()).toBeUndefined()
    await put([START[0]!, lesson('l5', '抽样', 5)])
    expect(line()).toContain('少了「回归」')
    await put([START[0]!], { by: 'learner' })
    expect(line()).toBeUndefined()
  })
  it('切到别的课不串，切回来也不留着', async () => {
    await put([START[0]!, lesson('l5', '抽样', 2), lesson('l6', '回归', 4)])
    expect(line()).toContain('假设检验')
    await load('b')
    expect(getCourse()).toMatchObject({ sessionId: 'b', changed: null })
    await put([lesson('l1', '唐诗'), lesson('l3', '宋词', 3)], { id: 'b' })
    expect(getCourse().changed!.from.map(({ title }) => title)).toEqual(['唐诗', '宋词'])
    await load('a')
    expect(getCourse().changed).toBeNull()
    expect(line()).toBeUndefined()
  })
  it('英文界面用英文写', async () => {
    await act(async () => { setLocale('en') })
    await put([START[0]!, lesson('l5', '抽样', 3), lesson('l6', '置信区间', 4)])
    expect(line()).toBe('Compared with before: “假设检验”, “回归” removed, 1 added, 1 moved to another day.')
  })
})
