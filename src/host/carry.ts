/** 一门课换到另一个对话：把一张表里属于它的记录照抄一份，编号换成新的。原来的不动，由叫的人核对过再删。 */
import { splitKey } from '../model/course/types.js'

/** 抄了哪些：表名对着原来的记录，存备份用。 */
export type Carried = Readonly<Record<string, readonly unknown[]>>

interface Rows<T> { entries(): Iterable<[string, T]>; put(key: string, value: T): Promise<void> }

export async function carryRows<T extends { readonly sessionId: string; readonly id?: unknown }>(table: Rows<T>, from: string, to: string): Promise<T[]> {
  const own = [...table.entries()].filter(([, row]) => splitKey(row.sessionId).sessionId === from)
  // 每张表的键、讲课记录的 sessionId 都以对话编号开头，后面接着第几节、第几段
  const renamed = (text: string): string => to + text.slice(from.length)
  for (const [key, row] of own) await table.put(renamed(key), { ...row, sessionId: renamed(row.sessionId), ...(row.id === key ? { id: renamed(key) } : {}) })
  return own.map(([, row]) => row)
}
