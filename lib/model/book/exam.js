/** 一门课最多几张卷子：一份文件里可能装订着好几年的。 */
export const MAX_PAPERS = 26;
export const keyOf = (at) => String.fromCharCode(97 + at);
export const questionsOf = ({ papers }) => papers.flatMap(({ questions }) => questions);
export const paperOf = ({ papers }, id) => papers.find(({ key }) => key === /^[a-z]+/.exec(id)?.[0]);
export function questionOf(exam, id) {
    const paper = paperOf(exam, id);
    const question = paper?.questions.find((one) => one.id === id);
    return paper && question && { paper, question };
}
export function pilesOf(exam) {
    const piles = (exam.topics ?? []).map((topic) => {
        const own = topic.questions.flatMap((id) => questionOf(exam, id) ?? []);
        const marks = own.map(({ question }) => question.marks);
        return {
            topic, times: own.length, papers: exam.papers.map(({ key }) => key).filter((key) => own.some(({ paper }) => paper.key === key)),
            marks: marks.length > 0 && marks.every((one) => one !== undefined) ? marks.reduce((sum, one) => sum + one, 0) : undefined,
            picked: exam.picked?.includes(topic.id) ?? true,
        };
    });
    return piles.filter(({ times }) => times > 0).map((pile, i) => [pile, i]).sort(([a, i], [b, j]) => b.times - a.times || b.papers.length - a.papers.length || i - j).map(([pile]) => pile);
}
/** 没放进任何一摞的题。 */
export function looseOf(exam) {
    const placed = new Set([...(exam.topics ?? []).flatMap(({ questions }) => questions), ...(exam.aside ?? [])]);
    return questionsOf(exam).filter(({ id }) => !placed.has(id));
}
/** 一张卷子叫什么：每张的年份都不一样，说年份就够；不然用它自己的名字。 */
export function paperName({ papers }, { key, name }, locale = 'zh', most = 16) {
    const years = papers.map((one) => /(?:19|20)\d{2}/.exec(one.name)?.[0]);
    const own = years[papers.findIndex((one) => one.key === key)];
    if (papers.length > 1 && own !== undefined && new Set(years).size === papers.length && !years.includes(undefined))
        return locale === 'zh' ? `${own} 年` : own;
    return name.length > most ? `${name.slice(0, most - 1)}…` : name;
}
/** 「第 12 题」「第二大题第 3 题」。没印题号的，照它是第几道说。 */
export function questionNo(id, no, locale = 'zh') {
    const [part, inner] = no.includes('、') ? no.split('、') : /^[a-z]/i.test(no) && no.includes(' ') ? [no.slice(0, no.lastIndexOf(' ')), no.slice(no.lastIndexOf(' ') + 1)] : [undefined, no];
    if (locale === 'en')
        return part === undefined ? `Q${inner || id.slice(1)}` : `${part}, Q${inner}`;
    if (part !== undefined)
        return `第${/^[a-z]/i.test(part) ? ` ${part} ` : part}大题第 ${inner} 题`;
    return inner === '' ? `第 ${id.slice(1)} 题` : /^\d/.test(inner) ? `第 ${inner} 题` : `第${inner}大题`;
}
export function questionName(exam, id, locale = 'zh') {
    const found = questionOf(exam, id);
    return found ? `${paperName(exam, found.paper, locale)}${locale === 'zh' ? '' : ' '}${questionNo(id, found.question.no, locale)}` : id;
}
//# sourceMappingURL=exam.js.map