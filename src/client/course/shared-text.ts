/** 「发给别人」「放进别人的课」两处的字。 */
import type { Locale } from '../../model/lecture/types.js'

const listed = (names: readonly string[]): string => names.map((name) => `《${name}》`).join('、')

const zh = {
  give: '整门课发给别人', giveHint: '把排好的课存成一个文件，别人放进自己的 DSH-Grind 就能学',
  how: '存成一个文件，用微信、邮件发都行。对方也要装新版的 DSH-Grind，在主页点「放进别人的课」选它，就有一样的课，从第 1 节学起。',
  inside: (count: number, books: readonly string[]) => `文件里有：课名、${count} 节课的标题和要点、每节多久、排在第几天${books.length ? `，还有照着${listed(books)}的第几页讲` : ''}。标题和要点原样带过去，里面要是写了你自己的事，先改掉再存。`,
  outside: '文件里没有：你的回答和错题、学到哪了、聊天记录、已经讲过的内容、书和卷子的文件。',
  save: '存成文件', saving: '正在存…', saved: (name: string) => `存好了，文件叫「${name}」。`, giveFailed: '没有存成，再点一次。', close: '收起',
  fileName: (title: string) => `${title}（DSH-Grind 课程）.json`,
  take: '放进别人的课', takeHint: '选别人用 DSH-Grind 存出来的课程文件，也可以直接拖进来',
  trouble: {
    'not-course': '这个文件不是 DSH-Grind 的课。请选别人点「整门课发给别人」存出来的那一个。',
    newer: '这个文件是用新一点的 DSH-Grind 存的。先更新插件，再放一次。',
    broken: '这个文件不完整，读不出一门课。请对方重新存一份发来。',
  },
  from: '别人发给你的',
  level: '你的底子怎么样？', levelHint: '导师照这个来讲。不选也行，它会边讲边看。',
  lacks: (names: readonly string[]) => `这门课是照着${listed(names)}排的`,
  lacksHint: '你有同一本的话放进来，导师就照着书讲，还能把书页放上白板。没有也能学，照要点讲。',
  paperHint: '先把这篇论文放进来才能开始。',
  put: '放进我的那一份', putting: '正在读…', putFailed: '没有读成，再放一次试试。',
  unused: {
    other: (name: string) => `《${name}》和原来那本的目录、页数对不上，没有用。`,
    unread: (name: string) => `《${name}》是扫描的，要讲的那几页还没有认字。先回主页放这本书、点认字，认好再回来就接上了。`,
    reading: (name: string) => `《${name}》还在读，等一会儿再放一次。`,
  },
  site: '原来还照着这个网页：',
}
const en: typeof zh = {
  give: 'Send the whole course', giveHint: 'Save the plan as a file that someone else can study in their own DSH-Grind',
  how: 'It is saved as one file you can send any way you like. They also need the latest DSH-Grind. There they choose “Add a course from someone” on the home page, pick the file, and get the same course and start from lesson 1.',
  inside: (count, books) => `In the file: the course name, the titles and points of ${count} lessons, how long each takes and its day${books.length ? `, and which pages of ${books.join(', ')} it follows` : ''}. Titles and points go as they are, so if any mention you, change them first.`,
  outside: 'Not in the file: your answers and mistakes, your progress, the chat, what has been taught so far, and the files of books or exam papers.',
  save: 'Save the file', saving: 'Saving…', saved: (name) => `Saved as “${name}”.`, giveFailed: 'It was not saved. Please try again.', close: 'Close',
  fileName: (title) => `${title} (DSH-Grind course).json`,
  take: 'Add a course from someone', takeHint: 'Choose a course file saved from DSH-Grind, or drop it here',
  trouble: {
    'not-course': 'This is not a DSH-Grind course. Choose the file they saved with “Send the whole course”.',
    newer: 'This file was saved by a newer DSH-Grind. Update the plugin first, then add it again.',
    broken: 'This file is incomplete, so the course cannot be read. Ask them to save it again.',
  },
  from: 'Sent to you',
  level: 'How much do you know already?', levelHint: 'The tutor teaches to fit this. You can skip it, and the tutor will find out as you go.',
  lacks: (names) => `This course follows ${names.join(', ')}`,
  lacksHint: 'If you have the same book, add it. The tutor will teach from it and can put its pages on the board. Without it, the tutor teaches from the points.',
  paperHint: 'Add this paper before you start.',
  put: 'Add my copy', putting: 'Reading…', putFailed: 'It could not be read. Please try again.',
  unused: {
    other: (name) => `“${name}” does not match the contents or page count of the original, so it was not used.`,
    unread: (name) => `“${name}” is a scan and the pages needed have not been recognized yet. Add it on the home page, have its text recognized, then come back.`,
    reading: (name) => `“${name}” is still being read. Add it again in a moment.`,
  },
  site: 'It also followed this website:',
}
export const sharedText = (locale: Locale): typeof zh => (locale === 'zh' ? zh : en)
