/**
 * 把一堂课存成一个网页文件，发给没装 DSH 的人也能听。
 *
 * - 文件里有三样：讲课的内容、用到的图片、播放器（`lib/share.js`，和白板是同一套组件）。不联网，双击就开。
 * - 只放导师讲的课。学习者的回答、举手问的话和导师对它的回应、对话编号、时间，都不写进去。
 * - 内容是模型写的，按数据放进去，不当程序跑：页面只许运行这一份播放器（按指纹认），不许连网。
 */
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { z } from 'zod'

import { SAFE_KEY } from '../../model/lecture/schema.js'
import type { LectureView, Picture, SharedLesson } from '../../model/lecture/types.js'
import type { WebServerLike } from '../http.js'
import { guarded } from '../trust-fence.js'
import type { Pictures } from './pictures.js'
import type { LectureStore } from './store.js'

export const SHARE_PREFIX = '/diagnostic-tutor/share'
/** 编译以后在 `lib/host/lecture/`，播放器在 `lib/`。 */
const PLAYER = new URL('../../share.js', import.meta.url)
const MAX_BODY = 512 * 1024
const Body = z.strictObject({ key: z.string().regex(SAFE_KEY), cover: z.string().max(400_000).regex(/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/).optional() })

async function bodyOf(req: IncomingMessage): Promise<z.infer<typeof Body> | undefined> {
  const chunks: Buffer[] = []
  let total = 0
  for await (const chunk of req) {
    total += (chunk as Buffer).length
    if (total > MAX_BODY) return undefined
    chunks.push(chunk as Buffer)
  }
  try { return Body.safeParse(JSON.parse(Buffer.concat(chunks).toString('utf8'))).data } catch { return undefined }
}

/** 能给别人看的那部分。 */
export async function sharedOf({ lecture, segments }: LectureView, pictures: Pick<Pictures, 'read'>): Promise<SharedLesson> {
  const parts = segments.filter(({ kind, dropped }) => kind === 'lesson' && !dropped).map(({ title, steps }) => ({ title, steps }))
  const picks = parts.flatMap(({ steps }) => steps.flatMap(({ do: action }) => (action?.type === 'picture' ? [action.pick] : [])))
  const kept: Record<string, Picture> = {}
  for (const pick of new Set(picks)) { const picture = await pictures.read(pick); if (picture) kept[pick] = picture }
  return { v: 1, topic: lecture.topic, locale: lecture.locale, parts, pictures: kept }
}

const escapeHtml = (text: string): string => text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`)
/** 放进 `<script>` 里不会提前结束标签。 */
const inert = (json: string): string => json.replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')

export function pageOf(lesson: SharedLesson, player: string): string {
  const code = player.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--')
  const hash = createHash('sha256').update(code).digest('base64')
  const rules = `default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'`
  return `<!DOCTYPE html>
<html lang="${lesson.locale === 'zh' ? 'zh-CN' : 'en'}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${rules}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(lesson.topic)}</title>
<style>html, body { height: 100%; margin: 0; } body { font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", "Segoe UI", sans-serif; } #app { height: 100%; height: 100dvh; }</style>
</head>
<body>
<div id="app"></div>
<script type="application/json" id="lesson">${inert(JSON.stringify(lesson))}</script>
<script>${code}</script>
</body>
</html>
`
}

export function createShareHandler(store: Pick<LectureStore, 'view'>, pictures: Pick<Pictures, 'read'>, player: () => Promise<string> = () => readFile(PLAYER, 'utf8')): ReturnType<typeof guarded> {
  const fail = (res: ServerResponse, status: number, code: string): void => { res.statusCode = status; res.setHeader('content-type', 'application/json; charset=utf-8'); res.end(JSON.stringify({ ok: false, error: { code } })) }
  return guarded(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1')
    if (req.method !== 'POST' || url.pathname !== `${SHARE_PREFIX}/lesson`) return fail(res, 404, 'not-found')
    const body = await bodyOf(req)
    if (!body) return fail(res, 400, 'invalid-input')
    const view = store.view(body.key)
    const lesson = view && { ...await sharedOf(view, pictures), cover: body.cover }
    if (!lesson || lesson.parts.length === 0) return fail(res, 404, 'not-found')
    try {
      const page = pageOf(lesson, await player())
      res.statusCode = 200
      // 只给界面拿去存，不在 DSH 自己的地址上当网页打开
      res.setHeader('content-type', 'application/octet-stream')
      res.setHeader('content-disposition', 'attachment')
      res.setHeader('x-content-type-options', 'nosniff')
      res.setHeader('cache-control', 'no-store')
      res.end(page)
    } catch { fail(res, 500, 'failed') }
  })
}
export const registerShareHttp = (server: WebServerLike, store: LectureStore, pictures: Pictures): (() => void) =>
  server.register({ kind: 'prefix', path: SHARE_PREFIX, auth: 'required', handler: createShareHandler(store, pictures) })
