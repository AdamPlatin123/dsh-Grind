/** 白板讲课的界面文字，中英各一份。语言和插件其余部分共用一个开关（`../text.ts`）。 */
import { getLocale, useLocale } from '../text.js'

const zh = {
  startTitle: '让导师在白板上讲一遍', startHint: '导师边讲边写写画画，听不懂随时举手打断。',
  topic: '主题', topicPlaceholder: '比如：CPU 是怎么从内存里取数据的', background: '你已经会什么（选填）', backgroundPlaceholder: '比如：会一点 Python，没学过计算机组成',
  start: '开始听讲', starting: '正在叫导师…', noAgent: '课已经建好，但这个对话还没有启动导师。在右边随便发一句话，导师就会开始备课。',
  preparing: '导师正在备第一段课…', idle: '导师停下了，还没有备好课。', askPrep: '请导师接着准备', preparingNext: '正在准备下一段…',
  ready: '第一段备好了，听不懂随时举手打断。', play: '开始听', withSound: '会出声', withoutSound: '静音，只看字幕', resumePlay: '接着讲', pause: '暂停', back: '上一步', skip: '下一步', nextPart: '接着讲下一段',
  interrupt: '举手提问', listening: '你说，我听着。', questionPlaceholder: '哪里没听懂？', send: '发送', cancel: '不问了', thinking: '导师正在想怎么回答…',
  inChat: '导师没有在白板上回答，可以看看右边的对话。', resume: '回到刚才讲到的地方', answerTag: '导师的回应',
  askTag: '想一想', replyPlaceholder: '写下你的回答', replyInstead: '或者用自己的话说', submit: '回答', skipAsk: '先跳过', skipped: '这题跳过了', yourAnswer: '你的回答：', askFirst: '轮到你了。在上面选一个，或者自己写。',
  done: '这堂课讲完了', doneFacts: (parts: number, answers: number) => `一共讲了 ${parts} 段${answers > 0 ? `，你回答了 ${answers} 题` : ''}。要不要看看哪些真的记住了？`, toReview: '考考我', toHome: '回主页',
  tune: '声音和语速', flow: '连着讲', step: '一步一停', pace: '节奏', speed: '语速', sound: '声音', soundOn: '开着', soundOff: '静音',
  noVoice: '现在用不了语音，先用字幕讲。', follow: '回到正在讲的地方',
  part: (n: number, step: number, total: number) => `第 ${n} 段 ${step}/${total}`, failed: '没有成功，请再试一次。', loadFailed: '白板没打开', loadFailedHint: '讲过的内容都还在，再试一次就好。', retry: '重试',
  card: (title: string) => `写在白板上了：${title}`, cardAnswer: (title: string) => `在白板上回答你：${title}`, cardBusy: '正在写板书…', cardFailed: '这段板书写得不对，导师正在重写', openBoard: '去白板看',
}
export type Copy = typeof zh
const en: Copy = {
  startTitle: 'Have it explained on the board', startHint: 'The tutor talks while drawing. Raise your hand whenever you are lost.',
  topic: 'Topic', topicPlaceholder: 'e.g. how a CPU reads data from memory', background: 'What you already know (optional)', backgroundPlaceholder: 'e.g. some Python, no computer architecture',
  start: 'Start listening', starting: 'Calling the tutor…', noAgent: 'The lesson is set up, but this conversation has no running tutor yet. Send any message in the chat and it will start.',
  preparing: 'The tutor is preparing the first part…', idle: 'The tutor stopped before the first part was ready.', askPrep: 'Ask for the next part', preparingNext: 'Preparing the next part…',
  ready: 'The first part is ready. Raise your hand whenever you are lost.', play: 'Start listening', withSound: 'Sound is on', withoutSound: 'Muted, captions only', resumePlay: 'Continue', pause: 'Pause', back: 'Previous step', skip: 'Next step', nextPart: 'Continue to the next part',
  interrupt: 'Raise hand', listening: 'Go ahead, I’m listening.', questionPlaceholder: 'What was unclear?', send: 'Send', cancel: 'Never mind', thinking: 'The tutor is thinking…',
  inChat: 'The tutor did not answer on the board. Check the chat.', resume: 'Back to where we stopped', answerTag: 'Your tutor responds',
  askTag: 'Think about it', replyPlaceholder: 'Write your answer', replyInstead: 'Or say it in your own words', submit: 'Answer', skipAsk: 'Skip', skipped: 'Skipped', yourAnswer: 'Your answer: ', askFirst: 'Your turn. Pick one above, or write your own.',
  done: 'That’s the whole lesson', doneFacts: (parts, answers) => `${parts === 1 ? '1 part' : `${parts} parts`}${answers > 0 ? `, and you answered ${answers === 1 ? '1 question' : `${answers} questions`}` : ''}. Want to check what really stuck?`, toReview: 'Quiz me', toHome: 'Back to home',
  tune: 'Sound and speed', flow: 'Continuous', step: 'Step by step', pace: 'Pace', speed: 'Speed', sound: 'Sound', soundOn: 'On', soundOff: 'Muted',
  noVoice: 'Speech is not available right now, so the lesson uses captions.', follow: 'Back to the current step',
  part: (n, step, total) => `Part ${n} ${step}/${total}`, failed: 'That did not work. Please try again.', loadFailed: 'The board did not open', loadFailedHint: 'Everything you covered is still there. Try once more.', retry: 'Retry',
  card: (title) => `On the board: ${title}`, cardAnswer: (title) => `Answered on the board: ${title}`, cardBusy: 'Writing on the board…', cardFailed: 'This part had mistakes; the tutor is rewriting it', openBoard: 'Open the whiteboard',
}

export { useLocale }
export const getText = (): Copy => (getLocale() === 'zh' ? zh : en)
export const useText = (): Copy => (useLocale() === 'zh' ? zh : en)
