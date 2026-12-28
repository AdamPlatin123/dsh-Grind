/** 一遍最多讲这么多段，一段最多这么长。一段是指着同一处说的话。讲给没学过的人听，本来就该短。 */
export const TELL_LINES = 12;
export const TELL_LENGTH = 400;
/** 留着最近这几遍。 */
export const KEEP_ROUNDS = 6;
/** 刚讲完、导师还没听完的那一遍。 */
export function openRetell({ retells = [] }) {
    const last = retells.at(-1);
    return last && !last.back ? last : undefined;
}
/** 导师听完的最近一遍。`before`：只看这一遍之前的。 */
export function lastHeard({ retells = [] }, before = Infinity) {
    return retells.filter((one) => one.back !== undefined && one.no < before).at(-1);
}
export function gapsOf({ no, lines, back }) {
    if (!back)
        return [];
    return [
        ...back.marks.flatMap(({ line, quote, heard, note = '', shown }, i) => {
            const told = lines[line - 1];
            return heard === 'right' || !told ? [] : [{ id: `r${no}-${i}`, heard, what: quote ?? told.text, note, shown: shown ?? told.circled }];
        }),
        ...back.missed.map(({ what, note, shown }, i) => ({ id: `r${no}-m${i}`, heard: 'missed', what, note, shown })),
    ];
}
/** 一句话按标注切开：哪几个字是对的、哪几个字没讲对。整句的标注管剩下的字。 */
export function piecesOf(text, marks) {
    const whole = marks.find(({ quote }) => quote === undefined);
    const cuts = marks.flatMap((mark) => { const at = mark.quote === undefined ? -1 : text.indexOf(mark.quote); return at < 0 ? [] : [{ at, end: at + mark.quote.length, mark }]; }).sort((a, b) => a.at - b.at);
    const out = [];
    let from = 0;
    for (const { at, end, mark } of cuts) {
        if (at < from)
            continue;
        if (at > from)
            out.push({ text: text.slice(from, at), mark: whole });
        out.push({ text: text.slice(at, end), mark });
        from = end;
    }
    if (from < text.length)
        out.push({ text: text.slice(from), mark: whole });
    return out;
}
/** 写的话里用到了哪几个难词。 */
export const hardIn = (text, hard) => hard.filter((word) => text.toLowerCase().includes(word.toLowerCase()));
/** 只数事实：几处讲对了，还差几处。 */
export const countHeard = (retell) => ({ right: retell.back?.marks.filter(({ heard }) => heard === 'right').length ?? 0, left: gapsOf(retell).length });
//# sourceMappingURL=retell.js.map