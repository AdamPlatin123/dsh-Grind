/** 画一个小批次。宿主收到的 PDF 只能含待画的那几页；抽不出来就退回已取出的底图或文字。 */
import type { Office } from './office.js'
import type { drawPdf } from './read.js'
import { MAX_BYTES } from './upload.js'

export async function render(office: Office, pictures: typeof drawPdf, file: string, id: string, wanted: readonly number[], long: number, dpi: number): Promise<Map<number, Uint8Array>> {
  const done = new Map<number, Uint8Array>()
  const one = async (pages: readonly number[]): Promise<void> => {
    const cut = await pictures(file, pages, long)
    if (!cut || (cut.pdf && cut.pdf.length > MAX_BYTES.office)) {
      if (pages.length > 1) {
        for (const no of pages) await one([no])
        return
      }
    }
    if (!cut) return
    const { pngs, rough, rest, pdf } = cut
    for (const [no, png] of [...rough, ...pngs]) done.set(no, png)
    if (!rest.length || !pdf || pdf.length > MAX_BYTES.office || !office.draws()) return
    const requested = rest.map((_, i) => i + 1)
    const drawn = await office.draw(async () => pdf, `${id}-${rest.join('-')}`, requested, dpi).catch(() => undefined)
    for (const [i, png] of drawn ?? []) if (rest[i - 1] !== undefined) done.set(rest[i - 1]!, png)
  }
  for (let at = 0; at < wanted.length; at += 3) await one(wanted.slice(at, at + 3))
  return done
}
