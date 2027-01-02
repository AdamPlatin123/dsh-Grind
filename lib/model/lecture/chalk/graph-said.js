/** A static graph keeps its start badge even when the tutor points elsewhere.
 * Change only an existing badge, never the route or a traversal. */
import { endpoints, wantsBfs, wantsDfs } from './graph-ask.js';
import { checkGraph, isVertex, nameOf } from './graph-data.js';
import { cleanText } from './graph-read.js';
const doubtful = /[?？]|如果|假[设如定]|要是|若|可能|也许|不妨|猜|预测|难道|是否|能否|是不是|会不会|能不能|可不可以|对不对|为什么|怎么|何必|岂|哪[个条里]|什么|[吗呢]|(?<!那|这|多)么(?=[!。！？,，.\s]|$)|并非|不是|不要|遍历|迪杰?克?斯特拉/u;
const contrast = /分别|各自|同时|[，,\s]比|相比|相较|比较|对照|对比|区别|还是|或者|原来|刚才|之前|先前/u;
const tentative = /\b(?:if|unless|would|could|should|might|suppose|imagine|whether|why|what|guess|predict|not|never|instead of|rather than|compare\w*|versus|vs|or|previously|earlier|dijkstra)\b/iu;
const origin = /从|出发|起步|起点|[起初]始(?:站|[顶结节]?点)|始发站|首站|源点|\b(?:from|start(?:s|ing)?|source)\b/iu;
const escape = (name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** endpoints also reads the tail of an edge. Require an actual departure
 * statement with a whole displayed name and no second origin. */
function declares(text, names, name) {
    if (endpoints(text, names).start !== name)
        return false;
    const label = escape(name);
    const vertex = `(?:"${label}"|${label})`;
    const lead = String.raw `(?:^|[,.;:。！!\n])\s*(?:(?:那么|现在|这次|这一回|这一步|接下来|然后|接着|再|先|我们|就|改|换|重新|now\b|then\b|we\b|let's\b)\s*){0,5}`;
    const depart = String.raw `(?:从|由)\s*(?:顶点|节点|结点)?\s*${vertex}\s*(?:走(?=\s*[:,。]|$)|(?:出发|起步|开始)(?=\s*(?:[,.。;:！!]|$|以?后|沿|先|就|只|能|可|会|走|往|仍|还|再|顺|到|[则正却]?相反)))`;
    const choose = String.raw `(?:起点|源点|出发点|起始点)\s*(?:是|为|改[成为]|设为|换[成为]|在|[:=])\s*|start(?:ing)?\s+(?:at|from)\s+`;
    const start = String.raw `(?:以\s*${vertex}\s*(?:作?为|作)起点|(?:${choose})${vertex})(?=\s*(?:[,.。;:！!]|$|\band\b))`;
    const match = new RegExp(lead + `(?:${depart}|${start})`, 'iu').exec(text);
    if (!match)
        return false;
    const rest = text.slice(match.index + match[0].length);
    if (origin.test(text.slice(0, match.index)) || origin.test(rest))
        return false;
    const list = rest.match(/^\s*(?:[,;]|\band\b)\s*"?(.+)/iu)?.[1];
    return !list || !names.some(n => list.startsWith(n));
}
/** The student may ask for the two directions in one sentence or two questions.
 * Read only the reachability questions. A change to an edge is not a third origin. */
function bothWays(text, names, name) {
    if (/起点|源点|必须|始终|只准|禁止|不要|不能改|固定|初始|保持从/.test(text))
        return false;
    const v = '(' + [...names].sort((a, b) => b.length - a.length).map(escape).join('|') + ')';
    const from = new RegExp(String.raw `(?:^|[,:;。])\s*(?:为什么|现在|那|那么)?从\s*${v}\s*(?:出发|起步|还?能(?:不能|否)?(?:去|到|抵达))`, 'gu');
    const reverse = new RegExp(String.raw `从\s*${v}\s*(?:出发)?\s*(?:能|可以)?(?:到|去|抵达)\s*${v}\s*,?\s*(?:那|可|却)?(?:反过来|倒过来|反向)`, 'u');
    const origins = new Set();
    for (const q of text.split(/[?？]/).slice(0, -1)) {
        const pair = reverse.exec(q);
        if (pair) {
            origins.add(pair[1]);
            origins.add(pair[2]);
        }
        const last = [...q.matchAll(from)].at(-1);
        if (last)
            origins.add(last[1]);
    }
    return origins.size > 1 && origins.has(name);
}
/** The endpoints of a named edge are not instructions for the whole walk.
 * Strip just that noun phrase so a separate learner constraint still wins. */
function withoutEdgeEndpoints(text, names) {
    if (!/边|弧|箭头|\b(?:edge|arrow)\b/iu.test(text))
        return text;
    const vertex = `"?(?:${names.map(escape).join('|')})"?`;
    const edge = String.raw `从\s*${vertex}\s*(?:到|至|指向)\s*${vertex}\s*的(?:这|那)?(?:一?条)?(?:有向)?(?:边|弧|箭头)`;
    const arrow = String.raw `\b(?:edge|arrow)\s+from\s+${vertex}\s+to\s+${vertex}(?=$|[.,;?!\s])`;
    return text.replace(new RegExp(`${edge}|${arrow}`, 'giu'), ' ');
}
export function alignGraphStart(action, say, previous, learner = '') {
    const id = action.focus?.[0];
    if (!id || previous.domain !== 'graph' || action.target !== previous.id || previous.guess || action.compare ||
        action.add?.length || action.drop?.length || action.vars || action.track || action.at || previous.at ||
        checkGraph(previous).length || action.focus?.some(target => !previous.parts.some(p => p.id === target)))
        return action;
    const walk = previous.parts.find(p => p.kind === 'walk');
    if (!walk?.start || walk.start === id || (walk.algorithm ?? 'none') !== 'none' || (walk.view ?? 'graph') !== 'graph')
        return action;
    const update = action.set?.[0];
    if (update && (action.set?.length !== 1 || update.id !== walk.id || 'start' in update || 'directed' in update ||
        (update.algorithm ?? 'none') !== 'none' || (update.view ?? 'graph') !== 'graph'))
        return action;
    const vertices = previous.parts.filter(isVertex);
    const vertex = vertices.find(p => p.id === id);
    const context = action.title ? action.title + '\n' + say : say;
    if (!vertex || doubtful.test(context) || contrast.test(context) || tentative.test(context) ||
        wantsBfs.test(context) || wantsDfs.test(context))
        return action;
    const name = nameOf(vertex);
    const names = vertices.map(nameOf);
    if (vertices.some(p => p !== vertex && [p.id, nameOf(p)].some(n => n.toLowerCase() === name.toLowerCase())))
        return action;
    if (!declares(cleanText(say), names, name))
        return action;
    if (action.title && origin.test(action.title) && !declares(cleanText(action.title), names, name))
        return action;
    if (learner) {
        const given = withoutEdgeEndpoints(cleanText(learner), names);
        if ((origin.test(given) || endpoints(given, names).start) &&
            !declares(given, names, name) && !bothWays(given, names, name))
            return action;
    }
    return { ...action, set: [{ ...update, id: walk.id, start: id }] };
}
//# sourceMappingURL=graph-said.js.map