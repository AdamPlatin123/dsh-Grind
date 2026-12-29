/**
 * 复习之前先看看忘了多少：每一大块一道题，只问第一步做什么。答完分成几堆，导师照着带他过一遍。
 *
 * - 这不是考试，不算分。选对的先当还记得，选错的当有点忘，想不起来的当忘光了；分得不对，学习者自己挪。
 * - 前面的想不起来，要靠它的后面几块就不问了，直接当忘了。
 * - 说一点没学过的人不用这一步，照旧从头教。速通的除外：不问他还记得多少，只列出要考哪几块，按分数排先后。
 */
import { pilesOf } from '../book/exam.js';
import { isSprint, sprintMinutes, walkTime } from './sprint.js';
import { isNewcomer } from './types.js';
export const DEPTHS = ['kept', 'rusty', 'lost'];
/** 每种大约带多久，单位分钟。估的，只用来告诉学习者大概要多少时间。 */
export const DEPTH_MINUTES = { kept: 2, rusty: 6, lost: 12 };
/** 从来没学过的一块，比学过又忘光的要久一点。 */
const NEW_MINUTES = 18;
/** 带着过一遍的那种复习：学过的人，和速通的人。没学过又不赶时间的，照普通的课从头教。 */
export const goesOver = (course) => course.kind === 'review' && (!isNewcomer(course) || isSprint(course));
/** 这门课排课之前要不要先看看忘了多少。标准题还没答时也算要，导师好趁那时候先出题。升级以前已经答过摸底题的，照旧直接排课。 */
export const wantsGauge = (course) => goesOver(course) && !course.plan && !course.gauge?.settledAt && !course.intakeSkippedAt && course.rounds.length === 0;
export const gaugeDue = (course) => course.basics !== undefined && wantsGauge(course);
/** 带了往年卷子的，只看学习者挑了的那几摞。 */
export const blocksOf = ({ gauge, exam }) => (gauge?.blocks ?? []).filter(({ topic }) => topic === undefined || !exam?.picked || exam.picked.includes(topic));
/** 因为前面的想不起来，就没问的那几块。 */
export function unreached(blocks) {
    const stuck = new Set();
    const out = new Set();
    for (const { id, needs = [], said } of blocks) {
        if (said === undefined && needs.some((one) => stuck.has(one)))
            out.add(id);
        if (said === null || out.has(id))
            stuck.add(id);
    }
    return out;
}
export function heapOf(block, missed) {
    if (block.moved)
        return block.moved;
    if (block.said === undefined)
        return missed.has(block.id) ? 'lost' : 'rusty';
    return block.said === null ? 'lost' : block.said === block.right ? 'kept' : 'rusty';
}
/** 每一块在哪一堆、要多久。普通复习照本来的先后；速通按先后排好，先放下的在最后。 */
export function placed(course) {
    const blocks = blocksOf(course);
    const [sprint, fresh] = [isSprint(course), isNewcomer(course)];
    const missed = unreached(blocks);
    const list = blocks.map((block) => {
        const heap = fresh && !block.moved ? 'lost' : heapOf(block, missed);
        const minutes = heap === 'out' ? 0 : fresh && heap === 'lost' ? NEW_MINUTES : DEPTH_MINUTES[heap];
        return { block, heap, guessed: !fresh && missed.has(block.id), minutes, marks: marksOf(course, block), later: false };
    });
    return sprint ? lined(list, sprintMinutes(course)) : list;
}
/** 一张卷子里大约占几分：往年卷子上每一题都印了分，就照印的算，不用导师估的。 */
function marksOf({ exam }, { topic, marks }) {
    const pile = topic === undefined ? undefined : exam && pilesOf(exam).find((one) => one.topic.id === topic);
    return pile?.marks === undefined ? marks : Math.max(1, Math.round(pile.marks / exam.papers.length));
}
/** 分数是不是照卷子上印的算的。有一块是估的，就说是估的。 */
export const marksPrinted = (course) => !!course.exam && blocksOf(course).every(({ topic }) => pilesOf(course.exam).some((one) => one.topic.id === topic && one.marks !== undefined));
/** 过一遍能多拿回几成。还记得的本来就会，拿不回多少；有点忘的最划算。估的，只用来排先后。 */
const GAIN = { kept: 0.15, rusty: 0.5, lost: 0.6 };
/** 速通：分多又补得快的先过，要靠的那块跟着排在它前面；时间装不下的放到最后。`minutes` 是一共有多久，不知道就全排着。 */
function lined(list, minutes) {
    const known = list.flatMap(({ marks }) => (marks === undefined ? [] : [marks]));
    const usual = known.length ? known.reduce((sum, one) => sum + one, 0) / known.length : 1;
    const open = list.filter(({ heap, block }) => heap !== 'out' && block.put !== 'later');
    /** 从 `from` 里一批批挑，直到时间用完。一批是一块，加上它靠的、还没挑的那几块。 */
    const pick = (from, time, first = []) => {
        const out = [...first];
        const group = (one, own = []) => {
            for (const need of one.block.needs ?? []) {
                const before = from.find(({ block }) => block.id === need);
                if (before && before.heap !== 'kept' && !out.includes(before) && !own.includes(before))
                    group(before, own);
            }
            return own.includes(one) ? own : (own.push(one), own);
        };
        for (let left = time - out.reduce((sum, one) => sum + one.minutes, 0);;) {
            const groups = from.filter((one) => !out.includes(one)).map((one) => {
                const all = group(one);
                const cost = all.reduce((sum, { minutes: own }) => sum + own, 0);
                return { all, cost, worth: all.reduce((sum, { heap, marks }) => sum + GAIN[heap] * (marks ?? usual), 0) / cost };
            }).filter(({ cost }) => cost <= left);
            if (groups.length === 0)
                return out;
            const best = groups.reduce((a, b) => (b.worth > a.worth ? b : a));
            out.push(...best.all);
            left -= best.cost;
        }
    };
    const wanted = open.filter(({ block }) => block.put === 'in');
    const time = minutes === undefined ? Infinity : walkTime(minutes);
    const fits = pick(open, time, pick(open.filter((one) => wanted.includes(one)), Infinity));
    // 时间再少也留一块
    const now = pick(fits.length ? fits : pick(open, Infinity).slice(0, 1), Infinity);
    return [...now, ...list.filter((one) => !now.includes(one)).map((one) => (one.heap === 'out' ? one : { ...one, later: true }))];
}
/** 接下来该问哪一块。都问完了，或者说了后面的不答了，就没有；没学过的人一块都不问。 */
export function nextBlock(course) {
    if (!course.gauge || course.gauge.skippedAt || isNewcomer(course))
        return undefined;
    const blocks = blocksOf(course);
    const missed = unreached(blocks);
    return blocks.find(({ id, said }) => said === undefined && !missed.has(id));
}
export const minutesOf = (list) => list.reduce((sum, { minutes, later }) => sum + (later ? 0 : minutes), 0);
/** 带着过一遍的那种课：听完就算过完，做不做题随他。 */
export const isWalk = ({ depth }) => depth !== undefined;
/** 这一节现在讲多细。 */
export const depthNow = ({ depth, pace }) => pace ?? depth;
/** 嫌慢就一带而过，没跟上就再细一层。 */
export const paced = (depth, to) => (to === 'faster' ? 'kept' : depth === 'kept' ? 'rusty' : 'lost');
/** 过完了的那几块，照带的先后；速通时先放下的跟在后面，考前至少看一眼第一步。 */
export function firstSteps({ course, lessons }) {
    const blocks = blocksOf(course);
    const over = new Set(lessons.flatMap(({ done, blocks: own = [] }) => (done ? own : [])));
    const left = over.size > 0 && course.gauge?.settledAt ? blocks.filter(({ id, put }) => put === 'later' && !over.has(id)) : [];
    return [...[...over].flatMap((id) => blocks.find((one) => one.id === id) ?? []), ...left].map((block) => {
        const { name, question, options, right, why, said } = block;
        return { name, question, step: options[right], why, ...(typeof said === 'number' && said !== right ? { mixed: options[said] } : {}), ...(left.includes(block) ? { later: true } : {}) };
    });
}
/** 过了这么多节，下一节开头先回头问几个前面的。 */
const EVERY = 3;
/** 这一节开头要回头问哪几块：前面刚过的几节里，忘得多的先问。不用问就是空的。 */
export function askBack(lessons, id, blocks) {
    const walks = lessons.filter(isWalk);
    const at = walks.findIndex((lesson) => lesson.id === id);
    if (at <= 0 || at % EVERY !== 0)
        return [];
    const back = walks.slice(at - EVERY, at).flatMap(({ depth, blocks: own = [] }) => own.map((block) => ({ block, order: DEPTHS.indexOf(depth) })));
    return back.sort((a, b) => b.order - a.order).flatMap(({ block }) => blocks.find((one) => one.id === block) ?? []).slice(0, EVERY);
}
//# sourceMappingURL=gauge.js.map