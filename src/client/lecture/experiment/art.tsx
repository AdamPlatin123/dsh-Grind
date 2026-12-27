import { useEffect, useState, type ReactNode } from 'react'

/** 透明物件加载时或解码失败时才画简图，避免轮廓和底图重叠。课内按需读，分享文件只读随课的图。 */
const ready = new Map<string, string>()
const loading = new Map<string, Promise<string | undefined>>()
let fetchOne: ((name: string) => Promise<string | undefined>) | undefined

export function provideArt(files: Readonly<Record<string, string>>, read?: typeof fetchOne) {
  fetchOne = read
  for (const [name, url] of Object.entries(files)) if (url.startsWith('data:image/webp;base64,')) ready.set(name, url)
}
export function Skin({ name, x, y, w, h, children }: {
  name: string; x: number; y: number; w: number; h: number; children?: ReactNode
}) {
  const [loaded, set] = useState<string>()
  useEffect(() => {
    if (ready.has(name) || !fetchOne) return
    let live = true
    if (!loading.has(name)) loading.set(name, fetchOne(name).catch(() => undefined).finally(() => loading.delete(name)))
    void loading.get(name)!.then(data => {
      if (!data?.startsWith('data:image/webp;base64,')) return
      ready.set(name, data)
      if (live) set(name)
    })
    return () => { live = false }
  }, [name])
  const url = ready.get(name)
  return url && loaded !== 'error-' + name ? <image aria-hidden="true" data-skin={name} pointerEvents="none"
    x={x} y={y} width={w} height={h} href={url} preserveAspectRatio="none" onError={() => set('error-' + name)} /> : children ?? null
}
