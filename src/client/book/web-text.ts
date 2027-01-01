/** 照网上的课学时用到的字，中英各一份。 */
import type { Locale } from '../../model/lecture/types.js'
import { useLocale } from '../text.js'

interface Facts { readonly school: string; readonly hard: number; readonly hours: string }
/** 官网直连接口按成功请求计费。若本地没能显示内容，不能据此判定服务端没计费。
 * https://api-docs.deepseek.com/zh-cn/guides/search/ 及 https://api-docs.deepseek.com/zh-cn/guides/fetch/ */
export const SEARCH_YUAN = 5 / 1000
const FETCH_YUAN = 5 / 1000
const zh = {
  open: '照网上的课学', which: '想跟哪门课？', pick: '挑一门课，或者贴一个网址', keep: '读到的文字留在本机。导师用到哪几段，才把那几段发给模型。', ask: '贴课程网页或 B 站分集课的网址，或者写想学什么，比如「操作系统」', read: '读这个网址', free: '不花钱，直接从这台电脑去读。只读公开的网页，不带你的登录信息。',
  guide: '可以跟的公开课', guideFrom: '选自 CS 自学指南', look: '看看网站', take: '照它排课', taken: '放好了',
  facts: ({ school, hard, hours }: Facts): string => [school, hours && `约 ${hours} 小时`, hard > 0 && `难度 ${hard}/5`].filter(Boolean).join(' · '), need: (what: string) => `要先会：${what}`,
  search: '用 DeepSeek 搜课程', searching: '正在搜…', cost: `搜一次约 ${SEARCH_YUAN} 元，从你的 DeepSeek 余额扣，金额以账单为准。`, sends: '只发出这一句：',
  find: {
    open: '找考纲和往年卷', lead: '有考纲和往年卷，哪些是重点才说得准。找不到也能开始，只是重点靠估计。', ask: '学校、课名，或者是什么考试，比如「浙江大学 数据结构 期末」',
    search: '搜考纲和往年卷', searching: '正在搜和挑…', cost: `搜 2 次约 ${2 * SEARCH_YUAN} 元，从你的 DeepSeek 余额扣，金额以账单为准。搜完用你平时的模型挑一遍，另算。`, sends: '搜的是这两句：',
    kinds: { syllabus: '考纲', exam: '往年卷' }, none: { syllabus: '没找到合适的考纲。', exam: '没找到合适的往年卷。' }, missed: { syllabus: '考纲没搜成，可以再搜一次，只补这一类。', exam: '往年卷没搜成，可以再搜一次，只补这一类。' },
    unpicked: '模型没挑成，下面是按来源排的，先点开看看。', page: '这是网页，剪不成题。里面有文件的话，下好再放进来。', add: (count: number): string => (count > 0 ? `放进来（${count} 份）` : '勾了再放进来'), full: '放不下更多了。',
    books: '教材', checked: '出处核对过，要自己去下载或借', access: { download: '免费 PDF', online: '免费在线看', buy: '要买或借', unknown: '' } as Readonly<Record<string, string>>,
  },
  offline: '使用 DeepSeek 搜索或读网页需要 DSH 0.4 或更高版本。先在 DSH 里登录 DeepSeek，或者填好 API Key。贴网址直接读不受影响。',
  hits: 'DeepSeek 搜到的', empty: '没有可显示的结果。换个说法再试试。', refused: 'DeepSeek 没接这句话。换个说法再试试。',
  pdf: '也可以把网页存成 PDF，再把文件放进来。',
  again: `请 DeepSeek 读这个网址（约 ${FETCH_YUAN} 元，从 DeepSeek 余额扣）`, pages: (count: number) => `读了 ${count} 个网页`, paid: '正文是 DeepSeek 读来的', site: '打开网站',
  trouble: {
    'web-link': '这不像一个能打开的网址，看看有没有少写什么。', 'web-pdf': '这个地址是一份 PDF。先下载，再把文件放进来。', 'web-closed': '这个网站没打开。可能要登录，也可能不让程序读。', 'web-thin': '网页打开了，可是几乎没有字。这种网页多半要运行脚本才显示内容。', 'web-video': '视频里讲的话读不到。B 站的课，有分集目录的才读得成。别的视频，可以把讲义或字幕存成文件放进来。',
    'ds-no-key': '需要 DSH 0.4 或更高版本。请在 DSH 里重新登录 DeepSeek 或检查 API Key。', 'ds-no-balance': 'DeepSeek 账号余额不够。', 'ds-busy': 'DeepSeek 那边正忙，过一会儿再试。', 'ds-refused': 'DeepSeek 也没能读到。可以把内容存成 PDF 放进来。', 'ds-failed': '没能收到完整结果。请先核对 DeepSeek 账单，再决定要不要重试。',
  } as Readonly<Record<string, string>>,
}
type WebCopy = typeof zh
const en: WebCopy = {
  open: 'Follow an online course', which: 'Which course would you like to follow?', pick: 'Choose a course or paste a link', keep: 'The text stays on this device. It goes to the model only as the tutor reads each part.', ask: 'Paste a course link, or type a subject such as “operating systems”', read: 'Read this page', free: 'Free. This computer reads the page directly. Public pages only, without your sign-ins.',
  guide: 'Open courses you can follow', guideFrom: 'From the CS self-learning guide', look: 'Visit', take: 'Plan from this', taken: 'Added',
  facts: ({ school, hard, hours }) => [school, hours && `about ${hours} hours`, hard > 0 && `difficulty ${hard}/5`].filter(Boolean).join(' · '), need: (what) => `Know first: ${what}`,
  search: 'Search with DeepSeek', searching: 'Searching…', cost: `About ¥${SEARCH_YUAN} per search, charged to your DeepSeek balance at the current rate.`, sends: 'Only this is sent:',
  find: {
    open: 'Find a syllabus and past papers', lead: 'With a syllabus and past papers, the tutor can tell what matters most. You can start without them, but the focus will be a guess.', ask: 'School and course, or the exam, such as “AP Chemistry”',
    search: 'Search for both', searching: 'Searching and choosing…', cost: `2 searches, about ¥${2 * SEARCH_YUAN}, charged to your DeepSeek balance at the current rate. Your usual model then goes through the results, which costs extra.`, sends: 'Searches sent:',
    kinds: { syllabus: 'Syllabus', exam: 'Past papers' }, none: { syllabus: 'No suitable syllabus found.', exam: 'No suitable past papers found.' }, missed: { syllabus: 'The syllabus search failed. Search again to fill in just this part.', exam: 'The past paper search failed. Search again to fill in just this part.' },
    unpicked: 'The model could not choose, so these are ordered by source. Look before you add.', page: 'This is a web page, so its questions cannot be cut out. If it offers a file, download that and add it.', add: (count) => (count > 0 ? `Add ${count} ${count === 1 ? 'item' : 'items'}` : 'Tick what you want first'), full: 'There is no room for more.',
    books: 'Textbooks', checked: 'Sources checked. Download or borrow one yourself.', access: { download: 'Free PDF', online: 'Free online', buy: 'Buy or borrow', unknown: '' },
  },
  offline: 'DeepSeek search and page reading require DSH 0.4 or later. Sign in to DeepSeek in DSH or add an API key. You can still paste a public link.',
  hits: 'Found by DeepSeek', empty: 'No results to show. Try other words.', refused: 'DeepSeek did not accept these words. Try other words.',
  pdf: 'You can also save the page as a PDF and add the file.',
  again: `Send this link to DeepSeek to read (about ¥${FETCH_YUAN}, charged to your DeepSeek balance)`, pages: (count) => `${count} web ${count === 1 ? 'page' : 'pages'} read`, paid: 'text read by DeepSeek', site: 'Open website',
  trouble: {
    'web-link': 'This does not look like a working link. Check whether something is missing.', 'web-pdf': 'This address is a PDF. Download it first, then add the file.', 'web-closed': 'The website did not open. It may need a sign-in or block programs.', 'web-thin': 'The page opened but has almost no words. It probably needs scripts to show its content.', 'web-video': 'What is said in a video cannot be read. A Bilibili course works when it has an episode list. For other videos, save the slides or subtitles as a file and add that.',
    'ds-no-key': 'Use DSH 0.4 or later. Sign back in to DeepSeek in DSH or check your API key.', 'ds-no-balance': 'Your DeepSeek balance is too low.', 'ds-busy': 'DeepSeek is busy. Try again soon.', 'ds-refused': 'DeepSeek could not read it either. You can save the content as a PDF and add that.', 'ds-failed': 'The result was incomplete. Check your DeepSeek bill before retrying.',
  },
}
const COPY: Record<Locale, WebCopy> = { zh, en }
export const useWebText = (): WebCopy => COPY[useLocale()]
