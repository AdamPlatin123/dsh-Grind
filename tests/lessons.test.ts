/**
 * 示范课要用导师真能用的东西写：每一段都过一遍上课时的真检查，学生怎么答都要过。
 * 再数一遍新词、规则卡和让学生动手的地方，对不对得上 `skills/teach.md` 里的规矩。
 */
import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

import { foldBoard } from '../src/client/lecture/fold.js'
import type { Beat } from '../src/client/lecture/order.js'
import { earlierOf } from '../src/client/lecture/views/earlier.js'
import { actionsOf, checkSteps, elementsOf } from '../src/model/lecture/check.js'
import { StepSchema } from '../src/model/lecture/schema.js'
import type { Segment, Step } from '../src/model/lecture/types.js'
import { cost } from '../tools/lessons/cost.js'
import { heed } from '../tools/lessons/heed.js'
import { place } from '../tools/lessons/place.js'
import { snow } from '../tools/lessons/snow.js'
import { talk } from '../tools/lessons/talk.js'
import type { Lesson, Said } from '../tools/lessons/types.js'

const segment = (steps: Step[]): Pick<Segment, 'steps'> => ({ steps })
/** 每一段都把每个选项、自己写的话和跳过各走一遍。前面几段照第一个不同的选项走。 */
function* routes(lesson: Lesson): Generator<Said[]> {
  const options = lesson.parts.map((part, i) => { const ask = part.steps(null, Array.from({ length: i }, () => null)).at(-1)?.do; return ask?.type === 'ask' ? [...(ask.options ?? []), null, '我觉得是因为它跟别的不一样，所以就这样了吧'] : [null] })
  const most = Math.max(...options.map(({ length }) => length))
  for (let n = 0; n < most; n += 1) for (const first of options[0]!) yield options.map((list, i) => (i === 0 ? first : list[n % list.length]!))
}

describe.each([['雪花', snow], ['机会成本', cost], ['大模型 1', talk], ['大模型 2', place], ['大模型 3', heed]] as const)('示范课：%s', (_, lesson) => {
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
    const cards = parts.map((steps) => steps.filter(({ do: one }) => one?.type === 'write' && one.style === 'key').length)
    expect(cards.reduce((a, b) => a + b)).toBeLessThanOrEqual(2)
    expect(cards.slice(0, Math.floor(parts.length / 2)).every((n) => n === 0)).toBe(true)
    // 画出来，再写下来：每一段都有板书，写之前先画，不连着写两张，画的不少于写的两倍
    const wrote = (step: Step | undefined): boolean => step?.do?.type === 'write' || step?.do?.type === 'derive' || step?.do?.type === 'table'
    for (const [i, steps] of parts.entries()) {
      const notes = steps.filter(wrote).length
      expect([notes >= 1, notes <= 3], lesson.parts[i]!.title).toEqual([true, true])
      steps.forEach((step, at) => { if (wrote(step)) expect([at > 0, wrote(steps[at - 1])], step.say).toEqual([true, false]) })
    }
    const drew = parts.flat().filter((step) => step.do && step.do.type !== 'ask' && !wrote(step)).length
    expect(drew).toBeGreaterThanOrEqual(parts.flat().filter(wrote).length * 2)
    // 除了收尾那段，每一段都轮到学生动一次
    expect(parts.slice(0, -1).every((steps) => steps.at(-1)?.do?.type === 'ask')).toBe(true)
    expect(parts.flat().filter(({ do: one }) => one?.type === 'scene')).toHaveLength(1)
  })
})

it('讲法里的示范，就是这节课真的那两段', () => {
  const shown = [...readFileSync(new URL('../skills/teach-idea.md', import.meta.url), 'utf8').matchAll(/```json\n([\s\S]*?)\n```/g)].map(([, text]) => JSON.parse(text!) as unknown)
  const real = [null, '5 粒'].map((said, i) => { const { title, steps, wonder = [] } = snow.parts[i]!; return { kind: 'lesson', title, steps: steps(said, []), wonder: wonder.map(({ q }) => q) } })
  expect(shown).toEqual(real)
})

it('前面写过的板书留在旁边：账补齐了只留补齐的那份，正在补的时候不重复摆', () => {
  const beats = cost.parts.flatMap((part, i) => {
    const steps = part.steps(null, Array.from({ length: i }, () => null))
    const one = { id: `s${i + 1}`, kind: 'lesson', title: part.title, steps } as unknown as Segment
    return steps.map((step, index): Beat => ({ segment: one, step, index, key: `${one.id}:${index}`, part: one.id }) as Beat)
  })
  const groups = foldBoard(beats)
  const written = groups.map((_, i) => earlierOf(groups, i).map(({ text }) => text))
  expect(written[0]).toEqual([])
  expect(written[1]).toHaveLength(1)
  expect(written[2]!.join()).not.toContain('还有吗')
  expect(written[3]!.filter((text) => text.includes('演唱会的账'))).toEqual(['**演唱会的账** · 掏的钱：0 元 · 放掉的：**200 元** · 一共：0 + 200 = **200 元**'])
  expect(written[5]).toHaveLength(4)
})
