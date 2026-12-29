import type { SceneAction, ScenePart } from '../scene.js'
import { pointer, scene, segment, tag, type Sketch } from './sketch-common.js'

const element = String.raw`(?:[A-Za-z]\d?|[甲乙丙丁戊己]|-?(?:0|[1-9]\d{0,2}))`
const series = new RegExp(String.raw`(?<![\w.+-])${element}(?:\s*(?:[、,，]|以及|和|\band\b)\s*${element}){1,4}(?!\w|\.\d)`, 'gi')

/** 自下而上是这批已给元素的压入顺序。若有出栈，限整批压入后按栈顶逐个取出。 */
function stack(q: Sketch, frames: string[], calls: boolean, pop: boolean): SceneAction | undefined {
  if (frames.length < 2 || frames.length > 5) return
  const parts: ScenePart[] = []
  const a = 31, b = 69, top = 13, bottom = 58, step = (bottom - top) / frames.length
  const title = calls ? (q.zh ? '调用栈 · 当前帧在上' : 'Current frame at top') : (q.zh ? '栈顶' : 'Top')
  parts.push(tag('top', 50, 6, title), segment('left', a, top, a, bottom), segment('right', b, top, b, bottom),
    segment('base', a, bottom, b, bottom, { thick: true }))
  frames.forEach((value, i) => {
    const y = bottom - i * step
    if (i) parts.push(segment('layer' + i, a, y, b, y, { look: 'faint' }))
    parts.push(tag('frame' + i, 50, y - step / 2, value))
  })
  if (pop) {
    // 箭头容易让人以为从栈底弹出；同一行标出同一元素的两种操作次序。
    if (frames.length === 5) parts.shift() // 五层时移去可选标题，保留全部数据和分隔线。
    parts.push(tag('pushOrder', 15, 6, q.zh ? '入栈顺序' : 'Push #'), tag('popOrder', 85, 6, q.zh ? '出栈顺序' : 'Pop #'))
    frames.forEach((_, i) => {
      const y = bottom - (i + 0.5) * step
      parts.push(tag('in' + i, 15, y, String(i + 1)), tag('out' + i, 85, y, String(frames.length - i)))
    })
    return scene(q, q.zh ? '整批入栈后逐个取出' : 'Push all, then pop', parts)
  }
  const start = bottom - step / 2, end = top + step / 2
  parts.push(pointer('push', 23, start, 23, end, { look: 'plain', thick: false }),
    tag('pushOrder', 13, (top + bottom) / 2, calls ? (q.zh ? '调用' : 'Call') : (q.zh ? '入栈' : 'Push')))
  parts.push(tag('scope', 50, 65, calls ? (q.zh ? '按调用次序叠放' : 'In call order') :
    (q.zh ? '本次入栈的元素' : 'New entries')))
  return scene(q, calls ? (q.zh ? '递归调用栈' : 'Recursive call stack') : (q.zh ? '栈中元素的次序' : 'Stack order'), parts)
}

export function pushed(q: Sketch, raw: string): SceneAction | undefined {
  const text = raw.replace(/−/g, '-')
  if (!/入栈|压入|压栈|push/i.test(text) || /容量|溢出|栈帧|指针|递归|调用栈|队列|交替|中途|混合|操作后|栈中已有|原来|初始为|次序错|不(?:是|按|同)|弹出后|出栈后|状态|overflow|capacity|pointer|interleav|initially|state/i.test(text)) return
  const seq = [...text.matchAll(series)]
  const values = seq[0]?.[0].split(/\s*(?:[、,，]|以及|和|\band\b)\s*/i)
  if (seq.length !== 1 || !values || !/依次|顺(?:序|次)|先后|逐个|按序|in (?:this )?order|one by one|push\b/i.test(text)) return
  const pop = /出栈|弹出|\bpop/i.test(text)
  const rest = text.replace(series, '')
  if (/\d|(?<!\w)[A-Za-z](?!\w)|[甲乙丙丁戊己]|[一两二三四五六七八九十]个|只(?:弹|取|出)|出栈.*入栈|弹出.*压入/.test(rest)) return
  if (pop && (!/反过来|相反|逆序|(?:出栈|弹出)(?:的)?(?:顺序|次序)|依次(?:出栈|弹出)|全部(?:弹出|出栈)|pop (?:them |it )?all|pop order|reversed?/i.test(text) || /谁|哪|什么|几个|几次|[一两二三四五六]次|相同|一样|不变|顺着|正序|same order|which|how many/i.test(rest))) return
  return stack(q, values, false, pop)
}

export function calls(q: Sketch, raw: string): SceneAction | undefined {
  if (!/调用栈|栈帧|call stack|stack frames?/i.test(raw) || /出栈|弹出|展开式|递推式|分支|回溯|返回|回退|尾递归|优化|基例|递归树|初始值|运算|阶乘值|return|unwind|branch|tail call|optimi/i.test(raw)) return
  const text = raw.replace(/[（]/g, '(').replace(/[）]/g, ')').replace(/[$`]/g, '')
  const token = /\b([a-z]\w{0,6})\s*\(\s*(-?(?:0|[1-9]\d{0,3}))\s*\)/gi
  const given = [...text.matchAll(token)]
  if (given.length < 2 || given.length > 5 || new Set(given.map(m => m[1])).size !== 1) return
  if (/[\d()+*=/]|省略|等(?:等|调用)|…|\.\.\./.test(text.replace(token, ''))) return
  for (let i = 1; i < given.length; i++) {
    const prev = given[i - 1]!, next = given[i]!
    const link = text.slice(prev.index! + prev[0].length, next.index)
    if (!/^\s*[，,、]?\s*(?:然后|接着|再)?\s*(?:到|调用|进入|压入|→|->|calls|to|then)\s*$/i.test(link)) return
    // 一个没有中间调用的范围不能当作完整栈。明确的调用、箭头则可跳步。
    if (/到|\bto\b/.test(link) && Math.abs(Number(prev[2]) - Number(next[2])) !== 1) return
  }
  const frames = given.map(m => m[1] + '(' + m[2] + ')')
  if (frames.some(s => s.length > 11) || new Set(frames).size !== frames.length) return
  return stack(q, frames, true, false)
}
