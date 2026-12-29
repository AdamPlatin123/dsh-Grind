/** 用 DSH 自带的文档工具箱（`officeKit`）做两件事：把 Word、PPT 变成 PDF，把 PDF 的一页画成图。没有它就做不了，不找别的程序代替。 */
import type { Context } from '@deepseek-ai/cordis'

import type { OfficeKind } from '../../model/book/formats.js'

export type { OfficeKind } from '../../model/book/formats.js'
interface Source { readonly key: string; readonly version: string; readonly bytes: number; read(): Promise<{ readonly bytes: Uint8Array; readonly version: string }> }
interface Kit {
  convert(request: { readonly extension: OfficeKind; readonly priority: 'foreground'; readonly source: Source }, signal?: AbortSignal): Promise<{ readonly pdf: Uint8Array }>
  /** 0.3.0-rc.5 起才有。 */
  renderImages?(request: { readonly extension: 'pdf'; readonly source: Source; readonly pages: readonly number[]; readonly dpi: number; readonly maxImages: number; readonly maxPixels: number; readonly maxDimension: number; readonly maxBytes: number }, signal?: AbortSignal): Promise<{ readonly images: readonly { readonly page?: number; readonly png: Uint8Array }[] }>
}
/** 书架要用的两样本事。 */
export interface Office {
  readonly ready: () => boolean
  readonly toPdf: (bytes: Uint8Array, id: string, kind: OfficeKind) => Promise<Uint8Array>
  /** 画不画得出来。旧一点的 DSH 还不会。 */
  readonly draws: () => boolean
  readonly draw: (pdf: () => Promise<Uint8Array>, id: string, pages: readonly number[], dpi: number) => Promise<ReadonlyMap<number, Uint8Array>>
}

const TIMEOUT_MS = 90_000
const LIMITS = { maxPixels: 8_000_000, maxDimension: 4096, maxBytes: 32 * 1024 * 1024 } as const
const source = (id: string, size: number, read: () => Promise<Uint8Array>): Source => ({ key: `diagnostic-tutor-book:${id}`, version: id, bytes: size, read: async () => ({ bytes: await read(), version: id }) })

export function hostOffice(ctx: Context): Office {
  const kit = (): Kit | undefined => { const get = ctx.get as (name: string) => unknown; return (get.call(ctx, 'officeKit') ?? get.call(ctx, 'officeToPdf')) as Kit | undefined }
  return {
    ready: () => kit() !== undefined,
    draws: () => kit()?.renderImages !== undefined,
    toPdf: async (bytes, id, extension) => {
      const tool = kit()
      if (!tool) throw new Error('unavailable')
      // 对方会把缓冲区拿走，每次都给一份新的
      return (await tool.convert({ extension, priority: 'foreground', source: source(id, bytes.length, async () => new Uint8Array(bytes)) }, AbortSignal.timeout(TIMEOUT_MS))).pdf
    },
    draw: async (pdf, id, pages, dpi) => {
      const tool = kit()
      if (!tool?.renderImages) return new Map()
      const bytes = await pdf()
      const { images } = await tool.renderImages({ extension: 'pdf', source: source(id, bytes.length, async () => new Uint8Array(bytes)), pages, dpi, maxImages: pages.length, ...LIMITS }, AbortSignal.timeout(TIMEOUT_MS)).catch((error: unknown) => {
        const { code, name } = error as { readonly code?: unknown; readonly name?: string }
        ctx.logger.warn(`[diagnostic-tutor] could not draw ${pages.length} page(s) of a ${bytes.length}-byte PDF: ${typeof code === 'string' ? code : name ?? 'unknown'}`)
        throw error
      })
      return new Map(images.map(({ page, png }, i) => [page ?? pages[i]!, png]))
    },
  }
}
