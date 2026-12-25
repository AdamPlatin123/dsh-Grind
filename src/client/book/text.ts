/** 放教材和资料时用到的字，中英各一份。 */
import type { Locale } from '../../model/lecture/types.js'
import { useLocale } from '../text.js'

const zh = {
  put: '放教材和资料', putHint: 'PDF、Word、PPT，也可以直接拖进来', drop: '松手，放进来', dropHint: '课本、老师的 PPT、自己的笔记都行，可以一次放几份',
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
  trouble: {
    type: '只认得 PDF、Word 和 PPT。', 'too-big': '太大了。PDF 最多 120 MB，Word 和 PPT 最多 50 MB。', scanned: '这一份是扫描或者拍照来的，里面没有能读的字，现在还学不了。',
    locked: '这一份加了密码。先去掉密码，再放进来。', broken: '打不开，文件可能坏了。', 'too-long': '页数太多了，最多 1500 页。先拆成几份再放。',
    'no-office': '这个 DSH 还不会读 Word 和 PPT。先存成 PDF 再放进来。', 'not-converted': '没读成。先存成 PDF 再放进来试试。', 'no-room': '这台电脑的硬盘满了，存不下。腾点地方再放一次。', full: '一门课最多带 5 份。', failed: '没读成，再放一次试试。',
  } as Readonly<Record<string, string>>,
  fromBook: '照着', openPage: '看整页', closePage: '收起来', turning: '正在翻到这一页…', lostPage: '这一页翻不出来了，资料可能已经从这台电脑上删掉。', sharedPage: '讲的是书上的这一页。书没有跟着课一起存，圈出来的是这几句：', sharedPlain: '讲的是书上的这一页。书没有跟着课一起存。',
}
type BookCopy = typeof zh
const en: BookCopy = {
  put: 'Add a textbook or notes', putHint: 'PDF, Word or PowerPoint. You can also drop them here', drop: 'Let go to add it', dropHint: 'Textbooks, slides or your own notes, several at once if you like',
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
  trouble: {
    type: 'Only PDF, Word and PowerPoint files work.', 'too-big': 'Too large. PDF up to 120 MB, Word and PowerPoint up to 50 MB.', scanned: 'This is a scan or photos, with no readable text. It cannot be taught yet.',
    locked: 'This file has a password. Remove it first, then add the file again.', broken: 'It would not open. The file may be damaged.', 'too-long': 'Too many pages, 1500 at most. Split it first.',
    'no-office': 'This version of DSH cannot read Word or PowerPoint yet. Save it as a PDF first.', 'not-converted': 'That did not work. Save it as a PDF and try again.', 'no-room': 'The disk on this computer is full. Free up some space and add it again.', full: 'A course can use 5 files at most.', failed: 'That did not work. Please add it again.',
  },
  fromBook: 'From', openPage: 'Whole page', closePage: 'Fold it back', turning: 'Turning to this page…', lostPage: 'This page is gone. The file may have been removed from this computer.', sharedPage: 'This part is about a page of a book. The book was not saved with the lesson. The marked words:', sharedPlain: 'This part is about a page of a book. The book was not saved with the lesson.',
}
export const bookText = (locale: Locale): BookCopy => (locale === 'zh' ? zh : en)
export const useBookText = (): BookCopy => bookText(useLocale())
