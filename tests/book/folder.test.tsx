// @vitest-environment jsdom
/** 整个文件夹放进来：散成一章一个文件的教材、照片文件夹、拖进来的、放不下的。 */
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { droppedFolders, sortFolder, walkFolders } from '../../src/client/book/folder.js'
import { PaperPicker } from '../../src/client/book/picker.js'
import { addFiles, addFolder, resetTrayForTests, traysNow } from '../../src/client/book/tray.js'
import { setLocale } from '../../src/client/text.js'
import { MAX_BOOKS } from '../../src/model/book/types.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
const at = (path: string) => ({ path, file: new File(['x'], path.split('/').at(-1)!) })
beforeEach(() => { setLocale('zh'); resetTrayForTests(); vi.stubGlobal('fetch', () => new Promise(() => {})) })
afterEach(() => { vi.unstubAllGlobals(); document.body.innerHTML = '' })

it('几层里的都找到，第 2 章在第 10 章前面；临时文件和系统文件不算', () => {
  const { docs, photos, skipped } = sortFolder(['书/第10章.pdf', '书/第2章.pdf', '书/附录/答案.docx', '书/.DS_Store', '书/~$答案.docx', '书/封面.jpg', '书/说明.txt'].map(at))
  expect(docs.map(({ name }) => name)).toEqual(['第2章.pdf', '第10章.pdf', '答案.docx'])
  expect([photos, skipped]).toEqual([[], 2])
})
it('重名的写上文件夹；全是照片的文件夹拼成一份', () => {
  const { docs, photos } = sortFolder(['书/上/1.pdf', '书/下/1.pdf', '书/卷子/2.jpg', '书/卷子/1.jpg'].map(at))
  expect(docs.map(({ name }) => name)).toEqual(['上 1.pdf', '下 1.pdf'])
  expect(photos.map(({ name, files }) => [name, files.map((one) => one.name)])).toEqual([['卷子', ['1.jpg', '2.jpg']]])
})
it('拖进来的文件夹：一次给不完的接着要；只拖文件的还走原来的路', async () => {
  const leaf = (name: string) => ({ name, isFile: true, isDirectory: false, file: (done: (file: File) => void) => done(new File(['x'], name)) })
  const dir = (name: string, batches: unknown[][]) => ({ name, isFile: false, isDirectory: true, createReader: () => { const rest = [...batches]; return { readEntries: (done: (list: unknown[]) => void) => done(rest.shift() ?? []) } } })
  const items = (entries: unknown[]) => entries.map((entry) => ({ kind: 'file', webkitGetAsEntry: () => entry })) as unknown as DataTransferItemList
  expect(droppedFolders(items([leaf('a.pdf')]))).toBeUndefined()
  const entries = droppedFolders(items([dir('书', [[leaf('1.pdf')], [dir('里面', [[leaf('2.pdf')]])]])]))!
  expect((await walkFolders(entries)).map(({ path }) => path)).toEqual(['书/1.pdf', '书/里面/2.pdf'])
})
it('放不下的只说一声，不一份份报错；再放别的，这句就收起来', async () => {
  const box = document.body.appendChild(document.createElement('div'))
  const root = createRoot(box)
  await act(async () => { root.render(<PaperPicker />) })
  expect(box.querySelector('[data-dt2-folder]')?.hasAttribute('webkitdirectory')).toBe(true)
  await act(async () => { addFolder(Array.from({ length: MAX_BOOKS + 3 }, (_, i) => at(`书/${i + 1}.pdf`))) })
  expect(traysNow().papers.map(({ name, trouble }) => [name, trouble])).toEqual(Array.from({ length: MAX_BOOKS }, (_, i) => [`${i + 1}.pdf`, undefined]))
  expect(box.querySelector('[data-dt2-folder-note]')?.textContent).toBe(`从文件夹里放进来 ${MAX_BOOKS} 份。还有 3 份没放：一门课最多带 ${MAX_BOOKS} 份。`)
  await act(async () => { addFiles([new File(['x'], 'a.pdf')], String) })
  expect(box.querySelector('[data-dt2-folder-note]')).toBeNull()
  await act(async () => root.unmount())
})
it('空文件夹说清楚', () => { addFolder([at('书/a.txt')]); expect(traysNow().folder).toEqual({ added: 0, left: 0, skipped: 1 }) })
