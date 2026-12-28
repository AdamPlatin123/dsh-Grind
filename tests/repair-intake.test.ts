import { expect, it } from 'vitest'

import { COURSE_PREFIX } from '../src/host/course/http.js'
import { STUDY_PREFIX } from '../src/host/http-study.js'
import { boot } from './boot.js'

it('选书阶段只在当前教学会话内暂停通用搜索，收起后放开，打开再保护', async () => {
  const { call, ctx, agent, event } = await boot()
  const a = await agent('a')
  const b = await agent('b')
  const guard = (name: string, agent = a) => ctx.tools.checkGuards({ name, agent } as never)
  const start = await call(`${COURSE_PREFIX}/start`, { sessionId: 'a', kind: 'review', topic: '进制', locale: 'zh', textbooks: true })
  expect(start.status).toBe(200)
  expect(guard('web_search')).toBeDefined()
  expect(guard('web_fetch')).toBeDefined()
  expect(guard('web_search', b)).toBeUndefined()
  expect(guard('course_ask')).toBeUndefined()
  await call(`${STUDY_PREFIX}/arrange`, { sessionId: 'a', away: true })
  event('a', 'turn/end', { reason: { kind: 'completed' } })
  expect(guard('web_fetch')).toBeUndefined()
  expect(guard('web_search')).toBeUndefined()
  await call(`${STUDY_PREFIX}/open`, { sessionId: 'a', mode: 'course' })
  expect(guard('web_search')).toBeDefined()
})
