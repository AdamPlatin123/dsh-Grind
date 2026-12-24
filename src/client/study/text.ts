/** 主页、顶栏和模式开关的文字，中英各一份。语言和插件其余部分共用一个开关（`../text.ts`）。 */
import type { StudyMode, StudyTopic } from '../../model/study.js'
import type { Locale } from '../../model/schema.js'
import { useLocale } from '../text.js'

const zh = {
  home: '主页', switchLabel: '怎么学', returnToChat: '单独打开', returnToChatHint: '离开白板，用整个窗口看这段对话', show: { board: '看白板', chat: '看对话' }, openChat: '打开对话', closeChat: '收起对话',
  artCredit: '插画为二次创作 · 原角色「溟月」：上善无形 · DeepSeek 鲸鱼娘：ZipZipPipe · CC BY-NC-SA 4.0',
  hello: '今天想弄懂什么？', helloHint: '说一个主题，导师会在白板上边画边讲给你听。',
  sampleName: '试听课', sampleTitle: '先看看导师怎么上课', sampleHint: '一节一分钟左右的小课，会出声，也有字幕。不用等，点开就讲。', samplePlay: '试听一下', sampleSkip: '不看了', sampleAgain: '再看一遍试听课',
  ideasLabel: { teach: '没想好？点一个，导师马上开始备课', review: '没想好？点一个，导师马上开始出题' } satisfies Record<StudyMode, string>, ideas: ['CPU 怎么从内存里取数', '为什么天空是蓝的', '导数到底在说什么'] as readonly string[],
  lastTime: (when: string) => `上次学到这里，${when}`,
  modes: { teach: '教学', review: '复习考试' } satisfies Record<StudyMode, string>,
  modeHints: {
    teach: '导师边讲边在白板上写写画画，听不懂随时举手打断。',
    review: '导师一次问你一题，看出哪些会、哪些不会，最后排一条学习路线。',
  } satisfies Record<StudyMode, string>,
  resume: { teach: '接着听', start: '开始听', again: '再看一遍', answer: '去答题', route: '看学习路线' },
  newHeading: '想弄懂点新的？', topic: '想学什么', topicPlaceholder: '想弄懂什么？比如：CPU 是怎么从内存里取数据的',
  background: '已经会什么', backgroundPlaceholder: '比如：会一点 Python，没学过计算机组成',
  levelLabel: '你的基础', levels: ['完全没学过', '学过一点', '学过，想查漏补缺'] as readonly string[],
  more: '多说两句', less: '收起', start: '开始', starting: '正在开始…',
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
  home: 'Home', switchLabel: 'How to learn', returnToChat: 'Open on its own', returnToChatHint: 'Leave the board and use the whole window for this chat', show: { board: 'Board', chat: 'Chat' }, openChat: 'Show chat', closeChat: 'Hide chat',
  artCredit: 'Fan art · Original character “Mingyue” by 上善无形 · DeepSeek whale girl by ZipZipPipe · CC BY-NC-SA 4.0',
  hello: 'What do you want to understand today?', helloHint: 'Name a topic and the tutor will draw and explain it on the board.',
  sampleName: 'Sample lesson', sampleTitle: 'See how the tutor teaches', sampleHint: 'A small lesson of about a minute, with sound and captions. It plays right away.', samplePlay: 'Play the sample', sampleSkip: 'Close', sampleAgain: 'Watch the sample lesson again',
  ideasLabel: { teach: 'Not sure yet? Pick one and the tutor starts preparing it', review: 'Not sure yet? Pick one and the tutor starts asking' }, ideas: ['How a CPU reads from memory', 'Why the sky is blue', 'What a derivative really means'],
  lastTime: (when) => `You stopped here ${when}`,
  modes: { teach: 'Teach', review: 'Review' },
  modeHints: {
    teach: 'The tutor talks while writing on the board. Interrupt whenever you are lost.',
    review: 'The tutor asks one question at a time, sees from your answers what you know and don’t, then plans a route.',
  },
  resume: { teach: 'Keep listening', start: 'Start listening', again: 'Watch again', answer: 'Answer questions', route: 'See your route' },
  newHeading: 'Curious about something new?', topic: 'What to learn', topicPlaceholder: 'What do you want to understand? e.g. how a CPU reads data from memory',
  background: 'What you already know', backgroundPlaceholder: 'e.g. some Python, no computer architecture',
  levelLabel: 'How much do you know?', levels: ['Nothing yet', 'A little', 'Quite a bit, looking for gaps'],
  more: 'Add details', less: 'Hide', start: 'Start', starting: 'Starting…',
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

/** 主页大按钮上的字：点下去会发生什么就写什么。 */
export function resumeText(copy: StudyCopy, { mode, teach, review }: StudyTopic): string {
  const { resume } = copy
  if (mode === 'teach') return teach?.finished ? resume.again : teach?.at ? resume.teach : resume.start
  return review && review.phase !== 'intake' && review.phase !== 'diagnosing' ? resume.route : resume.answer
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
