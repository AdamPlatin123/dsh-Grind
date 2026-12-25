/** 白板上的真实图片：图存在本机，用编号去要；存成文件的课里，图跟着文件一起来。 */
import { useEffect, useSyncExternalStore } from 'react'

import type { Picture } from '../../model/lecture/types.js'
import { post, request } from '../request.js'

/** 读到的图；null 是没读到。 */
const known = new Map<string, Picture | null>()
const asking = new Set<string>()
let on: boolean | null = null
const listeners = new Set<() => void>()
const tell = (): void => { for (const listener of [...listeners]) listener() }
const subscribe = (listener: () => void): (() => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }

/** 图已经在手里了，不用再去要。 */
export function providePictures(pictures: Readonly<Record<string, Picture>>): void {
  for (const [pick, picture] of Object.entries(pictures)) known.set(pick, picture)
  tell()
}

async function load(pick: string): Promise<void> {
  if (known.get(pick) || asking.has(pick)) return
  asking.add(pick)
  try { known.set(pick, (await request<{ picture: Picture }>(`/one?pick=${encodeURIComponent(pick)}`, undefined, 'picture')).picture) } catch { known.set(pick, null) }
  asking.delete(pick)
  tell()
}
/** undefined 是还在读，null 是没读到。 */
export function usePicture(pick: string): Picture | null | undefined {
  useEffect(() => { void load(pick) }, [pick])
  return useSyncExternalStore(subscribe, () => known.get(pick), () => undefined)
}

const settle = (reply: { readonly on: boolean }): void => { on = reply.on; tell() }
/** null 是不知道（还没读到，或者没有后台），那就不列这一项。 */
export function usePicturesOn(): boolean | null {
  useEffect(() => { request<{ on: boolean }>('/settings', undefined, 'picture').then(settle, () => undefined) }, [])
  return useSyncExternalStore(subscribe, () => on, () => null)
}
export async function setPicturesOn(value: boolean): Promise<void> {
  const before = on
  settle({ on: value })
  try { settle(await post<{ on: boolean }>(value ? '/on' : '/off', {}, 'picture')) } catch { if (before !== null) settle({ on: before }) }
}
export function resetPicturesForTests(): void { known.clear(); asking.clear(); on = null }
