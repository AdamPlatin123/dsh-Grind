/** 换你来讲：下课时问一声要不要讲，讲的时候一句一句写、指着板上的地方，讲完看导师逐句标的。 */
import type { KeyboardEvent, ReactNode } from 'react'
import { useEffect, useRef } from 'react'

import { countHeard, gapsOf, hardIn, piecesOf, TELL_LENGTH, TELL_LINES } from '../../../model/lecture/retell.js'
import type { Gap, Piece } from '../../../model/lecture/retell.js'
import { Icon } from '../../ui/icons.js'
import { TutorFace } from '../../ui/tutor.js'
import { Line } from '../../ui/words.js'
import { useText } from '../text.js'
import type { RetellSide } from './retell-state.js'

/** 结尾卡上的那一块。讲不讲由学习者定；讲过的，说得出最近那一遍的样子。 */
export function RetellOffer({ side }: { readonly side: RetellSide }): ReactNode {
  const copy = useText()
  const { open, last, declined, rounds } = side
  const start = <button type="button" className="dt2-btn" data-dt2-wb-act="retell" onClick={side.start}><Icon name="chat" size={16} />{copy.retellStart}</button>
  if (declined && !open && !last) return <p className="dt2-wb-muted dt2-wb-retell-no">{copy.retellNoted}<button type="button" className="dt2-btn-link" data-dt2-wb-act="retell" onClick={side.start}>{copy.retellStart}</button></p>
  const facts = last && countHeard(last)
  return (
    <div className="dt2-wb-retell" data-dt2-wb-retell={open ? 'wait' : last ? 'heard' : 'offer'}>
      <h4>{copy.retell}<small>{copy.feynman}</small></h4>
      <p>{open ? copy.retellListening : facts ? copy.retellDone(rounds, facts.right, facts.left) : copy.retellWhy}</p>
      <div className="dt2-row">
        {open ? <button type="button" className="dt2-btn" data-dt2-wb-act="retell-show" onClick={side.show}>{copy.retellBack}</button>
          : last ? <><button type="button" className="dt2-btn" data-dt2-wb-act="retell-show" onClick={side.show}><Icon name="eye" size={16} />{copy.retellSee}</button><button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-wb-act="retell-again" onClick={side.again}>{copy.retellAgain}</button></>
            : <>{start}<button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-wb-act="retell-no" onClick={side.decline}>{copy.retellNo}</button></>}
      </div>
    </div>
  )
}

/** 学习者说的一句话，讲对的和没讲对的分开标。他打的字原样摆，里面的记号不当格式。 */
export const Said = ({ pieces }: { readonly pieces: readonly Piece[] }): ReactNode => pieces.map(({ text, mark }, i) => <span key={i} className="dt2-wb-piece" data-heard={mark?.heard}>{text}</span>)

function Head({ side, mood, children }: { readonly side: RetellSide; readonly mood: 'calm' | 'talk' | 'think'; readonly children: ReactNode }): ReactNode {
  const copy = useText()
  return (
    <div className="dt2-wb-say">
      <TutorFace mood={mood} size={36} />
      <p className="dt2-wb-caption" aria-live="polite">{children}</p>
      <span className="dt2-wb-tell-tag" data-round={side.stage === 'tell' ? side.rounds + 1 : undefined}>{copy.feynman}</span>
    </div>
  )
}

function Tell({ side }: { readonly side: RetellSide }): ReactNode {
  const copy = useText()
  const input = useRef<HTMLTextAreaElement | null>(null)
  const { lines, draft, missed, covered, busy, last, gaps } = side
  const text = draft.text.trim()
  const editing = draft.at !== undefined
  const full = !editing && lines.length >= TELL_LINES
  // 指好了就能接着打字
  useEffect(() => { if (draft.spot || editing) input.current?.focus({ preventScroll: true }) }, [draft.spot, draft.at])
  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    if (text && !busy) side.add()
  }
  const hard = last?.back.hard ?? []
  // 没讲对的几句，下面那张单子上划着；其实是怎样，点了「看一眼」才摆出来
  const left = gaps.filter(({ heard }) => heard === 'missed' || !covered)
  const used = new Set([...lines.filter((_, i) => i !== draft.at).map((line) => line.text), draft.text].flatMap((one) => hardIn(one, hard)))
  const again = hardIn(draft.text, hard)[0]
  const marks = (i: number): readonly Piece[] => {
    const same = last?.lines.findIndex((line) => line.text === lines[i]!.text) ?? -1
    return same < 0 ? [{ text: lines[i]!.text }] : piecesOf(lines[i]!.text, last!.back.marks.filter(({ line }) => line === same + 1))
  }
  const wordsOf = (words: string, spot: string): string => (covered && /^[um]/.test(spot) ? copy.tellHidden : words)
  const caption = missed ? copy.tellMissed : again ? copy.tellUsed(again) : full ? copy.tellFull : last ? copy.tellAgain : lines.length > 0 ? copy.tellMore : copy.tellHow
  return (
    <>
      <Head side={side} mood="calm">{caption}</Head>
      {last && (left.length > 0 || hard.length > 0 || last.back.why) && (
        <ul className="dt2-wb-todo" aria-label={copy.tellTodo}>
          {left.map(({ id, heard, what, note }) => <li key={id} data-kind={heard}>{heard === 'missed' ? <b>{copy.tellAlso}「<Line text={what} />」</b> : <s>{what}</s>}{!covered && <Line text={note} />}</li>)}
          {hard.map((word) => <li key={word} data-kind="hard" data-used={used.has(word) ? '' : undefined}><Icon name={used.has(word) ? 'alert' : 'check'} size={13} />{copy.tellAvoid(word)}</li>)}
          {last.back.why && <li data-kind="why">{copy.tellWhy(last.back.why)}</li>}
        </ul>
      )}
      {lines.length > 0 && (
        <ol className="dt2-wb-told" data-dt2-wb-told={lines.length}>
          {lines.map((line, i) => (
            <li key={i} data-now={draft.at === i ? '' : undefined}>
              <button type="button" title={copy.tellChange} disabled={busy} data-dt2-wb-act="tell-change" onClick={() => side.change(i)}><Said pieces={marks(i)} /></button>
              <button type="button" className="dt2-btn dt2-btn-quiet dt2-btn-icon" aria-label={copy.tellDrop} title={copy.tellDrop} disabled={busy} onClick={() => side.drop(i)}><Icon name="close" size={14} /></button>
            </li>
          ))}
        </ol>
      )}
      {!full && (
        <form className="dt2-answer-row dt2-wb-tell-row" onSubmit={(event) => { event.preventDefault(); if (text && !busy) side.add() }}>
          <span className="dt2-wb-tell-in">
            {draft.spot && <span className="dt2-wb-caught" data-dt2-wb-caught="">{copy.tellAt} <Line text={wordsOf(draft.spot.circled.words, draft.spot.circled.spots[0] ?? '')} /><button type="button" aria-label={copy.tellUnpoint} title={copy.tellUnpoint} onClick={side.unpoint}><Icon name="close" size={12} /></button></span>}
            <textarea ref={input} className="dt2-answer-text" name="tell" rows={1} value={draft.text} maxLength={TELL_LENGTH} readOnly={busy} placeholder={copy.tellPlaceholder((draft.at ?? lines.length) + 1)} aria-label={copy.tellPlaceholder((draft.at ?? lines.length) + 1)} onChange={(event) => side.write(event.target.value)} onKeyDown={onKeyDown} />
          </span>
          <button type="submit" className="dt2-btn dt2-btn-icon" data-dt2-wb-act="tell-add" aria-label={editing ? copy.tellEdit : copy.tellAdd} title={editing ? copy.tellEdit : copy.tellAdd} disabled={busy || !text}><Icon name={editing ? 'check' : 'plus'} /></button>
        </form>
      )}
      <div className="dt2-wb-tell-bar">
        <button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-wb-act="peek" aria-pressed={!covered} title={covered ? copy.covered : undefined} onClick={side.peek}><Icon name={covered ? 'eye' : 'hide'} size={16} />{covered ? copy.peek : copy.cover}</button>
        <button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-wb-act="tell-quit" onClick={side.close}>{copy.tellQuit}</button>
        <button type="button" className="dt2-btn dt2-btn-accent" data-dt2-wb-act="tell-finish" disabled={busy || (lines.length === 0 && !text)} onClick={side.finish}>{copy.tellFinish}</button>
      </div>
    </>
  )
}

/** 没讲清的一处：其实是怎样，点一下回去听导师当时怎么讲的。 */
function GapNote({ side, gap }: { readonly side: RetellSide; readonly gap: Gap }): ReactNode {
  const copy = useText()
  const hearing = side.hearing?.id === gap.id
  return (
    <div className="dt2-wb-lack" data-dt2-wb-gap={gap.heard} data-now={side.picked === gap.id ? '' : undefined}>
      <p><b>{copy.heardKinds[gap.heard]}</b>{gap.heard === 'missed' && <strong><Line text={gap.what} /></strong>}<Line text={gap.note} /></p>
      {gap.shown && <button type="button" className="dt2-btn-link" data-dt2-wb-act="gap-hear" aria-pressed={hearing} onClick={() => side.hear(gap)}><Icon name={hearing ? 'sound' : 'refresh'} size={14} />{copy.heardLook}</button>}
    </div>
  )
}

function HeardBack({ side, inCourse }: { readonly side: RetellSide; readonly inCourse: boolean }): ReactNode {
  const copy = useText()
  const { last, before, gaps, hearing } = side
  if (!last) return null
  const { lines, back: { marks, hard, why, say } } = last
  const clear = gaps.length === 0
  const was = before ? gapsOf(before).length : 0
  // 标注的编号和 gapsOf 里的一样：第几条标注，就是第几处
  const gapOf = (index: number): Gap | undefined => gaps.find(({ id }) => id === `r${last.no}-${index}`)
  return (
    <>
      <Head side={side} mood={hearing ? 'talk' : 'calm'}>{hearing ? <><small className="dt2-wb-hearing">{copy.heardHearing}</small>{hearing.saying}</> : <Line text={say} />}</Head>
      <div className="dt2-wb-heard" data-dt2-wb-heard={gaps.length}>
        {was > gaps.length && <p className="dt2-wb-less">{copy.heardLess(was, gaps.length)}</p>}
        <ol className="dt2-wb-told">
          {lines.map(({ text }, i) => {
            const mine = marks.flatMap((mark, index) => (mark.line === i + 1 ? [{ mark, index }] : []))
            const wrong = mine.flatMap(({ index }) => gapOf(index) ?? [])
            return (
              <li key={i} data-heard={mine.length === 0 ? 'none' : wrong.length > 0 ? 'wrong' : 'right'}>
                <Icon name={wrong.length > 0 ? 'edit' : mine.length > 0 ? 'check' : 'more'} size={16} />
                <div>
                  <p title={mine.length === 0 ? copy.heardUnmarked : undefined}><Said pieces={piecesOf(text, mine.map(({ mark }) => mark))} /></p>
                  {wrong.map((gap) => <GapNote key={gap.id} side={side} gap={gap} />)}
                </div>
              </li>
            )
          })}
          {gaps.filter(({ heard }) => heard === 'missed').map((gap) => <li key={gap.id} data-heard="missed"><Icon name="plus" size={16} /><div><GapNote side={side} gap={gap} /></div></li>)}
        </ol>
        {why && <p className="dt2-wb-askback"><b>{copy.heardWhy}</b><Line text={why} /></p>}
        {clear && <p className="dt2-wb-muted">{inCourse ? copy.heardKept : copy.heardKeptBoard}</p>}
      </div>
      <div className="dt2-wb-tell-bar">
        <button type="button" className={clear && hard.length === 0 ? 'dt2-btn dt2-btn-quiet' : 'dt2-btn dt2-btn-accent'} data-dt2-wb-act="retell-again" onClick={side.again}>{copy.heardSimpler}</button>
        <button type="button" className={clear && hard.length === 0 ? 'dt2-btn dt2-btn-accent' : 'dt2-btn'} data-dt2-wb-act="retell-close" onClick={side.close}>{clear ? copy.heardClose : copy.heardHide}</button>
      </div>
    </>
  )
}

function Wait({ side }: { readonly side: RetellSide }): ReactNode {
  const copy = useText()
  return (
    <>
      <Head side={side} mood={side.lost ? 'calm' : 'think'}>{side.lost ? copy.heardLost : copy.heardWait}</Head>
      <ol className="dt2-wb-told">{side.open?.lines.map(({ text }, i) => <li key={i} data-heard="none"><Icon name="more" size={16} /><p>{text}</p></li>)}</ol>
      <div className="dt2-wb-tell-bar">
        {side.lost && <button type="button" className="dt2-btn dt2-btn-accent" data-dt2-wb-act="retell-retry" disabled={side.busy} onClick={side.retry}>{copy.heardRetry}</button>}
        <button type="button" className="dt2-btn dt2-btn-quiet" data-dt2-wb-act="retell-close" onClick={side.close}>{copy.heardHide}</button>
      </div>
    </>
  )
}

/** 白板下沿的面板，讲课的控制台先让开。 */
export function RetellDock({ side, inCourse }: { readonly side: RetellSide; readonly inCourse: boolean }): ReactNode {
  return <footer className="dt2-wb-dock dt2-wb-tell" data-dt2-wb-tell={side.stage}>{side.stage === 'tell' ? <Tell side={side} /> : side.stage === 'wait' ? <Wait side={side} /> : <HeardBack side={side} inCourse={inCourse} />}</footer>
}
