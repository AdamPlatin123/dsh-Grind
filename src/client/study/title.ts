/** 课程在主页上改过名，课里写的也是改过的那个。封面和搜书还认建课时的名字。 */
import { useStudy } from './state.js'

export function useTitle({ sessionId, topic }: { readonly sessionId: string; readonly topic: string }): string {
  const own = useStudy().topics[sessionId]
  return own?.original === undefined ? topic : own.title
}
