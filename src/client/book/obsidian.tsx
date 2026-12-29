/**
 * 从 Obsidian 的库里选笔记：挑一个库，或者写一个文件夹，一层层点进去，勾几篇或者整个文件夹，读成一份资料。
 *
 * - 只读不写：这里只请宿主列文件夹，读文件是桌上那一边做的（`addObsidian`），宿主从不往库里写。
 * - 读了就收起。读完没有、读岔了，都写在桌上那一份的下面，和课本一样。
 * - 「去掉开头 N 行」是给 PDF 转出来的书准备的：开头常是版权页的乱码。
 */
import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'

import { ApiError, request } from '../request.js'
import { Icon } from '../ui/icons.js'
import { addObsidian } from './tray.js'
import { MOST_DROP, useObsidianText } from './obsidian-text.js'

interface Vault { readonly id: string; readonly name: string; readonly path: string; readonly open: boolean }
interface Entry { readonly name: string; readonly path: string; readonly kind: 'folder' | 'note'; readonly bytes?: number | undefined }
interface Listing { readonly vault: string; readonly path: string; readonly parent?: string | undefined; readonly entries: readonly Entry[] }

/** 下拉框里「其他文件夹」那一项的值。 */
const OTHER = 'other'
/** 文件夹里笔记多的话，列一遍也要几秒。 */
const LIST_PATIENCE = 30_000

const code = (error: unknown): string => (error instanceof ApiError && error.code) || ''
/** 路径最后一段，当这个文件夹的名字。Windows 的反斜杠也认。 */
export const lastOf = (path: string): string => path.split(/[\\/]/).filter(Boolean).at(-1) ?? path
/** 笔记多大：不到 1 KB 写 B，再往上 KB、MB。 */
export const sizeOf = (bytes: number): string => (bytes < 1024 ? `${bytes} B` : bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`)


/** 主页开始表单上、「照网上的课学」旁边的那一个：点了才摊开选择器。 */

export function ObsidianPut(): ReactNode {
  const copy = useObsidianText()
  const [open, setOpen] = useState(false)
  return (
    <div className="dt2-obsidian-put" data-open={open || undefined}>
      <button type="button" className="dt2-btn dt2-btn-quiet" aria-expanded={open} data-dt2-action="obsidian-open-home" onClick={() => setOpen(!open)}><Icon name="note" size={16} />{copy.open}</button>
      {open && <ObsidianPicker onDone={() => setOpen(false)} />}
    </div>
  )
}

/** `onDone`：交给了桌上以后收起。读得怎么样，写在桌上那一份的下面。 */
export function ObsidianPicker({ onDone }: { readonly onDone?: (() => void) | undefined }): ReactNode {
  const copy = useObsidianText()
  const [vaults, setVaults] = useState<readonly Vault[] | undefined>(undefined)
  const [vault, setVault] = useState('')
  const [typed, setTyped] = useState('')
  const [listing, setListing] = useState<Listing | undefined>(undefined)
  // 勾了的几篇，是相对当前文件夹的名字（宿主只要这样的 picks）。换文件夹就清掉
  const [picked, setPicked] = useState<ReadonlySet<string>>(() => new Set<string>())
  const [drop, setDrop] = useState('')
  const [busy, setBusy] = useState(false)
  const [trouble, setTrouble] = useState<string | undefined>(undefined)
  // 点得快时，晚回来的旧列表不能盖掉新的
  const turn = useRef(0)

  const enter = async (path: string): Promise<void> => {
    const mine = ++turn.current
    setBusy(true); setTrouble(undefined)
    try {
      const got = await request<Listing>('/list', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ path }), patience: LIST_PATIENCE }, 'obsidian')
      if (mine !== turn.current) return
      setListing(got); setPicked(new Set())
    } catch (error) { if (mine === turn.current) setTrouble(code(error) || 'failed') } finally { if (mine === turn.current) setBusy(false) }
  }

  useEffect(() => {
    let live = true
    // 没装 Obsidian 就是空的，不算错：还能自己写路径
    request<{ readonly vaults: readonly Vault[] }>('/vaults', undefined, 'obsidian').then((got) => {
      if (!live) return
      const list = got.vaults ?? []
      setVaults(list)
      // 最近开着的那个库先替他列出来
      if (list[0]) { setVault(list[0].id); void enter(list[0].path) }
    }, () => { if (live) setVaults([]) })
    return () => { live = false; turn.current += 1 }
  }, [])

  const chooseVault = (id: string): void => {
    setVault(id); setPicked(new Set()); setTrouble(undefined)
    const one = vaults?.find(({ id: at }) => at === id)
    if (one) void enter(one.path)
  }
  const open = (): void => { const path = typed.trim(); if (path) void enter(path) }
  const tick = (name: string, on: boolean): void => setPicked((was) => { const next = new Set(was); if (on) next.add(name); else next.delete(name); return next })

  const lines = Math.max(0, Math.min(MOST_DROP, Math.trunc(Number(drop) || 0)))
  // 宿主给这一份起的名字：文件夹叫什么它就叫什么，根目录就叫 notes。读完桌上会换成资料自己的名字
  const name = lastOf(listing?.path ?? '') || 'notes'
  const extra = lines > 0 ? { drop: lines } : {}
  // 交给桌上就去读，这个框收起；读得怎么样写在那一份的下面
  const send = (body: object): void => { addObsidian(name, body); onDone?.() }

  const entries = listing?.entries ?? []
  const parent = listing?.parent
  const other = vault === OTHER || vaults?.length === 0
  return (
    <div className="dt2-obsidian" data-dt2-obsidian="">
      <h3 className="dt2-obsidian-title"><Icon name="note" size={16} />{copy.title}</h3>
      <p className="dt2-muted dt2-obsidian-keep">{copy.keep}</p>
      <div className="dt2-obsidian-row">
        <label className="dt2-obsidian-vault">{copy.vault}
          <select className="dt2-input" value={vault} disabled={busy} onChange={(event) => chooseVault(event.target.value)}>
            {!vaults && <option value="">{copy.loading}</option>}
            {vaults?.map(({ id, name: title }) => <option key={id} value={id}>{title}</option>)}
            <option value={OTHER}>{copy.other}</option>
          </select>
        </label>
        {vaults && vaults.length === 0 && <span className="dt2-muted dt2-obsidian-none">{copy.noVaults}</span>}
      </div>
      {other && (
        <div className="dt2-obsidian-row">
          <input className="dt2-input" type="text" spellCheck={false} maxLength={4096} aria-label={copy.ask} placeholder={copy.ask} value={typed} data-dt2-input="obsidian-path" disabled={busy}
            onChange={(event) => setTyped(event.target.value)}
            // 这一块在主页的表单里，回车不能把课开了
            onKeyDown={(event) => { if (event.key !== 'Enter' || event.nativeEvent.isComposing) return; event.preventDefault(); event.stopPropagation(); open() }} />
          <button type="button" className="dt2-btn" data-dt2-action="obsidian-open" disabled={busy || !typed.trim()} onClick={open}>{copy.go}</button>
        </div>
      )}
      {busy && <p role="status" className="dt2-muted dt2-obsidian-loading">{copy.loading}</p>}
      {listing && (
        <div className="dt2-obsidian-list" data-dt2-where={listing.path}>
          <div className="dt2-obsidian-row dt2-obsidian-crumb">
            {parent && <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" data-dt2-action="obsidian-up" aria-label={copy.up} title={copy.up} disabled={busy} onClick={() => void enter(parent)}><Icon name="up" size={16} /></button>}
            <span className="dt2-obsidian-where">{listing.vault && <b>{listing.vault}</b>}<bdi>{listing.path}</bdi></span>
          </div>
          {entries.length === 0 ? <p className="dt2-muted dt2-obsidian-empty">{copy.empty}</p> : (
            <ul className="dt2-obsidian-entries">
              {entries.map((entry) => entry.kind === 'folder'
                ? <li key={entry.path}><button type="button" className="dt2-obsidian-entry" data-dt2-action="obsidian-folder" data-dt2-path={entry.path} disabled={busy} onClick={() => void enter(entry.path)}><Icon name="folder" size={16} /><span>{entry.name}</span></button></li>
                : <li key={entry.path}><label className="dt2-obsidian-entry" data-dt2-note={entry.name}><input type="checkbox" checked={picked.has(entry.name)} disabled={busy} onChange={(event) => tick(entry.name, event.target.checked)} /><Icon name="note" size={16} /><span>{entry.name}</span>{entry.bytes !== undefined && <small>{sizeOf(entry.bytes)}</small>}</label></li>)}
            </ul>
          )}
        </div>
      )}
      <div className="dt2-obsidian-row dt2-obsidian-drop">
        <label>{copy.dropFrom}<input className="dt2-input" type="number" inputMode="numeric" min={0} max={MOST_DROP} step={1} aria-label={copy.drop} value={drop} disabled={busy} onChange={(event) => setDrop(event.target.value)} />{copy.dropLines}</label>
        <small className="dt2-muted">{copy.dropHint}</small>
      </div>
      {trouble && <p className="dt2-error" role="alert">{copy.trouble[trouble] ?? copy.listFailed}</p>}
      <div className="dt2-obsidian-row dt2-obsidian-foot">
        <button type="button" className="dt2-btn" data-dt2-action="obsidian-import-folder" disabled={busy || !listing} onClick={() => listing && send({ path: listing.path, ...extra })}>{copy.importFolder}</button>
        <button type="button" className="dt2-btn dt2-btn-accent" data-dt2-action="obsidian-import-picked" disabled={busy || picked.size === 0} onClick={() => listing && send({ path: listing.path, picks: [...picked], ...extra })}>{copy.importPicked(picked.size)}</button>
      </div>
    </div>
  )
}