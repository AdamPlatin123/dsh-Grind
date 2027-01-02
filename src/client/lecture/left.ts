/**
 * 讲到一半走开，回来接着讲。切到 DSH 别的页面、回课程页看一眼，课堂界面都会整个拆掉。
 *
 * - 停在哪一步、哪一句、第几个字，存在本机，DSH 关了再开也接得上。宿主只记到第几步，光靠它，这一步剩下的话就跳过去了。
 * - 刚才正讲着的，几分钟内回来自己接着讲；过了很久、DSH 重开过，就停在那里等他点，不忽然出声。
 */
import type { Breakpoint, Left } from './playing.js'

/** 这么久以内回来，算只是走开一下。备好的声音也留这么久。 */
export const AWAY_MS = 10 * 60_000
const KEY = 'dt2-left-at'
/** 只记最近的几节课。 */
const MOST = 12
type Spots = Record<string, Breakpoint>
/** 走开时正讲着的，是几点走的。 */
const playing = new Map<string, number>()

const sound = (at: unknown): at is Breakpoint => {
  const { key, sentence, from } = (at ?? {}) as Partial<Breakpoint>
  return typeof key === 'string' && Number.isInteger(sentence) && Number.isFinite(from)
}
function spots(): Spots {
  try { return { ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Spots) } } catch { return {} }
}

export function leave(lesson: string | undefined, left: Left): void {
  if (lesson === undefined) return
  if (left.playing) playing.set(lesson, Date.now())
  else playing.delete(lesson)
  const { [lesson]: _old, ...rest } = spots()
  try { localStorage.setItem(KEY, JSON.stringify(left.at ? Object.fromEntries([...Object.entries(rest), [lesson, left.at]].slice(-MOST)) : rest)) } catch { /* 存不下来，回来就从下一步讲起 */ }
}

export function comeBack(lesson: string | undefined): Left {
  if (lesson === undefined) return { at: undefined, playing: false }
  const since = playing.get(lesson)
  playing.delete(lesson)
  const at = spots()[lesson]
  return { at: sound(at) ? at : undefined, playing: since !== undefined && Date.now() - since < AWAY_MS }
}
