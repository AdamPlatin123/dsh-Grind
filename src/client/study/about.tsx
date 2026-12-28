/** 主页右上角的「关于和交流」：群二维码、反馈入口、版本和出处。插件不联网去取新码，过期就收起来，改指 GitHub。 */
import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'

import { localDay } from '../../model/course/types.js'
import groupCode from '../ui/art/wechat-group.webp'
import { Icon } from '../ui/icons.js'
import { useStudyText } from './text.js'

/** 打包时由 `tsdown.config.ts` 写进来。测试和预览里没有。 */
declare const __GRIND_VERSION__: string | undefined
const VERSION = typeof __GRIND_VERSION__ === 'string' ? __GRIND_VERSION__ : ''
const REPO = 'https://github.com/SenmuuuuW/dsh-Grind'
/** 微信群码 7 天一换，从这一天起扫不进。换码时同时换 `ui/art/wechat-group.webp`、`images/wechat-group.png` 和两份 README 里的日期。 */
export const GROUP_CODE_ENDS = '2027-01-04'

const Out = ({ href, children }: { readonly href: string; readonly children: ReactNode }): ReactNode =>
  <a className="dt2-btn" href={href} target="_blank" rel="noopener noreferrer">{children} ↗</a>

export function About({ now }: { readonly now?: Date }): ReactNode {
  const copy = useStudyText()
  const { about } = copy
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDialogElement | null>(null)
  useEffect(() => { if (open) box.current?.showModal() }, [open])
  const live = localDay(now ?? new Date()) < GROUP_CODE_ENDS
  return (
    <>
      <button type="button" className="dt2-btn dt2-btn-quiet dt2-about-open" data-dt2-action="about" aria-haspopup="dialog" onClick={() => setOpen(true)}><Icon name="chat" size={16} />{about.open}</button>
      {open && (
        <dialog ref={box} className="dt2-about" aria-labelledby="dt2-about-title" onClose={() => setOpen(false)} onClick={(event) => { if (event.target === box.current) box.current.close() }}>
          <div className="dt2-about-body">
            <header>
              <h2 id="dt2-about-title">DSH-Grind{VERSION && <small>{VERSION}</small>}</h2>
              <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" data-dt2-action="close-about" aria-label={about.close} title={about.close} onClick={() => box.current?.close()}><Icon name="close" /></button>
            </header>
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
            <p className="dt2-about-credit">{copy.artCredit}</p>
          </div>
        </dialog>
      )}
    </>
  )
}
