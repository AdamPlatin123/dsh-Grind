/** B01、B02　学生按纯测试的补讲按钮。把客户端请求接到离线课程接口。 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import { askAbout, getCourse, loadCourse, makeUp, openLesson, questionSent, resetCourseForTests, showRoute } from '../src/client/course/state.js'
import { API_PREFIX } from '../src/host/lecture/http.js'
import { lessonKey } from '../src/model/course/types.js'
import { BASICS, lesson, QUESTIONS, start, TEACH } from './course-flow.js'

const text = '请补讲字节换成比特，五道题我都把字节数直接当比特数。'
const questions = [1, 2, 3, 4, 5].map(n => ({ question: n + ' B 等于多少 bit？', options: [n + ' bit', 8 * n + ' bit', 10 * n + ' bit'], answer: 8 * n + ' bit', point: 1, why: '一字节含八个比特，所以比特数是字节数的八倍。' }))
afterEach(() => { resetCourseForTests(); vi.unstubAllGlobals() })

async function setup(kind: 'test' | 'lesson', ready = false) {
  const f = await start('review', undefined, '计算机网络')
  await f.use(f.a, 'course_ask', QUESTIONS)
  const first = await f.post('/basics', { answers: BASICS })
  await f.post('/answers', { roundId: first.view.asking!.id, answers: ['求导', null] })
  const lessons = [{ ...lesson('单位换算', 1, kind), points: ['一字节有多少比特'] }, { ...lesson('排队时延', 2), points: ['分组到达时间'] }]
  await f.use(f.a, 'course_plan', { note: '先换算。', lessons })
  await f.post('/plan/confirm', { rev: 1, today: '2026-12-24' })
  await f.post('/lesson', { lessonId: 'l1' })
  const play = async (id: string) => {
    const result = await f.use(f.a, 'whiteboard_teach', { ...TEACH, lesson: id })
    expect((await f.call(API_PREFIX + '/cursor', { sessionId: lessonKey('a', id), cursor: { segmentId: result.part, step: 1 } })).status).toBe(200)
  }
  if (ready && kind === 'lesson') await play('l1')
  await f.use(f.a, 'course_quiz', { lesson: 'l1', questions })
  const paper = (await f.post('/lesson', { lessonId: 'l1' })).view.lessons[0]!.quiz!
  for (const [index, item] of paper.items.entries()) {
    const choice = item.options.indexOf((index + 1) + ' bit')
    expect((await f.post('/quiz/answer', { lessonId: 'l1', no: 1, index, choice })).status).toBe(200)
  }
  if (ready && kind === 'test') { await f.post('/lesson', { lessonId: 'l2' }); await play('l2') }
  const posts: string[] = []
  let offline = false
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const payload = init?.body ? JSON.parse(String(init.body)) : undefined
    if (payload) posts.push(url)
    if (offline && url.endsWith('/ask')) return { ok: true, json: async () => ({ ok: true, prompted: false, view: getCourse().reply?.view }) }
    const { status, body } = await f.call(url, payload)
    return { ok: status === 200, status, json: async () => body }
  })
  await loadCourse('a')
  const [source, next] = getCourse().reply!.view!.lessons
  expect(source?.marks[0]!.again).toBeDefined()
  await openLesson(source!, 'quiz')
  posts.length = 0
  f.a.steer.mockClear()
  f.a.followup.mockClear()
  return { ...f, source: source!, next: next!, posts, play, setOffline: (value: boolean) => { offline = value } }
}

describe('01-012　补讲不会留给下一节代发', () => {
  it.each([false, true])('0/5 后直接打开或先回目录。下一节已有播放记录 %s', async ready => {
    const f = await setup('test', ready)
    const route = await makeUp(f.source, 1, text)
    expect(f.asked()).toHaveLength(1)
    expect(route).toBe('chat')
    expect(f.asked()[0]).toContain('单位换算')
    expect(f.asked()[0]).toContain('第 1 个知识点')
    expect(f.asked()[0]).toContain(text)
    expect(getCourse()).toMatchObject({ question: null, point: null })
    if (ready) showRoute()
    await openLesson(f.next)
    if (!ready) await f.play('l2')
    expect(getCourse()).toMatchObject({ lesson: 'l2', question: null, point: null })
    expect(f.posts.filter(path => path.endsWith('/ask'))).toHaveLength(1)
    expect(f.asked().filter(one => one.includes(text))).toHaveLength(1)
    expect(f.posts.filter(path => path.endsWith('/question'))).toHaveLength(0)
  })
  it('无游标普通课也走对话，失败有提示，学生再点才重发', async () => {
    const f = await setup('lesson')
    f.setOffline(true)
    const failed = await makeUp(f.source, 1, text)
    expect(getCourse()).toMatchObject({ question: null, point: null, error: 'failed' })
    expect(failed).toBeNull()
    f.setOffline(false)
    const route = await makeUp(f.source, 1, text)
    expect(f.asked()).toHaveLength(1)
    expect(route).toBe('chat')
    expect(await askAbout(f.source, text)).toBe('chat')
    expect(f.asked()).toHaveLength(2)
  })
  it('迟到的回执只能清自己发出的原题，不能清另一门课、另一节、另一问或另一点', async () => {
    const f = await setup('lesson', true)
    expect(await makeUp(f.source, 1, text)).toBe('board')
    questionSent('b', 'l1', text, 1)
    questionSent('a', 'l2', text, 1)
    questionSent('a', 'l1', '别的问题', 1)
    questionSent('a', 'l1', text, 2)
    expect(getCourse()).toMatchObject({ question: text, point: 1 })
    questionSent('a', 'l1', text, 1)
    expect(getCourse()).toMatchObject({ question: null, point: null })
  })
  it('有游标的普通课留在原白板，尚未发送时换课也不会移交原问题', async () => {
    const f = await setup('lesson', true)
    const route = await makeUp(f.source, 1, text)
    expect(getCourse()).toMatchObject({ lesson: 'l1', tab: 'board', question: text, point: 1 })
    await openLesson(f.next)
    expect(getCourse()).toMatchObject({ lesson: 'l2', question: null, point: null })
    expect(f.posts.some(path => path.endsWith('/ask'))).toBe(false)
    expect(route).toBe('board')
  })
})
