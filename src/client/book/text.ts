/** 放教材和资料时用到的字，中英各一份。 */
import type { Locale } from '../../model/lecture/types.js'
import { useLocale } from '../text.js'

const zh = {
  put: '放教材和往年卷子', putHint: 'PDF、Word、PPT，也可以直接拖进来', drop: '松手，放进来', dropHint: '课本、老师的 PPT、往年卷子都行，可以一次放几份',
  before: '以前放过的', use: (name: string) => `用「${name}」`, forget: (name: string) => `从这台电脑上删掉存着的「${name}」`, forgetHint: '只删这里存着的一份，你自己的原文件不动', inUse: '有课在用它，先留着',
  reading: '正在读，认一认目录…', remove: '不带这一份',
  size: { pdf: (count: number) => `${count} 页`, word: (count: number) => `${count} 页`, slides: (count: number) => `${count} 张` },
  chosen: (count: number, slides: boolean) => (count === 0 ? '还没选要学哪里' : `选了 ${count} ${slides ? '张' : '页'}`), all: '全选', none: '全不选',
  which: '要学哪几章？没勾的不讲。', open: (title: string) => `看「${title}」里有哪几节`, noChapters: '没找到目录，直接说学第几页到第几页：', from: '从第几页', to: '到第几页', until: '到',
  some: (count: number) => `有 ${count} 页没有能读的字，多半是图片`,
  much: (count: number) => `一共 ${count} 页，一门课讲不细。先挑一两章，学完再学下面的。`,
  stay: '资料只存在这台电脑上。导师备课时读到哪几页，才把那几页发给模型。',
  topic: '有特别想弄懂的就写在这，不写就照着资料从头学', wait: '还在读…', pick: '先勾上要学的章节',
  title: (names: readonly string[], chapter: string | undefined) => names.map((name) => `《${name}》`).join('') + (chapter ? ` ${chapter}` : ''),
  examTitle: (names: readonly string[], papers: number, book: boolean) => (book ? `${names.map((name) => `《${name}》`).join('')}和 ${papers} 张往年卷子` : papers === 1 ? `《${names[0]}》` : `《${names[0]}》等 ${papers} 张往年卷子`),
  role: '这一份是什么', roles: ['教材、资料', '往年卷子'],
  exam: {
    found: (papers: number, count: number) => (count === 0 ? '没认出题号，导师会自己翻一遍，把题找出来' : papers > 1 ? `里面有 ${papers} 张卷子，剪出 ${count} 道题` : `剪出 ${count} 道题`),
    later: '开始以后再把题一道道剪出来', next: '点「开始」以后，导师把考同一个考点的题叠成一摞，你来挑复习哪几摞。', whole: '整本都带上', which: '只学其中几章？不勾就整本都能翻，考到哪里翻到哪里。',
    topic: '哪门课、什么时候考，想写就写，不写也能开始',
  },
  cutFrom: '剪自', lostExam: '这道题翻不出来了，卷子可能已经从这台电脑上删掉。', sharedExam: '讲的是往年卷子上的这道题。卷子没有跟着课一起存，圈出来的是这几句：', sharedExamPlain: '讲的是往年卷子上的这道题。卷子没有跟着课一起存。',
  trouble: {
    type: '只认得 PDF、Word 和 PPT。', 'too-big': '太大了。PDF 最多 120 MB，Word 和 PPT 最多 50 MB。', scanned: '这一份是扫描或者拍照来的，里面没有能读的字，现在还学不了。',
    locked: '这一份加了密码。先去掉密码，再放进来。', broken: '打不开，文件可能坏了。', 'too-long': '页数太多了，最多 1500 页。先拆成几份再放。',
    'no-office': '这个 DSH 还不会读 Word 和 PPT。先存成 PDF 再放进来。', 'not-converted': '没读成。先存成 PDF 再放进来试试。', 'no-room': '这台电脑的硬盘满了，存不下。腾点地方再放一次。', full: '一门课最多带 8 份。', failed: '没读成，再放一次试试。',
  } as Readonly<Record<string, string>>,
  fromBook: '照着', openPage: '看整页', closePage: '收起来', turning: '正在翻到这一页…', lostPage: '这一页翻不出来了，资料可能已经从这台电脑上删掉。', sharedPage: '讲的是书上的这一页。书没有跟着课一起存，圈出来的是这几句：', sharedPlain: '讲的是书上的这一页。书没有跟着课一起存。',
}
type BookCopy = typeof zh
const en: BookCopy = {
  put: 'Add a textbook or past papers', putHint: 'PDF, Word or PowerPoint. You can also drop them here', drop: 'Let go to add it', dropHint: 'Textbooks, slides or past exam papers, several at once if you like',
  before: 'Added earlier', use: (name) => `Use “${name}”`, forget: (name) => `Delete the stored copy of “${name}” from this computer`, forgetHint: 'Only the copy kept here. Your own file stays', inUse: 'A course still uses it, so it stays',
  reading: 'Reading it and finding the contents…', remove: 'Leave this one out',
  size: { pdf: (count) => (count === 1 ? '1 page' : `${count} pages`), word: (count) => (count === 1 ? '1 page' : `${count} pages`), slides: (count) => (count === 1 ? '1 slide' : `${count} slides`) },
  chosen: (count) => (count === 0 ? 'nothing chosen yet' : `${count} chosen`), all: 'Select all', none: 'Clear',
  which: 'Which chapters? The rest will not be taught.', open: (title) => `Show the sections of “${title}”`, noChapters: 'No table of contents found. Say which pages to learn:', from: 'From page', to: 'To page', until: 'to',
  some: (count) => `${count} ${count === 1 ? 'page has' : 'pages have'} no readable text, probably pictures`,
  much: (count) => `${count} pages is too much for one course. Pick a chapter or two first, then come back for the rest.`,
  stay: 'Your files stay on this computer. Only the pages the tutor reads for a lesson are sent to the model.',
  topic: 'Anything you really want to understand? Leave it empty to go through the material', wait: 'Reading…', pick: 'Tick the chapters first',
  title: (names, chapter) => names.join(' + ') + (chapter ? `: ${chapter}` : ''),
  examTitle: (names, papers, book) => (book ? `${names.join(' + ')} and ${papers} past ${papers === 1 ? 'paper' : 'papers'}` : papers === 1 ? names[0]! : `${names[0]} and ${papers - 1} more past ${papers === 2 ? 'paper' : 'papers'}`),
  role: 'What is this', roles: ['Textbook or notes', 'Past exam paper'],
  exam: {
    found: (papers, count) => (count === 0 ? 'No question numbers found. The tutor will read it and find the questions' : papers > 1 ? `${papers} papers inside, ${count} questions cut out` : `${count} ${count === 1 ? 'question' : 'questions'} cut out`),
    later: 'The questions are cut out after you start', next: 'After you press Start, the tutor stacks questions on the same topic together, and you choose which stacks to review.', whole: 'the whole book', which: 'Only some chapters? Leave them empty and the tutor looks up whatever the papers ask.',
    topic: 'Which course, and when is the exam? Leave it empty if you like',
  },
  cutFrom: 'Cut from', lostExam: 'This question is gone. The paper may have been removed from this computer.', sharedExam: 'This part is about a question from a past paper. The paper was not saved with the lesson. The marked words:', sharedExamPlain: 'This part is about a question from a past paper. The paper was not saved with the lesson.',
  trouble: {
    type: 'Only PDF, Word and PowerPoint files work.', 'too-big': 'Too large. PDF up to 120 MB, Word and PowerPoint up to 50 MB.', scanned: 'This is a scan or photos, with no readable text. It cannot be taught yet.',
    locked: 'This file has a password. Remove it first, then add the file again.', broken: 'It would not open. The file may be damaged.', 'too-long': 'Too many pages, 1500 at most. Split it first.',
    'no-office': 'This version of DSH cannot read Word or PowerPoint yet. Save it as a PDF first.', 'not-converted': 'That did not work. Save it as a PDF and try again.', 'no-room': 'The disk on this computer is full. Free up some space and add it again.', full: 'A course can use 8 files at most.', failed: 'That did not work. Please add it again.',
  },
  fromBook: 'From', openPage: 'Whole page', closePage: 'Fold it back', turning: 'Turning to this page…', lostPage: 'This page is gone. The file may have been removed from this computer.', sharedPage: 'This part is about a page of a book. The book was not saved with the lesson. The marked words:', sharedPlain: 'This part is about a page of a book. The book was not saved with the lesson.',
}
export const bookText = (locale: Locale): BookCopy => (locale === 'zh' ? zh : en)
export const useBookText = (): BookCopy => bookText(useLocale())
