/** GPT-SoVITS 自定义音色列表与添加/编辑表单（支持拖拽/点击上传参考音频、可选 .ckpt/.pth 权重，无原生 select）。 */
import type { ReactNode } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { GPTSOVITS_LANGS, GPTSOVITS_VERSIONS, inferVoiceVersion } from '../../model/tts-types.js'
import type { GptSovitsLang, GptSovitsVersion, GptSovitsVoiceView } from '../../model/tts-types.js'
import { setBoardPrefs, useBoardPrefs } from '../lecture/prefs.js'
import { useLocale } from '../text.js'
import { Icon } from '../ui/icons.js'
import { Collapsible, SelectMenu } from '../ui/select-menu.js'
import { TtsApiError, deleteGptSovitsVoice, managedAudioUrl, saveGptSovitsVoice, uploadGptSovitsAudio } from './api.js'
import type { SamplePlayerHandle } from './gptsovits-tab.js'
import { applyRawTtsState } from './store.js'
import { ttsErrorText, useTtsText } from './text.js'

export function GptSovitsVoicesSection({
  voices,
  baseVersion,
  player,
  onNotice,
  onError,
}: {
  readonly voices: readonly GptSovitsVoiceView[]
  readonly baseVersion?: GptSovitsVersion | undefined
  readonly player: SamplePlayerHandle
  readonly onNotice: (msg: string | null) => void
  readonly onError: (msg: string | null) => void
}): ReactNode {
  const copy = useTtsText()
  const gsCopy = copy.gptsovits
  const locale = useLocale()
  const { voice: activeVoice } = useBoardPrefs()

  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)
  const [voiceId, setVoiceId] = useState<string | undefined>(undefined)
  const [voiceName, setVoiceName] = useState('')
  const [refAudio, setRefAudio] = useState('')
  const [refFileName, setRefFileName] = useState('')
  const [promptText, setPromptText] = useState('')
  const [promptLang, setPromptLang] = useState<GptSovitsLang>('zh')
  const [textLang, setTextLang] = useState<GptSovitsLang>('auto')
  const [gptWeights, setGptWeights] = useState('')
  const [sovitsWeights, setSovitsWeights] = useState('')
  const [modelVersion, setModelVersion] = useState<GptSovitsVersion>('auto')
  // 换了录音就要再问一次：这段声音能不能用
  const [allowed, setAllowed] = useState('')
  const refPreviewAudio = useRef<HTMLAudioElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => () => { refPreviewAudio.current?.pause() }, [])
  const langOpts = useMemo(() => GPTSOVITS_LANGS.map((l) => ({ value: l, label: gsCopy.langs[l] })), [gsCopy.langs])
  const verOpts = useMemo(() => [
    { value: 'auto', label: gsCopy.voiceModelVersionAuto },
    ...GPTSOVITS_VERSIONS.filter((v) => v !== 'auto').map((v) => ({ value: v, label: gsCopy.versions[v] })),
  ], [gsCopy.versions, gsCopy.voiceModelVersionAuto])

  const startNew = (): void => {
    setVoiceId(undefined); setVoiceName(''); setRefAudio(''); setRefFileName(''); setPromptText('')
    setPromptLang(locale === 'en' ? 'en' : 'zh'); setTextLang('auto'); setGptWeights(''); setSovitsWeights(''); setModelVersion('auto'); setAllowed('')
    setEditing(true); onError(null)
  }

  const startEdit = (voice: GptSovitsVoiceView): void => {
    setVoiceId(voice.id); setVoiceName(voice.name); setRefAudio(voice.refAudio); setRefFileName(voice.refFileName ?? '')
    setPromptText(voice.promptText); setPromptLang(voice.promptLang); setTextLang(voice.textLang)
    setGptWeights(voice.gptWeights ?? ''); setSovitsWeights(voice.sovitsWeights ?? ''); setModelVersion(voice.modelVersion ?? 'auto'); setAllowed(voice.refAudio)
    setEditing(true); onError(null)
  }

  const handleUpload = async (file: File): Promise<void> => {
    setBusy(true); onError(null)
    try {
      const uploaded = await uploadGptSovitsAudio(file)
      setRefAudio(uploaded.refAudio); setRefFileName(file.name)
    } catch (error) {
      onError(ttsErrorText(copy, error instanceof TtsApiError ? error.code : 'failed', error instanceof Error ? error.message : undefined))
    } finally { setBusy(false) }
  }

  const handleSave = async (): Promise<void> => {
    if (!voiceName.trim() || !refAudio.trim()) { onError(copy.errors['invalid-input']!); return }
    setBusy(true); onError(null); onNotice(null)
    try {
      applyRawTtsState(await saveGptSovitsVoice({
        id: voiceId, name: voiceName.trim(), refAudio: refAudio.trim(), refFileName: refFileName.trim() || undefined,
        promptText: promptText.trim(), promptLang, textLang,
        gptWeights: gptWeights.trim() || undefined,
        sovitsWeights: sovitsWeights.trim() || undefined,
        modelVersion: modelVersion !== 'auto' ? modelVersion : undefined,
      }))
      setEditing(false); onNotice(copy.saved)
    } catch (error) {
      onError(ttsErrorText(copy, error instanceof TtsApiError ? error.code : 'failed', error instanceof Error ? error.message : undefined))
    } finally { setBusy(false) }
  }

  const handleDelete = async (id: string): Promise<void> => {
    setBusy(true); onError(null)
    try {
      applyRawTtsState(await deleteGptSovitsVoice(id))
      if (activeVoice === `gptsovits:${id}`) setBoardPrefs({ voice: '' })
    } catch (error) { onError(ttsErrorText(copy, error instanceof TtsApiError ? error.code : 'failed')) } finally { setBusy(false) }
  }

  return (
    <section className="dt2-set-sec">
      <div className="dt2-set-sec-head">
        <h3>{gsCopy.voicesTitle}</h3>
        {!editing && (
          <button type="button" className="dt2-btn" data-dt2-tts="add-gptsovits-voice" disabled={busy} onClick={startNew}>
            <Icon name="plus" size={14} />{gsCopy.addVoice}
          </button>
        )}
      </div>
      {voices.length === 0 && !editing && <p className="dt2-set-note">{gsCopy.noVoices}</p>}
      {voices.length > 0 && (
        <ul className="dt2-tts-list">
          {voices.map((voice) => {
            const choice = `gptsovits:${voice.id}`
            const active = activeVoice === choice
            const trying = player.playingId === choice
            const ver = inferVoiceVersion(voice, baseVersion)
            return (
              <li key={voice.id} className="dt2-tts-item" data-active={active}>
                <div className="dt2-tts-item-info">
                  <b>
                    {voice.name}
                    {ver && <span className="dt2-tts-badge" data-dt2-tts="voice-version">{ver}</span>}
                    {!ver && (voice.gptWeights || voice.sovitsWeights) && <span className="dt2-tts-badge">{gsCopy.customWeightsTag}</span>}
                  </b>
                  <small>{voice.promptText || voice.refFileName || voice.refAudio}</small>
                </div>
                <div className="dt2-tts-actions">
                  <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" aria-label={trying ? copy.stopTrying : copy.tryVoice} onClick={() => player.play(choice)}><Icon name={trying ? 'pause' : 'play'} size={14} /></button>
                  <button type="button" className="dt2-btn dt2-btn-quiet" disabled={active} onClick={() => setBoardPrefs({ voice: choice })}>{active ? copy.using : copy.useVoice}</button>
                  <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" aria-label={copy.edit} onClick={() => startEdit(voice)}><Icon name="edit" size={14} /></button>
                  <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" aria-label={copy.delete} onClick={() => { void handleDelete(voice.id) }}><Icon name="trash" size={14} /></button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {editing && (
        <div className="dt2-tts-form" data-dt2-tts="gptsovits-voice-form">
          <label className="dt2-tts-field"><span>{gsCopy.voiceName}</span><input className="dt2-input" value={voiceName} maxLength={80} placeholder={gsCopy.voiceNamePlaceholder} onChange={(e) => setVoiceName(e.target.value)} /></label>
          <div className="dt2-tts-field">
            <span>{gsCopy.refAudio}</span>
            <input ref={fileInputRef} type="file" hidden accept="audio/*,.wav,.mp3,.flac,.ogg,.m4a,.webm" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void handleUpload(f) }} />
            <div className="dt2-dropzone" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) void handleUpload(f) }}>
              <span>{refAudio.startsWith('ref-') ? gsCopy.refUploaded(refFileName || refAudio) : gsCopy.refAudio}</span>
              <div className="dt2-tts-actions">
                {refAudio.startsWith('ref-') && <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" aria-label={gsCopy.playRef} onClick={() => { refPreviewAudio.current?.pause(); const a = new Audio(managedAudioUrl(refAudio)); refPreviewAudio.current = a; void a.play().catch(() => undefined) }}><Icon name="play" size={14} /></button>}
                <button type="button" className="dt2-btn" disabled={busy} onClick={() => fileInputRef.current?.click()}><Icon name="file" size={14} />{gsCopy.uploadAudio}</button>
              </div>
            </div>
            <input className="dt2-input" value={refAudio} placeholder={gsCopy.refPathPlaceholder} onChange={(e) => { setRefAudio(e.target.value); setRefFileName('') }} />
          </div>
          {refAudio.trim() && (
            <label className="dt2-tts-check">
              <input type="checkbox" data-dt2-tts="voice-allowed" checked={allowed === refAudio} onChange={(e) => setAllowed(e.target.checked ? refAudio : '')} />
              <span>{gsCopy.voiceAllowed}</span>
            </label>
          )}
          <label className="dt2-tts-field"><span>{gsCopy.promptText}</span><input className="dt2-input" value={promptText} maxLength={400} placeholder={gsCopy.promptTextPlaceholder} onChange={(e) => setPromptText(e.target.value)} /></label>
          <div className="dt2-tts-grid">
            <div className="dt2-tts-field"><span>{gsCopy.promptLang}</span><SelectMenu compact value={promptLang} options={langOpts} ariaLabel={gsCopy.promptLang} onChange={(v) => setPromptLang(v as GptSovitsLang)} /></div>
            <div className="dt2-tts-field"><span>{gsCopy.textLang}</span><SelectMenu compact value={textLang} options={langOpts} ariaLabel={gsCopy.textLang} onChange={(v) => setTextLang(v as GptSovitsLang)} /></div>
          </div>
          <Collapsible title={gsCopy.advancedWeights} defaultOpen={Boolean(gptWeights || sovitsWeights || modelVersion !== 'auto')}>
            <div className="dt2-tts-field" style={{ marginBottom: 10 }}>
              <span>{gsCopy.voiceModelVersion}</span>
              <SelectMenu compact value={modelVersion} options={verOpts} ariaLabel={gsCopy.voiceModelVersion} onChange={(v) => setModelVersion(v as GptSovitsVersion)} />
            </div>
            <div className="dt2-tts-grid">
              <label className="dt2-tts-field"><span>{gsCopy.gptWeights}</span><input className="dt2-input" value={gptWeights} placeholder="/path/to/model.ckpt" onChange={(e) => setGptWeights(e.target.value)} /></label>
              <label className="dt2-tts-field"><span>{gsCopy.sovitsWeights}</span><input className="dt2-input" value={sovitsWeights} placeholder="/path/to/model.pth" onChange={(e) => setSovitsWeights(e.target.value)} /></label>
            </div>
          </Collapsible>
          <div className="dt2-tts-actions">
            <button type="button" className="dt2-btn dt2-btn-accent" data-dt2-tts="save-gptsovits-voice" disabled={busy || !refAudio.trim() || allowed !== refAudio} onClick={() => { void handleSave() }}>{copy.save}</button>
            <button type="button" className="dt2-btn dt2-btn-quiet" onClick={() => setEditing(false)}>{copy.cancel}</button>
          </div>
        </div>
      )}
    </section>
  )
}
