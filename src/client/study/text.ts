/** 主页、顶栏和模式开关的文字，中英各一份。语言和插件其余部分共用一个开关（`../text.ts`）。 */
import type { StudyMode, StudyTopic } from '../../model/study.js'
import type { Locale } from '../../model/schema.js'
import { useLocale } from '../text.js'

const zh = {
  home: '主页', homeTitle: '学习', switchLabel: '学习模式', returnToChat: '回原对话',
  modes: { teach: '教学', review: '复习考试' } satisfies Record<StudyMode, string>,
  modeHints: {
    teach: '导师边讲边在白板上写，听不懂随时打断。',
    review: '导师一次问一题，从你的回答里看出哪些会、哪些不会，最后排出学习路线。',
  } satisfies Record<StudyMode, string>,
  resumeHeading: '接着上次学', resume: '继续',
  newHeading: '开始新的主题', topic: '想学什么', topicPlaceholder: '比如：CPU 是怎么从内存里取数据的',
  background: '已经会什么（选填）', backgroundPlaceholder: '比如：会一点 Python，没学过计算机组成',
  more: '学习目的、程度和时间（选填）', start: '开始', starting: '正在开始…',
  startFailed: '没有开始成功，写好的内容还在，请再试一次。', noWorkspace: '还没有工作区。先在左栏打开一个文件夹，再回来开始。',
  pastHeading: '以前学过的', showAll: (count: number) => `显示全部 ${count} 个`, loadFailed: '学过的主题读不出来。', retry: '重试', loading: '正在读取…',
  reviewThis: '用这个主题做一次复习考试',
  notStarted: '还没开始讲', firstReady: '第一段备好了，还没开始听', at: (part: number, title: string) => `讲到第 ${part} 段「${title}」`, finished: '讲完了',
  notAnswered: '还没答题', answered: (count: number) => `答了 ${count} 题`, pending: '有一题等你回答',
  noRoute: '问完了，路线还没排', routeDraft: '学习路线等你确认', routeConfirmed: '学习路线已确认',
  today: '今天', yesterday: '昨天',
}
type StudyCopy = typeof zh
const en: StudyCopy = {
  home: 'Home', homeTitle: 'Learn', switchLabel: 'Learning mode', returnToChat: 'Back to chat',
  modes: { teach: 'Teach', review: 'Review' },
  modeHints: {
    teach: 'The tutor talks while writing on the board. Interrupt whenever you are lost.',
    review: 'The tutor asks one question at a time, sees from your answers what you know and don’t, then plans a route.',
  },
  resumeHeading: 'Pick up where you left off', resume: 'Continue',
  newHeading: 'Start a new topic', topic: 'What to learn', topicPlaceholder: 'e.g. how a CPU reads data from memory',
  background: 'What you already know (optional)', backgroundPlaceholder: 'e.g. some Python, no computer architecture',
  more: 'Purpose, level and time (optional)', start: 'Start', starting: 'Starting…',
  startFailed: 'That did not start. Your text is still here, so please try again.', noWorkspace: 'There is no workspace yet. Open a folder in the sidebar first.',
  pastHeading: 'Earlier topics', showAll: (count) => `Show all ${count}`, loadFailed: 'Could not load your topics.', retry: 'Retry', loading: 'Loading…',
  reviewThis: 'Review this topic',
  notStarted: 'Not started yet', firstReady: 'The first part is ready', at: (part, title) => `Part ${part}: ${title}`, finished: 'Finished',
  notAnswered: 'No answers yet', answered: (count) => (count === 1 ? '1 answer' : `${count} answers`), pending: 'one question is waiting for you',
  noRoute: 'Questions done, no route yet', routeDraft: 'Route waiting for you to confirm', routeConfirmed: 'Route confirmed',
  today: 'today', yesterday: 'yesterday',
}

export const studyText = (locale: Locale): StudyCopy => (locale === 'zh' ? zh : en)
export const useStudyText = (): StudyCopy => studyText(useLocale())

/** 上次停在哪里。只说事实，不评价学得怎么样。 */
export function progressText(copy: StudyCopy, topic: StudyTopic): string {
  if (topic.mode === 'teach') {
    const { teach } = topic
    if (teach?.finished) return copy.finished
    if (teach?.at) return copy.at(teach.at.part, teach.at.title)
    return teach?.ready ? copy.firstReady : copy.notStarted
  }
  const { review } = topic
  if (!review) return copy.notAnswered
  if (review.phase === 'confirmed') return copy.routeConfirmed
  if (review.phase === 'blueprint-draft') return copy.routeDraft
  if (review.phase === 'ready-for-blueprint') return copy.noRoute
  const separator = copy === zh ? '，' : ', '
  return (review.answered === 0 ? copy.notAnswered : copy.answered(review.answered)) + (review.pending ? separator + copy.pending : '')
}

/** 今天、昨天带上钟点，更早的只写日期，不是今年的写上年份。 */
export function whenText(copy: StudyCopy, locale: Locale, iso: string, now = new Date()): string {
  const date = new Date(iso)
  const tag = locale === 'zh' ? 'zh-CN' : 'en'
  const day = (value: Date): number => new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime()
  const daysAgo = Math.round((day(now) - day(date)) / 86_400_000)
  if (daysAgo === 0 || daysAgo === 1) {
    return `${daysAgo === 0 ? copy.today : copy.yesterday} ${date.toLocaleTimeString(tag, { hour: '2-digit', minute: '2-digit', hour12: false })}`
  }
  return date.toLocaleDateString(tag, { month: 'long', day: 'numeric', ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }) })
}
