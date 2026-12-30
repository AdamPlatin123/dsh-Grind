/** 主页右上角的「关于和交流」：群二维码、反馈入口、版本和出处。插件不联网去取新码，过期就收起来，改指 GitHub。 */
import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'

import { localDay } from '../../model/course/types.js'
import groupCode from '../ui/art/wechat-group.webp'
import { GlassSwitch } from '../ui/glass.js'
import { Icon } from '../ui/icons.js'
import { PlainSwitch } from '../ui/plain.js'
import { useLocale } from '../text.js'
import { ModelButton } from './model.js'
import { VoiceButton, VoiceSettingsDialog } from '../tts/dialog.js'
import { useStudyText } from './text.js'
import { updatingFrom, useUpdate } from './update.js'

/** 打包时由 `tsdown.config.ts` 写进来。测试和预览里没有。 */
declare const __GRIND_VERSION__: string | undefined
const VERSION = typeof __GRIND_VERSION__ === 'string' ? __GRIND_VERSION__ : ''
const REPO = 'https://github.com/SenmuuuuW/dsh-Grind'
/** 微信群码 7 天一换，从这一天起扫不进。换码时同时换 `ui/art/wechat-group.webp`、`images/wechat-group.png` 和两份 README 里的日期。 */
export const GROUP_CODE_ENDS = '2027-01-05'

const Out = ({ href, children }: { readonly href: string; readonly children: ReactNode }): ReactNode =>
  <a className="dt2-btn" href={href} target="_blank" rel="noopener noreferrer">{children} ↗</a>

export function About({ now }: { readonly now?: Date }): ReactNode {
  const copy = useStudyText()
  const { about } = copy
  const locale = useLocale()
  const [open, setOpen] = useState(() => updatingFrom() !== null)
  const [help, setHelp] = useState(false)
  const box = useRef<HTMLDialogElement | null>(null)
  const helpBox = useRef<HTMLDialogElement | null>(null)
  useEffect(() => { if (open) box.current?.showModal() }, [open])
  useEffect(() => { if (help) helpBox.current?.showModal() }, [help])
  const { view, phase, start } = useUpdate()
  const fresh = view?.latest ?? null
  const title = phase === 'idle' ? about.fresh(fresh ?? '') : phase === 'done' ? about.updated(view?.current ?? '') : about.update[phase]
  const live = localDay(now ?? new Date()) < GROUP_CODE_ENDS
  return (
    <>
      <div className="dt2-about-open">
        {(fresh || phase !== 'idle') && <button type="button" className="dt2-btn" data-dt2-action="new-version" aria-haspopup="dialog" onClick={() => setOpen(true)}>{title}</button>}
        <ModelButton />
        <VoiceButton />
        <button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-action="how-to-chat" aria-haspopup="dialog" onClick={() => setHelp(true)}><Icon name="chat" size={16} />{locale === 'zh' ? '如何在对话中使用？' : 'How to use it in chat?'}</button>
        <button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-action="about" aria-haspopup="dialog" onClick={() => setOpen(true)}><Icon name="chat" size={16} />{about.open}</button>
      </div>
      <VoiceSettingsDialog />
      {open && (
        <dialog ref={box} className="dt2-about" aria-labelledby="dt2-about-title" onClose={() => setOpen(false)} onClick={(event) => { if (event.target === box.current) box.current.close() }}>
          <div className="dt2-about-body">
            <header>
              <h2 id="dt2-about-title">DSH-Grind{VERSION && <small>{VERSION}</small>}</h2>
              <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" data-dt2-action="close-about" aria-label={about.close} title={about.close} onClick={() => box.current?.close()}><Icon name="close" /></button>
            </header>
            {(fresh || phase !== 'idle') && (
              <section className="dt2-about-update" aria-live="polite">
                <h3>{title}</h3>
                <p>{phase === 'idle' ? (view?.able ? about.updateNote : about.updateByHand) : about.updateNotes[phase]}</p>
                <div className="dt2-about-links">
                  {view?.able && (phase === 'idle' || phase === 'failed') && <button type="button" className="dt2-btn dt2-btn-accent" data-dt2-action="update" onClick={() => { void start() }}>{phase === 'failed' ? about.updateAgain : about.updateNow}</button>}
                  {phase === 'done' && VERSION !== view?.current && <button type="button" className="dt2-btn dt2-btn-accent" data-dt2-action="reload" onClick={() => location.reload()}>{about.reload}</button>}
                  {(phase === 'gone' || phase === 'unknown' || ((phase === 'idle' || phase === 'failed') && !view?.able)) && <Out href={`${REPO}#更新和卸载`}>{about.howTo}</Out>}
                  {(phase === 'idle' || phase === 'done') && <Out href={`${REPO}/blob/main/CHANGELOG.md`}>{about.changes}</Out>}
                </div>
              </section>
            )}
            <section className="dt2-about-group">
              <h3>{about.group}</h3>
              {live
                ? <><img src={groupCode} width={220} height={220} alt={about.codeAlt} /><p>{about.scan}</p><small>{about.until}</small></>
                : <><p>{about.ended}</p><Out href={`${REPO}/blob/main/images/wechat-group.png`}>{about.newCode}</Out></>}
            </section>
            <section>
              <h3>{about.trouble}</h3>
              <p>{about.troubleNote}</p>
              <div className="dt2-about-links"><Out href={`${REPO}/issues/new/choose`}>{about.issue}</Out><Out href={`${REPO}/blob/main/CHANGELOG.md`}>{about.changes}</Out><Out href={REPO}>GitHub</Out></div>
            </section>
            <section className="dt2-about-look"><PlainSwitch locale={locale} /></section>
            <section className="dt2-about-look"><GlassSwitch locale={locale} /></section>
            <p className="dt2-about-credit">{copy.artCredit}</p>
          </div>
        </dialog>
      )}
      {help && (
        <dialog ref={helpBox} className="dt2-about dt2-chat-help" aria-labelledby="dt2-chat-help-title" onClose={() => setHelp(false)} onClick={(event) => { if (event.target === helpBox.current) helpBox.current.close() }}>
          <div className="dt2-about-body">
            <header>
              <h2 id="dt2-chat-help-title">{locale === 'zh' ? '如何在对话中使用？' : 'How to use it in chat?'}</h2>
              <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" data-dt2-action="close-how-to-chat" aria-label={locale === 'zh' ? '关闭' : 'Close'} title={locale === 'zh' ? '关闭' : 'Close'} onClick={() => helpBox.current?.close()}><Icon name="close" /></button>
            </header>
            {locale === 'zh' ? <>
              <section><h3>直接在 DSH 对话里打命令</h3><p>后面写你想学的科目和你的要求，例如：</p><p><code>/grind 植物学，我零基础，想这周每天学半小时，能认出校园里的常见植物</code></p></section>
              <section><h3>发送以后会发生什么</h3><p>Grind 会在<strong>当前这个 DSH 对话</strong>里开始问你情况：先了解你的基础，再一起确定学习目标和路线。导师给的学习路线要你确认后才会开课；你可以在 DSH 对话里接着回答和调整。</p></section>
              <section><h3>它不会做什么</h3><p>只有你主动打出 <code>/grind</code> 才会触发，平时聊到“想学”不会扫描或弹出提示。它不会自动读工作区文件、导入教材或把附件塞进课程；需要资料时，仍然由你选择。</p></section>
            </> : <>
              <section><h3>Type it in a DSH conversation</h3><p>Put the subject and what you need after the command, for example:</p><p><code>/grind botany — I am a beginner, I can study 30 minutes a day this week, and I want to identify common campus plants.</code></p></section>
              <section><h3>What happens next</h3><p>Grind starts its intake <strong>in this DSH conversation</strong>: the tutor asks about your background and goals, then proposes a route. The route waits for your confirmation, and you can keep answering in the same chat.</p></section>
              <section><h3>What it will not do</h3><p>Only a command you type yourself triggers it; ordinary chat about wanting to learn is not scanned. It does not read workspace files, import materials, or attach files automatically.</p></section>
            </>}
          </div>
        </dialog>
      )}
    </>
  )
}
