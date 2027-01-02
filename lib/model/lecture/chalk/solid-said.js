/** Only reconcile an explicitly positioned, static cut. Captions, dimensions,
 * comparison steps and the endpoints of a moving cut are not coordinates to edit. */
import { letters, world } from './solid-space.js';
import { inspect, revise } from './state.js';
const names = {
    毫米: 'mm', 厘米: 'cm', 公分: 'cm', 分米: 'dm', 米: 'm', 千米: 'km', 公里: 'km',
    微米: 'μm', 纳米: 'nm', 英寸: 'in', 英尺: 'ft', 'µm': 'μm',
};
const cut = /切[面片开出]|截面|剖[切面开]|切一刀|截取|平面|\b(?:cut|cutting|plane|slice|section)\b/i;
const uncertain = /[?？≈≠<>≤≥±~～]|从|如果|假如|假设|若|可能|约|大概|左右|附近|是否|是不是|吗|呢|难道|不[是要应在取对]|错|而非|或者?|还是|比较|对比|分别|另(?:一|外)|相对|局部|偏移|距离?|平移|扫过|两(?:个|处|刀)|多个|再切|再取|再到|依次|反例|别[再切取]|原来|之前/;
const uncertainEn = /\b(?:if|suppose|maybe|might|would|could|should|can|not|never|wrong|instead|rather|or|versus|vs|compare|between|from|about|around|near|roughly|approximately|relative|local|offset|distance|both|two|another|sweep|previously|earlier|other|again)\b|n't\b/i;
const assignment = /(?<![a-z0-9_])([xyz])\s*(?:=|等于|取值为|取|为|是|\bequals\b|\bis\b)\s*/gi;
const literal = /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))(?:\s*(毫米|厘米|公分|分米|千米|公里|微米|纳米|米|英寸|英尺|mm|cm|dm|km|nm|[μµ]m|m|in|ft))?(?![\dA-Za-z]|\.\d)/;
function plain(raw) {
    return raw.replace(/\\(?:mathrm|text)\{([a-zµμ]+)\}/g, '$1').replace(/\\[()[\], ]|\$/g, '')
        .replace(/＝/g, '=').replace(/[−－]/g, '-').replace(/\s+/g, ' ').trim();
}
// The assignment has been replaced by @. Require the words about the cut
// to govern that assignment, not a different point in the same sentence.
function placing(clause) {
    const s = clause.replace(/\s+/g, '')
        .replace(/^(?:我们|现在|接着|然后|此时|这次|这里|让我们|请|先|再|来|就|来看|看|观察|选取|取){0,5}/, '');
    if (/^(?:把|将|让|令)?(?:这个|该|一个|这张|这片)?(?:剖切平面|切面|截面|切片|剖面|平面)(?:位置)?(?:现在|此时)?(?:移动到|移动至|移到|移至|放在|放到|挪到|停在|位于|设为|改为|改到|取在|固定在|在|是|为)?@(?:处|这里|的位置)?$/.test(s))
        return true;
    if (/^(?:在|沿着?|用)?@(?:处|位置|这个)?(?:的|做一个|做|取一个|取|作|看|观察|来)?(?:截面|切面|剖面|切片|剖切平面|切一刀|切开|剖开|剖切|截取圆盘|平面切开)(?:这个|该)?(?:立体|旋转体|实体)?$/.test(s))
        return true;
    const en = clause.toLowerCase().replace(/^(?:(?:now|next|please|we|let's|then) ){0,4}/, '');
    return /^(?:(?:take|make|look at|observe|move|place|set|put|slide|position) )?(?:(?:the|a|this) )?(?:(?:cutting|section) plane|plane|cross[ -]section|slice|cut)(?: the solid)? (?:is |lies )?(?:at|to|along) @$/.test(en)
        || /^at @ (?:take |make )?(?:a |the )?(?:slice|cut|cross[ -]section)(?: the solid)?$/.test(en);
}
// A spoken construction can come before the cut. Only set aside a separate
// clause that actually revolves a generating curve. Keep prior cuts, offsets,
// comparisons and extra coordinate assignments in the ambiguity checks.
function afterRevolution(text) {
    const prefix = /^([^。！？；;?]{1,140}?绕\s*[xyz]\s*轴(?:旋转|转|转动)(?:一圈|1圈|一周|一整圈|得到旋转体)?)[。，；;,]\s*/i.exec(text);
    if (!prefix || cut.test(prefix[1]) || uncertain.test(prefix[1]))
        return text;
    const names = [...prefix[1].matchAll(assignment)];
    if (names.length !== 1)
        return text;
    const value = prefix[1].slice(names[0].index + names[0][0].length);
    if (!/^[+-]?(?:\d+(?:\.\d+)?)?\s*(?:[*·×]\s*)?[xyz]\b/i.test(value))
        return text;
    return text.slice(prefix[0].length);
}
function coordinate(raw, learner = false) {
    // A learner asking for an area at a given x still specified x. A question
    // about the location itself ("is the plane at x=…?") is not a given.
    const source = afterRevolution(plain(raw));
    const text = learner && /(?:面积|半径|形状)(?:是(?:多少|什么)|为多少)?[?？]$|\b(?:find|calculate|what is)\b.*\b(?:area|radius)\b/i.test(source)
        ? source.replace(/[?？]$/, '') : source;
    if (uncertain.test(text) || uncertainEn.test(text) || text.includes('@'))
        return;
    const mentions = [...text.matchAll(assignment)].filter(hit => {
        // An original problem may also define the generating curve (y = 2*x).
        const after = text.slice(hit.index + hit[0].length);
        return !learner || !/^[+-]?(?:\d+(?:\.\d+)?)?\s*(?:[*·×]\s*)?[xyz]\b/i.test(after);
    });
    if (mentions.length !== 1)
        return;
    const hit = mentions[0], tail = text.slice(hit.index + hit[0].length);
    const number = literal.exec(tail);
    if (!number)
        return;
    const value = Number(number[1]), unit = number[2] ?? '';
    const digits = number[1].replace(/\D/g, '').replace(/^0+|0+$/g, '');
    if (!Number.isFinite(value) || Math.abs(value) > 1e8 || digits.length > 15 || (!value && digits))
        return;
    const rest = tail.slice(number[0].length);
    if (/^\s*(?:[.,，]\s*\d|[、/+*^=%\\]|\b(?:and|to)\s*[+-]?\d)/i.test(rest))
        return;
    const marked = (text.slice(0, hit.index) + '@' + rest)
        .replace(/(@(?:\s*处)?)\s*[,，]\s*(?=切|剖|取|take |make |slice|cut)/i, '$1 ');
    const parts = marked.split(/[。！!，,；;：:]|\.(?=\s|$)/).map(v => v.trim());
    // "Cut at x=.5, then at .75" supplies two positions but only one equation.
    // A separate reading of the radius or area can accompany a single cut.
    const other = parts.filter(v => !v.includes('@'));
    if (other.some(v => /移到|移至|下一刀|再往|\b(?:then at|slide|move)\b/i.test(v)
        || /\d/.test(v) && (/在|到|至|处|再|刀|\b(?:at|to|then|cut)\b/i.test(v)
            || !learner && !/半径|直径|面积|\b(?:radius|diameter|area|r|s)\b/i.test(v))))
        return;
    const clause = parts.find(v => v.includes('@'));
    const given = learner && (/^(?:手写|题设|原题|已知|给定|given)?\s*@$/i.test(clause)
        || /^(?:请)?(?:求|计算|画出|求出|看)?\s*(?:在)?\s*@\s*(?:处)?的?(?:切面|截面)(?:积|的面积|半径|形状)?(?:是多少|是什么|为多少)?$/.test(clause)
        || /^(?:what is|find|calculate) (?:the )?(?:(?:cross[ -]sectional|slice) area|(?:area|radius) of (?:the )?(?:slice|cross[ -]section)) at @$/i.test(clause));
    if (!given && !placing(clause))
        return;
    return { axis: hit[1].toLowerCase(), value, unit: names[unit] ?? unit };
}
/** Protect possible givens even when the notation is outside our small grammar.
 * A request to explain sections in general supplies no location. */
function maySpecifyPosition(raw) {
    const text = plain(raw);
    return text.search(assignment) !== -1 ||
        /坐标|手写|位置|原点|中点|球心|轴心|法向量|[xyz]\s*[:：≈轴]|offset|position|coordinate|handwrit|\bpos\b/i.test(text) ||
        /^(?:[+-]?[.\d/ ]+)$|\d\s*(?:处|那里|这个点|那个点)/.test(text) ||
        cut.test(text) && /\d|在|过|中间|中心|底面|顶部|平行|垂直|移动|上移|下移|一半|距|\b(?:at|through|cent(?:er|re)|middle|parallel|perpendicular|half)\b/i.test(text);
}
function review(action, say, previous, learner) {
    if (action.type === 'chalk' ? action.domain !== 'solid'
        : previous?.domain !== 'solid' || previous.id !== action.target || action.compare)
        return;
    if (!cut.test(say))
        return;
    const spoken = coordinate(say);
    if (!spoken)
        return;
    const result = action.type === 'chalk' ? inspect(action) : revise(previous, action);
    if (!result.ok || result.scene.track)
        return;
    const w = world(result.resolved), p = w.plane;
    if (!p || w.end || p.axis === undefined || p.n[p.axis] !== 1 || spoken.axis !== letters[p.axis])
        return;
    // A translated solid of revolution has both local curve and world coordinates.
    if (w.bodies.some(b => b.revolved && b.a === p.axis && b.center[b.a] !== (b.revolved.from + b.revolved.to) / 2))
        return;
    const id = p.part.id;
    const edit = action.type === 'chalk' ? action.parts.find(v => v.id === id) :
        action.add?.find(v => v.id === id) ?? action.set?.find(v => v.id === id);
    if (typeof edit?.pos !== 'number' || edit.pos !== p.pos)
        return;
    if (action.type === 'revise' && action.set?.includes(edit) &&
        typeof previous.parts.find(v => v.id === id)?.pos !== 'number')
        return;
    const unit = w.unit.replace('µ', 'μ');
    const given = learner && coordinate(learner, true);
    if (given) {
        if ((given.unit || unit) !== (spoken.unit || unit))
            return;
        if (given.axis !== spoken.axis || given.value !== spoken.value) {
            const show = (c) => `${c.axis} = ${c.value}${c.unit || unit}`;
            return { conflict: `The learner specified a slice at ${show(given)}, but this step says ${show(spoken)}. Keep the learner's coordinate and make say and slice.pos agree.` };
        }
    }
    else if (learner && maySpecifyPosition(learner))
        return;
    if (spoken.unit && spoken.unit !== unit)
        return;
    if (p.pos !== spoken.value)
        return { id, pos: spoken.value };
}
/** Inspect a solid just once. A conflicting given always wins over a spoken correction. */
export function resolveSolidSlice(action, say, previous, learner) {
    const fix = review(action, say, previous, learner);
    if (fix?.conflict)
        return { action, conflict: fix.conflict };
    if (fix?.pos === undefined)
        return { action };
    const change = (p) => p.id === fix.id ? { ...p, pos: fix.pos } : p;
    if (action.type === 'chalk')
        return { action: { ...action, parts: action.parts.map(change) } };
    if (action.add?.some(p => p.id === fix.id))
        return { action: { ...action, add: action.add.map(change) } };
    return { action: { ...action, set: action.set.map(change) } };
}
//# sourceMappingURL=solid-said.js.map