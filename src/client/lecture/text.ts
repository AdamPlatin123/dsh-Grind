/** 白板讲课的界面文字，中英各一份。语言和插件其余部分共用一个开关（`../text.ts`）。 */
import { getLocale, useLocale } from '../text.js'

const zh = {
  startTitle: '在白板上讲这个主题', startHint: '导师会一边讲一边在白板上写。听不懂随时可以打断。',
  topic: '主题', topicPlaceholder: '比如：CPU 是怎么从内存里取数据的', background: '你已经会什么（选填）', backgroundPlaceholder: '比如：会一点 Python，没学过计算机组成',
  start: '开始讲课', starting: '正在叫导师…', noAgent: '课已经建好，但这个对话还没有启动导师。在右边随便发一句话，导师就会开始备课。',
  preparing: '导师正在备第一段课…', idle: '导师停下了，还没有备好课。', askPrep: '请导师接着准备', preparingNext: '正在准备下一段…',
  ready: '第一段课备好了。点「开始讲」，听不懂就随时打断。', play: '开始讲', resumePlay: '接着讲', pause: '暂停', back: '上一步', skip: '下一步', nextPart: '接着讲下一段',
  interrupt: '打断提问', questionPlaceholder: '哪里没听懂？', send: '发送', cancel: '不问了，接着讲', thinking: '导师正在想怎么回答…',
  inChat: '导师没有在白板上回答，可以看看右边的对话。', resume: '回到刚才讲到的地方', answerTag: '导师的回应',
  askTag: '想一想', replyPlaceholder: '写下你的回答', submit: '回答', skipAsk: '先跳过', skipped: '这题跳过了', yourAnswer: '你的回答：', askFirst: '先回答上面的题',
  done: '这堂课讲完了', flow: '连着讲', step: '讲一步停一步', pace: '节奏', speed: '语速', sound: '声音', soundOff: '没有声音',
  noVoice: '现在用不了语音，先用字幕讲。', follow: '回到正在讲的地方',
  part: (n: number, step: number, total: number) => `第 ${n} 段 · ${step}/${total}`, failed: '没有成功，请再试一次。', loadFailed: '白板读不出来，请重试。', retry: '重试',
  card: (title: string, steps: number) => `白板：${title}（${steps} 步）`, cardAnswer: (title: string) => `白板回答：${title}`, cardBusy: '正在写板书…', cardFailed: '这段板书写得不对，导师正在重写', openBoard: '去白板看',
}
export type Copy = typeof zh
const en: Copy = {
  startTitle: 'Teach this topic on the whiteboard', startHint: 'The tutor talks while writing on the board. Interrupt whenever you are lost.',
  topic: 'Topic', topicPlaceholder: 'e.g. how a CPU reads data from memory', background: 'What you already know (optional)', backgroundPlaceholder: 'e.g. some Python, no computer architecture',
  start: 'Start the lesson', starting: 'Calling the tutor…', noAgent: 'The lesson is set up, but this conversation has no running tutor yet. Send any message in the chat and it will start.',
  preparing: 'The tutor is preparing the first part…', idle: 'The tutor stopped before the first part was ready.', askPrep: 'Ask for the next part', preparingNext: 'Preparing the next part…',
  ready: 'The first part is ready. Press Start, and interrupt whenever you are lost.', play: 'Start', resumePlay: 'Continue', pause: 'Pause', back: 'Previous step', skip: 'Next step', nextPart: 'Continue to the next part',
  interrupt: 'Interrupt', questionPlaceholder: 'What was unclear?', send: 'Send', cancel: 'Never mind, go on', thinking: 'The tutor is thinking…',
  inChat: 'The tutor did not answer on the board. Check the chat.', resume: 'Back to where we stopped', answerTag: 'Your tutor responds',
  askTag: 'Think about it', replyPlaceholder: 'Write your answer', submit: 'Answer', skipAsk: 'Skip', skipped: 'Skipped', yourAnswer: 'Your answer: ', askFirst: 'Answer above first',
  done: 'Lesson finished', flow: 'Continuous', step: 'Stop after each step', pace: 'Pace', speed: 'Speed', sound: 'Sound', soundOff: 'Muted',
  noVoice: 'Speech is not available right now, so the lesson uses captions.', follow: 'Back to the current step',
  part: (n, step, total) => `Part ${n} · ${step}/${total}`, failed: 'That did not work. Please try again.', loadFailed: 'Could not load the whiteboard.', retry: 'Retry',
  card: (title, steps) => `Whiteboard: ${title} (${steps} steps)`, cardAnswer: (title) => `Whiteboard answer: ${title}`, cardBusy: 'Writing on the board…', cardFailed: 'This part had mistakes; the tutor is rewriting it', openBoard: 'Open the whiteboard',
}

export { useLocale }
export const getText = (): Copy => (getLocale() === 'zh' ? zh : en)
export const useText = (): Copy => (useLocale() === 'zh' ? zh : en)
