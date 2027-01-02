/**
 * 补书时借用主页的目录和扫描。按课程分桌，本机只暂存书架编号和勾选，不存书页。
 * 勾好的存进课程以后，界面手里的课程还是旧的，回来时从 `borrowed.lately` 里拿。
 */
import type { DraftBook as Draft } from '../../model/book/textbook.js'
import { MAX_BOOKS } from '../../model/book/types.js'
import type { Span } from '../../model/book/types.js'
import { request } from '../request.js'
import { borrowed, dropPaper, layDraft, put, traysNow, watchTray } from './tray.js'

const draftKey = (session: string): string => 'diagnostic-tutor:textbooks:' + session
let saving = Promise.resolve()
export function closeDraft(session: string): void {
  if (borrowed.desk === session) borrowed.desk = undefined
  borrowed.lately.delete(session)
  try { localStorage.removeItem(draftKey(session)) } catch { /* 存储被禁用 */ }
}
export function borrowTray(session: string, savedRows: readonly Draft[] = []): () => void {
  const { papers: home, folder, pending } = traysNow()
  const key = draftKey(session)
  borrowed.desk = session
  borrowed.away = home
  put({ papers: [], folder: undefined, pending: undefined })
  let drafts = borrowed.lately.get(session) ?? savedRows
  // 浏览器里仅暂存还没落盘的勾选。宿主重启换端口也能从课程中恢复。
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as Draft[] | null
    if (Array.isArray(saved)) drafts = saved.filter((row) => /^b[\da-f]{10}$/.test(row?.id) && Array.isArray(row.chosen) && Array.isArray(row.range)).slice(0, MAX_BOOKS)
  } catch { /* 本地缓存不可用 */ }
  const restoring = new Set<number>()
  let previous = JSON.stringify(savedRows)
  const save = (): void => {
    if (borrowed.desk !== session || traysNow().papers.some(({ book, trouble, key }) => !book && (!trouble || restoring.has(key)))) return
    const rows = traysNow().papers.flatMap(({ book, chosen, range, more, byPage, out }): Draft[] => book ? [{ id: book.id, chosen: [...chosen], range: [range[0], range[1]], ...(more?.length ? { more: more.map(([a, b]) => [a, b] as Span) } : {}), ...(byPage ? { byPage } : {}), ...(out ? { out } : {}) }] : [])
    const value = JSON.stringify(rows)
    if (value === previous) return
    previous = value
    borrowed.lately.set(session, rows)
    try { localStorage.setItem(key, value) } catch { /* 仍然可以选书 */ }
    saving = saving.then(async () => {
      if (previous !== value) return
      const body = JSON.stringify({ sessionId: session, draft: rows })
      await request('/textbooks/draft', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: new Blob([body]).size <= 64 * 1024 }, 'course')
      try { if (localStorage.getItem(key) === value) localStorage.removeItem(key) } catch { /* 课程里已有 */ }
    }).catch(() => { if (previous === value) previous = '' })
  }
  for (const draft of drafts) restoring.add(layDraft(draft))
  const unwatch = watchTray(save)
  return () => {
    unwatch()
    for (const paper of traysNow().papers) dropPaper(paper.key)
    borrowed.desk = undefined
    const papers = borrowed.away
    borrowed.away = []
    put({ papers, folder, pending })
  }
}
