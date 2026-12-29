/** 主页右上角的「模型」：DSH-Grind 上课用哪个，排课备课和平时回答各想多深。不选就跟着 DSH。模型和备课的等级只管以后新开的课，平时回答的等级马上生效。 */
import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'

import type { Effort, ModelChoice, ModelChoices, ModelPick, OwnModel } from '../../model/own-model.js'
import { ApiError, post, request } from '../request.js'
import { Icon } from '../ui/icons.js'
import { forgetSpare } from './state.js'
import { useStudyText } from './text.js'

/** 每家都要问一遍有哪些模型，比平常的请求慢。 */
const PATIENCE_MS = 15_000
const keyOf = ({ provider, model }: ModelPick): string => JSON.stringify([provider, model])

/** 选一档。`other` 是不选的那一项怎么写；`gone` 是选过、现在这个模型没有的那一档怎么写。 */
function EffortField({ name, label, value, efforts, other, gone, disabled, onPick }: {
  readonly name: string; readonly label: string; readonly value: string; readonly efforts: readonly Effort[]; readonly other: string; readonly gone: string
  readonly disabled: boolean; readonly onPick: (effort: string | undefined) => void
}): ReactNode {
  return (
    <label className="dt2-field">
      <span className="dt2-label">{label}</span>
      <select className="dt2-input" data-dt2-input={name} value={value} disabled={disabled} onChange={({ target }) => onPick(target.value || undefined)}>
        <option value="">{other}</option>
        {value !== '' && !efforts.some(({ id }) => id === value) && <option value={value} disabled>{gone}</option>}
        {efforts.map(({ id, name: called }) => <option key={id} value={id}>{called}</option>)}
      </select>
    </label>
  )
}

export function ModelButton(): ReactNode {
  const copy = useStudyText()
  const { model } = copy
  const [open, setOpen] = useState(false)
  const [own, setOwn] = useState<OwnModel | null>(null)
  const [choices, setChoices] = useState<ModelChoices | null>(null)
  const [now, setNow] = useState<'loading' | 'unread' | 'idle' | 'saving' | 'saved' | 'gone' | 'failed'>('loading')
  const box = useRef<HTMLDialogElement | null>(null)
  useEffect(() => {
    let here = true
    void request<{ own: OwnModel | null }>('/model', undefined, 'study').then((next) => { if (here) setOwn(next.own) }, () => { /* 主页照常用，点开时再问 */ })
    return () => { here = false }
  }, [])
  const look = async (): Promise<void> => {
    setNow('loading')
    try {
      const next = await request<ModelChoices>('/model/choices', { patience: PATIENCE_MS }, 'study')
      setChoices(next)
      setOwn(next.own)
      setNow(next.gone ? 'gone' : 'idle')
    } catch { setNow('unread') }
  }
  useEffect(() => { if (open) { box.current?.showModal(); void look() } }, [open])
  const save = async (next: ModelChoice | null): Promise<void> => {
    setNow('saving')
    try {
      const saved = await post<{ own: OwnModel | null }>('/model', { own: next }, 'study')
      // 先建好还没用上的那个对话，带的是原来的模型
      forgetSpare()
      setOwn(saved.own)
      setNow('saved')
    } catch (error) { setNow(error instanceof ApiError && error.code === 'model-gone' ? 'gone' : 'failed') }
  }
  const at = own ? keyOf(own) : ''
  const picked = own && choices?.groups.find(({ id }) => id === own.provider)?.models.find(({ id }) => id === own.model)
  const efforts = picked?.efforts ?? []
  const { reasoningEffort, answerEffort } = own ?? {}
  const think = (next: Pick<ModelChoice, 'reasoningEffort' | 'answerEffort'>): void => {
    if (!own) return
    // 以前选的那一档，这个模型后来没有了的，不带着：带着就存不进去
    const kept = Object.entries({ reasoningEffort, answerEffort, ...next }).filter(([, one]) => efforts.some(({ id }) => id === one))
    void save({ provider: own.provider, model: own.model, ...Object.fromEntries(kept) })
  }
  return (
    <>
      <button type="button" className="dt2-btn dt2-btn-quiet dt2-model-open" data-dt2-action="model" aria-haspopup="dialog" onClick={() => setOpen(true)}><Icon name="spark" size={16} /><span>{own ? model.using(own.name) : model.follow}</span></button>
      {open && (
        <dialog ref={box} className="dt2-about" aria-labelledby="dt2-model-title" onClose={() => setOpen(false)} onClick={(event) => { if (event.target === box.current) box.current.close() }}>
          <div className="dt2-about-body dt2-model">
            <header>
              <h2 id="dt2-model-title">{model.title}</h2>
              <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" data-dt2-action="close-model" aria-label={copy.about.close} title={copy.about.close} onClick={() => box.current?.close()}><Icon name="close" /></button>
            </header>
            {choices && now !== 'loading' && now !== 'unread' && (
              <>
                <label className="dt2-field">
                  <span className="dt2-label">{model.which}</span>
                  <select className="dt2-input" data-dt2-input="model" value={at} disabled={now === 'saving'} onChange={({ target: { value } }) => {
                    const [provider, id] = value === '' ? [] : JSON.parse(value) as [string, string]
                    void save(provider !== undefined && id !== undefined ? { provider, model: id } : null)
                  }}>
                    <option value="">{model.followNow(choices.dsh?.name)}</option>
                    {own && !picked && <option value={at} disabled>{model.missing(own.name)}</option>}
                    {choices.groups.map((group) => (
                      <optgroup key={group.id} label={group.name}>
                        {group.models.map(({ id, name }) => <option key={id} value={keyOf({ provider: group.id, model: id })}>{name}</option>)}
                      </optgroup>
                    ))}
                  </select>
                </label>
                {own && efforts.length > 0 && (
                  <>
                    <EffortField name="effort" label={model.effort} value={reasoningEffort ?? ''} efforts={efforts} other={model.effortDefault} gone={model.missing(own.effortName ?? reasoningEffort ?? '')} disabled={now === 'saving'} onPick={(effort) => think({ reasoningEffort: effort })} />
                    <EffortField name="answer-effort" label={model.answers} value={answerEffort ?? ''} efforts={efforts} other={model.answersSame} gone={model.missing(own.answerName ?? answerEffort ?? '')} disabled={now === 'saving'} onPick={(effort) => think({ answerEffort: effort })} />
                    <p className="dt2-muted">{model.answersNote}</p>
                  </>
                )}
                {!own && <p className="dt2-muted">{model.apart}</p>}
              </>
            )}
            <p className={now === 'gone' || now === 'failed' || now === 'unread' ? 'dt2-error' : 'dt2-muted'} role="status">{model.says[now]}</p>
            {now === 'unread' && <button type="button" className="dt2-btn" onClick={() => { void look() }}>{copy.retry}</button>}
            <p className="dt2-muted">{own && efforts.length > 0 ? model.noteApart : model.note}</p>
          </div>
        </dialog>
      )}
    </>
  )
}
