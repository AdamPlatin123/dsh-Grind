/** 排课的检查：课名要用专业的叫法，一看就知道学的是什么；目标是他能做到的一件事。不合适就请导师重写一次。 */
import type { PlanArgs } from './schema.js'

const VAGUE = /^(?:能够?|可以|会)?(?:深入|初步|基本)?(?:理解|掌握|了解|熟悉|认识|体会|领会)|^(?:can |be able to )?(?:understand|master|learn(?: about)?|be familiar with|get to know)\b/i
/** 一句问话，不是一个名字。 */
const QUESTION = /[？?]\s*$|^(?:为什么|怎么|如何|什么是)|(?:是什么|怎么办|怎么做|吗|呢)$|^(?:why|how|what|when|where|who|which|can|does|do|is|are)\b/i
const CHINESE = /[\u3400-\u9fff]/

/** 中文的课每一节还要有英文名。整张单子缺一处也只说一次，免得一节一条。 */
export function checkPlan(lessons: PlanArgs['lessons'], zh: boolean): string[] {
  const nameless = zh ? lessons.flatMap(({ kind, title, en }, i) => (kind === 'lesson' && !en && CHINESE.test(title) ? [i + 1] : [])) : []
  return [
    ...(nameless.length > 0 ? [`lesson ${nameless.join(', ')}: "en" is missing. Give the English name of what the lesson teaches, or use that English as the title when it is what people really say`] : []),
    ...lessons.flatMap(({ kind, title, goal }, i) => (kind === 'test' ? [] : [
      ...(QUESTION.test(title) ? [`lesson ${i + 1}: ${JSON.stringify(title)} is a question. The title is the professional name of what is taught, such as "Markov decision process"; put the question in "ask"`] : []),
      ...(VAGUE.test(goal) ? [`lesson ${i + 1}: the goal ${JSON.stringify(goal)} cannot be seen from outside. Say what they can do afterwards, such as "can say why ..." or "can work out ..."`] : []),
    ])),
  ]
}
