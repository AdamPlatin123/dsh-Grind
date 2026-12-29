/** 复习之前看看忘了多少、带着过一遍：分堆怎么算、导师交的题怎么查、接口走一遍、快点慢点、考前那一页。 */
import { describe, expect, it } from 'vitest'

import { readBlocks } from '../src/host/course/gauge.js'
import { COURSE_PREFIX } from '../src/host/course/http.js'
import { API_PREFIX as LECTURE_PREFIX } from '../src/host/lecture/http.js'
import { askBack, firstSteps, minutesOf, nextBlock, paced, placed } from '../src/model/course/gauge.js'
import type { Block } from '../src/model/course/gauge.js'
import { notesMarkdown } from '../src/model/course/notes.js'
import { lessonKey } from '../src/model/course/types.js'
import type { Course, PlanLesson } from '../src/model/course/types.js'
import { BASICS, heard, lesson, planned, quiz, start, TEACH } from './course-flow.js'

const block = (id: string, more: Partial<Block> = {}): Block => ({ id, name: `第 ${id} 块`, question: '第一步做什么？', options: ['对', '错'], right: 0, why: '因为这样', ...more })
const course = (blocks: Block[], more: Partial<Course> = {}): Course => ({ v: 1, sessionId: 'a', kind: 'review', topic: '高数', locale: 'zh', createdAt: '2026-12-28T01:00:00.000Z', rounds: [], lastLesson: 0, gauge: { blocks, ...(more.gauge ?? {}) }, ...more } as Course)
const heaps = (one: Course): string[] => placed(one).map(({ heap }) => heap)

describe('分成几堆', () => {
  it('选对是还记得，选错是有点忘，想不起来是忘光了；靠它的后面几块不问了，也算忘光了', () => {
    const blocks = [block('b1', { said: 0 }), block('b2', { said: 1 }), block('b3', { said: null }), block('b4', { needs: ['b3'] }), block('b5', { needs: ['b4'] }), block('b6', { needs: ['b1'] })]
    expect(heaps(course(blocks))).toEqual(['kept', 'rusty', 'lost', 'lost', 'lost', 'rusty'])
    expect(placed(course(blocks)).map(({ guessed }) => guessed)).toEqual([false, false, false, true, true, false])
    expect(nextBlock(course(blocks))!.id).toBe('b6')
  })

  it('自己挪的算数；不考的不占时间；说了不答的，没答的都按有点忘', () => {
    const blocks = [block('b1', { said: null, moved: 'kept' }), block('b2', { moved: 'out' }), block('b3')]
    expect(heaps(course(blocks))).toEqual(['kept', 'out', 'rusty'])
    expect(minutesOf(placed(course(blocks)))).toBe(8)
    const skipped = { ...course(blocks), gauge: { blocks, skippedAt: 'x' } }
    expect(nextBlock(skipped)).toBeUndefined()
  })

  it('快点就一带而过，慢点就再细一层', () => {
    expect([paced('lost', 'faster'), paced('rusty', 'faster'), paced('kept', 'slower'), paced('rusty', 'slower'), paced('lost', 'slower')]).toEqual(['kept', 'kept', 'rusty', 'lost', 'lost'])
  })

  it('过完三节，下一节开头回头问前面的，忘得多的先问', () => {
    const blocks = ['b1', 'b2', 'b3', 'b4'].map((id) => block(id))
    const walks = (['kept', 'lost', 'rusty', 'rusty'] as const).map((depth, i): PlanLesson => ({ id: `l${i + 1}`, ...lesson('课'), depth, blocks: [`b${i + 1}`] }))
    expect(askBack(walks, 'l3', blocks)).toEqual([])
    expect(askBack(walks, 'l4', blocks).map(({ id }) => id)).toEqual(['b2', 'b3', 'b1'])
  })
})

describe('导师交来的题', () => {
  const sent = { name: '极限', question: '上下都趋于 0，第一步做什么？', options: ['先看能不能换成等价的', '直接代进去', '想不起来了'], answer: '先看能不能换成等价的', why: '直接代是 0/0。' }
  it('他自己写的「想不起来」去掉，由程序加；只能靠前面的块', () => {
    const [one, two] = readBlocks(course([]), { blocks: [{ ...sent, needs: [2, 1] }, { ...sent, name: '求导', needs: [1, 2] }] })
    expect([...one!.options].sort()).toEqual(['先看能不能换成等价的', '直接代进去'].sort())
    expect(one!.options[one!.right]).toBe('先看能不能换成等价的')
    expect(one!.needs).toBeUndefined()
    expect(two!.needs).toEqual(['b1'])
  })
  it('答案不在选项里才退回', () => {
    expect(() => readBlocks(course([]), { blocks: [{ ...sent, answer: '别的' }] })).toThrow('copied exactly')
  })
})

const ask = (name: string, needs?: number[]) => ({ name, question: `${name}：第一步做什么？`, options: ['找等价的', '直接代'], answer: '找等价的', why: '直接代是 0/0。', ...(needs ? { needs } : {}) })
const GAUGE = { blocks: [ask('极限'), ask('求导', [1]), ask('积分'), ask('面积', [3])] }
async function asked() {
  const it = await start('review', undefined, '高数')
  await it.use(it.a, 'course_gauge', GAUGE)
  return it
}
const right = (view: { course: Course }, id: string): number => view.course.gauge!.blocks.find((one) => one.id === id)!.right
const walk = (title: string, depth: string, blocks: string[]) => ({ ...lesson(title), depth, blocks })

describe('走一遍', () => {
  it('开课就先出这几道，不出别的；学习者没答完标准题时先放着', async () => {
    const it = await start('review', undefined, '高数')
    const seen = await it.sees(it.a)
    expect(seen.text).toContain('# GOING OVER IT AGAIN')
    expect(seen.text).toContain('Call course_gauge now')
    await expect(it.use(it.a, 'course_ask', { questions: [{ question: '会求导吗？', options: ['会', '不会'] }] })).rejects.toThrow('call course_gauge instead')
    await it.use(it.a, 'course_gauge', GAUGE)
    expect((await it.sees(it.a)).text).toContain('Stop now and wait')
    const { view } = await it.post('/basics', { answers: BASICS })
    expect(view.phase).toBe('gauging')
  })

  it('答完分堆、挪一块、写上还考什么，点头了导师才排课；漏了哪一块，请他补一次', async () => {
    const it = await asked()
    let { view } = await it.post('/basics', { answers: BASICS })
    await it.post('/gauge/answer', { block: 'b1', choice: null })
    await it.post('/gauge/answer', { block: 'b3', choice: 1 - right(view, 'b3') })
    // 改主意了，回头改也行
    await it.post('/gauge/answer', { block: 'b3', choice: right(view, 'b3') })
    expect((await it.post('/gauge/settle')).status).toBe(409)
    view = (await it.post('/gauge/answer', { block: 'b4', choice: 1 - right(view, 'b4') })).view
    expect(heaps(view.course)).toEqual(['lost', 'lost', 'kept', 'rusty'])
    expect((await it.post('/gauge/move', { block: 'b2', to: 'out' })).status).toBe(200)
    await expect(it.use(it.a, 'course_plan', { note: '排', lessons: [walk('极限', 'lost', ['b1'])] })).rejects.toThrow('memory check')
    view = (await it.post('/gauge/settle', { more: '级数' })).view
    expect(view.phase).toBe('planning')
    const told = it.asked().at(-1)!
    expect(told).toContain('还记得：「积分」。有点忘：「面积」。忘光了：「极限」。不考：「求导」。还要加上：级数。')
    const seen = (await it.sees(it.a)).text
    expect(seen).toContain('- b1 "极限": lost (could not recall the first step)')
    expect(seen).toContain('b2 "求导": not on their exam')
    await expect(it.use(it.a, 'course_plan', { note: '排', lessons: [walk('极限', 'lost', ['b1'])] })).rejects.toThrow('b3 (积分), b4 (面积)')
    await it.use(it.a, 'course_plan', { note: '排', lessons: [walk('极限', 'lost', ['b1'])] })
    expect((await it.post('/plan/confirm', { rev: 1, today: '2026-12-28' })).view.phase).toBe('learning')
  })

  it('定下来就排课，不再插一句要不要找本书；没学过、从头教的照旧问', async () => {
    const it = await start('review', undefined, '高数')
    const open = async (id: string, answer: string) => {
      await it.agent(id)
      const post = async (path: string, body: object = {}) => (await it.call(`${COURSE_PREFIX}${path}`, { sessionId: id, ...body })).body.view as { phase: string }
      await post('/start', { kind: 'review', topic: '高数', locale: 'zh', textbooks: true })
      await post('/basics', { answers: [{ question: '现在是什么感觉？', answer }] })
      return post
    }
    const known = await open('b', '学过一些')
    expect((await known('/gauge/skip')).phase).toBe('planning')
    const fresh = await open('c', '完全没学过')
    expect((await fresh('/way', { way: 'plain' })).phase).toBe('textbooks')
  })

  it('不想看的能跳过；没学过的不看，从头教', async () => {
    const skipped = await asked()
    await skipped.post('/basics', { answers: BASICS })
    expect((await skipped.post('/gauge/skip')).view.phase).toBe('planning')
    expect(skipped.asked().at(-1)).toContain('都按有点忘来讲')
    const fresh = await start('review', undefined, '高数')
    const { view } = await fresh.post('/basics', { answers: [{ question: '现在是什么感觉？', answer: '完全没学过' }] })
    expect(view.phase).not.toBe('gauging')
    await expect(fresh.use(fresh.a, 'course_gauge', GAUGE)).rejects.toThrow('never learned')
  })
})

async function walking(depth = 'lost') {
  const it = await asked()
  await it.post('/basics', { answers: BASICS })
  await it.post('/gauge/skip')
  await it.use(it.a, 'course_plan', { note: '排', lessons: [walk('极限', depth, ['b1', 'b2']), walk('积分', 'rusty', ['b3', 'b4'])] })
  await it.post('/plan/confirm', { rev: 1, today: '2026-12-28' })
  await it.post('/lesson', { lessonId: 'l1' })
  const board = async (path: string, body: object) => it.call(LECTURE_PREFIX + path, { sessionId: lessonKey('a', 'l1'), ...body })
  const hear = async (segmentId: unknown) => expect((await board('/cursor', { cursor: { segmentId, step: 1 } })).status).toBe(200)
  return { ...it, hear, lessonNow: async () => (await it.post('/nudge')).view.lessons[0]! }
}

describe('带着过', () => {
  it('讲完就算过完，不出小测；趁他听，下一节的开头先备上', async () => {
    const it = await walking()
    expect((await it.sees(it.a)).text).toContain('Go over it as "lost"')
    const { part } = await it.use(it.a, 'whiteboard_teach', { ...TEACH, lesson: 'l1' })
    expect((await it.sees(it.a)).text).toContain('it has no quiz')
    it.a.followup.mockClear(); it.a.steer.mockClear()
    await it.hear(part)
    expect(it.asked().at(-1)).toContain('第 2 节「积分」')
    expect(await it.lessonNow()).toMatchObject({ taught: true, done: true })
  })

  it('点了「来一道」才出，一道就够；别的课还是至少两道', async () => {
    const it = await walking()
    const { part } = await it.use(it.a, 'whiteboard_teach', { ...TEACH, lesson: 'l1' })
    await it.hear(part)
    await it.post('/quiz', { lessonId: 'l1' })
    expect(it.asked().at(-1)).toContain('再出一道让我自己做')
    await it.use(it.a, 'course_quiz', { ...quiz('l1'), questions: quiz('l1').questions.slice(0, 1) })
    expect((await it.lessonNow()).quiz!.items).toHaveLength(1)
    const other = await planned()
    await heard(other, 'l1')
    await expect(other.use(other.a, 'course_quiz', { ...quiz('l1'), questions: quiz('l1').questions.slice(0, 1) })).rejects.toThrow('at least 2')
  })

  it('说慢点：这一节往细里讲。说快点：后面没听的作废，只请导师写一段收尾', async () => {
    const it = await walking('rusty')
    const first = await it.use(it.a, 'whiteboard_teach', { ...TEACH, lesson: 'l1', last: false })
    await it.use(it.a, 'whiteboard_teach', { ...TEACH, lesson: 'l1', title: '再讲', steps: [{ say: '再看一遍。' }], last: false })
    await it.hear(first.part)
    expect((await it.post('/gauge/pace', { lessonId: 'l1', to: 'slower' })).view.lessons[0]!).toMatchObject({ depth: 'rusty', pace: 'lost' })
    it.a.followup.mockClear(); it.a.steer.mockClear()
    const { view } = await it.post('/gauge/pace', { lessonId: 'l1', to: 'faster' })
    // 课表上写的还是当时那一堆，讲的时候照新的
    expect(view.lessons[0]!).toMatchObject({ depth: 'rusty', pace: 'kept' })
    expect((await it.sees(it.a)).text).toContain('Go over it as "kept" (see GOING OVER IT AGAIN); it was planned as "rusty", and the learner asked to go faster.')
    expect(it.asked().at(-1)).toContain('一段收尾')
    const { segments } = (await it.call(`${LECTURE_PREFIX}/state?sessionId=${lessonKey('a', 'l1')}`)).body.view as { segments: { title: string; dropped?: boolean }[] }
    expect(segments.map(({ title, dropped }) => [title, dropped])).toEqual([['极限', undefined], ['再讲', true]])
  })
})

describe('考前那一页', () => {
  it('过完了的才写上：第一步做什么、为什么、当时选成了什么；存成文件也带着', () => {
    const blocks = [block('b1', { said: 1 }), block('b2', { said: 0 }), block('b3')]
    const lessons = [{ done: true, blocks: ['b2', 'b1'] }, { done: false, blocks: ['b3'] }]
    const steps = firstSteps({ course: course(blocks), lessons } as never)
    expect(steps.map(({ name, step, mixed }) => [name, step, mixed])).toEqual([['第 b2 块', '对', undefined], ['第 b1 块', '对', '错']])
    expect(notesMarkdown('高数', [], 'zh', '2026-12-28', steps)).toContain('## 考前这一页\n\n- **第 b2 块**\n  - 第一步做什么？\n  - 第一步：对\n  - 因为这样\n- **第 b1 块**')
  })
})
