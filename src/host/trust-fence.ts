/**
 * rc.5 插件路由须显式委托宿主检查 Host、Origin 与登录凭据。
 * 旧宿主缺少 connection 时，沿用回环与写请求的浏览器同源头检查。
 * 两者只能拦住无意伪造。agent 的只读沙箱能读 $DSH_HOME/.credentials.yaml
 * 中的签名密钥，也可能看到宿主打印的带 token 的地址。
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

/** 旧宿主写路由的回环、同源 Origin 与 Fetch Metadata 检查。 */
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

export interface HostConnection {
  requestRejection(request: IncomingMessage): 401 | 403 | undefined
}

export function guarded(
  deps: { readonly connection?: HostConnection | undefined },
  handler: (req: IncomingMessage, res: ServerResponse) => Promise<void> | void,
): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  return async (req, res) => {
    const connection = deps.connection
    const read = ['GET', 'HEAD', 'OPTIONS'].includes((req.method ?? 'GET').toUpperCase())
    const rejection = typeof connection?.requestRejection === 'function'
      ? connection.requestRejection(req)
      : (read ? isTrustedApiRequest(req) : isTrustedWriteRequest(req)) ? undefined : 403
    if (rejection != null) {
      res.statusCode = rejection
      res.setHeader('content-type', 'application/json; charset=utf-8')
      res.end(JSON.stringify({ ok: false, error: { code: rejection === 401 ? 'unauthorized' : 'forbidden' } }))
      return
    }
    await handler(req, res)
  }
}
