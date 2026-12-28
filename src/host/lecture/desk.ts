export type Waits = 'waits' | {
  tool: 'whiteboard_teach' | 'whiteboard_listen'
  lesson?: string | undefined
  request?: string | undefined
}

interface Delivery { tool: string; lesson?: string; kind?: string; replyTo?: string[] }

/** 宿主把调用参数作为字符串发来。只取路由字段，不保留讲稿、题目或回答。 */
export function delivery(tool: string, input: string): Delivery {
  const result: Delivery = { tool }
  if (!input || !tool.startsWith('whiteboard_')) return result
  try {
    const args: unknown = JSON.parse(input)
    if (args && typeof args === 'object') {
      if ('lesson' in args && typeof args.lesson === 'string') result.lesson = args.lesson
      if ('kind' in args && typeof args.kind === 'string') result.kind = args.kind
      if ('replyTo' in args && Array.isArray(args.replyTo)) result.replyTo = args.replyTo.filter((id): id is string => typeof id === 'string')
    }
  } catch { /* 旧版事件没有结构化参数，只认工具。 */ }
  return result
}

function matches(wait: Waits, call: Delivery): boolean {
  if (wait === 'waits' || call.tool !== wait.tool) return false
  if (call.lesson && wait.lesson !== call.lesson) return false
  if (wait.request) return (!call.kind || call.kind === 'answer') && (!call.replyTo || call.replyTo.includes(wait.request))
  return call.kind !== 'answer'
}

/**
 * 导师手上的事分两种：学习者正干等着的（举手、写了回答、刚点开一节课），和趁他在听时提前备的课。
 *
 * 提前备的一段要写几十秒，还可能更久。学习者这时举手，就让导师先放下，回应完再接着备；
 * 手上那件也是他等着的，就不打断，做完接着做新来的。
 */
export class Desk {
  /** 学习者等着的、还没做完的有几件。 */
  readonly #waits = new Map<string, Waits[]>()
  /** 这一轮是课里的事。学习者在同一个对话里聊别的，不去碰它。 */
  readonly #ours = new Set<string>()
  /** 刚让它停下来的。停下的那一轮收尾时，新来的那件还没开始做。 */
  readonly #stopped = new Set<string>()

  /** 学习者开始等一件事。返回导师手上的能不能先放下。 */
  wait(sessionId: string, what: Waits = 'waits'): boolean {
    const before = this.#waits.get(sessionId) ?? []
    this.#waits.set(sessionId, [...before, what])
    return before.length === 0 && this.#ours.has(sessionId)
  }
  stopped(sessionId: string): void { this.#stopped.add(sessionId) }
  /** 课里的话送到了，或者动了课里的工具。 */
  ours(sessionId: string): void { this.#ours.add(sessionId) }
  /** 做完了一件：上了板、出了题、改了路线。 */
  done(sessionId: string, call: Delivery): void {
    const before = this.#waits.get(sessionId)
    if (!before) return
    const first = before.findIndex(wait => matches(wait, call))
    const index = first >= 0 ? first : before.indexOf('waits')
    if (index < 0) return
    const left = before.filter((w, i) => i !== index && !(call.replyTo && matches(w, call)))
    if (left.length) this.#waits.set(sessionId, left)
    else this.#waits.delete(sessionId)
  }
  turnEnded(sessionId: string): void {
    this.#ours.delete(sessionId)
    if (!this.#stopped.delete(sessionId)) this.#waits.delete(sessionId)
  }
}
