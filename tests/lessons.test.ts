/**
 * 示范课要用导师真能用的东西写：每一段都过一遍上课时的真检查，学生怎么答都要过。
 * 再数一遍新词、规则卡和让学生动手的地方，对不对得上 `skills/teach.md` 里的规矩。
 */
import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { actionsOf, checkSteps, elementsOf } from '../src/model/lecture/check.js'
import { StepSchema } from '../src/model/lecture/schema.js'
import type { Segment, Step } from '../src/model/lecture/types.js'
import { cost } from '../tools/lessons/cost.js'
import { snow } from '../tools/lessons/snow.js'
import type { Lesson, Said } from '../tools/lessons/types.js'

const segment = (steps: Step[]): Pick<Segment, 'steps'> => ({ steps })
/** 每一段都把每个选项、自己写的话和跳过各走一遍。前面几段照第一个不同的选项走。 */
function* routes(lesson: Lesson): Generator<Said[]> {
  const options = lesson.parts.map((part, i) => { const ask = part.steps(null, Array.from({ length: i }, () => null)).at(-1)?.do; return ask?.type === 'ask' ? [...(ask.options ?? []), null, '我觉得是因为它跟别的不一样，所以就这样了吧'] : [null] })
  const most = Math.max(...options.map(({ length }) => length))
  for (let n = 0; n < most; n += 1) for (const first of options[0]!) yield options.map((list, i) => (i === 0 ? first : list[n % list.length]!))
}

describe.each([['雪花', snow], ['机会成本', cost]] as const)('示范课：%s', (_, lesson) => {
  it('学生怎么答，每一段都过得了上课时的检查', () => {
    for (const said of routes(lesson)) {
      const before: Pick<Segment, 'steps'>[] = []
      lesson.parts.forEach((part, i) => {
        const steps = part.steps(said[i - 1] ?? null, said)
        steps.forEach((step) => { const { error } = StepSchema.safeParse(step); expect(error?.issues, `${part.title}：${step.say}`).toBeUndefined() })
        expect(steps.length, part.title).toBeLessThanOrEqual(9)
        const input = { onBoard: elementsOf(before), drawn: actionsOf(before), checkTex: () => null }
        expect(checkSteps({ kind: 'lesson', steps, ...input }), `${part.title}（${said.join(' / ')}）`).toEqual([])
        before.push(segment(steps))
        for (const { q, steps: answer } of part.wonder ?? []) expect(checkSteps({ kind: 'answer', steps: answer, onBoard: elementsOf(before), drawn: actionsOf(before), checkTex: () => null }), q).toEqual([])
      })
    }
  })
  it('守得住板子的规矩', () => {
    const parts = lesson.parts.map((part, i) => part.steps(null, Array.from({ length: i }, () => null)))
    const words = parts.map((steps) => steps.flatMap(({ do: one }) => (one?.type === 'grow' ? one.add ?? [] : one?.type === 'scene' ? one.parts : [])).filter(({ is }) => is === 'word').length)
    expect(Math.max(...words)).toBeLessThanOrEqual(1)
    expect(words.reduce((a, b) => a + b)).toBeLessThanOrEqual(3)
    const kinds = parts.flat().map(({ do: one }) => one?.type)
    const cards = parts.map((steps) => steps.filter(({ do: one }) => one?.type === 'write' && one.style === 'key').length)
    expect(cards.reduce((a, b) => a + b)).toBeLessThanOrEqual(2)
    expect(cards.slice(0, Math.floor(parts.length / 2)).every((n) => n === 0)).toBe(true)
    const writing = kinds.filter((kind) => kind === 'write' || kind === 'derive' || kind === 'table').length
    expect(kinds.filter((kind) => kind && kind !== 'write' && kind !== 'derive' && kind !== 'table' && kind !== 'ask').length).toBeGreaterThan(writing * 3)
    // 除了收尾那段，每一段都轮到学生动一次
    expect(parts.slice(0, -1).every((steps) => steps.at(-1)?.do?.type === 'ask')).toBe(true)
    expect(kinds.filter((kind) => kind === 'scene')).toHaveLength(1)
  })
})

it('讲法里的示范，就是这节课真的那两段', () => {
  const shown = [...readFileSync(new URL('../skills/teach-idea.md', import.meta.url), 'utf8').matchAll(/```json\n([\s\S]*?)\n```/g)].map(([, text]) => JSON.parse(text!) as unknown)
  const real = [null, '5 粒'].map((said, i) => { const { title, steps, wonder = [] } = snow.parts[i]!; return { kind: 'lesson', title, steps: steps(said, []), wonder: wonder.map(({ q }) => q) } })
  expect(shown).toEqual(real)
})
