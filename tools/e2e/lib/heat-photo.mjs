/**
 * 把现做的卷子变成扫描件和手机照片，给走查用。只能在 Mac 上做（和插件认字的本事一样，都靠系统自带的）。
 *
 * - 扫描件：每页一张图，放歪了一点点，有几个墨点，里面没有一个能选中的字。
 * - 照片：木桌上斜着放，一边亮一边暗。照手机的样子存：像素是横着的，有的另外记一笔「要转过来」，有的没记。
 */
import { execFile } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'

import { made } from './chrome.mjs'

const run = promisify(execFile)
const mac = async (script, ...args) => (await run('/usr/bin/osascript', ['-l', 'JavaScript', '-e', script, ...args])).stdout.trim()

/** PDF 的每一页画成一张 PNG。返回宽高和位置。 */
async function pagesOf(pdf, folder) {
  await mkdir(folder, { recursive: true })
  return JSON.parse(await mac(`ObjC.import('Quartz'); ObjC.import('AppKit')
function run([pdf, folder]) {
  const doc = $.PDFDocument.alloc.initWithURL($.NSURL.fileURLWithPath(pdf)), out = []
  for (let i = 0; i < Number(doc.pageCount); i += 1) {
    const page = doc.pageAtIndex(i), { width, height } = page.boundsForBox(0).size, file = folder + '/page-' + (i + 1) + '.png'
    const image = page.thumbnailOfSizeForBox($.NSMakeSize(width * 2.6, height * 2.6), 0)
    $.NSBitmapImageRep.imageRepWithData(image.TIFFRepresentation).representationUsingTypeProperties(4, $({})).writeToFileAtomically(file, true)
    out.push({ file, width, height })
  }
  return JSON.stringify(out)
}`, pdf, folder))
}

const SPECKS = Array.from({ length: 26 }, (_, i) => `radial-gradient(circle at ${(i * 37) % 100}% ${(i * 61) % 100}%, rgba(40,40,40,.5) 0 0.5px, transparent 1px)`).join()
export async function scanOf(pdf, folder, name) {
  const pages = await pagesOf(pdf, folder)
  const [{ width, height }] = pages
  const [source, out] = [join(folder, 'scan.html'), join(folder, name)]
  await writeFile(source, `<!doctype html><style>@page{size:${width}pt ${height}pt;margin:0}body{margin:0}div{position:relative;width:${width}pt;height:${height - 1}pt;overflow:hidden;background:#f1efe9;break-after:page}img{position:absolute;inset:0;width:100%;filter:grayscale(1) contrast(.9);mix-blend-mode:multiply}i{position:absolute;inset:0;background:${SPECKS}}</style>${pages.map(({ file }, i) => `<div><img src="${pathToFileURL(file)}" style="transform:rotate(${i % 2 ? -0.5 : 0.7}deg)"><i></i></div>`).join('')}`)
  return made(out, folder, '--no-pdf-header-footer', `--print-to-pdf=${out}`, pathToFileURL(source).href)
}

const TILT = ['rotateX(16deg) rotateY(-9deg) rotateZ(4deg)', 'rotateX(12deg) rotateY(10deg) rotateZ(-6deg)']
const WOOD = 'background:repeating-linear-gradient(92deg,#8a5a33 0 38px,#7d4f2b 38px 80px,#94633a 80px 131px)'
const snap = async (folder, no, inside) => {
  const [source, png] = [join(folder, `photo-${no}.html`), join(folder, `photo-${no}.png`)]
  await writeFile(source, `<style>body{margin:0;width:1500px;height:2000px;overflow:hidden;${WOOD};perspective:3600px}img{position:absolute;left:150px;top:140px;width:1200px;box-shadow:0 30px 60px rgba(0,0,0,.5);filter:contrast(.86) brightness(.95)}i{position:absolute;inset:0;background:linear-gradient(115deg,rgba(0,0,0,.42),rgba(255,244,214,.05) 55%,rgba(0,0,0,.18))}</style>${inside}<i></i>`)
  return made(png, join(folder, `own-${no}`), '--window-size=1500,2000', `--screenshot=${png}`, pathToFileURL(source).href)
}
/** 一段最短的 EXIF，只写着「看的时候要转过来」。 */
const TURN = Buffer.from('ffe1002245786966' + '00004d4d002a00000008' + '0001' + '011200030000000100060000' + '00000000', 'hex')
/** 像素横着存。JPEG 另外记着要转过来；HEIC 没记，和手机平放着拍一样，要靠字的方向认。 */
const asPhone = async (png, out) => {
  await sideways(png, out)
  if (out.endsWith('.JPG')) { const own = await readFile(out); await writeFile(out, Buffer.concat([own.subarray(0, 2), TURN, own.subarray(2)])) }
}
const sideways = (png, out) => mac(`ObjC.import('CoreImage'); ObjC.import('AppKit')
function run([png, out]) {
  const image = $.CIImage.imageWithContentsOfURL($.NSURL.fileURLWithPath(png)).imageByApplyingOrientation(8)
  const context = $.CIContext.context, space = $.CGColorSpaceCreateWithName($.kCGColorSpaceSRGB)
  const data = out.endsWith('.HEIC') ? context.HEIFRepresentationOfImageFormatColorSpaceOptions(image, $.kCIFormatRGBA8, space, $({})) : context.JPEGRepresentationOfImageColorSpaceOptions(image, space, $({}))
  if (!data.writeToFileAtomically(out, true)) throw new Error('cannot write')
}`, png, out)
/** 一页一张，名字接着编。`kinds`：HEIC 是没记方向的；JPG 记了；jpg 又没记。 */
export async function photosOf(pdf, folder, kinds = ['HEIC', 'JPG'], first = 9) {
  const pages = await pagesOf(pdf, folder)
  return Promise.all(pages.map(async ({ file }, i) => {
    const png = await snap(folder, i + 1, `<img src="${pathToFileURL(file)}" style="transform:${TILT[i % 2]}">`)
    const out = join(folder, `IMG_${first + i}.${kinds[i % kinds.length]}`)
    await asPhone(png, out)
    return out
  }))
}
/** 只拍到桌子的一张。 */
export async function emptyPhoto(folder) {
  await mkdir(folder, { recursive: true })
  const out = join(folder, 'IMG_40.JPG')
  await asPhone(await snap(folder, 1, ''), out)
  return out
}
