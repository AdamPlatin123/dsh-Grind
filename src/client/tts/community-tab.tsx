/** 社区音色：先说清声音从哪来，同意了才联网。里面只有审过的投稿和维护者看过的合集。 */
import type { ReactNode } from 'react'
import { useEffect, useState } from 'react'

import type { CommunityEntry, CommunityJobView } from '../../model/tts-types.js'
import { REVIEWED_VOICES, VOICE_COLLECTIONS, VOICE_FORM_URL } from '../../model/voice-packs.js'
import { setBoardPrefs } from '../lecture/prefs.js'
import { Icon } from '../ui/icons.js'
import { TtsApiError, browseCommunityRepo, fetchCommunityJob, importCommunityItem } from './api.js'
import { acceptCommunityConsent, refreshTtsState, useTtsState } from './store.js'
import { ttsErrorText, useTtsText } from './text.js'

const sizeText = (bytes: number): string => (bytes > 0 ? `${Math.max(1, Math.round(bytes / 1e6))} MB` : '')
const Out = ({ href, children }: { readonly href: string; readonly children: ReactNode }): ReactNode => <a className="dt2-btn dt2-btn-quiet" href={href} target="_blank" rel="noopener noreferrer">{children} ↗</a>

export function CommunityTab(): ReactNode {
  const copy = useTtsText()
  const cm = copy.community
  const tts = useTtsState()
  const from = VOICE_COLLECTIONS[0]!
  const [root, setRoot] = useState('')
  const [filter, setFilter] = useState('')
  const [entries, setEntries] = useState<readonly CommunityEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [trouble, setTrouble] = useState<string | null>(null)
  const [job, setJob] = useState<CommunityJobView | null>(null)

  const sorry = (error: unknown): string => ttsErrorText(copy, error instanceof TtsApiError ? error.code : 'failed')
  const open = async (to: string): Promise<void> => {
    setLoading(true); setTrouble(null)
    try {
      const found = await browseCommunityRepo(from.repo, to)
      setRoot(found.root); setEntries(found.entries); setFilter('')
    } catch (error) { setEntries([]); setTrouble(sorry(error)) } finally { setLoading(false) }
  }
  useEffect(() => { if (tts.communityConsented) void open('') }, [tts.communityConsented])
  useEffect(() => {
    if (job?.state !== 'running') return undefined
    const timer = setInterval(() => {
      void fetchCommunityJob().then(({ job: next }) => {
        setJob(next)
        if (next.state !== 'done') return
        void refreshTtsState()
        if (next.voiceId) setBoardPrefs({ voice: `gptsovits:${next.voiceId}` })
      }).catch(() => undefined)
    }, 1000)
    return () => clearInterval(timer)
  }, [job?.state])

  if (!tts.communityConsented) {
    return (
      <div className="dt2-tts-field" data-dt2-tts="community-gate" style={{ gap: 12 }}>
        <div className="dt2-tts-warn" role="note"><strong>{cm.gateTitle}</strong><p className="dt2-set-note">{cm.gateBody}</p></div>
        <div className="dt2-tts-actions"><button type="button" className="dt2-btn dt2-btn-accent" data-dt2-tts="community-consent" onClick={acceptCommunityConsent}>{cm.gateConfirm}</button></div>
      </div>
    )
  }

  const download = async (repo: string, path: string): Promise<void> => {
    setTrouble(null)
    try { setJob((await importCommunityItem(repo, path)).job) } catch (error) { setTrouble(sorry(error)) }
  }
  const Get = ({ repo, path }: { readonly repo: string; readonly path: string }): ReactNode => <button type="button" className="dt2-btn" disabled={job?.state === 'running'} onClick={() => { void download(repo, path) }}>{cm.importBtn}</button>
  const crumbs = root ? root.split('/') : []
  const wanted = filter.trim().toLowerCase()
  const shown = wanted ? entries.filter(({ name }) => name.toLowerCase().includes(wanted)) : entries
  const lacking = job?.state === 'done' ? tts.gptsovits?.voices.find(({ id }) => id === job.voiceId)?.lacks : undefined

  return (
    <>
      {tts.gptsovits?.status.phase === 'uninstalled' && <p className="dt2-tts-warn" role="note">{cm.needInstall}</p>}
      {job && job.state !== 'idle' && (
        <div data-dt2-tts="community-job">
          {job.state === 'running' && <><p className="dt2-tts-notice" role="status">{cm.importing(job.step, job.progress)} · {job.item}</p><div className="dt2-tts-bar"><i style={{ width: `${job.progress}%` }} /></div></>}
          {job.state === 'done' && <p className="dt2-tts-notice" role="status">{cm.importDone(job.item ?? '')}{lacking && ` ${cm.needBase(lacking)}`}</p>}
          {job.state === 'failed' && <p className="dt2-tts-err" role="alert">{ttsErrorText(copy, job.code ?? 'failed')}</p>}
        </div>
      )}

      <section className="dt2-set-sec">
        <div className="dt2-set-sec-head"><h3>{cm.reviewedTitle}</h3><Out href={VOICE_FORM_URL}>{cm.submit}</Out></div>
        <p className="dt2-set-note">{REVIEWED_VOICES.length > 0 ? cm.reviewedNote : cm.noReviewed}{cm.submitHint}</p>
        {REVIEWED_VOICES.length > 0 && (
          <ul className="dt2-tts-list">
            {REVIEWED_VOICES.map((one) => (
              <li key={one.sha256} className="dt2-tts-item">
                <div className="dt2-tts-item-info"><b>{one.name}</b><small>{one.by} · {one.license} · {sizeText(one.size)}</small></div>
                <Get repo={one.repo} path={one.path} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="dt2-set-sec">
        <div className="dt2-set-sec-head"><h3>{cm.collectionTitle}</h3><Out href={from.home}>{cm.collectionHome}</Out></div>
        <p className="dt2-set-note"><b>{from.label}</b> · {cm.collectionBy(from.by, from.license)}</p>
        <div className="dt2-tts-crumbs">
          <button type="button" onClick={() => { void open('') }}>{cm.rootCrumb}</button>
          {crumbs.map((part, at) => <span key={part + at}>/ <button type="button" onClick={() => { void open(crumbs.slice(0, at + 1).join('/')) }}>{part}</button></span>)}
        </div>
        {entries.length > 6 && <input className="dt2-input" value={filter} placeholder={cm.filterPlaceholder} aria-label={cm.filterPlaceholder} onChange={(event) => setFilter(event.target.value)} />}
        {loading && <p className="dt2-set-note">{cm.loading}</p>}
        {trouble && <p className="dt2-tts-err" role="alert">{trouble}</p>}
        {!loading && !trouble && shown.length === 0 && <p className="dt2-set-note">{cm.emptyDir}</p>}
        {!loading && shown.length > 0 && (
          <ul className="dt2-tts-list dt2-tts-tree" data-dt2-tts="community-list">
            {shown.map((entry) => (
              <li key={entry.path} className="dt2-tts-item">
                <div className="dt2-tts-item-info"><b>{entry.name.replace(/\.zip$/i, '')}</b>{entry.size > 0 && <small>{sizeText(entry.size)}</small>}</div>
                {entry.type === 'tree'
                  ? <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" aria-label={entry.name} onClick={() => { void open(entry.path) }}><Icon name="forward" size={14} /></button>
                  : <Get repo={from.repo} path={entry.path} />}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
