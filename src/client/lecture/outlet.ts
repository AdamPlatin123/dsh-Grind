/**
 * 安卓手机和平板上，讲课时一直占着声音出口。
 *
 * 一句话是一段单独的声音。安卓的浏览器放完一段就把出口让出去，下一段再重新要，5 秒以内和以上的要的还不是同一种。
 * 有的平板换手的时候会哑一两秒：页面以为在放，时间也在走，开头几个字就没了。
 * 所以讲课时在底下循环放一段听不见的声音，出口不让出去，后面的句子就不用再要。停下一小会儿以后才放手。
 *
 * 电脑和苹果的手机没有这个毛病，不动它们。
 */

/** 最后一次用过以后，再占这么久。两句之间要画图、翻页，别一停就让出去。 */
const LINGER_MS = 8_000
/** 最多等它这么久，等不到就照常念。 */
const READY_MS = 500
/** 要比 5 秒长：短的会被当成提示音，占到的不是同一种。 */
const SECONDS = 10
const RATE = 8_000

/** 平板上的浏览器常把自己报成 Linux 电脑，名字里没有 Android，只能看有没有触屏。 */
const onAndroid = (): boolean => /Android/i.test(navigator.userAgent) || (/Linux/i.test(navigator.userAgent) && navigator.maxTouchPoints > 0)

/** 一段听不见的声音。不全写成零：有的耳机和音箱听到全是零，就当没在放，自己睡过去。 */
function hush(): Blob {
  const count = SECONDS * RATE
  const view = new DataView(new ArrayBuffer(44 + count * 2))
  const word = (at: number, text: string): void => { for (let i = 0; i < text.length; i += 1) view.setUint8(at + i, text.charCodeAt(i)) }
  word(0, 'RIFF'); view.setUint32(4, 36 + count * 2, true); word(8, 'WAVEfmt ')
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true)
  view.setUint32(24, RATE, true); view.setUint32(28, RATE * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true)
  word(36, 'data'); view.setUint32(40, count * 2, true)
  for (let i = 0; i < count; i += 1) view.setInt16(44 + i * 2, (i * 7919) % 3 - 1, true)
  return new Blob([view.buffer], { type: 'audio/wav' })
}

let held: HTMLAudioElement | undefined
let leaving: ReturnType<typeof setTimeout> | undefined

/** 占住出口，再占一会儿。已经占着的、用不着占的，什么都不用等。 */
export function keepOutlet(): Promise<void> | undefined {
  if (!onAndroid()) return undefined
  clearTimeout(leaving)
  leaving = setTimeout(() => { held?.pause() }, LINGER_MS)
  if (held && !held.paused) return undefined
  if (!held) { held = new Audio(URL.createObjectURL(hush())); held.loop = true }
  const open = held.play().catch(() => undefined)
  return Promise.race([open, new Promise<void>((done) => { setTimeout(done, READY_MS) })])
}
