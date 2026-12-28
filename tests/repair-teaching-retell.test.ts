/** U04、01-005　未标与导师已指出的错误分开计。 */
import { describe, expect, it } from 'vitest'

import { COURSE_PREFIX } from '../src/host/course/http.js'
import { API_PREFIX } from '../src/host/lecture/http.js'
import { lessonKey } from '../src/model/course/types.js'
import { countHeard, gapsOf, lastHeard } from '../src/model/lecture/retell.js'
import type { LectureView } from '../src/model/lecture/types.js'
import { planned, TEACH } from './course-flow.js'

const sessionId = lessonKey('a', 'l1')
const lines = [{ text: '一字节有八个比特。' }, { text: '三字节有十一个比特。' }]
const first = { line: 1, heard: 'right' }
const complete = [first, { line: 2, quote: '十一个', heard: 'wrong', note: '得把三个八相加，三乘八是二十四。', show: { target: 'n', snippet: '八个比特' } }]
async function setup() {
  const f = await planned()
  await f.post('/lesson', { lessonId: 'l1' })
  await f.use(f.a, 'whiteboard_teach', { ...TEACH, steps: [
    { say: '一字节有八个比特。', do: { type: 'write', id: 'n', text: '八个比特是一字节' } },
    { say: '要找三组就算三次。' },
  ] })
  const board = async () => (await f.call(API_PREFIX + '/state?sessionId=' + sessionId)).body.view as unknown as LectureView
  await f.call(API_PREFIX + '/cursor', { sessionId, cursor: { segmentId: 's1', step: 1 } })
  const tell = (text = lines) => f.call(API_PREFIX + '/retell', { sessionId, lines: text })
  expect((await tell()).status).toBe(200)
  const submit = (marks: unknown[], say = '对照每组的比特数。') => f.use(f.a, 'whiteboard_listen', { marks, say })
  const notes = async () => (await f.call(COURSE_PREFIX + '/notes?sessionId=a')).body.markdown
  const listening = async () => (await f.sees(f.a)).names.includes('whiteboard_listen')
  return { f, board, tell, submit, notes, listening }
}

describe('Z03　原话保留，只有核对过的内容才给肯定', () => {
  it.each([false, true])('漏行或只标名词，第三次保留可用标注（短语 %s）', async partial => {
    const { f, board, tell, submit, notes, listening } = await setup()
    const marks = partial ? [first, { line: 2, quote: '三字节', heard: 'right' }] : [first]
    for (let n = 0; n < 2; n++) await expect(submit(marks)).rejects.toThrow(/line 2/)
    expect(await submit(marks, '全都讲对了。')).toMatchObject({ ok: true, right: 1, left: 1, unreviewed: [2] })
    expect(await listening()).toBe(false)
    const last = lastHeard((await board()).lecture)!
    expect(last.lines).toEqual(lines)
    expect(last.back.say).not.toContain('全都讲对了')
    expect(countHeard(last)).toMatchObject({ right: 1, left: 1 })
    expect(gapsOf(last)).toEqual([])
    expect((await f.post('/nudge')).view.lessons[0]!.pauses).toEqual([])
    expect(await notes()).toContain('三字节有十一个比特。')
    expect(await notes()).toContain('未核对')
    expect(await notes()).not.toContain('~~十一个~~')
    await tell([lines[0]!, { text: '三字节有二十四个比特。' }])
    expect(await submit([first, { line: 2, heard: 'right' }])).toMatchObject({ round: 2, right: 2, left: 0 })
    expect(await notes()).not.toContain('未核对')
    expect((await board()).lecture.retells?.[0]?.lines).toEqual(lines)
  })
  it.each([false, true])('完整标注或改正再交（重交 %s）', async retry => {
    const { board, submit, notes } = await setup()
    if (retry) await expect(submit([first])).rejects.toThrow(/line 2/)
    expect(await submit(complete)).toMatchObject({ right: 1, left: 1 })
    expect(gapsOf(lastHeard((await board()).lecture)!)).toHaveLength(1)
    const text = await notes()
    expect(text).toContain('三字节有~~十一个~~比特。')
    expect(text).toContain('得把三个八相加')
    expect(text).not.toContain('未核对')
  })
  it('全无效一直不收，下一次给齐能交', async () => {
    const { submit, listening } = await setup()
    for (let n = 0; n < 3; n++) await expect(submit([{ line: 3, heard: 'right' }])).rejects.toThrow(/there is no line 3/)
    expect(await listening()).toBe(true)
    expect(await submit(complete)).toMatchObject({ right: 1, left: 1 })
  })
  it('只差标点时整句仍算已核对', async () => {
    const { submit } = await setup()
    await expect(submit([{ ...first, quote: '一字节有八个比特' }, complete[1]])).resolves.toMatchObject({ right: 1, left: 1 })
  })
})
