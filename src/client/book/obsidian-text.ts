/** 从 Obsidian 的库里选笔记时用到的字，中英各一份。 */
import type { Locale } from '../../model/lecture/types.js'
import { useLocale } from '../text.js'

/** 一次最多读几篇、最多去掉开头几行，和宿主那边一样（host/obsidian/http.ts 的 MOST_NOTES、MOST_DROP）。客户端不能引宿主的代码，只能照抄一份。 */
export const MOST_NOTES = 200
export const MOST_DROP = 5000

/** 宿主的 /import、/list 会说的错（ObsidianTrouble）。读岔了的话写在桌上那一份的下面（picker.tsx），这里只放字。 */
export type ObsidianTrouble = 'not-found' | 'not-notes' | 'empty' | 'too-many' | 'invalid-input' | 'body-too-big'

const zh = {
  open: '从 Obsidian 选', title: '从库里选笔记',
  keep: '只读库里的文件，不改也不写。读完的字留在本机，导师读到哪几段，才把那几段发给模型。',
  vault: '库', other: '其他文件夹…', noVaults: '没找到 Obsidian 的库。也可以直接写一个文件夹的路径。',
  ask: '文件夹的完整路径，比如 /Users/me/Documents/Notes', go: '打开', up: '上一级',
  loading: '正在列…', empty: '这个文件夹里没有笔记。往里点一层，或者换一个文件夹。',
  importFolder: '导入整个文件夹', importPicked: (count: number) => `放进选中的 ${count} 篇`,
  drop: '去掉开头 N 行', dropFrom: '去掉开头', dropLines: '行',
  dropHint: 'MinerU 等工具从 PDF 转出来的书，开头常是版权页的乱码。',
  // 列文件夹时宿主没说出具体原因（网断了、宿主自己出了错），框里说这一句
  listFailed: '没能列出这个文件夹。再试一次，或者换一个路径。',
  trouble: {
    'not-found': '找不到这个路径。看看是不是写错了，或者文件夹挪走了。', 'not-notes': '这里面没有 .md 笔记。只读 Markdown 文件。', 'empty': '文件读到了，可是里面一个字都没有。',
    'too-many': `一次最多读 ${MOST_NOTES} 篇。少选几篇，或者分几次导。`, 'invalid-input': '要写从根目录起的完整路径，比如 /Users/me/Notes。', 'body-too-big': '一次选的内容太多了，少勾几篇分两次导。',
    // satisfies 管着这几个错一个不少、一个不多；再放宽成随便哪个 code 都能查，桌上那一边按 code 找字
  } satisfies Record<ObsidianTrouble, string> as Readonly<Record<string, string>>,
}
type ObsidianCopy = typeof zh
const en: ObsidianCopy = {
  open: 'Import from Obsidian', title: 'Pick notes from a vault',
  keep: 'Files are only read, never changed. The text stays on this device; it goes to the model only as the tutor reads each part.',
  vault: 'Vault', other: 'Another folder…', noVaults: 'No Obsidian vault was found. You can also type the path of a folder.',
  ask: 'The full path of a folder, such as /Users/me/Documents/Notes', go: 'Open', up: 'Up',
  loading: 'Listing…', empty: 'No notes in this folder. Go one level down, or try another folder.',
  importFolder: 'Import this folder', importPicked: (count) => `Import ${count} selected`,
  drop: 'Skip the first N lines', dropFrom: 'Skip the first', dropLines: 'lines',
  dropHint: 'Files converted from a PDF often start with garbled cover pages.',
  listFailed: 'This folder could not be listed. Try again, or try another path.',
  trouble: {
    'not-found': 'That path could not be found. Check for a typo, or whether the folder moved.', 'not-notes': 'There are no .md notes here. Only Markdown files can be read.', 'empty': 'The files were read but contain no words.',
    'too-many': `At most ${MOST_NOTES} notes at a time. Pick fewer, or import them in several goes.`, 'invalid-input': 'Write the full path from the root, such as /Users/me/Notes.', 'body-too-big': 'Too much in one go. Pick fewer notes and import them in two batches.',
  },
}
const COPY: Record<Locale, ObsidianCopy> = { zh, en }
/** 桌上那一份下面写的错：按宿主给的 `code` 找，找不到就是 undefined，让调用的那边自己兜底。 */
export const obsidianTrouble = (locale: Locale, code: string): string | undefined => COPY[locale].trouble[code]
export const useObsidianText = (): ObsidianCopy => COPY[useLocale()]
