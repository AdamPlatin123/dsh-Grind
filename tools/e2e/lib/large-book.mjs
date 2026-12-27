/** 自编的方程练习册。每页都有独立灰度图、题目和答案，按块写，文件大小精确到字节。 */
import { createHash } from 'node:crypto'
import { open } from 'node:fs/promises'

export async function makeBook(path, size, count) {
  const file = await open(path, 'wx')
  const offsets = [0]
  const hash = createHash('sha256')
  let bytes = 0
  const write = async (part) => {
    const chunk = typeof part === 'string' ? Buffer.from(part, 'latin1') : part
    await file.writeFile(chunk)
    hash.update(chunk)
    bytes += chunk.length
  }
  const begin = async (n) => { offsets[n] = bytes; await write(n + ' 0 obj\n') }
  const obj = async (n, text) => { await begin(n); await write(text + '\nendobj\n') }
  try {
    const width = 1024
    const height = Math.floor((size - 4096 - 850 * count) / count / width)
    if (height <= 0) throw new Error('图片放不下')
    const raster = Buffer.alloc(width * height)
    for (let i = 0; i < raster.length; i++) raster[i] = (i % 64 < 2 || Math.floor(i / width) % 64 < 2) ? 160 : 249
    await write('%PDF-1.7\n%\x8a\xec\xcb\x93\n')
    const list = Array.from({ length: count }, (_, i) => 7 + i * 3)
    await obj(1, '<< /Type /Catalog /Pages 2 0 R /Outlines 4 0 R >>')
    await obj(2, '<< /Type /Pages /Count ' + count + ' /Kids [' + list.map((n) => n + ' 0 R').join(' ') + '] >>')
    await obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
    await obj(4, '<< /Type /Outlines /First 5 0 R /Last 6 0 R /Count 2 >>')
    await obj(5, '<< /Title (Chapter 1 Addition) /Parent 4 0 R /Dest [7 0 R /Fit] /Next 6 0 R >>')
    await obj(6, '<< /Title (Chapter 2 Equations) /Parent 4 0 R /Dest [' + list[Math.floor(count / 2)] + ' 0 R /Fit] /Prev 5 0 R >>')
    for (const [i, n] of list.entries()) {
      const exercise = i < count / 2 ? 'Compute 2 + ' + i + '. Answer: ' + (2 + i) : 'Solve x - 2 = ' + i + '. Answer: x = ' + (i + 2)
      const content = 'q 500 0 0 520 50 80 cm /I Do Q\nBT /F 13 Tf 45 744 Td (Practice ' + (i + 1) + '. ' + exercise + ') Tj ET\n'
      await obj(n, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 800] /Contents ' + (n + 1) + ' 0 R /Resources << /Font << /F 3 0 R >> /XObject << /I ' + (n + 2) + ' 0 R >> >> >>')
      await obj(n + 1, '<< /Length ' + content.length + ' >>\nstream\n' + content + 'endstream')
      await begin(n + 2)
      await write('<< /Type /XObject /Subtype /Image /Width ' + width + ' /Height ' + height + ' /ColorSpace /DeviceGray /BitsPerComponent 8 /Length ' + raster.length + ' >>\nstream\n')
      raster.writeUInt32LE(i, 0)
      await write(raster)
      await write('\nendstream\nendobj\n')
    }
    const xref = 'xref\n0 ' + offsets.length + '\n0000000000 65535 f \n' + offsets.slice(1).map((at) => String(at).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n'
    const start = size - xref.length - 17
    await write(Buffer.alloc(start - bytes, 32))
    await write(xref + String(start).padStart(10, '0') + '\n%%EOF\n')
    if (size !== bytes) throw new Error('size')
    return 'b' + hash.digest('hex').slice(0, 10)
  } finally { await file.close() }
}
