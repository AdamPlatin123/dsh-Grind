/**
 * 社区音色面板：打开前必须先确认三方数据与版权提示；确认后支持「让 DSH 帮我找角色音色」和「魔搭公开仓库浏览与一键导入」。
 */
import type { ReactNode } from 'react'
import { useEffect, useMemo, useState } from 'react'

import { COMMUNITY_PRESETS } from '../../model/tts-types.js'
import type { CommunityEntry, CommunityJobView, GptSovitsVersion } from '../../model/tts-types.js'
import { setBoardPrefs } from '../lecture/prefs.js'
import { openPlainSession } from '../study/state.js'
import { useLocale } from '../text.js'
import { Icon } from '../ui/icons.js'
import { SelectMenu } from '../ui/select-menu.js'
import {
  TtsApiError,
  browseCommunityRepo,
  fetchCommunityJob,
  importCommunityItem,
  triggerCommunitySearchSession,
} from './api.js'
import { acceptCommunityConsent, closeVoiceSettings, refreshTtsState, useTtsState } from './store.js'
import { ttsErrorText, useTtsText } from './text.js'
import { VersionSpeedGuide } from './version-guide.js'

const fmtSize = (bytes: number): string =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(0)} MB` : bytes > 0 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : ''

export function CommunityTab(): ReactNode {
  const copy = useTtsText()
  const cm = copy.community
  const locale = useLocale()
  const tts = useTtsState()

  const [character, setCharacter] = useState('')
  const [preferredVersion, setPreferredVersion] = useState<GptSovitsVersion>('auto')
  const [searching, setSearching] = useState(false)
  const [searchNotice, setSearchNotice] = useState<string | null>(null)
  const [searchErr, setSearchErr] = useState<string | null>(null)
  const [fallbackPrompt, setFallbackPrompt] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const [repo, setRepo] = useState(COMMUNITY_PRESETS[0]!.repo)
  const [customRepo, setCustomRepo] = useState('')
  const [root, setRoot] = useState('')
  const [filter, setFilter] = useState('')
  const [entries, setEntries] = useState<readonly CommunityEntry[]>([])
  const [loading, setLoading] = useState(false)
  const [browseErr, setBrowseErr] = useState<string | null>(null)
  const [job, setJob] = useState<CommunityJobView | null>(null)

  const repoOpts = useMemo(() => [
    ...COMMUNITY_PRESETS.map((p) => ({ value: p.repo, label: p.label, hint: p.repo })),
    ...(!COMMUNITY_PRESETS.some((p) => p.repo === repo) ? [{ value: repo, label: repo }] : []),
  ], [repo])

  const findVersionOpts = useMemo(() => [
    { value: 'auto', label: cm.dshFindVersionAuto, hint: cm.dshFindVersionAutoHint },
    ...copy.gptsovits.versionGuide.rows.map((row) => ({
      value: row.version,
      label: `${row.version} · ${row.speed}（${row.memory}）`,
      hint: row.note,
    })),
  ], [cm.dshFindVersionAuto, cm.dshFindVersionAutoHint, copy.gptsovits.versionGuide.rows])

  const loadDir = async (targetRepo: string, targetRoot: string): Promise<void> => {
    setLoading(true); setBrowseErr(null)
    try {
      const res = await browseCommunityRepo(targetRepo, targetRoot)
      setRepo(res.repo); setRoot(res.root); setEntries(res.entries); setFilter('')
    } catch (error) {
      setEntries([])
      setBrowseErr(ttsErrorText(copy, error instanceof TtsApiError ? error.code : 'failed', error instanceof Error ? error.message : undefined))
    } finally { setLoading(false) }
  }

  useEffect(() => {
    if (!tts.communityConsented) return
    void loadDir(repo, root)
  }, [tts.communityConsented])

  useEffect(() => {
    if (job?.state !== 'running') return undefined
    const timer = setInterval(() => {
      void fetchCommunityJob().then(({ job: next }) => {
        setJob(next)
        if (next.state === 'done') {
          void refreshTtsState()
          if (next.voiceId) setBoardPrefs({ voice: `gptsovits:${next.voiceId}` })
        }
      }).catch(() => undefined)
    }, 1000)
    return () => clearInterval(timer)
  }, [job?.state])

  if (!tts.communityConsented) {
    return (
      <div className="dt2-tts-field" data-dt2-tts="community-gate">
        <div className="dt2-tts-warn" role="note">
          <strong>{cm.gateTitle}</strong>
          <p className="dt2-set-note" style={{ color: 'inherit', marginTop: 6 }}>{cm.gateBody}</p>
        </div>
        <div className="dt2-tts-actions">
          <button type="button" className="dt2-btn dt2-btn-accent" data-dt2-tts="community-consent" onClick={acceptCommunityConsent}>
            {cm.gateConfirm}
          </button>
        </div>
      </div>
    )
  }

  const handleDshFind = async (): Promise<void> => {
    const query = character.trim()
    if (!query) return
    setSearching(true); setSearchErr(null); setSearchNotice(null); setFallbackPrompt(null)
    try {
      const sessionId = await openPlainSession()
      if (sessionId) {
        let res = await triggerCommunitySearchSession(query, sessionId, locale, preferredVersion)
        if (!res.prompted) {
          await new Promise((r) => setTimeout(r, 450))
          res = await triggerCommunitySearchSession(query, sessionId, locale, preferredVersion)
        }
        if (res.prompted) { setSearchNotice(cm.dshFindOpened); closeVoiceSettings(); return }
        setFallbackPrompt(res.prompt); setSearchErr(copy.gptsovits.sessionFailed); return
      }
      const fallback = await triggerCommunitySearchSession(query, '', locale, preferredVersion).catch(() => null)
      if (fallback?.prompt) setFallbackPrompt(fallback.prompt)
      setSearchErr(copy.gptsovits.sessionFailed)
    } catch (error) {
      setSearchErr(ttsErrorText(copy, error instanceof TtsApiError ? error.code : 'failed'))
    } finally { setSearching(false) }
  }

  const handleImport = async (entry: CommunityEntry): Promise<void> => {
    setBrowseErr(null)
    try { setJob((await importCommunityItem(repo, entry.path)).job) } catch (error) {
      setBrowseErr(ttsErrorText(copy, error instanceof TtsApiError ? error.code : 'failed', error instanceof Error ? error.message : undefined))
    }
  }

  const crumbs = root ? root.split('/') : []
  const shown = filter.trim() ? entries.filter((e) => e.name.toLowerCase().includes(filter.trim().toLowerCase())) : entries

  return (
    <>
      <div className="dt2-tray">
        <div className="dt2-tray-in">
          <span className="dt2-set-note">{cm.dshFindTitle}</span>
          <div className="dt2-set-pick">
            <input
              className="dt2-input"
              data-dt2-tts="community-search-input"
              value={character}
              maxLength={120}
              placeholder={cm.dshFindPlaceholder}
              onChange={(e) => setCharacter(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void handleDshFind() } }}
            />
            <button type="button" className="dt2-btn dt2-btn-accent" data-dt2-tts="community-dsh-find" disabled={searching || !character.trim()} onClick={() => { void handleDshFind() }}>
              <Icon name="spark" size={14} />{cm.dshFindBtn}
            </button>
          </div>
          <div className="dt2-tts-find-ver">
            <span className="dt2-tts-badge-wrap">
              <span className="dt2-set-note">{cm.dshFindVersion}</span>
              <VersionSpeedGuide activeVersion={preferredVersion !== 'auto' ? preferredVersion : undefined} />
            </span>
            <SelectMenu
              compact
              value={preferredVersion}
              options={findVersionOpts}
              ariaLabel={cm.dshFindVersion}
              dataAttr="community-search-version"
              onChange={(v) => setPreferredVersion(v as GptSovitsVersion)}
            />
          </div>
          <p className="dt2-set-note">{cm.dshFindHint}</p>
          {searchNotice && <p className="dt2-tts-notice" role="status">{searchNotice}</p>}
          {searchErr && <p className="dt2-tts-err" role="alert">{searchErr}</p>}
          {fallbackPrompt && (
            <div className="dt2-tts-form">
              <pre className="dt2-tts-logs">{fallbackPrompt}</pre>
              <div className="dt2-tts-actions">
                <button type="button" className="dt2-btn" onClick={() => { void navigator.clipboard?.writeText(fallbackPrompt).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) }) }}>
                  <Icon name="copy" size={14} />{copied ? copy.copied : copy.copyPrompt}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <section className="dt2-set-sec">
        <div className="dt2-set-sec-head">
          <h3>{cm.msTitle}</h3>
          <span className="dt2-set-note">{cm.thirdPartyNote}</span>
        </div>

        <SelectMenu compact value={repo} options={repoOpts} ariaLabel={cm.msTitle} onChange={(next) => { void loadDir(next, '') }} />

        <div className="dt2-set-pick">
          <input className="dt2-input" value={customRepo} placeholder={cm.customRepoPlaceholder} onChange={(e) => setCustomRepo(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && customRepo.trim()) { e.preventDefault(); void loadDir(customRepo.trim(), '') } }} />
          <button type="button" className="dt2-btn" disabled={loading || !customRepo.trim()} onClick={() => { void loadDir(customRepo.trim(), '') }}>{cm.loadRepo}</button>
        </div>

        {job && job.state !== 'idle' && (
          <>
            {job.state === 'running' && (
              <>
                <p className="dt2-tts-notice" role="status">{cm.importing(job.step, job.progress)} {job.item}</p>
                <div className="dt2-tts-bar"><i style={{ width: `${job.progress}%` }} /></div>
              </>
            )}
            {job.state === 'done' && <p className="dt2-tts-notice" role="status">{cm.importDone(job.item ?? '')}</p>}
            {job.state === 'failed' && <p className="dt2-tts-err" role="alert">{job.error ?? copy.errors.failed}</p>}
          </>
        )}

        <div className="dt2-tts-crumbs">
          <button type="button" onClick={() => { void loadDir(repo, '') }}>{cm.rootCrumb}</button>
          {crumbs.map((seg, i) => (
            <span key={seg + i}>/ <button type="button" onClick={() => { void loadDir(repo, crumbs.slice(0, i + 1).join('/')) }}>{seg}</button></span>
          ))}
        </div>

        {entries.length > 6 && <input className="dt2-input" value={filter} placeholder={cm.filterPlaceholder} onChange={(e) => setFilter(e.target.value)} />}
        {loading && <p className="dt2-set-note">{cm.loading}</p>}
        {browseErr && <p className="dt2-tts-err" role="alert">{browseErr}</p>}
        {!loading && !browseErr && shown.length === 0 && <p className="dt2-set-note">{cm.emptyDir}</p>}

        {!loading && shown.length > 0 && (
          <ul className="dt2-tts-list dt2-tts-tree" data-dt2-tts="community-list">
            {shown.map((entry) => (
              <li key={entry.path} className="dt2-tts-item">
                <div className="dt2-tts-item-info">
                  <b>{entry.name}</b>
                  {entry.size > 0 && <small>{fmtSize(entry.size)}</small>}
                </div>
                {entry.type === 'tree' ? (
                  <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" aria-label={entry.name} onClick={() => { void loadDir(repo, entry.path) }}><Icon name="forward" size={14} /></button>
                ) : (
                  <button type="button" className="dt2-btn" disabled={job?.state === 'running'} onClick={() => { void handleImport(entry) }}>{cm.importBtn}</button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
