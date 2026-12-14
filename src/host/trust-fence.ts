/**
 * WebServer 按 auth: 'required' 校验来源和凭据，准入后将 Peer 传给路由。
 * 桌面版窗口从宿主特权协议加载，与本机 HTTP 服务不同源，转发时也可能缺少
 * 浏览器的同源请求头。插件只检查 Peer，避免误拒桌面版的读写请求。
 */
import type { IncomingMessage, ServerResponse } from 'node:http'

export function guarded(
  handler: (req: IncomingMessage, res: ServerResponse) => Promise<void> | void,
): (req: IncomingMessage, res: ServerResponse, peer?: unknown) => Promise<void> {
  return async (req, res, peer) => {
    if (peer === undefined) {
      res.statusCode = 401
      res.setHeader('content-type', 'application/json; charset=utf-8')
      res.end(JSON.stringify({ ok: false, error: { code: 'unauthorized' } }))
      return
    }
    await handler(req, res)
  }
}
