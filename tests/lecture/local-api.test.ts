import { expect, it } from 'vitest'

import { localApi } from '../../src/client/lecture/local-api.js'
import { sharedApi } from '../../src/client/share/api.js'
import type { LectureView, SharedLesson } from '../../src/model/lecture/types.js'

const lesson: SharedLesson = {
  v: 1, topic: '月亮', locale: 'zh', pictures: {},
  parts: [{ title: '月光', steps: [{ say: '想一想。', do: {
    type: 'ask', question: '月亮自己发光吗？', options: ['会', '不会'], answer: '不会',
    replies: ['不对。月亮反射太阳光。', '对。月亮反射太阳光。'],
  } }] }],
}
const cursor = { segmentId: 'shared-1', step: 0 }

it.each(['先报进度', '先答题'])('离线课里进度和回答一起提交，%s也保留两项和随后的讲解', async (order) => {
  const api = sharedApi(lesson)
  const { view: before } = await api.state()
  const finish = () => api.cursor(cursor, 1)
  const answer = () => api.reply(cursor.segmentId, '不会')
  const [, last] = await Promise.all(order === '先报进度' ? [finish(), answer()] : [answer(), finish()])
  for (const { view } of [last, await api.state()]) {
    expect(view?.lecture.cursor).toEqual(cursor)
    expect(view?.segments).toMatchObject([
      { reply: '不会', repliedAfter: 1 },
      { kind: 'answer', instant: true, anchor: 'shared-1:0', steps: [{ say: '对。月亮反射太阳光。' }] },
    ])
  }
  expect(before?.lecture.cursor).toBeUndefined()
  expect(before?.segments[0]?.reply).toBeUndefined()
})

const initial: LectureView = {
  lecture: { v: 1, sessionId: 's', topic: '月亮', locale: 'zh', createdAt: '2026-01-01T00:00:00.000Z' },
  segments: [],
}

it('第一次加载时只读一次，报完进度紧接着取状态能看到新位置', async () => {
  let reads = 0
  const api = localApi(async () => { reads += 1; return initial })
  const [, state] = await Promise.all([api.cursor(cursor, 1), api.state()])
  expect(state.view?.lecture.cursor).toEqual(cursor)
  expect(reads).toBe(1)
})

it('一起读课失败，重试时重新读一次', async () => {
  let reads = 0
  const api = localApi(async () => {
    if (++reads === 1) throw new Error('offline')
    return initial
  })
  const failed = await Promise.allSettled([api.state(), api.state()])
  expect(failed.map((item) => item.status)).toEqual(['rejected', 'rejected'])
  expect(reads).toBe(1)
  const [a, b] = await Promise.all([api.state(), api.state()])
  expect(a.view).toBe(initial)
  expect(b.view).toBe(initial)
  expect(reads).toBe(2)
})
