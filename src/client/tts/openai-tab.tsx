/** OpenAI 兼容 TTS 多端点与自定义音色面板（自定义 SelectMenu，零原生 select）。 */
import type { ReactNode } from 'react'
import { useMemo, useState } from 'react'

import { OPENAI_FORMATS } from '../../model/tts-types.js'
import type { OpenAiAudioFormat, OpenAiTtsEndpointView } from '../../model/tts-types.js'
import { setBoardPrefs, useBoardPrefs } from '../lecture/prefs.js'
import { Icon } from '../ui/icons.js'
import { SelectMenu } from '../ui/select-menu.js'
import { TtsApiError, deleteOpenAiEndpoint, saveOpenAiEndpoint } from './api.js'
import type { SamplePlayerHandle } from './gptsovits-tab.js'
import { applyRawTtsState, useTtsState } from './store.js'
import { ttsErrorText, useTtsText } from './text.js'

interface EditableOpenAiVoice {
  readonly id?: string | undefined
  readonly name: string
  readonly voice: string
  readonly model: string
}

export function OpenAiTab({ player }: { readonly player: SamplePlayerHandle }): ReactNode {
  const copy = useTtsText()
  const oaCopy = copy.openai
  const tts = useTtsState()
  const { voice: activeVoice } = useBoardPrefs()

  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)

  const [editing, setEditing] = useState(false)
  const [epId, setEpId] = useState<string | undefined>(undefined)
  const [hasKey, setHasKey] = useState(false)
  const [name, setName] = useState('')
  const [baseUrl, setBaseUrl] = useState('')
  const [apiKey, setApiKey] = useState('')
  const [model, setModel] = useState('tts-1')
  const [format, setFormat] = useState<OpenAiAudioFormat>('wav')
  const [voices, setVoices] = useState<EditableOpenAiVoice[]>([{ name: '', voice: '', model: '' }])

  const formatOpts = useMemo(() => OPENAI_FORMATS.map((fmt) => ({ value: fmt, label: fmt.toUpperCase() })), [])

  const startNew = (): void => {
    setEpId(undefined); setHasKey(false); setName(''); setBaseUrl(''); setApiKey(''); setModel('tts-1'); setFormat('wav')
    setVoices([{ name: 'Default', voice: 'alloy', model: '' }])
    setEditing(true); setErr(null); setNotice(null)
  }

  const startEdit = (ep: OpenAiTtsEndpointView): void => {
    setEpId(ep.id); setHasKey(ep.hasKey); setName(ep.name); setBaseUrl(ep.baseUrl); setApiKey(''); setModel(ep.model); setFormat(ep.responseFormat)
    setVoices(ep.voices.length > 0 ? ep.voices.map((v) => ({ id: v.id, name: v.name, voice: v.voice, model: v.model ?? '' })) : [{ name: '', voice: '', model: '' }])
    setEditing(true); setErr(null); setNotice(null)
  }

  const saveEndpoint = async (): Promise<void> => {
    const cleanVoices = voices.filter((v) => v.name.trim() && v.voice.trim())
    if (!name.trim() || !baseUrl.trim() || !model.trim()) { setErr(copy.errors['invalid-input']!); return }
    if (cleanVoices.length === 0) { setErr(oaCopy.needOneVoice); return }
    setBusy(true); setErr(null); setNotice(null)
    try {
      applyRawTtsState(await saveOpenAiEndpoint({
        id: epId, name: name.trim(), baseUrl: baseUrl.trim(), ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
        model: model.trim(), responseFormat: format,
        voices: cleanVoices.map((v) => ({ id: v.id, name: v.name.trim(), voice: v.voice.trim(), model: v.model.trim() || undefined })),
      }))
      setEditing(false); setNotice(copy.saved)
    } catch (error) {
      setErr(ttsErrorText(copy, error instanceof TtsApiError ? error.code : 'failed', error instanceof Error ? error.message : undefined))
    } finally { setBusy(false) }
  }

  const removeEndpoint = async (id: string): Promise<void> => {
    setBusy(true); setErr(null)
    try {
      applyRawTtsState(await deleteOpenAiEndpoint(id))
      if (activeVoice.startsWith(`openai:${id}:`)) setBoardPrefs({ voice: '' })
    } catch (error) { setErr(ttsErrorText(copy, error instanceof TtsApiError ? error.code : 'failed')) } finally { setBusy(false) }
  }

  return (
    <>
      <div className="dt2-set-sec-head">
        <h3>{copy.tabs.openai}</h3>
        {!editing && (
          <button type="button" className="dt2-btn dt2-btn-accent" data-dt2-tts="add-openai-endpoint" disabled={busy} onClick={startNew}>
            <Icon name="plus" size={14} />{oaCopy.addEndpoint}
          </button>
        )}
      </div>
      <p className="dt2-set-note">{oaCopy.intro}</p>
      {notice && <p className="dt2-tts-notice" role="status">{notice}</p>}
      {err && <p className="dt2-tts-err" role="alert">{err}</p>}

      {tts.openai.length === 0 && !editing && <p className="dt2-set-note">{oaCopy.empty}</p>}
      {tts.openai.map((ep) => (
        <section key={ep.id} className="dt2-set-sec">
          <div className="dt2-set-sec-head">
            <div><h3>{ep.name}</h3><p className="dt2-set-note">{ep.baseUrl} · {ep.model}</p></div>
            <div className="dt2-tts-actions">
              <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" aria-label={copy.edit} onClick={() => startEdit(ep)}><Icon name="edit" size={14} /></button>
              <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" aria-label={copy.delete} onClick={() => { void removeEndpoint(ep.id) }}><Icon name="trash" size={14} /></button>
            </div>
          </div>
          <ul className="dt2-tts-list">
            {ep.voices.map((v) => {
              const choice = `openai:${ep.id}:${v.id}`
              const active = activeVoice === choice
              const trying = player.playingId === choice
              return (
                <li key={v.id} className="dt2-tts-item" data-active={active}>
                  <div className="dt2-tts-item-info"><b>{v.name}</b><small>{v.voice}{v.model ? ` · ${v.model}` : ''}</small></div>
                  <div className="dt2-tts-actions">
                    <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" aria-label={trying ? copy.stopTrying : copy.tryVoice} onClick={() => player.play(choice)}><Icon name={trying ? 'pause' : 'play'} size={14} /></button>
                    <button type="button" className="dt2-btn dt2-btn-quiet" disabled={active} onClick={() => setBoardPrefs({ voice: choice })}>{active ? copy.using : copy.useVoice}</button>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      ))}

      {editing && (
        <div className="dt2-tts-form" data-dt2-tts="openai-endpoint-form">
          <div className="dt2-tts-grid">
            <label className="dt2-tts-field"><span>{oaCopy.name}</span><input className="dt2-input" value={name} maxLength={80} placeholder={oaCopy.namePlaceholder} onChange={(e) => setName(e.target.value)} /></label>
            <label className="dt2-tts-field"><span>{oaCopy.model}</span><input className="dt2-input" value={model} maxLength={160} placeholder={oaCopy.modelPlaceholder} onChange={(e) => setModel(e.target.value)} /></label>
          </div>
          <label className="dt2-tts-field"><span>{oaCopy.baseUrl}</span><input className="dt2-input" value={baseUrl} placeholder={oaCopy.baseUrlPlaceholder} onChange={(e) => setBaseUrl(e.target.value)} /></label>
          <div className="dt2-tts-grid">
            <label className="dt2-tts-field"><span>{oaCopy.apiKey}</span><input className="dt2-input" type="password" value={apiKey} placeholder={hasKey ? oaCopy.apiKeyKeep : oaCopy.apiKeyPlaceholder} onChange={(e) => setApiKey(e.target.value)} /></label>
            <div className="dt2-tts-field"><span>{oaCopy.format}</span><SelectMenu compact value={format} options={formatOpts} ariaLabel={oaCopy.format} onChange={(v) => setFormat(v as OpenAiAudioFormat)} /></div>
          </div>
          <div className="dt2-tts-field">
            <span>{oaCopy.voicesTitle}</span>
            {voices.map((v, idx) => (
              <div key={idx} className="dt2-tts-vrow">
                <input className="dt2-input" placeholder={oaCopy.voiceDisplayName} value={v.name} onChange={(e) => setVoices((prev) => prev.map((row, i) => (i === idx ? { ...row, name: e.target.value } : row)))} />
                <input className="dt2-input" placeholder={oaCopy.voiceId} value={v.voice} onChange={(e) => setVoices((prev) => prev.map((row, i) => (i === idx ? { ...row, voice: e.target.value } : row)))} />
                <input className="dt2-input" placeholder={oaCopy.voiceModelOverride} value={v.model} onChange={(e) => setVoices((prev) => prev.map((row, i) => (i === idx ? { ...row, model: e.target.value } : row)))} />
                <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" aria-label={copy.delete} disabled={voices.length <= 1} onClick={() => setVoices((prev) => prev.filter((_, i) => i !== idx))}><Icon name="close" size={14} /></button>
              </div>
            ))}
            <div className="dt2-tts-actions">
              <button type="button" className="dt2-btn dt2-btn-quiet" onClick={() => setVoices((prev) => [...prev, { name: '', voice: '', model: '' }])}><Icon name="plus" size={14} />{oaCopy.addVoiceRow}</button>
            </div>
          </div>
          <div className="dt2-tts-actions">
            <button type="button" className="dt2-btn dt2-btn-accent" disabled={busy} onClick={() => { void saveEndpoint() }}>{copy.save}</button>
            <button type="button" className="dt2-btn dt2-btn-quiet" onClick={() => setEditing(false)}>{copy.cancel}</button>
          </div>
        </div>
      )}
    </>
  )
}
