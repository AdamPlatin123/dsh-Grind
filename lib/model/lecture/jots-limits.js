/** 笔记的上限，和怎么改一份笔记，界面和宿主都用。单独一个文件，zod 才不会跟着进浏览器。 */
/** 一笔最多记这么多个数，x 和 y 挨着写。 */
export const JOT_DOTS = 800;
/** 打的一段字最多多长。 */
export const JOT_TEXT = 1000;
export const JOT_COLORS = ['ink', 'blue', 'red', 'green', 'amber'];
/** 改过的留在原来的位置，新写的接在后面。 */
export function withJots(jots, { put, drop }) {
    const [gone, changed] = [new Set(drop), new Map(put.map((jot) => [jot.id, jot]))];
    const kept = jots.filter(({ id }) => !gone.has(id) || changed.has(id)).map((jot) => changed.get(jot.id) ?? jot);
    const had = new Set(kept.map(({ id }) => id));
    return [...kept, ...[...changed.values()].filter(({ id }) => !had.has(id))];
}
//# sourceMappingURL=jots-limits.js.map