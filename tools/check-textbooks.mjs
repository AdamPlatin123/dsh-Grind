/** pnpm build 后运行 node tools/check-textbooks.mjs [--online]。默认不联网。 */
import { Textbook } from '../lib/model/book/textbook.js'
import { catalog, chapterCard, topicOf } from '../lib/host/textbooks/catalog.js'
import { topics } from '../lib/host/textbooks/topics.js'
import { probe } from '../lib/host/textbooks/public-web.js'

const ids = new Set()
const urls = new Map()
const errors = []
for (const item of catalog) {
  const { id, chapters, access, url, evidence, pdf, bytes } = item
  const result = Textbook.safeParse(item)
  if (!result.success) errors.push([id, result.error.message])
  if (ids.has(id)) errors.push([id, '重复编号'])
  ids.add(id)
  if (!Object.keys(chapters).length) errors.push([id, '没有章节'])
  for (const topic of Object.keys(chapters)) {
    const part = chapterCard(item, topic)
    if (part.url !== url) urls.set(JSON.stringify([part.url, false]), [{ id, bytes: null }])
    if (part.evidence !== evidence) urls.set(JSON.stringify([part.evidence, false]), [{ id, bytes: null }])
    if (part.pdf && part.pdf !== pdf) {
      if (!Textbook.safeParse(part).success) errors.push([id, topic, '分章记录不全'])
      urls.set(JSON.stringify([part.pdf, true]), [{ id, bytes: part.bytes }])
    }
    const words = topics[topic]
    if (!words?.some((word) => /[一-龥]/.test(word)) || !words.some((word) => /[a-z]/i.test(word))) errors.push([id, topic, '缺中英文主题'])
  }
  if ((item.format === 'PDF (chapter)') !== Boolean(item.pdfChapter)) errors.push([id, '请核对分章下载信息'])
  if ((access === 'download') !== Boolean(pdf)) errors.push([id, '下载状态和直链不符'])
  for (const link of new Set([url, evidence, pdf].filter(Boolean))) {
    const key = JSON.stringify([link, link === pdf || /\.pdf(?:[?#]|$)/i.test(link)])
    urls.set(key, [...urls.get(key) ?? [], { id, bytes: link === pdf ? bytes : null }])
  }
}
for (const [key, terms] of Object.entries(topics)) {
  for (const term of terms.slice(0, 2)) if (topicOf(term) !== key) errors.push([key, term, '匹配成', topicOf(term)])
}
console.log(`${ids.size} 本，${urls.size} 个链接`)
if (process.argv.includes('--online')) {
  const entries = [...urls]
  async function check() {
    while (entries.length) {
      const [key, items] = entries.shift()
      const [link, pdf] = JSON.parse(key)
      try {
        const result = await probe(link, { pdf })
        for (const { id, bytes } of items) if (pdf && bytes && result.bytes && bytes !== result.bytes) errors.push([id, '文件大小已变，请复核', result.bytes])
      } catch (error) {
        errors.push([items.map(({ id }) => id).join(', '), pdf ? 'PDF' : '介绍或许可页', new URL(link).hostname, error.message])
      }
    }
  }
  await Promise.all([check(), check(), check()])
}
for (const error of errors) console.error(...error)
if (errors.length) process.exitCode = 1
else console.log(process.argv.includes('--online') ? '字段、地址和 PDF 文件头已查' : '字段和编号已查，未联网')
