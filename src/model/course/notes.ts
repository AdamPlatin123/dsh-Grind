/**
 * 小抄：一门课里听过的重点收成一页。
 *
 * - 只收白板上真讲过的：贴成便签的、推出来的式子、对照表；一段里这些都没有，就收那段的第一条板书。
 * - 停下来过的地方（猜偏的图、圈着或举手问过的、自己讲时没讲清的）和小测答错过的题也放进来。没听到的不提前露出来。
 * - 学习者自己讲过一遍的，他的原话也收着：考前先看自己是怎么说明白的。
 * - 导师更正时划掉的不收，收更正里写的那一份。
 */
import { cardOf, unsaid } from '../lecture/talk.js'
import { lastHeard, piecesOf } from '../lecture/retell.js'
import type { Piece } from '../lecture/retell.js'
import type { LectureView, NoteStyle, Segment } from '../lecture/types.js'
import type { CourseView, LessonView, PauseView } from './types.js'

export interface Slip {
  readonly kind: NoteStyle | 'plain' | 'derive' | 'table' | 'word'
  /** 和白板同一种写法：`**重点**`、`$公式$`、`- 列表`。 */
  readonly text: string
  readonly rows?: readonly (readonly string[])[]
  /** 出自白板的哪一段，点一下能回去听。 */
  readonly part: string
}
export interface MissedQuestion { readonly question: string; readonly answer: string; readonly why: string }
export interface LessonNotes {
  readonly id: string
  readonly no: number
  readonly title: string
  readonly unit?: string
  readonly slips: readonly Slip[]
  /** 最近一次自己讲的，一句句切成「讲对的」和「没讲对的」。 */
  readonly own?: readonly (readonly Piece[])[]
  readonly pauses: readonly PauseView[]
  readonly missed: readonly MissedQuestion[]
}

const PER_LESSON = 14

function slipsOf({ id, steps }: Segment, crossed: ReadonlySet<string>): Slip[] {
  const all = steps.flatMap(({ do: action }): Slip[] => {
    if (action && 'id' in action && crossed.has(action.id)) return []
    if (action?.type === 'write') return [{ kind: action.style ?? 'plain', text: action.text, part: id }]
    if (action?.type === 'derive') return [{ kind: 'derive', text: action.lines.map(({ tex, why }) => `$${tex}$${why ? `  ${why}` : ''}`).join('\n'), part: id }]
    if (action?.type === 'table' && (action.style ?? 'table') === 'table') return [{ kind: 'table', text: action.label ?? '', rows: action.rows, part: id }]
    return []
  })
  const chosen = all.filter(({ kind }) => kind !== 'plain')
  return chosen.length > 0 ? chosen : all.slice(0, 1)
}

/** 听到过的段落。插进来的回答是学习者自己问出来的，也算。 */
function heardParts({ taught }: LessonView, { lecture, segments }: LectureView): Segment[] {
  const at = segments.find(({ id }) => id === lecture.cursor?.segmentId)
  const reached = Math.max(lecture.heardTo ?? 0, at?.kind === 'lesson' ? at.seq : 0)
  const shown = new Set(segments.filter(({ kind, dropped, seq }) => kind === 'lesson' && !dropped && (taught || seq <= reached)).map(({ id }) => id))
  return segments.filter(({ id, kind, anchor }) => shown.has(id) || (kind === 'answer' && anchor !== undefined && shown.has(anchor.split(':')[0] ?? '')))
}

/** 听到过的新词，每个带一句大白话。还没讲到的不提前露出来。 */
function wordsOf(parts: readonly Segment[], { segments, lecture }: LectureView): Slip[] {
  const card = cardOf(segments)
  const said = card?.words.filter(({ word }) => !unsaid(card, parts).includes(word)) ?? []
  const from = parts.find((part) => card && unsaid(card, [part]).length < card.words.length)
  return said.length > 0 && from ? [{ kind: 'word', text: said.map(({ word, plain }) => `- **${word}**${lecture.locale === 'en' ? ': ' : '：'}${plain}`).join('\n'), part: from.id }] : []
}

function missedOf({ quiz }: LessonView): MissedQuestion[] {
  return (quiz?.items ?? []).flatMap(({ question, options, chosen, right, why }) =>
    (right === undefined || chosen === right ? [] : [{ question, answer: options[right] ?? '', why: why ?? '' }]))
}

export function notesOf(view: CourseView, lectureOf: (lessonId: string) => LectureView | undefined): LessonNotes[] {
  return view.lessons.flatMap((lesson, i) => {
    const lecture = lectureOf(lesson.id)
    const parts = lecture ? heardParts(lesson, lecture) : []
    const crossed = new Set(parts.flatMap(({ steps }) => steps.flatMap(({ do: action }) => (action?.type === 'cross' ? [action.target] : []))))
    const slips = [...(lecture ? wordsOf(parts, lecture) : []), ...parts.flatMap((part) => slipsOf(part, crossed))].slice(0, PER_LESSON)
    const missed = missedOf(lesson)
    const { pauses } = lesson
    const told = lecture && lastHeard(lecture.lecture)
    const own = told?.lines.map(({ text }, line) => piecesOf(text, told.back.marks.filter((mark) => mark.line === line + 1)))
    if (slips.length + pauses.length + missed.length === 0 && !own) return []
    return [{ id: lesson.id, no: i + 1, title: lesson.title, ...(lesson.unit ? { unit: lesson.unit } : {}), slips, ...(own ? { own } : {}), pauses, missed }]
  })
}

const LABELS = {
  zh: {
    key: '记住', example: '举例', careful: '容易错', plain: '', word: '新词', derive: '推导', table: '', missed: '小测答错过', answer: '答案：', paused: '停下来的地方', own: '我自己是这么讲的',
    told: (what: string, said: string) => `自己讲的时候说「${what}」，没讲清${said && `：${said}`}`, left: (what: string, said: string) => `自己讲的时候漏了「${what}」${said && `：${said}`}`,
    guess: (what: string, said: string) => `先猜「${what}」，猜偏了：${said}`, circle: (what: string, said: string) => `圈着问过${what}${said && `：${said}`}`, ask: (what: string, during: string) => `${during && `讲到「${during}」时`}问过：${what}`, taught: (title: string) => `导师讲了：${title}`,
    lesson: (no: number, title: string) => `第 ${no} 节 ${title}`, from: (date: string) => `从白板和小测里整理，${date}`,
  },
  en: {
    key: 'Remember', example: 'Example', careful: 'Watch out', plain: '', word: 'New words', derive: 'Working', table: '', missed: 'Missed in a quiz', answer: 'Answer: ', paused: 'Where you paused', own: 'How I explained it',
    told: (what: string, said: string) => `Said “${what}”, which was not clear${said && `: ${said}`}`, left: (what: string, said: string) => `Left out “${what}”${said && `: ${said}`}`,
    guess: (what: string, said: string) => `Guessed “${what}” and was off: ${said}`, circle: (what: string, said: string) => `Circled ${what}${said && `: ${said}`}`, ask: (what: string, during: string) => `Asked${during && ` during “${during}”`}: ${what}`, taught: (title: string) => `The tutor explained: ${title}`,
    lesson: (no: number, title: string) => `Lesson ${no}: ${title}`, from: (date: string) => `Collected from the board and quizzes, ${date}`,
  },
} as const
const cell = (text: string): string => text.replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ')

/** 存成文件用的 Markdown。 */
export function notesMarkdown(topic: string, notes: readonly LessonNotes[], locale: 'zh' | 'en', date: string): string {
  const copy = LABELS[locale]
  const out = [`# ${topic}`, copy.from(date)]
  let unit: string | undefined
  for (const lesson of notes) {
    if (lesson.unit && lesson.unit !== unit) out.push(`## ${lesson.unit}`)
    unit = lesson.unit
    out.push(`### ${copy.lesson(lesson.no, lesson.title)}`)
    for (const { kind, text, rows } of lesson.slips) {
      const label = copy[kind]
      if (label || text) out.push([label && `**${label}**`, text].filter(Boolean).join('\n\n'))
      const [head, ...body] = rows ?? []
      if (head) out.push([head, head.map(() => '---'), ...body].map((row) => `| ${row.map(cell).join(' | ')} |`).join('\n'))
    }
    if (lesson.own) out.push(`**${copy.own}**`, lesson.own.map((pieces) => `- ${pieces.map(({ text, mark }) => (mark?.heard === 'wrong' ? `~~${text}~~` : text)).join('')}`).join('\n'))
    if (lesson.pauses.length > 0) out.push(`**${copy.paused}**`, ...lesson.pauses.map(({ kind, what, said, during = '', answer }) => `- ${copy[kind](what, kind === 'ask' ? during : said)}${answer ? `\n  - ${copy.taught(answer.title)}` : ''}`))
    if (lesson.missed.length > 0) out.push(`**${copy.missed}**`, ...lesson.missed.map(({ question, answer, why }) => `- ${question}\n  - ${copy.answer}${answer}\n  - ${why}`))
  }
  return `${out.join('\n\n')}\n`
}
