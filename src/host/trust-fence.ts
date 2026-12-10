/**
 * Browser trust fence for this plugin's HTTP surface (ported from v1).
 *
 * A bare `ctx.webServer.register()` route inherits no authentication.
 * Requests must arrive at a loopback host, from a loopback origin (when
 * present), and must not be marked cross-site. Rejected callers get 403.
 */

import type { IncomingHttpHeaders, IncomingMessage, ServerResponse } from 'node:http'

/** The only part of a request the fence inspects. */
export interface ApiTrustRequest {
  headers: IncomingHttpHeaders
}

function header(headers: IncomingHttpHeaders, name: string): string | undefined {
  const value = headers[name]
  return typeof value === 'string' ? value : undefined
}

/** Whether a hostname denotes the local machine (`localhost`, `[::1]`, or `127.0.0.0/8`). */
export function isLoopbackHostname(hostname: string): boolean {
  if (hostname === 'localhost' || hostname === '[::1]') return true
  const parts = hostname.split('.')
  return (
    parts.length === 4 &&
    parts[0] === '127' &&
    parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)
  )
}

/** Whether a request may reach the plugin API. */
export function isTrustedApiRequest(request: ApiTrustRequest): boolean {
  const host = header(request.headers, 'host')
  if (host === undefined) return false

  let hostUrl: URL
  try {
    hostUrl = new URL(`http://${host}`)
  } catch {
    return false
  }
  if (!isLoopbackHostname(hostUrl.hostname)) return false

  const origin = header(request.headers, 'origin')
  if (origin !== undefined) {
    let originUrl: URL
    try {
      originUrl = new URL(origin)
    } catch {
      return false
    }
    if (!isLoopbackHostname(originUrl.hostname)) return false
  }

  const fetchSite = header(request.headers, 'sec-fetch-site')
  if (fetchSite !== undefined && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    return false
  }

  return true
}

/**
 * 写操作路由额外信任围栏：拦住不带浏览器同源头的本机脚本/curl 请求，
 * 防止导师 agent 通过 bash 伪造「学习者卡片作答」等状态变更。
 *
 * 要求：通过基础回环检查 + `sec-fetch-site === 'same-origin'` +
 * `origin` 存在且主机名与端口与 `host` 一致。
 * 注：DSH 桌面版是否同样带这两个头还没实测，M1 在桌面版上验证。
 */
export function isTrustedWriteRequest(request: ApiTrustRequest): boolean {
  if (!isTrustedApiRequest(request)) return false

  const fetchSite = header(request.headers, 'sec-fetch-site')
  if (fetchSite !== 'same-origin') return false

  const origin = header(request.headers, 'origin')
  const host = header(request.headers, 'host')
  if (origin === undefined || host === undefined) return false

  let originUrl: URL
  try {
    originUrl = new URL(origin)
  } catch {
    return false
  }
  if (originUrl.protocol !== 'http:' && originUrl.protocol !== 'https:') return false

  let hostUrl: URL
  try {
    hostUrl = new URL(`${originUrl.protocol}//${host}`)
  } catch {
    return false
  }
  return originUrl.hostname === hostUrl.hostname && originUrl.port === hostUrl.port
}

/** Wrap a handler so it only runs for trusted requests. */
export function guarded(
  handler: (req: IncomingMessage, res: ServerResponse) => Promise<void> | void,
): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  return async (req, res) => {
    if (!isTrustedApiRequest(req)) {
      res.statusCode = 403
      res.setHeader('content-type', 'application/json; charset=utf-8')
      res.end(JSON.stringify({ ok: false, error: { code: 'forbidden' } }))
      return
    }
    await handler(req, res)
  }
}
