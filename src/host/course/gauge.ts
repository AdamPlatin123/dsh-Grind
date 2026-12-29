/** 「看看忘了多少」存进课程之前的检查，和学习者答题、挪动、定下来各改了什么。都是纯函数，由 `store.ts` 在写队列里调用。 */
import { blocksOf, depthNow, DEPTHS, gaugeDue, goesOver, minutesOf, nextBlock, paced, placed, wantsGauge } from '../../model/course/gauge.js'
import type { Block, Depth, Gauge, Heap } from '../../model/course/gauge.js'
import type { GaugeArgs, PlanArgs } from '../../model/course/schema.js'
import { isSprint, sprintMinutes, walkTime } from '../../model/course/sprint.js'
import type { Course, CourseView, LessonView, PlanLesson } from '../../model/course/types.js'
import { keepsOrder, MISSES, missesQuestion, tidied } from '../../model/options.js'
import { shuffled } from './asked.js'
import { CourseError } from './guards.js'

/** 「想不起来了」由程序加。导师自己也写了一项的，去掉。 */
const CANNOT = /^(?:我?(?:完全|已经|都)?(?:想不起来|不记得|记不清|忘了|忘记了?|不知道|不会|不确定)了?|(?:i )?(?:can(?:not|['’]t) (?:recall|remember)|(?:do not|don['’]t) (?:know|remember)|forgot|not sure|no idea)(?: it)?)[。.]?$/i

/** 导师交来的题，理成存得下的样子。写歪的小地方直接改好，只有答案对不上选项才退回。 */
export function readBlocks({ exam }: Course, { blocks }: GaugeArgs): Block[] {
  const problems: string[] = []
  const out = blocks.map(({ name, question, options: sent, answer: given, why, needs = [], topic, marks }, i): Block => {
    const bare = sent.filter((option) => !CANNOT.test(option.trim()) || option === given)
    const { options, answer } = tidied({ options: bare, answer: given })
    if (options.length < 2 || new Set(options).size !== options.length) problems.push(`block ${i + 1}: give at least two different options besides "I cannot recall"`)
    else if (!options.includes(answer)) problems.push(`block ${i + 1}: "answer" must be copied exactly from one of its options`)
    else if (missesQuestion(question, options)) problems.push(`block ${i + 1}: ${MISSES}`)
    const order = keepsOrder({ question, options, why }) ? options : shuffled(options)
    // 只能靠排在前面的
    const before = [...new Set(needs)].filter((no) => no <= i).map((no) => `b${no}`)
    return {
      id: `b${i + 1}`, name, question, options: order, right: order.indexOf(answer), why,
      ...(before.length ? { needs: before } : {}), ...(topic && exam?.topics?.some(({ id }) => id === topic) ? { topic } : {}), ...(marks ? { marks: Math.max(1, Math.round(marks)) } : {}),
    }
  })
  if (problems.length > 0) throw new CourseError('invalid-input', `rejected, nothing was shown to the learner. Fix and send all blocks again: ${problems.join('; ')}`)
  return out
}

export function askBlocks({ course, asking }: CourseView, args: GaugeArgs): Partial<Course> {
  if (!wantsGauge(course)) {
    throw new CourseError('conflict', course.kind !== 'review' ? 'this course is not an exam review; do not call course_gauge' : course.plan ? 'the route already exists; do not check again'
      : course.gauge?.settledAt ? 'the memory check is over; plan the route now' : 'nothing was shown: the learner says they have never learned this, so there is nothing to remember. Follow "next"')
  }
  if (asking) throw new CourseError('conflict', 'your earlier questions are still waiting for answers; stop and wait')
  if (course.exam && !course.exam.topics) throw new CourseError('conflict', 'sort the questions of the past papers with course_topics first')
  if (course.gauge?.blocks.some(({ said, moved }) => said !== undefined || moved)) throw new CourseError('conflict', 'the learner is already going through the memory check; stop and wait')
  return { gauge: { blocks: readBlocks(course, args) } }
}

/** 正在答题或者看结果。 */
function open({ course }: CourseView): Gauge {
  if (!course.gauge || !gaugeDue(course)) throw new CourseError('conflict', 'there is no memory check to answer now')
  return course.gauge
}
function change(view: CourseView, id: string, edit: (block: Block) => Block): Partial<Course> {
  const gauge = open(view)
  if (!blocksOf(view.course).some((block) => block.id === id)) throw new CourseError('not-found', 'no such block')
  return { gauge: { ...gauge, blocks: gauge.blocks.map((block) => (block.id === id ? edit(block) : block)) } }
}
/** 答一块，也能回去改。 */
export const answerBlock = (view: CourseView, id: string, choice: number | null): Partial<Course> => change(view, id, ({ moved: _, ...block }) => {
  if (choice !== null && choice >= block.options.length) throw new CourseError('invalid-input', 'no such option')
  return { ...block, said: choice }
})
export const moveBlock = (view: CourseView, id: string, to: Heap | 'in' | 'later'): Partial<Course> => change(view, id, (block) => {
  if (to === 'in' || to === 'later') {
    if (!isSprint(view.course)) throw new CourseError('invalid-input', 'nothing is set aside in a full review')
    return { ...block, put: to }
  }
  // 往年卷子上挑了要复习的，不能又说不考
  if (to === 'out' && block.topic) throw new CourseError('invalid-input', 'the learner chose this topic to review')
  return { ...block, moved: to }
})
/** 要带哪几块、带多深都定了，就直接排课：复习的人不再问要不要找本书来学。想照着书的，在主页就放进来了。 */
const settled = { textbooks: undefined }
/** 后面的不答了。一题都没答的，没有结果可看，直接排课；速通的还要看一眼先过哪几块。 */
export function skipGauge({ course }: CourseView): Partial<Course> {
  if (!gaugeDue(course)) throw new CourseError('conflict', 'there is no memory check to skip now')
  const now = new Date().toISOString()
  const blocks = course.gauge?.blocks ?? []
  const over = !blocks.some(({ said }) => said !== undefined) && !(isSprint(course) && blocks.length > 0)
  return { ...(over ? settled : {}), gauge: { ...course.gauge, blocks, skippedAt: now, ...(over ? { settledAt: now } : {}) } }
}
export function settleGauge(view: CourseView, more: string | undefined): Partial<Course> {
  const gauge = open(view)
  if (nextBlock(view.course)) throw new CourseError('conflict', 'some blocks are not answered yet')
  // 速通：这次过哪几块、先放下哪几块，就此写定，以后不再重算
  const later = new Map(isSprint(view.course) ? placed(view.course).filter(({ heap }) => heap !== 'out').map((one) => [one.block.id, one.later ? 'later' as const : 'in' as const]) : [])
  const blocks = gauge.blocks.map((block) => { const put = later.get(block.id); return put ? { ...block, put } : block })
  return { ...settled, gauge: { ...gauge, blocks, settledAt: new Date().toISOString(), ...(more ? { more } : {}) } }
}

/** 复习的路线：每一节带哪几块、带多深。导师漏写深浅的，照那几块里忘得最多的算；不是复习的课不带这些。 */
export function walked(course: Course, lessons: PlanArgs['lessons']): PlanArgs['lessons'] {
  const own = goesOver(course)
  const known = new Map(placed(course).map(({ block, heap }) => [block.id, { heap, topic: block.topic }]))
  return lessons.map(({ depth: said, blocks: sent = [], ...lesson }) => {
    if (!own || lesson.kind === 'test') return lesson
    const blocks = [...new Set(sent)].filter((id) => known.has(id))
    const depth = said ?? DEPTHS.findLast((one) => blocks.some((id) => known.get(id)!.heap === one)) ?? (blocks.length ? 'rusty' : undefined)
    // 哪几块是哪个考点，程序自己知道：导师漏写的补上，不为这个退回
    const topics = [...new Set([...lesson.exam ?? [], ...blocks.flatMap((id) => known.get(id)!.topic ?? [])])]
    return { ...lesson, ...(depth ? { depth } : {}), ...(blocks.length ? { blocks } : {}), ...(topics.length ? { exam: topics.slice(0, 8) } : {}) }
  })
}
/** 排完课少带了哪几块。只请导师补一次。 */
export function leftBlocks({ course, lessons: now }: CourseView, lessons: PlanArgs['lessons']): string[] {
  if (!course.gauge?.settledAt || course.confirmedAt) return []
  const walks = walked(course, lessons)
  if (!walks.some(({ depth }) => depth)) return ['no lesson says how deep it goes. Give every lesson that goes over blocks its "depth", and in "blocks" the ids it goes over']
  const gone = new Set([...walks, ...now.filter(({ started }) => started)].flatMap(({ blocks = [] }) => blocks))
  const list = placed(course)
  const left = list.filter(({ block, heap, later }) => heap !== 'out' && !later && !gone.has(block.id))
  const extra = list.filter(({ block, later }) => later && gone.has(block.id))
  const all = walks.reduce((sum, { minutes }) => sum + minutes, 0)
  const has = sprintMinutes(course)
  // 他自己多要了几块的，照那几块算
  const most = has === undefined ? Infinity : Math.max(walkTime(has), minutesOf(list))
  const over = [
    ...(extra.length ? [`the learner set ${extra.map(({ block }) => `${block.id} (${block.name})`).join(', ')} aside for lack of time. Take it out of the lessons and name it in "note"`] : []),
    ...(all > most * 1.25 + 5 ? [`the lessons add up to ${all} minutes, and the learner has about ${most} for them. Make the lessons shorter; do not drop a block they want to go over`] : []),
  ]
  return left.length ? [`no lesson goes over ${left.map(({ block }) => `${block.id} (${block.name})`).join(', ')}. Say with "blocks" which ones a lesson goes over; several "kept" ones fit in one lesson. If one is left out for lack of time, say so in "note" and send the plan again as it is`, ...over] : over
}

/** 上课时说「快点」「慢点」：只换这一节带多深。 */
export function setPace({ course }: CourseView, lesson: LessonView, to: 'faster' | 'slower' | { readonly back: Depth | undefined }): Partial<Course> {
  const now = depthNow(lesson)
  if (!course.plan || !now) throw new CourseError('conflict', 'this lesson has no depth to change')
  const pace = typeof to === 'string' ? paced(now, to) : to.back
  return { plan: { ...course.plan, lessons: course.plan.lessons.map((one): PlanLesson => (one.id === lesson.id ? { ...one, pace } : one)) } }
}
