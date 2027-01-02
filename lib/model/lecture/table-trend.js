/** 只核对当步一张对照表。列名没写明先后时，交换两列仍有反例才报错。 */
import { plainMath } from './ink.js';
const order = new Set(['原条件→新条件', '原值→新值', '原来→现在', '变化前→变化后', '改变前→改变后', '调整前→调整后',
    'before→after', 'old→new', 'original→new', 'original condition→new condition', 'original conditions→new conditions']);
const unit = /^(?:[pnuµμmkMG]?(?:A|V|W|Ω|F|H|Hz|Pa|N|J|C|s|g|m|L)|[cm]m|[cm]?m[²³]|m\/s[²]?|km\/h|m?L\/(?:s|min)|min|h|K|℃|°[CF]|%|‰|元|人|次|件|克|千克|毫米|厘米|米|秒|分钟|伏|毫伏|安|毫安|微安|欧姆|瓦)$/;
const reading = (s) => /^([+]?(?:\d+(?:\.\d+)?|\.\d+))\s*(\S*)$/.exec(plainMath(s).trim());
const uncertain = /[?？≈~～±≤≥]|错|猜|反例|辨误|判断|假[设如定]|如果|若|可能|问题|近似|约数|范围|区间|[上下]限|倒|反向|反过来|换算|单位|相比|相对|\b(?:wrong|mistake|error|if|suppose|guess|reverse|estimate|range|limits?|units?)\b/i;
function comparable(table) {
    const [head, ...data] = table.rows;
    if ((table.style ?? 'table') !== 'table' || !head || head.length !== 3 || data.length < 2)
        return;
    if (!/^(?:量|物理量|指标|项目|quantity|metric|item|variable)?$/i.test(head[0].trim()))
        return;
    const left = head[1].trim(), right = head[2].trim();
    if (left === right || [left, right].some(s => !s || unit.test(s) || /^[.\d]+$|[（(/%]/.test(s) || uncertain.test(s)))
        return;
    const ordered = order.has((left + '→' + right).toLowerCase());
    const title = table.label ?? '';
    if (order.has((right + '→' + left).toLowerCase()) || uncertain.test(title) ||
        /(?:新条件|新值|变化后|调整后|改变后|现在|after|new).*(?:原条件|原值|变化前|调整前|改变前|原来|before|old|original)/i.test(title))
        return;
    const rows = [];
    for (const cells of data) {
        if (cells.length !== 3)
            return;
        const label = plainMath(cells[0]).trim();
        const suffix = /(?<!_)[（(]([^（）()]+)[）)]$/.exec(label);
        const name = suffix ? label.slice(0, suffix.index).trim() : label;
        if (!name || /^(?:总计|合计|平均|差值|total|sum|mean|average|difference)/i.test(name) || rows.some(r => r.name === name))
            return;
        const a = reading(cells[1]), b = reading(cells[2]);
        if (!a || !b || a[2] !== b[2] || (suffix && a[2] && suffix[1] !== a[2]) || !unit.test(a[2] || suffix?.[1] || ''))
            return;
        const direction = Math.sign(Number(b[1]) - Number(a[1]));
        rows.push({ name, direction, evidence: `"${cells[0]}" (${cells[1]} → ${cells[2]})` });
    }
    return { rows, ordered };
}
function count(text) {
    const zh = /^([一二两三四五六七八1-8])(?:行|项|个(?:量|数值?|指标|项目))$/.exec(text);
    if (zh)
        return Number(zh[1]) || '零一二三四五六七八'.indexOf(zh[1].replace('两', '二'));
    const en = /^(one|two|three|four|five|six|seven|eight|[1-8]) (?:rows?|quantit(?:y|ies)|values?|items?|metrics?)$/i.exec(text);
    if (en)
        return Number(en[1]) || 'zero one two three four five six seven eight'.split(' ').indexOf(en[1].toLowerCase());
    return undefined;
}
/** 比较当步已经填出的数字。只认明确点名的两行和明确数量，不猜行号、单位或空格。 */
export function rowAgreement(say, rows) {
    if (!say.includes('行') || uncertain.test(say) || /并非|以为|据说|原来|之前|以往|不对|未必|是否|其实不|要是|曾经|看似|看起来|将会|能否|[「“『]/.test(say))
        return;
    const key = (s) => plainMath(s).normalize('NFKC').replace(/\s/g, '');
    const pair = /(?:^|[，,。;；:：])([A-Za-z][A-Za-z0-9]*|[甲乙丙丁戊己庚辛壬癸])行[与和跟]([A-Za-z][A-Za-z0-9]*|[甲乙丙丁戊己庚辛壬癸])行的?[前头]([一二两三四五六七八1-8])(?:个数值?|项|格)(?:都|完全)?(?:一模一样|相同|一样|相等)(?:[。；;！!]|$)/.exec(key(say));
    if (!pair)
        return;
    const n = count(pair[3] + '项');
    const values = (name) => {
        const matches = rows.slice(1).filter(row => key(row[0] ?? '') === name);
        if (matches.length !== 1)
            return;
        const cells = matches[0].slice(1, n + 1).map(s => plainMath(s).trim().replace('−', '-'));
        if (cells.length === n && cells.every(s => /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s) && Number.isFinite(Number(s))))
            return cells;
    };
    const left = values(pair[1]), right = values(pair[2]);
    if (left && right && left.some((v, i) => Number(v) !== Number(right[i]))) {
        return 'The named rows do not start with identical values: ' + pair[1] + ' [' + left.join(', ') + '] vs ' + pair[2] + ' [' + right.join(', ') + ']. Correct the comparison without changing the given numbers.';
    }
}
function trend(text) {
    text = text.replace(/^(.{2}了?)的((?:只有|仅有).+)$/, '$2$1');
    const up = /(?:增大|增加|变大|上升|升高|提高)了?$|\b(?:increas(?:e|es|ed)|rise|rises|rose|went up|got larger)$/i;
    const down = /(?:减小|减少|变小|下降|降低|变低)了?$|\b(?:decreas(?:e|es|ed)|fall|falls|fell|went down|got smaller)$/i;
    const word = up.exec(text) ?? down.exec(text);
    return word && { subject: text.slice(0, word.index).trim(), direction: up.test(text) ? 1 : -1 };
}
/** “三个量都”和“其余两项都”中的数量必须正好覆盖所指集合。 */
function covers(subject, size, rest) {
    if (size < 1)
        return false;
    const zh = /^(.*?)(?:全部都|全部|全都|都|均|全)$/.exec(subject)?.[1];
    if (zh !== undefined) {
        const part = rest ? /^而?(?:其余|其[他它]|剩下|剩余|另外)的?(.*)$/.exec(zh)?.[1] : zh.replace(/^这/, '');
        return part !== undefined && (rest && /^(?:量|项|各项|各行|指标|数值)?$/.test(part)
            || /^(?:所有的?|各|每个|每一)(?:量|物理量|项|行|指标|数值|项目)$/.test(part) || count(part) === size);
    }
    if (rest && /^(?:all (?:the )?others|the others|the rest)$/i.test(subject))
        return true;
    const group = (rest ? /^(?:all |the )(?:other|remaining) (.+)$/i : /^all (.+)$/i).exec(subject)?.[1];
    return group !== undefined && (/^(?:rows|quantities|values|items|metrics)$/i.test(group) || count(group) === size);
}
/** 只认完整断言。前后有引入和收尾时，中间一句还须明确交代其余各行。 */
function contrary(say, rows) {
    const full = plainMath(say).trim().replace(/[。.!！]$/, '');
    const sentences = full.split(/。|\.\s+/).map(s => s.trim());
    const intro = sentences.length <= 2 && sentences[0]?.match(/^([^：:]{1,30}(?:看|对照|对比|比较))[：:]\s*(.+)$/);
    const middle = sentences.length === 3;
    if (middle && [sentences[0], sentences[2]].some(s => !s || uncertain.test(s) || trend(s)))
        return;
    if (intro && (uncertain.test(full) || /[不没否并假猜别“「]/.test(intro[1]) || trend(sentences[1] ?? '')))
        return;
    const claim = intro ? intro[2] : middle ? sentences[1] : full;
    const text = claim.replace(/^(?:看表|从表中可以看出|从原条件到新条件)[，,：:]\s*/, '').replace(/^表[中里]的?/, '');
    const parts = text.split(/\s*(?:[，,、；;。]|\.\s+)\s*/);
    if (parts.length > 2)
        return;
    const first = trend(parts[0]), rest = parts[1] && trend(parts[1]);
    if ((parts.length === 2 || middle || intro) && !rest)
        return;
    if (!first) {
        const except = /^除了?(.+?)(?:以?外)?$/.exec(parts[0])?.[1]?.trim();
        if (!rest || !rows.some(r => r.name === except) || !covers(rest.subject, rows.length - 1, true))
            return;
        return rows.filter(r => r.name !== except && r.direction === -rest.direction).slice(0, 1);
    }
    const { subject, direction } = first;
    if (!rest && covers(subject, rows.length, false))
        return rows.filter(r => r.direction === -direction).slice(0, 1);
    const only = /^(只有|仅有|恰好有|刚好有|only |exactly )(.+)$/i.exec(subject);
    if (!only)
        return;
    const target = only[2].trim();
    const named = /^(?:只有|仅有|only )$/i.test(only[1]) ? rows.find(r => r.name === target)
        ?? rows.find(r => r.name === target.replace(/[这那]一[行项]$/, '')) : undefined;
    const n = named ? 1 : count(target);
    if (!n || n > rows.length || (rest && (rest.direction === direction || !covers(rest.subject, rows.length - n, true))))
        return;
    if (named)
        return named.direction === -direction ? [named] : rows.filter(r => r !== named && r.direction === direction).slice(0, 1);
    // 两个显示值相同可能来自舍入。只拿严格反向的行作为证据。
    const same = rows.filter(r => r.direction === direction);
    if (same.length > n)
        return same.slice(0, n + 1);
    const other = rows.filter(r => r.direction === -direction);
    if (other.length > rows.length - n)
        return other.slice(0, rows.length - n + 1);
}
export function tableTrend(table, say) {
    const data = comparable(table);
    if (!data)
        return;
    const wrong = contrary(say, data.rows);
    if (!wrong?.length)
        return;
    const proof = new Set(wrong.map(r => r.evidence));
    if (!data.ordered) {
        const reverse = contrary(say, data.rows.map(r => ({ ...r, direction: -r.direction })));
        if (!reverse?.length)
            return;
        for (const row of reverse)
            proof.add(row.evidence);
    }
    const why = data.ordered ? 'The stated trend contradicts the table' : 'Neither column order fits the stated trend';
    return `${why} in "${table.id}" (${table.rows[0][1]} → ${table.rows[0][2]}): ${[...proof].join(', ')}. Check which rows actually increase or decrease`;
}
//# sourceMappingURL=table-trend.js.map