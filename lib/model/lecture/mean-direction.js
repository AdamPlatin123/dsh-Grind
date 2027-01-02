// A sample SD is neither the average absolute distance nor spread about the null.
// Only check declarative definitions, never a question, contrast or worked error.
function spreadIssue(say, mu, x) {
    for (const line of say.split(/[。；！\n]/)) {
        if (!/标准差/.test(line) || /[?？]|[不没非错]|误区|以为|辨析|若|假如|如果|换成|改成|近似|大致/.test(line))
            continue;
        const absolute = /(?:距离|绝对值|离.{1,12}多远).{0,16}(?:直接求平均|平均下来|的平均值).{0,24}(?:叫|就是)(?:样本)?标准差/.test(line) &&
            !/平方|开方|根号|二次方/.test(line);
        const center = /样本标准差.{0,20}?(?:量的是|描述的是|衡量的是|指的是|就是)[“「]?[^，。]{0,8}?(?:离|围绕)\s*([+-]?\d+(?:\.\d+)?)(?![.\d])\s*(?:有?多远|的离散|波动)/.exec(line);
        if (absolute || (center && Number(center[1]) === mu))
            return 'Check the sample SD. Center each observation on the sample mean ' + x + ', square the deviations, sum, divide by n−1, then take the square root. This differs from averaging distances and from deviations about the null ' + mu + '.';
    }
}
export function meanDirection(steps, topic, question = '') {
    if (!topic || !/单样本\s*[tz]\s*检验/i.test(topic) || !/双侧|双尾/.test(topic))
        return [];
    return [...qualityVerdict(steps, topic + '\n' + question), ...directionOf(steps, topic)];
}
// 显著性水平只规定检验的界线。题设另给了验收约定时，不替它推断。
function qualityVerdict(steps, request) {
    if (/验收|合格|允差|公差|判废|质检标准|检验规则|质量标准|判定规则|合同|接收准则/.test(request))
        return [];
    const issues = [];
    for (const [i, s] of steps.entries()) {
        if (s.do?.type === 'ask' || s.do?.type === 'cross')
            continue;
        const lines = [s.say, s.do?.type === 'write' ? s.do.text : ''].join('\n').split(/[。；！\n]/);
        if (lines.some(line => !/[?？“「]|错|不等于|不能|不可|并非|不代表|没法|意味着吗|若|假设|如果|例如|按照规定|合同|验收标准/.test(line) &&
            /(?:显著|拒绝原假设|[按在]\s*[\d.]+\s*[%％]|p\s*[≤<>]).{0,35}判(?:定)?(?:为)?(?:本批|这批)?(?:产品)?不?合格/.test(line))) {
            issues.push({ step: i + 1, message: 'The problem gives a two-sided test, not a product acceptance rule. Keep the data and matching p-value. State whether the mean differs from the claim. Do not label a batch qualified or defective without a supplied criterion.' });
        }
    }
    return issues;
}
function directionOf(steps, topic) {
    const source = topic.normalize('NFKC').replace(/\s/g, '');
    const averages = [...source.matchAll(/(?:均值|平均(?:值)?)(?:为|是|等于|=)?([+-]?\d+(?:\.\d+)?)(千克|公斤|克|毫升|厘米|毫秒|分钟|秒|米|分|元|kg|mg|g|ml|cm|ms|s)?/gi)];
    if (averages.length !== 2 || averages[0][2] !== averages[1][2])
        return [];
    const given = averages.filter(a => /(?:声称|宣称|标称|标注|原假设|说|承诺|标准要求|规定)(?:每[^\d，。；]{1,6})?$/.test(source.slice(0, a.index)));
    if (given.length !== 1)
        return [];
    const mu = Number(given[0][1]), x = Number(averages.find(a => a !== given[0])[1]);
    if (!Number.isFinite(x - mu) || x === mu)
        return [];
    // 不拿另一道题、另一个分组或反向相减的统计量核对这句话。
    const numerators = steps.flatMap(({ do: a }) => a?.type !== 'derive' ? [] : a.lines.flatMap(({ tex }) => [...tex.replace(/[−–]/g, '-').replace(/\s/g, '').matchAll(/(?:^|[=,])[tz]=\\[dt]?frac\{([+-]?\d+(?:\.\d+)?)-([+-]?\d+(?:\.\d+)?)\}/gi)]));
    if (numerators.some(n => Number(n[1]) !== x || Number(n[2]) !== mu))
        return [];
    const mass = /^(?:千克|公斤|克|kg|mg|g)$/i.test(averages[0][2] ?? '');
    const opposite = x > mu ? (mass ? /偏[轻低小]/ : /偏[低小]/) : (mass ? /偏[重高大]/ : /偏[高大]/);
    const issues = [];
    for (const [i, step] of steps.entries()) {
        const say = step.say;
        if (step.do?.type === 'cross' || /样本均值.{0,8}(?:改|换)|另一(?:组|批)|换一(?:组|批)|反过来/.test(say))
            break;
        if (step.do?.type === 'ask')
            continue;
        const spread = spreadIssue(say, mu, x);
        if (spread)
            issues.push({ step: i + 1, message: spread });
        if (!numerators.length)
            continue;
        for (const s of say.split(/[。；！\n]/)) {
            if (/[?？「“]|错误|误判|错例|不(?:能|会|再|应|是)|并非|没有|不一定|未必|假如均值|假设均值|偏[轻低小重高大].{0,3}偏[轻低小重高大]/.test(s))
                continue;
            const word = /(?:判(?:断)?(?:为|成)|翻成|结论是|说明(?:总体)?(?:平均值|均值)?)(偏[高低大小轻重])/.exec(s)?.[1];
            if (word && opposite.test(word)) {
                issues.push({ step: i + 1, message: 'Check the direction of "' + word + '". The sample minus the stated mean is ' + x + ' − ' + mu + ' ' + (x > mu ? '>' : '<') + ' 0. Two-sided tail areas do not reverse that sign. Keep the decision about significance separate.' });
                break;
            }
        }
    }
    return issues;
}
//# sourceMappingURL=mean-direction.js.map