import { describe, expect, it, vi } from 'vitest'

import { COURSE_PREFIX } from '../src/host/course/http.js'
import { clearGrindIntakes } from '../src/host/grind-command.js'
import { STUDY_PREFIX } from '../src/host/http-study.js'
import { courseSummary } from '../src/model/course/guide.js'
import { CourseSchema } from '../src/model/course/schema.js'
import type { CourseView } from '../src/model/course/types.js'
import { boot } from './boot.js'

const BRIEF = '植物学，我零基础，想这周每天学半小时'

function baseCourse() {
  return { v: 1 as const, sessionId: 's1', kind: 'short' as const, topic: '植物学', locale: 'zh' as const, createdAt: '2027-01-01T00:00:00.000Z', rounds: [], lastLesson: 0 }
}

describe('/grind 带来的要求送入课程', () => {
  it('CourseSchema 保留 brief，不会在读回时被剥掉', () => {
    expect(CourseSchema.parse({ ...baseCourse(), brief: BRIEF }).brief).toBe(BRIEF)
    expect(CourseSchema.parse(baseCourse()).brief).toBeUndefined()
  })

  it('课程摘要把原话交给导师，没有 brief 时不凭空添加', () => {
    const view = (brief?: string): CourseView => ({
      course: { ...baseCourse(), ...(brief ? { brief } : {}) },
      phase: 'asking',
      asking: null,
      lessons: [],
      next: undefined,
    } as unknown as CourseView)
    expect(courseSummary(view(BRIEF), undefined, '2027-01-01')).toContain(`The learner's request in their own words: "植物学，我零基础，想这周每天学半小时"`)
    expect(courseSummary(view(), undefined, '2027-01-01')).not.toContain("The learner's request in their own words:")
  })

  it('/course/start 接收 brief，并让它出现在导师的课程状态里', async () => {
    const it = await boot()
    const a = await it.agent('a')
    const reply = await it.call(`${COURSE_PREFIX}/start`, { sessionId: 'a', kind: 'short', topic: '植物学', locale: 'zh', brief: BRIEF })
    expect(reply.status).toBe(200)
    expect((reply.body.view as CourseView).course.brief).toBe(BRIEF)
    expect((await it.sees(a)).text).toContain(`The learner's request in their own words: "${BRIEF}"`)
  })

  it('宿主命令把意图交给 /study/intake；领取一次后为空，普通对话仍没有课程', async () => {
    clearGrindIntakes()
    const it = await boot()
    const ordinary = await it.agent('ordinary')
    interface Definition {
      readonly name: string
      readonly recordInput: boolean
      handler(invocation: { rawInput: string; agent: { id: string } }): { kind: 'success' | 'error'; text: string }
    }
    let definition: Definition | undefined
    it.ctx.provide('commands', {
      register: (next: Definition): () => void => {
        definition = next
        return () => {}
      },
    })
    await vi.waitFor(() => expect(definition).toBeDefined())
    expect(definition!.name).toBe('grind')
    expect(definition!.recordInput).toBe(false)

    expect(definition!.handler({ rawInput: `  ${BRIEF}  `, agent: ordinary })).toMatchObject({ kind: 'success' })
    const first = await it.call(`${STUDY_PREFIX}/intake`, { sessionId: 'ordinary' })
    expect(first.status).toBe(200)
    expect(first.body.intake).toEqual({ topic: '植物学', brief: BRIEF })
    const second = await it.call(`${STUDY_PREFIX}/intake`, { sessionId: 'ordinary' })
    expect(second.body.intake).toBeNull()
    expect((await it.call(`${STUDY_PREFIX}/topic?sessionId=ordinary`)).body.topic).toBeNull()
    expect((await it.call(`${COURSE_PREFIX}/state?sessionId=ordinary`)).body.view).toBeNull()
  })
})
