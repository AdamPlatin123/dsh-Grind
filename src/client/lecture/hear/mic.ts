/**
 * 麦克风：一边录一边切，切好一段就交出去。学习者自己点了才会开，停下来马上放开，那盏小灯就灭了。
 * 声音只留在内存里，交出去就不再存。
 */
import { FRESH, full, heard, idle, splitAt, worth } from '../../../model/lecture/cut.js'
import type { Take } from '../../../model/lecture/cut.js'
import { EarError } from './ear.js'

/** 一格大约 85 毫秒：够稳，音量的跳动也还跟得上。 */
const BLOCK = 4096
const RATE = 16_000

/** 切下来的一段：原来的采样率，一格一格的。 */
export interface Clip { readonly blocks: readonly Float32Array[]; readonly rate: number; readonly tag: number }
export interface Mic { mark(tag: number): void; stop(): void; drop(): void }

export const canRecord = (): boolean => typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function' && typeof AudioContext !== 'undefined'

const loudness = (block: Float32Array): number => { let sum = 0; for (const one of block) sum += one * one; return Math.sqrt(sum / (block.length || 1)) }

export async function openMic(tag: number, { onLevel, onClip, onLost }: { readonly onLevel: (level: number, speaking: boolean) => void; readonly onClip: (clip: Clip) => void; readonly onLost: () => void }): Promise<Mic> {
  if (!canRecord()) throw new EarError('no-mic')
  let stream: MediaStream
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } }) } catch (error) {
    throw new EarError((error as DOMException).name === 'NotFoundError' ? 'no-mic' : 'denied')
  }
  const context = new AudioContext()
  // 自己打断自己的那种「等一下」：有的浏览器新开的声音是停着的
  void context.resume().catch(() => undefined)
  const source = context.createMediaStreamSource(stream)
  // 用老办法一格格取：新办法要另外加载一个脚本文件，宿主的页面不一定让
  const taps = context.createScriptProcessor(BLOCK, 1, 1)
  let take: Take = FRESH
  let blocks: Float32Array[] = []
  let current = tag
  let over = false

  /** 前 `count` 格切下来交出去，剩下的接着攒。 */
  const cut = (count: number): void => {
    const piece: Take = { ...take, frames: take.frames.slice(0, count) }
    if (worth(piece)) onClip({ blocks: blocks.slice(0, count), rate: context.sampleRate, tag: current })
    take = { ...take, frames: take.frames.slice(count) }
    blocks = blocks.slice(count)
  }
  taps.onaudioprocess = ({ inputBuffer }) => {
    if (over) return
    const block = new Float32Array(inputBuffer.getChannelData(0))
    const level = loudness(block)
    take = heard(take, level, block.length / context.sampleRate)
    blocks.push(block)
    const empty = idle(take)
    if (empty > 0) { take = { ...take, frames: take.frames.slice(empty) }; blocks = blocks.slice(empty) }
    if (full(take)) cut(take.frames.length)
    onLevel(Math.min(1, Math.sqrt(level) * 2.6), take.frames.at(-1)?.loud === true)
  }
  const close = (): void => {
    if (over) return
    over = true
    taps.onaudioprocess = null
    source.disconnect()
    taps.disconnect()
    for (const track of stream.getTracks()) { track.onended = null; track.stop() }
    void context.close().catch(() => undefined)
  }
  // 说到一半耳机拔了：说过的先交出去
  for (const track of stream.getTracks()) track.onended = () => { cut(take.frames.length); close(); onLost() }
  source.connect(taps)
  taps.connect(context.destination)
  return {
    mark: (next) => { if (next === current) return; cut(splitAt(take)); current = next },
    stop: () => { if (over) return; cut(take.frames.length); close() },
    drop: close,
  }
}

/** 换成语音识别要的样子：16 千赫、单声道、16 位的 WAV。 */
export async function wavOf({ blocks, rate }: Pick<Clip, 'blocks' | 'rate'>): Promise<Uint8Array<ArrayBuffer>> {
  const length = blocks.reduce((sum, block) => sum + block.length, 0)
  const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil((length / rate) * RATE)), RATE)
  const buffer = offline.createBuffer(1, Math.max(1, length), rate)
  const samples = buffer.getChannelData(0)
  let at = 0
  for (const block of blocks) { samples.set(block, at); at += block.length }
  const source = offline.createBufferSource()
  source.buffer = buffer
  source.connect(offline.destination)
  source.start()
  return encodeWav((await offline.startRendering()).getChannelData(0))
}
export function encodeWav(samples: Float32Array): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(44 + samples.length * 2)
  const view = new DataView(bytes.buffer)
  const word = (at: number, text: string): void => { for (let i = 0; i < text.length; i += 1) bytes[at + i] = text.charCodeAt(i) }
  word(0, 'RIFF'); view.setUint32(4, bytes.length - 8, true); word(8, 'WAVEfmt '); view.setUint32(16, 16, true)
  view.setUint16(20, 1, true); view.setUint16(22, 1, true); view.setUint32(24, RATE, true); view.setUint32(28, RATE * 2, true)
  view.setUint16(32, 2, true); view.setUint16(34, 16, true); word(36, 'data'); view.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i += 1) { const one = Math.max(-1, Math.min(1, samples[i]!)); view.setInt16(44 + i * 2, Math.round(one * (one < 0 ? 32768 : 32767)), true) }
  return bytes
}
