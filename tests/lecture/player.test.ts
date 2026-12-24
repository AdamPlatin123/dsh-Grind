import { describe, expect, it } from 'vitest'

import { LecturePlayer } from '../../src/client/lecture/player.js'
import { pickVoice } from '../../src/client/lecture/voice.js'
import type { SpeakOptions, Voice } from '../../src/client/lecture/voice.js'
import type { Segment, Step } from '../../src/model/lecture/types.js'

/** 可以手动控制的语音：说了什么、什么时候开口和说完，都由测试决定。 */
class FakeVoice implements Voice {
  silent = false
  said: string[] = []
  now: SpeakOptions | undefined
  speak(text: string, options: SpeakOptions): () => void {
    this.said.push(text)
    this.now = options
    return () => { if (this.now === options) this.now = undefined }
  }
}
const step = (say: string, act?: Step['do']): Step => ({ say, ...(act ? { do: act } : {}) })
const write = (id: string): Step['do'] => ({ type: 'write', id, text: '板书内容' })
const seg = (seq: number, steps: Step[], more: Partial<Segment> = {}): Segment => ({ v: 1, id: `s${seq}`, sessionId: 'x', seq, kind: 'lesson', title: `第${seq}段`, steps, createdAt: '', ...more })

function setup(segments: Segment[]) {
  const voice = new FakeVoice()
  const cursors: string[] = []
  const anchors: string[] = []
  const player = new LecturePlayer({ onCursor: (c) => cursors.push(`${c.segmentId}:${c.step}`), onAnchor: (id, at) => anchors.push(`${id}@${at}`) })
  player.setVoice(voice)
  player.load(segments)
  const run = (ms: number): void => { for (let t = 0; t < ms; t += 50) player.tick(50) }
  /** 把当前这句说完。 */
  const talk = (): void => { voice.now?.onStart(); run(100); voice.now?.onEnd() }
  /** 把当前这一步讲完，画也画完。 */
  const finishStep = (): void => { const at = player.getView().active; for (let i = 0; i < 6 && player.getView().active === at && player.getView().phase === 'playing' && voice.now; i += 1) { const { now } = voice; talk(); if (voice.now === now) break } run(5000) }
  return { player, voice, cursors, anchors, run, talk, finishStep, phase: () => player.getView().phase }
}

describe('播放器', () => {
  it('开口之前不动笔，开口后才写', () => {
    const { player, voice, run } = setup([seg(1, [step('一句话。', write('a')), step('下一句。')])])
    player.play()
    run(500)
    expect(player.elapsedOf(0)).toBe(0)
    voice.now!.onStart()
    run(200)
    expect(player.elapsedOf(0)).toBeGreaterThan(0)
  })
  it('语音迟迟不开口，1.5 秒后先画', () => {
    const { player, run } = setup([seg(1, [step('一句话。', write('a')), step('下一句。')])])
    player.play()
    run(1700)
    expect(player.elapsedOf(0)).toBeGreaterThan(0)
  })
  it('圈字等说到那几个字', () => {
    const { player, voice, run } = setup([seg(1, [step('写好。', write('a')), step('先说一点别的事情，最后才说到板书。', { type: 'mark', target: 'a', snippet: '板书', style: 'circle' }), step('完。')])])
    player.play()
    voice.now!.onStart(); voice.now!.onEnd(); run(1000)
    expect(player.getView().active).toBe(1)
    voice.now!.onStart()
    voice.now!.onProgress(3); run(100)
    expect(player.elapsedOf(1)).toBe(0)
    voice.now!.onProgress(14); run(100)
    expect(player.elapsedOf(1)).toBeGreaterThan(0)
  })
  it('一段讲完就停，等学习者点继续；最后一段讲完是 done', () => {
    const { player, finishStep, phase } = setup([seg(1, [step('一。', write('a'))]), seg(2, [step('二。')], { last: true })])
    player.play()
    finishStep()
    expect(phase()).toBe('part-end')
    expect(player.getView().hasNext).toBe(true)
    player.play()
    finishStep()
    expect(phase()).toBe('done')
  })
  it('讲一步停一步', () => {
    const { player, finishStep, phase } = setup([seg(1, [step('一。'), step('二。')])])
    player.setPace('step')
    player.play()
    finishStep()
    expect([phase(), player.getView().active]).toEqual(['paused', 0])
    player.play()
    expect([phase(), player.getView().active]).toEqual(['playing', 1])
  })
  it('暂停后从这一句的开头接着讲，暂停期间画面不动', () => {
    const { player, voice, run, talk } = setup([seg(1, [step('第一句。第二句。', write('a')), step('完。')])])
    player.play()
    talk()
    expect(voice.said).toEqual(['第一句。', '第二句。'])
    player.pause()
    const before = player.elapsedOf(0)
    run(1000)
    expect(player.elapsedOf(0)).toBe(before)
    player.play()
    expect(voice.said.at(-1)).toBe('第二句。')
    expect(player.getView().active).toBe(0)
  })
  it('打断：停声、记断点；回答插在这一步后面；答完由学习者点一下，回到那一句', () => {
    const lesson = seg(1, [step('开头。', write('a')), step('第一句。第二句。第三句。'), step('后面。')])
    const { player, voice, anchors, talk, finishStep, phase, cursors } = setup([lesson])
    player.play()
    finishStep()
    talk()
    expect(voice.said.at(-1)).toBe('第二句。')
    player.interrupt()
    expect(phase()).toBe('interrupted')
    expect(voice.now).toBeUndefined()
    const answer = seg(2, [step('答一。'), step('答二。')], { kind: 'answer' })
    player.load([lesson, answer])
    expect(anchors).toEqual(['s2@s1:1'])
    expect(voice.said.at(-1)).toBe('答一。')
    finishStep(); finishStep()
    expect(phase()).toBe('answered')
    player.play()
    expect(voice.said.at(-1)).toBe('第二句。')
    finishStep()
    expect(voice.said.at(-1)).toBe('后面。')
    expect(cursors).toEqual(['s1:0', 's1:1', 's2:0', 's2:1', 's1:2'])
  })
  it('打断后不问了，也回到原来那一句', () => {
    const { player, voice, phase } = setup([seg(1, [step('第一句。第二句。')])])
    player.play()
    voice.now!.onStart(); voice.now!.onEnd()
    player.interrupt()
    player.resume()
    expect([phase(), voice.said.at(-1)]).toEqual(['playing', '第二句。'])
  })
  it('没打断、只在对话里问：讲完这一步再播回答，然后接着讲', () => {
    const lesson = seg(1, [step('甲。'), step('乙。')])
    const { player, voice, finishStep } = setup([lesson])
    player.play()
    player.load([lesson, seg(2, [step('答。')], { kind: 'answer' })])
    expect(voice.said).toEqual(['甲。'])
    finishStep(); finishStep()
    expect(voice.said).toEqual(['甲。', '答。', '乙。'])
  })
  it('提问停下等回答；有了回答才能往下', () => {
    const lesson = seg(1, [step('想想。', { type: 'ask', question: '为什么？' })])
    const { player, finishStep, phase } = setup([lesson, seg(2, [step('好。')])])
    player.play()
    finishStep()
    expect(phase()).toBe('asking')
    player.play()
    expect(phase()).toBe('asking')
    player.load([{ ...lesson, reply: '因为' }, seg(2, [step('好。')])])
    expect(phase()).toBe('part-end')
  })
  it('提问时打断，答完仍然回到这道题', () => {
    const lesson = seg(1, [step('想想。', { type: 'ask', question: '为什么？' })])
    const { player, finishStep, phase } = setup([lesson])
    player.play(); finishStep(); player.interrupt()
    player.load([lesson, seg(2, [step('提示。')], { kind: 'answer' })])
    finishStep()
    expect(phase()).toBe('answered')
    player.play()
    expect(phase()).toBe('asking')
  })
  it('讲了一会儿按上一步是重讲这一步，再按才退回去，并擦掉后面的内容', () => {
    const { player, finishStep } = setup([seg(1, [step('甲。', write('a')), step('乙。', write('b')), step('丙。')])])
    player.play(); finishStep()
    expect(player.getView().beats).toHaveLength(2)
    player.back()
    expect(player.getView()).toMatchObject({ active: 1, phase: 'playing' })
    expect(player.elapsedOf(1)).toBe(0)
    player.back()
    expect(player.getView().beats).toHaveLength(1)
    expect(player.elapsedOf(0)).toBe(0)
  })
  it('刷新后停在上次讲到的地方，板上的东西都在', () => {
    const player = new LecturePlayer()
    player.load([seg(1, [step('甲。', write('a')), step('乙。', write('b')), step('丙。')])], { segmentId: 's1', step: 1 })
    expect(player.getView()).toMatchObject({ phase: 'paused', active: 1 })
    expect(player.getView().beats).toHaveLength(2)
    expect(player.elapsedOf(1)).toBe(Infinity)
  })
  it('导师改了安排：没讲的作废段落不出现，讲过的留着', () => {
    const one = seg(1, [step('甲。')]); const two = seg(2, [step('乙。')])
    const { player, finishStep, voice } = setup([one, two])
    player.play(); finishStep()
    player.load([one, { ...two, dropped: true }, seg(3, [step('新的。')])])
    player.play()
    expect(voice.said.at(-1)).toBe('新的。')
  })
  it('能从讲过的某一段重新听；还没讲到的那一段不行', () => {
    const { player, voice, cursors, finishStep, phase } = setup([seg(1, [step('甲。', write('a'))]), seg(2, [step('乙。', write('b')), step('丙。')]), seg(3, [step('丁。')])])
    player.play(); finishStep()
    player.play(); finishStep(); finishStep()
    expect(phase()).toBe('part-end')
    player.replayFrom('s3')
    expect(phase()).toBe('part-end')
    player.replayFrom('s1')
    expect(player.getView().beats).toHaveLength(1)
    expect(voice.said.at(-1)).toBe('甲。')
    expect(cursors.at(-1)).toBe('s1:0')
    finishStep()
    // 停在这一段的末尾，不会自己一路讲下去
    expect(phase()).toBe('part-end')
  })
  it('语音引擎出错就换成字幕，从同一句继续', () => {
    const { player, voice } = setup([seg(1, [step('甲。')])])
    player.play()
    voice.now!.onFail()
    expect(player.getView()).toMatchObject({ silent: true, phase: 'playing', caption: '甲。' })
  })
})

describe('选语音', () => {
  const v = (name: string, lang: string, isDefault = false) => ({ name, lang, default: isDefault })
  it('先挑同地区的正常音色，没有对应语言就不选', () => {
    const list = [v('Albert', 'en-US', true), v('Meijia', 'zh-TW'), v('Tingting', 'zh-CN'), v('Samantha', 'en-US')]
    expect(pickVoice(list, 'zh')?.name).toBe('Tingting')
    expect(pickVoice(list, 'en')?.name).toBe('Samantha')
    expect(pickVoice([v('Kyoko', 'ja-JP')], 'zh')).toBeUndefined()
  })
})
