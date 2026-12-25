/** 把手机拍的照片转正、拉平、去掉阴影，存成 JPEG，再送给宿主。Mac 上不走这里：宿主用系统自带的本事，HEIC 也打得开。 */
import { flattened, paperIn, SMALL, whitened } from '../../model/book/paper.js'
import type { Picture } from '../../model/book/paper.js'
import { ApiError } from '../request.js'

/** 再大也看不出更多字，只是更占地方。 */
const LONGEST = 2600

const penOn = (w: number, h: number): CanvasRenderingContext2D => {
  const pen = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true })
  if (!pen) throw new ApiError('cannot draw', 'bad-photo', [])
  pen.fillStyle = '#fff'
  pen.fillRect(0, 0, w, h)
  return pen
}
/** 照片缩到长的那边不超过 `longest`。 */
function sized(image: ImageBitmap, longest: number): Picture {
  const scale = Math.min(1, longest / Math.max(image.width, image.height))
  const [w, h] = [Math.max(1, Math.round(image.width * scale)), Math.max(1, Math.round(image.height * scale))]
  const pen = penOn(w, h)
  pen.imageSmoothingQuality = 'high'
  pen.drawImage(image, 0, 0, w, h)
  return { w, h, data: pen.getImageData(0, 0, w, h).data }
}

export async function asJpeg(file: File): Promise<Blob> {
  const image = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => undefined)
  // iPhone 默认存的 HEIC，浏览器打不开
  if (!image) throw new ApiError('cannot open', /\.hei[cf]$/i.test(file.name) || /hei[cf]/i.test(file.type) ? 'heic' : 'bad-photo', [])
  const [whole, corners] = [sized(image, LONGEST), paperIn(sized(image, SMALL))]
  image.close()
  const { w, h, data } = whitened(corners ? flattened(whole, corners) : whole)
  const pen = penOn(w, h)
  pen.putImageData(new ImageData(data as Uint8ClampedArray<ArrayBuffer>, w, h), 0, 0)
  const out = await new Promise<Blob | null>((resolve) => { pen.canvas.toBlob(resolve, 'image/jpeg', 0.88) })
  if (!out) throw new ApiError('cannot save', 'bad-photo', [])
  return out
}
