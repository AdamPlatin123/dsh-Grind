/** 排课的检查：标题是学习者会问的一句话，目标是他能做到的一件事。写得像书的目录，就请导师重写一次。 */
import type { PlanArgs } from './schema.js'

const VAGUE = /^(?:能够?|可以|会)?(?:深入|初步|基本)?(?:理解|掌握|了解|熟悉|认识|体会|领会)|^(?:can |be able to )?(?:understand|master|learn(?: about)?|be familiar with|get to know)\b/i
const HEADING = /^(?:什么是)|(?:概述|概论|导论|简介|入门|绪论|基础知识|基本概念|发展史)$|^(?:introduction to|intro to|overview of|basics of|fundamentals of|history of)\b/i

/** 要按书上的来的人，标题照书上的写。 */
export function checkPlan(lessons: PlanArgs['lessons'], way: string | undefined): string[] {
  return lessons.flatMap(({ kind, title, goal }, i) => (kind === 'test' ? [] : [
    ...(way !== 'book' && HEADING.test(title) ? [`lesson ${i + 1}: ${JSON.stringify(title)} is a heading from a table of contents. Write the question this lesson answers, in words the learner already knows`] : []),
    ...(VAGUE.test(goal) ? [`lesson ${i + 1}: the goal ${JSON.stringify(goal)} cannot be seen from outside. Say what they can do afterwards, such as "can say why ..." or "can work out ..."`] : []),
  ]))
}
